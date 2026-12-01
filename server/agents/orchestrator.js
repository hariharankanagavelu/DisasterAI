
import { runImageIntelligenceAgent } from './agent1ImageIntelligence.js';
import { runDamageAssessmentAgent } from './agent2DamageAssessment.js';
import { runGeospatialIntelligenceAgent } from './agent3GeospatialIntelligence.js';
import { runRiskPrioritisationAgent } from './agent4RiskPrioritisation.js';
import { runEmergencyResponseAgent } from './agent5EmergencyResponse.js';

function createInitialStages() {
  return [
    {
      id: 'agent-1',
      order: 1,
      name: 'Image Intelligence Agent',
      status: 'pending',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      input: null,
      output: null,
      error: null,
    },
    {
      id: 'agent-2',
      order: 2,
      name: 'Damage Assessment Agent',
      status: 'pending',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      input: null,
      output: null,
      error: null,
    },
    {
      id: 'agent-3',
      order: 3,
      name: 'Geospatial Intelligence Agent',
      status: 'pending',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      input: null,
      output: null,
      error: null,
    },
    {
      id: 'agent-4',
      order: 4,
      name: 'Risk Prioritisation Agent',
      status: 'pending',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      input: null,
      output: null,
      error: null,
    },
    {
      id: 'agent-5',
      order: 5,
      name: 'Emergency Response Planning Agent',
      status: 'pending',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      input: null,
      output: null,
      error: null,
    },
  ];
}

function notifyStageUpdate(stages, stage, onUpdate) {
  onUpdate?.({
    type: 'stage',
    stage: { ...stage },
    stages: stages.map((item) => ({ ...item })),
  });
}

async function executeStage(
  stages,
  index,
  inputSummary,
  fn,
  onUpdate
) {
  const stage = stages[index];
  const startMs = Date.now();

  stage.status = 'running';
  stage.startedAt = new Date(startMs).toISOString();
  stage.completedAt = null;
  stage.durationMs = null;
  stage.input = inputSummary;
  stage.output = null;
  stage.error = null;

  notifyStageUpdate(stages, stage, onUpdate);

  try {
    const output = await fn();
    const endMs = Date.now();

    stage.status = 'completed';
    stage.completedAt = new Date(endMs).toISOString();
    stage.durationMs = endMs - startMs;
    stage.output = output;

    notifyStageUpdate(stages, stage, onUpdate);

    return output;
  } catch (err) {
    const endMs = Date.now();

    stage.status = 'failed';
    stage.completedAt = new Date(endMs).toISOString();
    stage.durationMs = endMs - startMs;
    stage.output = null;

    stage.error = {
      code: err.code || 'AGENT_EXECUTION_ERROR',
      message: err.message || 'Agent stage failed',
    };

    notifyStageUpdate(stages, stage, onUpdate);

    err.partialStages = stages.map((item) => ({
      ...item,
    }));

    err.failedStageId = stage.id;

    throw err;
  }
}

function canReuseStage(stages, index, forceFromIndex) {
  return (
    index < forceFromIndex &&
    stages[index]?.status === 'completed' &&
    stages[index]?.output != null
  );
}

export function buildFinalReport({
  analysisId,
  filename,
  timestamp,
  agent1Output,
  agent2Output,
  agent3Output,
  agent4Output,
  agent5Output,
  verificationStatus = 'PENDING_HUMAN_REVIEW',
}) {
  const exportRecords = [];

  const summary = agent1Output?.overallSummary || '';

  const lat =
    agent3Output?.coordinates?.latitude ?? null;

  const lng =
    agent3Output?.coordinates?.longitude ?? null;

  const coordSource =
    agent3Output?.coordinateSource || 'UNAVAILABLE';

  const severity =
    agent2Output?.overallDamageLevel ||
    agent1Output?.observedSeverity ||
    'unknown';

  const impactCategory =
    agent3Output?.impactClassification?.primaryStatus ||
    'insufficient_data';

  const objects = Array.isArray(agent1Output?.visibleObjects)
    ? agent1Output.visibleObjects
    : [];

  if (objects.length > 0) {
    for (const obj of objects) {
      exportRecords.push({
        analysisSummary: summary,
        objectClass: obj.objectClass,
        boundingBox: Array.isArray(obj.boundingBox)
          ? obj.boundingBox
          : null,
        latitude: lat,
        longitude: lng,
        timestamp,
        severity,
        confidence:
          obj.confidence ?? agent1Output?.confidence ?? null,
        analysisSource: 'LIVE_GEMINI_AI',
        coordinateSource: coordSource,
        impactCategory,
        verificationStatus,
      });
    }
  } else {
    exportRecords.push({
      analysisSummary: summary,
      objectClass:
        agent1Output?.disasterType || 'scene_observation',
      boundingBox: null,
      latitude: lat,
      longitude: lng,
      timestamp,
      severity,
      confidence: agent1Output?.confidence ?? null,
      analysisSource: 'LIVE_GEMINI_AI',
      coordinateSource: coordSource,
      impactCategory,
      verificationStatus,
    });
  }

  return {
    analysisId,
    analysisSource: 'LIVE_GEMINI_AI',
    filename,
    timestamp,

    humanVerificationRequired: true,
    verificationStatus,

    summary: agent1Output,
    damageAssessment: agent2Output,
    geospatial: agent3Output,
    riskPrioritisation: agent4Output,
    emergencyResponse: agent5Output,

    exportRecords,
  };
}

async function runRemainingStages({
  stages,
  analysisId,
  filename,
  agent1Output,
  userCoordinates,
  exifCoordinates,
  forceFromIndex = 1,
  onUpdate,
}) {
  const timestamp = new Date().toISOString();

  // Agent 2: Damage Assessment
  const agent2Output = canReuseStage(
    stages,
    1,
    forceFromIndex
  )
    ? stages[1].output
    : await executeStage(
        stages,
        1,
        {
          disasterType: agent1Output.disasterType,
          visibleObjectCount:
            agent1Output.visibleObjects?.length || 0,
          infrastructureDamageCount:
            agent1Output.visibleInfrastructureDamage?.length || 0,
        },
        () =>
          runDamageAssessmentAgent({
            agent1Output,
          }),
        onUpdate
      );

  // Agent 3: Geospatial Intelligence
  const agent3Output = canReuseStage(
    stages,
    2,
    forceFromIndex
  )
    ? stages[2].output
    : await executeStage(
        stages,
        2,
        {
          userCoordinates,
          exifCoordinates,
          overallDamageLevel:
            agent2Output.overallDamageLevel,
        },
        () =>
          runGeospatialIntelligenceAgent({
            agent1Output,
            agent2Output,
            userCoordinates,
            exifCoordinates,
          }),
        onUpdate
      );

  // Agent 4: Risk Prioritisation
  const agent4Output = canReuseStage(
    stages,
    3,
    forceFromIndex
  )
    ? stages[3].output
    : await executeStage(
        stages,
        3,
        {
          overallDamageLevel:
            agent2Output.overallDamageLevel,
          hasValidCoordinates:
            agent3Output.hasValidCoordinates,
          nearbyFacilitiesCount:
            agent3Output.nearbyFacilities?.length || 0,
        },
        () =>
          runRiskPrioritisationAgent({
            agent1Output,
            agent2Output,
            agent3Output,
          }),
        onUpdate
      );

  // Agent 5: Emergency Response
  const agent5Output = canReuseStage(
    stages,
    4,
    forceFromIndex
  )
    ? stages[4].output
    : await executeStage(
        stages,
        4,
        {
          overallRiskLevel:
            agent4Output.overallRiskLevel,
          prioritisedAreasCount:
            agent4Output.prioritisedAreas?.length || 0,
          hasValidCoordinates:
            agent3Output.hasValidCoordinates,
        },
        () =>
          runEmergencyResponseAgent({
            agent1Output,
            agent2Output,
            agent3Output,
            agent4Output,
          }),
        onUpdate
      );

  const finalReport = buildFinalReport({
    analysisId,
    filename,
    timestamp,
    agent1Output,
    agent2Output,
    agent3Output,
    agent4Output,
    agent5Output,
  });

  return {
    analysisId,
    timestamp,
    stages,
    finalReport,
  };
}

// Complete five-agent analysis pipeline.
export async function runFullAgentPipeline({
  analysisId,
  filename,
  imagePart,
  userCoordinates,
  exifCoordinates,
  contextNote,
  onUpdate,
}) {
  const stages = createInitialStages();

  const agent1Output = await executeStage(
    stages,
    0,
    {
      filename,
      mimeType: imagePart.mimeType,
      sizeBytes: imagePart.sizeBytes,
      contextNote: contextNote || null,
    },
    () =>
      runImageIntelligenceAgent({
        imagePart,
        filename,
        contextNote,
      }),
    onUpdate
  );

  return runRemainingStages({
    stages,
    analysisId,
    filename,
    agent1Output,
    userCoordinates,
    exifCoordinates,
    forceFromIndex: 1,
    onUpdate,
  });
}

// Rerun geospatial analysis and all dependent agents
// while reusing the completed image and damage assessments.
export async function runGeospatialDownstreamPipeline({
  analysisId,
  filename,
  agent1Output,
  agent2Output,
  userCoordinates,
  exifCoordinates,
  existingStages = [],
  onUpdate,
}) {
  const stages = createInitialStages();

  stages[0] = existingStages[0]
    ? {
        ...existingStages[0],
        status: 'completed',
        output: agent1Output,
        error: null,
      }
    : {
        ...stages[0],
        status: 'completed',
        output: agent1Output,
      };

  stages[1] = existingStages[1]
    ? {
        ...existingStages[1],
        status: 'completed',
        output: agent2Output,
        error: null,
      }
    : {
        ...stages[1],
        status: 'completed',
        output: agent2Output,
      };

  return runRemainingStages({
    stages,
    analysisId,
    filename,
    agent1Output,
    userCoordinates,
    exifCoordinates,
    forceFromIndex: 2,
    onUpdate,
  });
}

// Resume from the first incomplete stage.
// Previously completed stages before that point are reused.
export async function resumeAgentPipeline({
  analysisId,
  filename,
  existingStages = [],
  userCoordinates = null,
  exifCoordinates = null,
  onUpdate,
}) {
  const stages = createInitialStages();

  for (let i = 0; i < 5; i++) {
    if (existingStages[i]) {
      stages[i] = {
        ...existingStages[i],
      };
    }
  }

  const agent1Output = stages[0].output;

  if (
    stages[0].status !== 'completed' ||
    !agent1Output
  ) {
    throw new Error(
      'Agent 1 output is required to resume the pipeline without re-uploading the image.'
    );
  }

  let firstIncompleteIndex = 1;

  while (
    firstIncompleteIndex < 5 &&
    stages[firstIncompleteIndex].status === 'completed' &&
    stages[firstIncompleteIndex].output != null
  ) {
    firstIncompleteIndex++;
  }

  // If every stage has already completed, return the existing result.
  if (firstIncompleteIndex === 5) {
    const finalReport = buildFinalReport({
      analysisId,
      filename,
      timestamp: new Date().toISOString(),
      agent1Output: stages[0].output,
      agent2Output: stages[1].output,
      agent3Output: stages[2].output,
      agent4Output: stages[3].output,
      agent5Output: stages[4].output,
    });

    return {
      analysisId,
      timestamp: new Date().toISOString(),
      stages,
      finalReport,
    };
  }

  return runRemainingStages({
    stages,
    analysisId,
    filename,
    agent1Output,
    userCoordinates,
    exifCoordinates,
    forceFromIndex: firstIncompleteIndex,
    onUpdate,
  });
}
