import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Clock,
  ScanSearch,
  ShieldAlert,
} from 'lucide-react';
import StatCards from '../components/StatCards';
import { DamageSeverityChart, DisasterActivityChart } from '../components/Charts';
import AgentPipeline from '../components/AgentPipeline';
import { formatTimestamp, getSeverityMeta } from '../utils/formatters';

export default function OverviewPage({
  dataset,
  currentAnalysis,
  stages,
  isDemo,
  onNavigate,
  onSelectAnalysis,
  verificationDecisions,
}) {
  const alerts = dataset.flatMap((item) => {
    const areas = item.finalReport?.riskPrioritisation?.prioritisedAreas || [];
    return areas.map((area) => ({
      id: `${item.analysisId}-${area.areaId}`,
      analysisId: item.analysisId,
      areaName: area.areaName,
      priorityLevel: area.priorityLevel,
      rationale: area.rationale,
      timestamp: item.timestamp,
      isDemo: item.isDemo,
      verification: verificationDecisions[item.analysisId]?.status || 'PENDING_HUMAN_REVIEW',
    }));
  });

  return (
    <div className="space-y-5">
      {/* Mode Context Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 text-xs ${
          isDemo
            ? 'border-amber-500/35 bg-amber-500/10 text-amber-100'
            : 'border-cyan-500/35 bg-cyan-500/10 text-cyan-100'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <AlertTriangle
            className={`h-4 w-4 shrink-0 ${isDemo ? 'text-amber-400' : 'text-cyan-400'}`}
          />
          <div>
            <span className="font-semibold">
              {isDemo
                ? 'Sample Demonstration Mode Active (DEMO DATA)'
                : 'Live AI Operations Workspace'}
            </span>
            <p className="mt-0.5 text-[11px] opacity-85">
              {isDemo
                ? 'Displayed metrics and incidents are clearly labelled demonstration samples. Upload a real image to run the live Gemini 5-agent pipeline.'
                : dataset.length === 0
                ? 'No real disaster images analysed yet. Upload an image in Image Analysis to begin.'
                : 'Displaying live Gemini API assessments. All outputs remain decision-support until human-verified.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('analysis')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-semibold text-white hover:from-cyan-400 hover:to-blue-500"
        >
          <ScanSearch className="h-3.5 w-3.5" />
          Analyse Disaster Image
        </button>
      </div>

      {/* 5 Statistics Cards */}
      <StatCards dataset={dataset} stages={stages} isDemo={isDemo} />

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <DisasterActivityChart dataset={dataset} isDemo={isDemo} />
        <DamageSeverityChart dataset={dataset} isDemo={isDemo} />
      </div>

      {/* Recent Analysis History & Emergency Alerts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Recent Analysis History */}
        <div className="rounded-2xl border border-slate-800/90 bg-[#081329] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Clock className="h-4 w-4 text-cyan-400" />
              Recent Analysis History
            </h3>
            <span className="text-xs text-slate-400">{dataset.length} record(s)</span>
          </div>

          {dataset.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
              No live analyses recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {dataset.map((item) => {
                const sev = getSeverityMeta(
                  item.finalReport?.damageAssessment?.overallDamageLevel ||
                    item.finalReport?.summary?.observedSeverity
                );
                const selected = currentAnalysis?.analysisId === item.analysisId;
                return (
                  <button
                    key={item.analysisId}
                    type="button"
                    onClick={() => {
                      onSelectAnalysis(item.analysisId);
                      onNavigate('analysis');
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-cyan-500/50 bg-cyan-500/10'
                        : 'border-slate-800 bg-[#050d1d] hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-xs font-semibold text-white">
                          {item.filename}
                        </span>
                        {item.isDemo && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                            DEMO
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-[11px] text-slate-400">
                        {item.finalReport?.summary?.overallSummary}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-slate-500">
                        {formatTimestamp(item.timestamp)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${sev.badgeClass}`}>
                        {sev.label}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Emergency Alerts */}
        <div className="rounded-2xl border border-slate-800/90 bg-[#081329] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Bell className="h-4 w-4 text-rose-400" />
              AI Advisory Alerts (Verification Required)
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('response')}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300"
            >
              Open Response Centre
            </button>
          </div>

          {alerts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
              No active priority alerts in Live Workspace.
            </div>
          ) : (
            <div className="space-y-2.5">
              {alerts.map((al) => {
                const meta = getSeverityMeta(al.priorityLevel);
                return (
                  <div
                    key={al.id}
                    className="rounded-xl border border-slate-800 bg-[#050d1d] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-semibold text-white">
                        <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                        {al.areaName}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {al.isDemo && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                            DEMO
                          </span>
                        )}
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}>
                          {meta.label}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-slate-300">{al.rationale}</p>
                    <p className="mt-1.5 font-mono text-[10px] text-cyan-300">
                      Status: {al.verification}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Compact Agent Pipeline */}
      <AgentPipeline stages={stages} compact={true} />
    </div>
  );
}
