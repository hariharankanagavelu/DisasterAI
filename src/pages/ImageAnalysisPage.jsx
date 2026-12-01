import React from 'react';
import { Bot, FileSpreadsheet, MapPin, ShieldAlert } from 'lucide-react';
import ImageUploader from '../components/ImageUploader';
import AnalysisResults from '../components/AnalysisResults';
import AgentPipeline from '../components/AgentPipeline';

export default function ImageAnalysisPage({
  dataset,
  currentAnalysis,
  onSelectAnalysis,
  uploadDraft,
  onSelectDraftFile,
  onRemoveDraftFile,
  onUpdateDraftField,
  stages,
  analysisStatus,
  analysisError,
  canResumeFailed,
  onRunAnalysis,
  onResumeFailed,
  onNavigate,
  healthStatus,
}) {
  const handleAnalyze = async () => {
    try {
      await onRunAnalysis();
    } catch {
      // Error state is handled in workspace hook and displayed in ImageUploader
    }
  };

  const handleResume = async () => {
    try {
      await onResumeFailed();
    } catch {
      // Error state handled in workspace hook
    }
  };

  const visibleObjects =
    currentAnalysis && !currentAnalysis.isDemo
      ? currentAnalysis.finalReport?.summary?.visibleObjects || []
      : [];

  return (
    <div className="space-y-5">
      {!healthStatus.geminiConfigured && (
        <div
          role="status"
          className="rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
        >
          <span className="font-semibold text-amber-300">Gemini API Key Notice: </span>
          {healthStatus.online
            ? 'Backend is running, but GEMINI_API_KEY is not configured in server/.env. Live image analysis will return a configuration error until a valid key is set (no fake AI responses will be generated).'
            : 'Backend server appears offline. Start the server with npm run dev or npm run server.'}
        </div>
      )}

      <ImageUploader
        selectedFile={uploadDraft.file}
        previewUrl={uploadDraft.previewUrl}
        onSelectFile={onSelectDraftFile}
        onRemoveFile={onRemoveDraftFile}
        latitude={uploadDraft.latitude}
        longitude={uploadDraft.longitude}
        onChangeLat={(val) => onUpdateDraftField('latitude', val)}
        onChangeLng={(val) => onUpdateDraftField('longitude', val)}
        contextNote={uploadDraft.contextNote}
        onChangeContextNote={(val) => onUpdateDraftField('contextNote', val)}
        onAnalyze={handleAnalyze}
        onResumeFailed={handleResume}
        canResumeFailed={canResumeFailed}
        isProcessing={analysisStatus === 'processing'}
        error={analysisError}
        visibleObjects={visibleObjects}
      />

      {/* Live Agent Workflow Strip */}
      <AgentPipeline stages={stages} compact={true} />

      {/* Active Dataset Switcher when multiple analyses exist */}
      {dataset.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-[#081329] px-4 py-3 text-xs">
          <span className="font-semibold text-slate-400">Select Analysis:</span>
          {dataset.map((item) => (
            <button
              key={item.analysisId}
              type="button"
              onClick={() => onSelectAnalysis(item.analysisId)}
              className={`rounded-lg border px-3 py-1 font-medium transition ${
                currentAnalysis?.analysisId === item.analysisId
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-[#050d1d] text-slate-400 hover:text-white'
              }`}
            >
              {item.filename}
            </button>
          ))}
        </div>
      )}

      {/* Structured Analysis Output */}
      {currentAnalysis && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-[#081329] px-4 py-3">
            <span className="text-xs text-slate-300">
              Inspecting results for{' '}
              <span className="font-semibold text-white">{currentAnalysis.filename}</span>
              {currentAnalysis.exifCoordinatesDetected && (
                <span className="ml-2 rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300 border border-emerald-500/30">
                  EXIF GPS DETECTED
                </span>
              )}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('map')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#050d1d] px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-500/40"
              >
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                View on Map
              </button>
              <button
                type="button"
                onClick={() => onNavigate('agents')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#050d1d] px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-500/40"
              >
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                Inspect 5 Agents
              </button>
              <button
                type="button"
                onClick={() => onNavigate('response')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#050d1d] px-3 py-1.5 text-xs font-medium text-amber-300 hover:border-amber-500/40"
              >
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Response Plan
              </button>
              <button
                type="button"
                onClick={() => onNavigate('reports')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#050d1d] px-3 py-1.5 text-xs font-medium text-emerald-300 hover:border-emerald-500/40"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                Export CSV / GeoJSON
              </button>
            </div>
          </div>

          <AnalysisResults analysis={currentAnalysis} />
        </>
      )}
    </div>
  );
}
