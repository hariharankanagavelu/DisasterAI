import crypto from 'crypto';
import { getGeminiConfigStatus, verifyGeminiConnectivity } from '../services/geminiService.js';
import { fetchNearbyGeospatialContext } from '../services/overpassService.js';
import { readImageAsBase64AndExif, safeRemoveFile } from '../utils/fileHandler.js';
import { AppError, parseOptionalCoordinates } from '../utils/validation.js';
import {
  resumeAgentPipeline,
  runFullAgentPipeline,
  runGeospatialDownstreamPipeline,
} from '../agents/orchestrator.js';
import { runEmergencyResponseAgent } from '../agents/agent5EmergencyResponse.js';

const MAX_STORED_ANALYSES = 50;
const analysisStore = new Map();
const ALLOWED_VERIFICATION_STATUSES = new Set([
  'PENDING_HUMAN_REVIEW',
  'VERIFIED_BY_OPERATOR',
  'FLAGGED_REASSESSMENT',
]);

function saveAnalysis(id, record) {
  if (analysisStore.has(id)) {
    analysisStore.delete(id);
  } else if (analysisStore.size >= MAX_STORED_ANALYSES) {
    const oldest = analysisStore.keys().next().value;
    if (oldest) analysisStore.delete(oldest);
  }
  analysisStore.set(id, record);
}

export async function getHealth(req, res) {
  const shouldVerify =
    process.env.NODE_ENV !== 'test' || req.query?.verify === 'true';
  const gemini = shouldVerify
    ? await verifyGeminiConnectivity()
    : { ...getGeminiConfigStatus(), verified: null };

  res.json({
    status: 'ok',
    service: 'DisasterAI Backend API',
    timestamp: new Date().toISOString(),
    geminiConfigured: gemini.configured,
    geminiVerified: gemini.verified,
    geminiModel: gemini.model,
    ...(gemini.errorCode ? { geminiErrorCode: gemini.errorCode } : {}),
    ...(gemini.message ? { geminiMessage: gemini.message } : {}),
    storedAnalysesCount: analysisStore.size,
    endpoints: [
      'GET /api/health',
      'GET /api/analyses',
      'POST /api/analyses/:id/verification',
      'POST /api/analyze',
      'POST /api/analyze/stream',
      'POST /api/agents/run',
      'POST /api/location/analyze',
      'POST /api/recommendations',
      'POST /api/export/csv',
      'POST /api/export/geojson',
    ],
  });
}

export function listAnalyses(_req, res) {
  const items = Array.from(analysisStore.values())
    .filter((entry) => entry.finalReport)
    .reverse();
  res.json({
    success: true,
    count: items.length,
    analyses: items,
  });
}

export function updateVerificationStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status, operatorNote } = req.body || {};

    if (!ALLOWED_VERIFICATION_STATUSES.has(status)) {
      throw new AppError(
        'Invalid verification status. Must be PENDING_HUMAN_REVIEW, VERIFIED_BY_OPERATOR, or FLAGGED_REASSESSMENT.',
        400,
        'INVALID_VERIFICATION_STATUS'
      );
    }

    const safeNote = typeof operatorNote === 'string' ? operatorNote.trim().slice(0, 500) : '';
    const updatedAt = new Date().toISOString();

    const stored = analysisStore.get(id);
    if (stored?.finalReport) {
      stored.finalReport.verificationStatus = status;
      stored.finalReport.verificationNote = safeNote;
      stored.finalReport.verificationUpdatedAt = updatedAt;
      if (stored.finalReport.emergencyResponse) {
        stored.finalReport.emergencyResponse.verificationStatus = status;
      }
      if (Array.isArray(stored.finalReport.exportRecords)) {
        stored.finalReport.exportRecords = stored.finalReport.exportRecords.map((rec) => ({
          ...rec,
          verificationStatus: status,
        }));
      }
      saveAnalysis(id, stored);
    }

    res.json({
      success: true,
      analysisId: id,
      verification: {
        status,
        operatorNote: safeNote,
        updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function analyzeImage(req, res, next) {
  const filePath = req.file?.path;
  try {
    if (!req.file) {
      throw new AppError('No image file uploaded. Attach a JPG, JPEG, PNG, or WebP image.', 400, 'MISSING_IMAGE');
    }

    const userCoordinates = parseOptionalCoordinates(req.body?.latitude, req.body?.longitude);
    const contextNote = typeof req.body?.contextNote === 'string' ? req.body.contextNote.trim().slice(0, 500) : '';
    const imageData = await readImageAsBase64AndExif(filePath, req.file.mimetype);

    const analysisId = `ANL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const result = await runFullAgentPipeline({
      analysisId,
      filename: req.file.originalname,
      imagePart: {
        base64: imageData.base64,
        mimeType: imageData.mimeType,
        sizeBytes: imageData.sizeBytes,
      },
      userCoordinates,
      exifCoordinates: imageData.exifCoordinates,
      contextNote,
    });

    saveAnalysis(analysisId, result);
    res.json({
      success: true,
      exifCoordinatesDetected: imageData.exifCoordinates,
      ...result,
    });
  } catch (err) {
    next(err);
  } finally {
    await safeRemoveFile(filePath);
  }
}

export async function analyzeImageStream(req, res) {
  const filePath = req.file?.path;

  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');

  const sendEvent = (event) => {
    if (!res.writableEnded) {
      res.write(`${JSON.stringify(event)}\n`);
    }
  };

  let analysisId = null;

  try {
    if (!req.file) {
      throw new AppError('No image file uploaded. Attach a JPG, JPEG, PNG, or WebP image.', 400, 'MISSING_IMAGE');
    }

    const userCoordinates = parseOptionalCoordinates(req.body?.latitude, req.body?.longitude);
    const contextNote = typeof req.body?.contextNote === 'string' ? req.body.contextNote.trim().slice(0, 500) : '';
    const imageData = await readImageAsBase64AndExif(filePath, req.file.mimetype);
    analysisId = `ANL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    sendEvent({
      type: 'init',
      analysisId,
      filename: req.file.originalname,
      exifCoordinatesDetected: imageData.exifCoordinates,
      userCoordinates,
    });

    const result = await runFullAgentPipeline({
      analysisId,
      filename: req.file.originalname,
      imagePart: {
        base64: imageData.base64,
        mimeType: imageData.mimeType,
        sizeBytes: imageData.sizeBytes,
      },
      userCoordinates,
      exifCoordinates: imageData.exifCoordinates,
      contextNote,
      onUpdate: (evt) => sendEvent(evt),
    });

    saveAnalysis(analysisId, result);
    sendEvent({
      type: 'complete',
      success: true,
      exifCoordinatesDetected: imageData.exifCoordinates,
      ...result,
    });
  } catch (err) {
    const statusCode = err instanceof AppError ? err.statusCode : 500;
    if (analysisId && Array.isArray(err.partialStages)) {
      saveAnalysis(analysisId, {
        analysisId,
        filename: req.file?.originalname || 'partial-analysis',
        timestamp: new Date().toISOString(),
        partialFailure: true,
        failedStageId: err.failedStageId || null,
        stages: err.partialStages,
        finalReport: null,
      });
    }
    sendEvent({
      type: 'error',
      success: false,
      analysisId,
      statusCode,
      code: err.code || 'ANALYSIS_FAILED',
      message: err.message || 'Image analysis pipeline failed.',
      partialStages: err.partialStages || null,
      failedStageId: err.failedStageId || null,
    });
  } finally {
    await safeRemoveFile(filePath);
    if (!res.writableEnded) {
      res.end();
    }
  }
}

export async function runAgents(req, res, next) {
  try {
    const {
      analysisId,
      filename,
      agent1Output,
      agent2Output,
      latitude,
      longitude,
      exifCoordinates,
      existingStages,
      mode,
    } = req.body || {};

    const stored = analysisId ? analysisStore.get(analysisId) : null;
    const resolvedStages = Array.isArray(existingStages) && existingStages.length
      ? existingStages
      : stored?.stages || [];

    const userCoordinates = parseOptionalCoordinates(latitude, longitude);

    if (mode === 'resume' && resolvedStages[0]?.output) {
      const result = await resumeAgentPipeline({
        analysisId: analysisId || `ANL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        filename: filename || stored?.filename || 'resumed-analysis',
        existingStages: resolvedStages,
        userCoordinates,
        exifCoordinates: exifCoordinates || null,
      });
      saveAnalysis(result.analysisId, result);
      res.json({ success: true, ...result });
      return;
    }

    const resolvedAgent1 = agent1Output || stored?.finalReport?.summary || resolvedStages[0]?.output;
    const resolvedAgent2 = agent2Output || stored?.finalReport?.damageAssessment || resolvedStages[1]?.output;

    if (!resolvedAgent1 || !resolvedAgent2) {
      throw new AppError(
        'Agent 1 and Agent 2 structured outputs are required to execute downstream agents.',
        400,
        'MISSING_AGENT_INPUTS'
      );
    }

    const result = await runGeospatialDownstreamPipeline({
      analysisId: analysisId || `ANL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      filename: filename || stored?.finalReport?.filename || stored?.filename || 'reprocessed-analysis',
      agent1Output: resolvedAgent1,
      agent2Output: resolvedAgent2,
      userCoordinates,
      exifCoordinates: exifCoordinates || null,
      existingStages: resolvedStages,
    });

    saveAnalysis(result.analysisId, result);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

export async function analyzeLocation(req, res, next) {
  try {
    const {
      analysisId,
      filename,
      latitude,
      longitude,
      agent1Output,
      agent2Output,
      existingStages,
    } = req.body || {};

    const coords = parseOptionalCoordinates(latitude, longitude);
    if (!coords) {
      throw new AppError('Valid latitude and longitude are required.', 400, 'MISSING_COORDINATES');
    }

    const stored = analysisId ? analysisStore.get(analysisId) : null;
    const resolvedAgent1 = agent1Output || stored?.finalReport?.summary;
    const resolvedAgent2 = agent2Output || stored?.finalReport?.damageAssessment;

    if (resolvedAgent1 && resolvedAgent2) {
      const result = await runGeospatialDownstreamPipeline({
        analysisId: analysisId || `ANL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        filename: filename || stored?.finalReport?.filename || 'georeferenced-analysis',
        agent1Output: resolvedAgent1,
        agent2Output: resolvedAgent2,
        userCoordinates: coords,
        exifCoordinates: null,
        existingStages: existingStages || stored?.stages || [],
      });
      saveAnalysis(result.analysisId, result);
      res.json({ success: true, mode: 'FULL_DOWNSTREAM_REANALYSIS', ...result });
      return;
    }

    const geospatialContext = await fetchNearbyGeospatialContext(coords.latitude, coords.longitude);
    res.json({
      success: true,
      mode: 'GEOSPATIAL_CONTEXT_ONLY',
      coordinates: coords,
      geospatialContext,
    });
  } catch (err) {
    next(err);
  }
}

export async function generateRecommendations(req, res, next) {
  try {
    const { agent1Output, agent2Output, agent3Output, agent4Output } = req.body || {};
    if (!agent1Output || !agent2Output || !agent3Output || !agent4Output) {
      throw new AppError(
        'Outputs from Agents 1 through 4 are required to generate emergency response recommendations.',
        400,
        'MISSING_UPSTREAM_OUTPUTS'
      );
    }

    const recommendations = await runEmergencyResponseAgent({
      agent1Output,
      agent2Output,
      agent3Output,
      agent4Output,
    });

    res.json({
      success: true,
      recommendations,
    });
  } catch (err) {
    next(err);
  }
}
