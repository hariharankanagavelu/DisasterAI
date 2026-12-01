import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  analyzeImageStream,
  analyzeLocationUpdate,
  fetchHealthStatus,
  fetchStoredAnalyses,
  persistVerificationStatus,
  rerunAgentsPipeline,
} from '../services/api';
import { DEMO_ANALYSES } from '../data/demoDataset';

const INITIAL_STAGES = [
  { id: 'agent-1', order: 1, name: 'Image Intelligence Agent', status: 'idle', durationMs: null, input: null, output: null, error: null },
  { id: 'agent-2', order: 2, name: 'Damage Assessment Agent', status: 'idle', durationMs: null, input: null, output: null, error: null },
  { id: 'agent-3', order: 3, name: 'Geospatial Intelligence Agent', status: 'idle', durationMs: null, input: null, output: null, error: null },
  { id: 'agent-4', order: 4, name: 'Risk Prioritisation Agent', status: 'idle', durationMs: null, input: null, output: null, error: null },
  { id: 'agent-5', order: 5, name: 'Emergency Response Planning Agent', status: 'idle', durationMs: null, input: null, output: null, error: null },
];

export function useDisasterWorkspace() {
  const [activePage, setActivePage] = useState('overview');
  const [dataMode, setDataMode] = useState('demo'); // 'demo' | 'live'
  const [mapTheme, setMapTheme] = useState('dark'); // 'dark' | 'osm'

  const [healthStatus, setHealthStatus] = useState({
    loading: true,
    online: false,
    geminiConfigured: false,
    geminiModel: 'gemini-2.5-flash',
    error: null,
  });

  // Persistent upload draft across tab navigation
  const [uploadDraft, setUploadDraft] = useState({
    file: null,
    previewUrl: null,
    latitude: '',
    longitude: '',
    contextNote: '',
  });

  // Live analyses only — never mixed with DEMO_ANALYSES
  const [liveAnalyses, setLiveAnalyses] = useState([]);
  const [activeLiveId, setActiveLiveId] = useState(null);
  const [activeDemoId, setActiveDemoId] = useState(DEMO_ANALYSES[0].analysisId);

  const [analysisStatus, setAnalysisStatus] = useState('idle'); // idle | processing | completed | error
  const [analysisError, setAnalysisError] = useState(null);
  const [streamingStages, setStreamingStages] = useState(INITIAL_STAGES);
  const [failedRunContext, setFailedRunContext] = useState(null);

  // Human verification decisions keyed by analysisId
  const [verificationDecisions, setVerificationDecisions] = useState({});

  const refreshHealth = useCallback(async () => {
    try {
      const data = await fetchHealthStatus();
      setHealthStatus({
        loading: false,
        online: true,
        geminiConfigured: Boolean(data.geminiConfigured),
        geminiModel: data.geminiModel || 'gemini-2.5-flash',
        error: null,
      });
    } catch (err) {
      setHealthStatus({
        loading: false,
        online: false,
        geminiConfigured: false,
        geminiModel: 'unknown',
        error: err.message,
      });
    }
  }, []);

  // Load persisted backend analyses once on mount
  useEffect(() => {
    refreshHealth();
    fetchStoredAnalyses()
      .then((res) => {
        if (Array.isArray(res?.analyses) && res.analyses.length > 0) {
          const restored = res.analyses.map((item) => ({
            analysisId: item.analysisId,
            isDemo: false,
            analysisSource: 'LIVE_GEMINI_AI',
            timestamp: item.timestamp,
            filename: item.finalReport?.filename || item.filename || 'restored-analysis',
            previewUrl: null,
            stages: item.stages || INITIAL_STAGES,
            finalReport: item.finalReport,
          }));
          setLiveAnalyses(restored);
          setActiveLiveId((prev) => prev || restored[0].analysisId);
          const restoredDecisions = {};
          for (const r of restored) {
            if (r.finalReport?.verificationStatus) {
              restoredDecisions[r.analysisId] = {
                status: r.finalReport.verificationStatus,
                operatorNote: r.finalReport.verificationNote || '',
                updatedAt: r.finalReport.verificationUpdatedAt || null,
              };
            }
          }
          setVerificationDecisions((prev) => ({ ...restoredDecisions, ...prev }));
        }
      })
      .catch(() => {
        // Ignore if backend is offline on initial boot; health check reports offline status.
      });

    const timer = setInterval(refreshHealth, 30000);
    return () => clearInterval(timer);
  }, [refreshHealth]);

  const selectDraftFile = useCallback(
    (file) => {
      setUploadDraft((prev) => {
        const isUsedInSaved = prev.previewUrl && liveAnalyses.some((a) => a.previewUrl === prev.previewUrl);
        if (prev.previewUrl && !isUsedInSaved) {
          URL.revokeObjectURL(prev.previewUrl);
        }
        return {
          ...prev,
          file,
          previewUrl: file ? URL.createObjectURL(file) : null,
        };
      });
    },
    [liveAnalyses]
  );

  const removeDraftFile = useCallback(() => {
    selectDraftFile(null);
  }, [selectDraftFile]);

  const updateDraftField = useCallback((field, value) => {
    setUploadDraft((prev) => ({ ...prev, [field]: value }));
  }, []);

  const activeDataset = useMemo(
    () => (dataMode === 'demo' ? DEMO_ANALYSES : liveAnalyses),
    [dataMode, liveAnalyses]
  );

  const currentAnalysis = useMemo(() => {
    if (dataMode === 'demo') {
      return DEMO_ANALYSES.find((a) => a.analysisId === activeDemoId) || DEMO_ANALYSES[0];
    }
    return liveAnalyses.find((a) => a.analysisId === activeLiveId) || liveAnalyses[0] || null;
  }, [dataMode, activeDemoId, liveAnalyses, activeLiveId]);

  const runLiveImageAnalysis = useCallback(async () => {
    const { file, previewUrl, latitude, longitude, contextNote } = uploadDraft;
    if (!file) return null;

    setDataMode('live');
    setAnalysisStatus('processing');
    setAnalysisError(null);
    setFailedRunContext(null);
    setStreamingStages(
      INITIAL_STAGES.map((s) => ({ ...s, status: 'pending', error: null, output: null, input: null }))
    );

    try {
      const result = await analyzeImageStream({
        file,
        latitude,
        longitude,
        contextNote,
        onEvent: (evt) => {
          if (evt.type === 'stage' && Array.isArray(evt.stages)) {
            setStreamingStages(evt.stages);
          }
        },
      });

      const record = {
        analysisId: result.analysisId,
        isDemo: false,
        analysisSource: 'LIVE_GEMINI_AI',
        timestamp: result.timestamp,
        filename: file.name,
        previewUrl,
        exifCoordinatesDetected: result.exifCoordinatesDetected || null,
        stages: result.stages,
        finalReport: result.finalReport,
      };

      setLiveAnalyses((prev) => [record, ...prev]);
      setActiveLiveId(record.analysisId);
      setStreamingStages(result.stages);
      setAnalysisStatus('completed');
      return record;
    } catch (err) {
      setAnalysisStatus('error');
      setAnalysisError(err.message || 'Image analysis failed.');
      if (Array.isArray(err.partialStages)) {
        setStreamingStages(err.partialStages);
        setFailedRunContext({
          analysisId: err.analysisId,
          filename: file.name,
          previewUrl,
          latitude,
          longitude,
          stages: err.partialStages,
        });
      }
      throw err;
    }
  }, [uploadDraft]);

  const retryFailedStages = useCallback(async () => {
    if (!failedRunContext?.stages?.[0]?.output) {
      return runLiveImageAnalysis();
    }

    setDataMode('live');
    setAnalysisStatus('processing');
    setAnalysisError(null);

    try {
      const result = await rerunAgentsPipeline({
        mode: 'resume',
        analysisId: failedRunContext.analysisId,
        filename: failedRunContext.filename,
        existingStages: failedRunContext.stages,
        latitude: failedRunContext.latitude,
        longitude: failedRunContext.longitude,
      });

      const record = {
        analysisId: result.analysisId,
        isDemo: false,
        analysisSource: 'LIVE_GEMINI_AI',
        timestamp: result.timestamp,
        filename: failedRunContext.filename,
        previewUrl: failedRunContext.previewUrl,
        stages: result.stages,
        finalReport: result.finalReport,
      };

      setLiveAnalyses((prev) => [record, ...prev.filter((a) => a.analysisId !== record.analysisId)]);
      setActiveLiveId(record.analysisId);
      setStreamingStages(result.stages);
      setFailedRunContext(null);
      setAnalysisStatus('completed');
      return record;
    } catch (err) {
      setAnalysisStatus('error');
      setAnalysisError(err.message || 'Stage recovery failed.');
      throw err;
    }
  }, [failedRunContext, runLiveImageAnalysis]);

  const updateAnalysisCoordinates = useCallback(
    async ({ analysisId, latitude, longitude }) => {
      const target = liveAnalyses.find((a) => a.analysisId === analysisId);
      if (!target) {
        throw new Error('Only live analyses can be georeferenced with backend re-analysis.');
      }

      setAnalysisStatus('processing');
      setAnalysisError(null);

      try {
        const result = await analyzeLocationUpdate({
          analysisId: target.analysisId,
          filename: target.filename,
          latitude,
          longitude,
          agent1Output: target.finalReport.summary,
          agent2Output: target.finalReport.damageAssessment,
          existingStages: target.stages,
        });

        setLiveAnalyses((prev) =>
          prev.map((item) =>
            item.analysisId === analysisId
              ? {
                  ...item,
                  stages: result.stages,
                  finalReport: result.finalReport,
                }
              : item
          )
        );
        setStreamingStages(result.stages);
        setAnalysisStatus('completed');
        return result;
      } catch (err) {
        setAnalysisStatus('error');
        setAnalysisError(err.message || 'Failed to update coordinates.');
        throw err;
      }
    },
    [liveAnalyses]
  );

  const setVerificationStatus = useCallback(async (analysisId, status, operatorNote = '') => {
    const optimistic = {
      status,
      operatorNote,
      updatedAt: new Date().toISOString(),
    };
    setVerificationDecisions((prev) => ({ ...prev, [analysisId]: optimistic }));

    setLiveAnalyses((prev) =>
      prev.map((item) => {
        if (item.analysisId !== analysisId || !item.finalReport) return item;
        return {
          ...item,
          finalReport: {
            ...item.finalReport,
            verificationStatus: status,
            exportRecords: (item.finalReport.exportRecords || []).map((r) => ({
              ...r,
              verificationStatus: status,
            })),
          },
        };
      })
    );

    if (!String(analysisId).startsWith('DEMO-')) {
      try {
        await persistVerificationStatus(analysisId, { status, operatorNote });
      } catch {
        // Keep optimistic client state if backend momentarily unavailable
      }
    }
  }, []);

  const displayedStages = useMemo(() => {
    if (dataMode === 'live' && analysisStatus === 'processing') {
      return streamingStages;
    }
    if (dataMode === 'live' && analysisStatus === 'error' && streamingStages.some((s) => s.status !== 'idle')) {
      return streamingStages;
    }
    return currentAnalysis?.stages || INITIAL_STAGES;
  }, [dataMode, analysisStatus, streamingStages, currentAnalysis]);

  return {
    activePage,
    setActivePage,
    dataMode,
    setDataMode,
    mapTheme,
    setMapTheme,
    healthStatus,
    refreshHealth,
    uploadDraft,
    selectDraftFile,
    removeDraftFile,
    updateDraftField,
    activeDataset,
    liveAnalyses,
    liveCount: liveAnalyses.length,
    currentAnalysis,
    setActiveLiveId,
    setActiveDemoId,
    analysisStatus,
    analysisError,
    displayedStages,
    canResumeFailedStages: Boolean(failedRunContext?.stages?.[0]?.output),
    runLiveImageAnalysis,
    retryFailedStages,
    updateAnalysisCoordinates,
    verificationDecisions,
    setVerificationStatus,
  };
}
