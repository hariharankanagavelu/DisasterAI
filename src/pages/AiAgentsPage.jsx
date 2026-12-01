import React from 'react';
import { Bot, Loader2, RefreshCw } from 'lucide-react';
import AgentPipeline from '../components/AgentPipeline';

export default function AiAgentsPage({
  stages,
  currentAnalysis,
  isDemo,
  canResumeFailed,
  onResumeFailed,
  isProcessing,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-[#081329] p-5">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Bot className="h-5 w-5 text-cyan-400" aria-hidden="true" />
            Multi-Agent Execution Inspector
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Five sequential stages passing structured JSON outputs from visual perception to explainable emergency planning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {canResumeFailed && (
            <button
              type="button"
              onClick={onResumeFailed}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3.5 py-1.5 font-semibold text-white hover:bg-cyan-500 disabled:opacity-50"
            >
              {isProcessing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Resume Incomplete Stages
            </button>
          )}
          {currentAnalysis && (
            <span className="rounded-lg border border-slate-700 bg-[#050d1d] px-3 py-1.5 font-mono text-slate-300">
              Active Run: {currentAnalysis.analysisId}
            </span>
          )}
          {isDemo && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[10px] font-semibold text-amber-300">
              DEMO DATA
            </span>
          )}
        </div>
      </div>

      <AgentPipeline stages={stages} compact={false} />
    </div>
  );
}
