import React, { useEffect, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  ClipboardCheck,
  HelpCircle,
  Radar,
  RouteOff,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { formatTimestamp, getSeverityMeta } from '../utils/formatters';

const IMPACT_LABELS = {
  confirmed_affected: {
    label: 'CONFIRMED AFFECTED',
    badge: 'bg-rose-500/15 text-rose-300 border border-rose-500/40',
  },
  potentially_affected: {
    label: 'POTENTIALLY AFFECTED',
    badge: 'bg-amber-500/15 text-amber-300 border border-amber-500/40',
  },
  requires_further_assessment: {
    label: 'REQUIRES ASSESSMENT',
    badge: 'bg-blue-500/15 text-blue-300 border border-blue-500/40',
  },
  insufficient_data: {
    label: 'INSUFFICIENT DATA',
    badge: 'bg-slate-500/20 text-slate-300 border border-slate-500/40',
  },
};

export default function EmergencyResponsePage({
  dataset,
  currentAnalysis,
  isDemo,
  verificationDecisions,
  onSetVerification,
}) {
  const activeId = currentAnalysis?.analysisId || null;
  const savedDecision = activeId ? verificationDecisions[activeId] : null;
  const [noteInput, setNoteInput] = useState(savedDecision?.operatorNote || '');

  // Keep operator note synchronized when switching between analyses
  useEffect(() => {
    setNoteInput(savedDecision?.operatorNote || '');
  }, [activeId, savedDecision?.operatorNote]);

  if (!currentAnalysis?.finalReport) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-[#081329] p-10 text-center text-sm text-slate-400">
        No active analysis selected. Upload and analyse a disaster image or switch to Demo Data to inspect emergency planning recommendations.
      </div>
    );
  }

  const report = currentAnalysis.finalReport;
  const risk = report.riskPrioritisation || {};
  const response = report.emergencyResponse || {};
  const damage = report.damageAssessment || {};
  const impact = report.geospatial?.impactClassification || null;

  const decision = savedDecision || {
    status: response.verificationStatus || 'PENDING_HUMAN_REVIEW',
    operatorNote: '',
    updatedAt: null,
  };

  const verificationBadge = () => {
    if (decision.status === 'VERIFIED_BY_OPERATOR') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          VERIFIED BY HUMAN OPERATOR
        </span>
      );
    }
    if (decision.status === 'FLAGGED_REASSESSMENT') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300">
          <XCircle className="h-4 w-4" aria-hidden="true" />
          FLAGGED FOR RE-ASSESSMENT
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
        PENDING HUMAN REVIEW (UNVERIFIED AI)
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Decision Support Guardrail Banner */}
      <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-100">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-semibold text-amber-300">
            <AlertOctagon className="h-4 w-4" aria-hidden="true" />
            Human-in-the-Loop Decision Support Notice
          </p>
          {isDemo && (
            <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
              DEMO DATA
            </span>
          )}
        </div>
        <p className="mt-1 leading-relaxed">
          AI recommendations below are advisory only. DisasterAI never automatically dispatches emergency units and never certifies any road or route as safe without verified field/road authority confirmation.
        </p>
      </div>

      {/* Human Verification Control Panel */}
      <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Verification Gate · {currentAnalysis.analysisId}
            </p>
            <h2 className="mt-1 text-base font-semibold text-white">
              {currentAnalysis.filename}
            </h2>
          </div>
          {verificationBadge()}
        </div>

        <p className="mt-3 text-sm text-slate-200">{response.executiveSummary}</p>

        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-800 pt-4">
          <label htmlFor="operator-verification-note" className="sr-only">
            Operator verification note
          </label>
          <input
            id="operator-verification-note"
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Operator verification note (e.g. Confirmed via UAV feed & municipal GIS)..."
            className="min-w-[240px] flex-1 rounded-xl border border-slate-700 bg-[#050d1d] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onSetVerification(currentAnalysis.analysisId, 'VERIFIED_BY_OPERATOR', noteInput)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Verify Assessment
          </button>
          <button
            type="button"
            onClick={() => onSetVerification(currentAnalysis.analysisId, 'FLAGGED_REASSESSMENT', noteInput)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
          >
            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Flag for Re-assessment
          </button>
        </div>

        {decision.updatedAt && (
          <p aria-live="polite" className="mt-2 font-mono text-[11px] text-slate-400">
            Last operator update: {formatTimestamp(decision.updatedAt)}
            {decision.operatorNote ? ` — "${decision.operatorNote}"` : ''}
          </p>
        )}
      </div>

      {/* Potential Impact & Early Warning Classification */}
      {impact && (
        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Radar className="h-4 w-4 text-cyan-400" aria-hidden="true" />
              Potential Impact &amp; Early Warning Classification
            </h3>
            <span className="font-mono text-[11px] text-slate-400">
              Confirmed: {impact.counts?.confirmed_affected ?? 0} · Potential: {impact.counts?.potentially_affected ?? 0} · Assess: {impact.counts?.requires_further_assessment ?? 0} · Insufficient: {impact.counts?.insufficient_data ?? 0}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-slate-300">{impact.summary}</p>
          <p className="mt-1 text-[11px] text-amber-300/90">{impact.disclaimer}</p>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {(impact.zones || []).map((zone) => {
              const tag = IMPACT_LABELS[zone.category] || IMPACT_LABELS.insufficient_data;
              return (
                <div key={zone.zoneId} className="rounded-xl border border-slate-800 bg-[#050d1d] p-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white">{zone.name}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tag.badge}`}>
                      {tag.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-slate-300">{zone.evidence}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Uncertainty: {zone.uncertainty} · Source: <span className="font-mono">{zone.observationSource}</span>
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Prioritised Areas (Agent 4) */}
      <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
        <h3 className="mb-3 text-sm font-semibold text-white">
          Prioritised Affected Locations (AI Ranked · Unverified)
        </h3>
        <div className="space-y-3">
          {(risk.prioritisedAreas || []).map((area) => {
            const pMeta = getSeverityMeta(area.priorityLevel);
            return (
              <div
                key={area.areaId}
                className="rounded-xl border border-slate-800 bg-[#050d1d] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-cyan-500/15 px-2 py-0.5 font-mono font-bold text-cyan-300">
                      RANK #{area.priorityRank}
                    </span>
                    <span className="text-sm font-semibold text-white">{area.areaName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-300">Score: {area.priorityScore}/100</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${pMeta.badgeClass}`}>
                      {pMeta.label}
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-slate-300">{area.rationale}</p>

                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div>
                    <p className="font-semibold text-emerald-300">Supporting Evidence</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-slate-300">
                      {(area.supportingEvidence || []).map((ev, i) => (
                        <li key={i}>{ev}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-amber-300">Missing Information / Data Gaps</p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-200/90">
                      {(area.missingInformation || []).map((gap, i) => (
                        <li key={i}>{gap}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recommended Actions & Resource Categories (Agent 5) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <ClipboardCheck className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            AI Recommended Resource Categories &amp; Actions
          </h3>
          <div className="space-y-3">
            {(response.recommendedActions || []).map((act) => (
              <div
                key={act.actionId}
                className="rounded-xl border border-slate-800 bg-[#050d1d] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-white">{act.targetArea}</span>
                  <span className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-cyan-300">
                    {act.priority.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1.5 text-slate-200">{act.recommendation}</p>

                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {(act.resourceCategories || []).map((res, i) => (
                    <span
                      key={i}
                      className="rounded-lg border border-blue-500/30 bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-blue-200"
                    >
                      {res}
                    </span>
                  ))}
                </div>

                <p className="mt-2.5 text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-300">Evidence:</span> {act.supportingEvidence}
                </p>
                <p className="mt-1 text-[11px] text-amber-300/90">
                  <span className="font-semibold">Uncertainty:</span> {act.uncertainty}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Access Concerns & Verification Checklist */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <RouteOff className="h-4 w-4 text-rose-400" aria-hidden="true" />
              Potential Access Concerns
            </h3>
            {(response.accessConcerns || []).length > 0 ? (
              <div className="space-y-2.5">
                {response.accessConcerns.map((c, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-800 bg-[#050d1d] p-3 text-xs"
                  >
                    <p className="font-semibold text-rose-300">{c.affectedRouteOrZone}</p>
                    <p className="mt-1 text-slate-300">{c.concern}</p>
                    <p className="mt-1.5 font-mono text-[10px] text-amber-300">
                      {c.verificationStatus}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No route blockages flagged, though field verification remains mandatory.</p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <HelpCircle className="h-4 w-4 text-amber-400" aria-hidden="true" />
              Mandatory Human Verification Checklist
            </h3>
            <ul className="space-y-2 text-xs text-slate-300">
              {(response.humanVerificationChecklist || []).map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 rounded-lg border border-slate-800 bg-[#050d1d] px-3 py-2"
                >
                  <span className="mt-0.5 h-2 w-2 shrink-0 rounded-full bg-cyan-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-slate-400">
              Infrastructure items flagged: {damage.infrastructureAssessments?.length || 0} ·
              Dataset entries available: {dataset.length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
