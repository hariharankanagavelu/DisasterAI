import React from 'react';
import {
  AlertTriangle,
  Building2,
  Car,
  CheckCircle2,
  Droplets,
  HelpCircle,
  RouteOff,
  Users,
} from 'lucide-react';
import { formatConfidence, getSeverityMeta } from '../utils/formatters';

export default function AnalysisResults({ analysis }) {
  if (!analysis?.finalReport) return null;

  const { finalReport, isDemo } = analysis;
  const summary = finalReport.summary || {};
  const damage = finalReport.damageAssessment || {};
  const severityMeta = getSeverityMeta(damage.overallDamageLevel || summary.observedSeverity);

  return (
    <div className="space-y-4">
      {/* Top Summary Banner */}
      <div className="rounded-2xl border border-slate-800/90 bg-[#081329] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Agent 1 &amp; 2 Structured Assessment
              </span>
              {isDemo ? (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  DEMO DATA
                </span>
              ) : (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  LIVE GEMINI AI
                </span>
              )}
            </div>
            <h3 className="mt-1 text-lg font-semibold capitalize text-white">
              Disaster Type: {String(summary.disasterType || 'indeterminate').replace(/_/g, ' ')}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${severityMeta.badgeClass}`}>
              Damage: {severityMeta.label}
            </span>
            <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 font-mono text-xs text-slate-200">
              Confidence: {formatConfidence(summary.confidence)}
            </span>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-slate-200">{summary.overallSummary}</p>

        {/* Uncertainty Callout */}
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
          <p className="flex items-center gap-1.5 font-semibold text-amber-300">
            <HelpCircle className="h-4 w-4" />
            Observed Uncertainty &amp; Limitations
          </p>
          <p className="mt-1 leading-relaxed">{summary.uncertainty || damage.uncertainty}</p>
        </div>
      </div>

      {/* Entity Category Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-semibold text-slate-200">
              <Building2 className="h-4 w-4 text-cyan-400" />
              Buildings
            </span>
            <span className="font-mono text-sm font-bold text-white">
              {summary.buildings?.observedCountEstimate ?? 0}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-300">{summary.buildings?.summary}</p>
          <p className="mt-2 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300">Evidence:</span> {summary.buildings?.evidence}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-semibold text-slate-200">
              <Car className="h-4 w-4 text-blue-400" />
              Vehicles
            </span>
            <span className="font-mono text-sm font-bold text-white">
              {summary.vehicles?.observedCountEstimate ?? 0}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-300">{summary.vehicles?.summary}</p>
          <p className="mt-2 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300">Evidence:</span> {summary.vehicles?.evidence}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="flex items-center gap-1.5 font-semibold text-slate-200">
              <Users className="h-4 w-4 text-emerald-400" />
              Distinguishable People
            </span>
            <span className="font-mono text-sm font-bold text-white">
              {summary.people?.distinguishableCountEstimate ?? 0}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-300">{summary.people?.summary}</p>
          <p className="mt-2 text-[11px] text-amber-300/90">
            <span className="font-semibold">Note:</span> {summary.people?.uncertaintyNote}
          </p>
        </div>
      </div>

      {/* Infrastructure Damage, Flooded Areas & Blocked Roads */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <AlertTriangle className="h-4 w-4 text-amber-400" />
            Visible Infrastructure Damage ({damage.infrastructureAssessments?.length || 0})
          </h4>
          {damage.infrastructureAssessments?.length ? (
            <div className="space-y-3">
              {damage.infrastructureAssessments.map((item, idx) => {
                const lvl = getSeverityMeta(item.damageLevel);
                return (
                  <div
                    key={`${item.assetName}-${idx}`}
                    className="rounded-xl border border-slate-800 bg-[#050d1d] p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{item.assetName}</span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${lvl.badgeClass}`}>
                        {lvl.label}
                      </span>
                    </div>
                    <p className="mt-1.5 text-slate-300">{item.evidence}</p>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Limitation: {item.limitations}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No specific infrastructure damage items flagged.</p>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <Droplets className="h-4 w-4 text-cyan-400" />
              Flooded / Affected Areas ({summary.floodedOrAffectedAreas?.length || 0})
            </h4>
            {summary.floodedOrAffectedAreas?.length ? (
              <div className="space-y-2.5">
                {summary.floodedOrAffectedAreas.map((area, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-800 bg-[#050d1d] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-cyan-300">{area.areaLabel}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatConfidence(area.confidence)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-300">{area.description}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Evidence: {area.evidence}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No flooded zones observed in this image.</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <RouteOff className="h-4 w-4 text-rose-400" />
              Blocked Roads Observed ({summary.blockedRoads?.length || 0})
            </h4>
            {summary.blockedRoads?.length ? (
              <div className="space-y-2.5">
                {summary.blockedRoads.map((road, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-800 bg-[#050d1d] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-rose-300">{road.roadSegmentLabel}</span>
                      <span className="font-mono text-[11px] text-slate-400">
                        {formatConfidence(road.confidence)}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-300">{road.obstructionReason}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Evidence: {road.evidence}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No blocked road segments visually confirmed.</p>
            )}
          </div>
        </div>
      </div>

      {/* Visible Objects Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <CheckCircle2 className="h-4 w-4 text-cyan-400" />
          Visible Objects &amp; Evidence ({summary.visibleObjects?.length || 0} classes)
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2.5 pr-4 font-medium">Object Class</th>
                <th className="pb-2.5 pr-4 font-medium">Category</th>
                <th className="pb-2.5 pr-4 font-medium">Est. Count</th>
                <th className="pb-2.5 pr-4 font-medium">Confidence</th>
                <th className="pb-2.5 font-medium">Supporting Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {(summary.visibleObjects || []).map((obj, idx) => (
                <tr key={idx} className="text-slate-200">
                  <td className="py-2.5 pr-4 font-medium text-white">{obj.objectClass}</td>
                  <td className="py-2.5 pr-4 font-mono text-[11px] text-cyan-300">{obj.category}</td>
                  <td className="py-2.5 pr-4 font-mono">{obj.countEstimate}</td>
                  <td className="py-2.5 pr-4 font-mono">{formatConfidence(obj.confidence)}</td>
                  <td className="py-2.5 text-slate-300">{obj.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
