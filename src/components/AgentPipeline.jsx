import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
} from 'lucide-react';

const STAGE_ROLES = {
  'agent-1': 'Analyses uploaded imagery, detects visible objects & extracts visual evidence.',
  'agent-2': 'Evaluates infrastructure damage severity (low/moderate/high/unknown) with evidence.',
  'agent-3': 'Processes supplied/EXIF lat/lng & queries OpenStreetMap hospitals and roads.',
  'agent-4': 'Combines damage + geospatial context to rank risk & flag missing information.',
  'agent-5': 'Generates explainable resource categories, access concerns & human review steps.',
};

export default function AgentPipeline({ stages = [], compact = false }) {
  const [expandedId, setExpandedId] = useState(null);

  const statusBadge = (status) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
            <CheckCircle2 className="h-3 w-3" />
            COMPLETED
          </span>
        );
      case 'running':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-cyan-300">
            <Loader2 className="h-3 w-3 animate-spin" />
            RUNNING
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-rose-300">
            <AlertTriangle className="h-3 w-3" />
            FAILED
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-blue-500/35 bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-blue-300">
            <Clock className="h-3 w-3" />
            QUEUED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-0.5 text-[10px] font-semibold text-slate-400">
            IDLE
          </span>
        );
    }
  };

  if (compact) {
    return (
      <div className="rounded-2xl border border-slate-800/90 bg-[#081329] p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <Bot className="h-4 w-4 text-cyan-400" />
            5-Stage Agentic Workflow Status
          </h3>
          <span className="font-mono text-xs text-slate-400">
            {stages.filter((s) => s.status === 'completed').length}/5 Completed
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-5">
          {stages.map((stage, i) => (
            <div
              key={stage.id}
              className="relative rounded-xl border border-slate-800 bg-[#050d1d] p-3"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[10px] font-bold text-cyan-400">
                  STAGE 0{stage.order || i + 1}
                </span>
                {statusBadge(stage.status)}
              </div>
              <p className="mt-2 text-xs font-semibold text-white">{stage.name}</p>
              <p className="mt-1 font-mono text-[10px] text-slate-400">
                {stage.durationMs ? `${stage.durationMs} ms` : 'Awaiting trigger'}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Flow Diagram Strip */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-[#081329] px-4 py-3 text-xs text-slate-300">
        <span className="font-semibold text-cyan-300">Pipeline:</span>
        <span>Image Upload</span>
        {stages.map((s) => (
          <React.Fragment key={s.id}>
            <ArrowRight className="h-3.5 w-3.5 text-slate-600" />
            <span
              className={`rounded-md px-2 py-0.5 font-medium ${
                s.status === 'completed'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : s.status === 'running'
                  ? 'bg-cyan-500/20 text-cyan-200 animate-pulse'
                  : s.status === 'failed'
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {s.order}. {s.name.replace(' Agent', '')}
            </span>
          </React.Fragment>
        ))}
        <ArrowRight className="h-3.5 w-3.5 text-slate-600" />
        <span className="font-semibold text-white">Final Report</span>
      </div>

      {/* Detailed Stage Cards */}
      {stages.map((stage) => {
        const expanded = expandedId === stage.id;
        return (
          <div
            key={stage.id}
            className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#081329] transition hover:border-slate-700"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 font-mono text-xs font-bold text-cyan-300">
                  A{stage.order}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-semibold text-white">{stage.name}</h4>
                    {statusBadge(stage.status)}
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{STAGE_ROLES[stage.id]}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {stage.durationMs !== null && stage.durationMs !== undefined && (
                  <span className="font-mono text-xs text-slate-400">{stage.durationMs} ms</span>
                )}
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setExpandedId(expanded ? null : stage.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#050d1d] px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-cyan-500/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                >
                  Inspect I/O
                  {expanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
                </button>
              </div>
            </div>

            {stage.error && (
              <div className="mx-4 mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                <span className="font-semibold text-rose-300">Error ({stage.error.code}): </span>
                {stage.error.message}
              </div>
            )}

            {expanded && (
              <div className="grid grid-cols-1 gap-3 border-t border-slate-800/80 bg-[#050d1d] p-4 lg:grid-cols-2">
                <div>
                  <p className="mb-1.5 font-mono text-[11px] font-semibold uppercase text-cyan-400">
                    Stage Input Payload
                  </p>
                  <pre className="max-h-64 overflow-auto rounded-xl border border-slate-800 bg-[#040914] p-3 font-mono text-[11px] text-slate-300">
                    {stage.input ? JSON.stringify(stage.input, null, 2) : 'No input captured yet.'}
                  </pre>
                </div>
                <div>
                  <p className="mb-1.5 font-mono text-[11px] font-semibold uppercase text-emerald-400">
                    Stage Structured Output
                  </p>
                  <pre className="max-h-64 overflow-auto rounded-xl border border-slate-800 bg-[#040914] p-3 font-mono text-[11px] text-slate-300">
                    {stage.output ? JSON.stringify(stage.output, null, 2) : 'No output produced yet.'}
                  </pre>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
