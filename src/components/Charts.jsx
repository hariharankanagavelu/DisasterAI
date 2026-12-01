import React from 'react';
import { BarChart3, PieChart } from 'lucide-react';
import { DEMO_ACTIVITY_SERIES } from '../data/demoDataset';

export function DisasterActivityChart({ dataset, isDemo }) {
  const series = isDemo
    ? DEMO_ACTIVITY_SERIES
    : dataset.slice(0, 6).reverse().map((item, idx) => ({
        label: item.filename?.slice(0, 10) || `Run ${idx + 1}`,
        detections:
          item.finalReport?.summary?.visibleObjects?.reduce(
            (s, o) => s + (o.countEstimate || 1),
            0
          ) || 0,
        highRisk:
          item.finalReport?.damageAssessment?.overallDamageLevel === 'high' ? 1 : 0,
      }));

  const maxVal = Math.max(1, ...series.map((d) => d.detections));

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#081329] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <BarChart3 className="h-4 w-4 text-cyan-400" />
            Disaster Activity &amp; Detections
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {isDemo
              ? 'DEMO DATA: Simulated hourly UAV detection volume'
              : 'Detected objects across live analysis runs'}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
            isDemo
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
              : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
          }`}
        >
          {isDemo ? 'DEMO DATA' : 'LIVE DATA'}
        </span>
      </div>

      {series.length === 0 ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-800 text-xs text-slate-500">
          No live image analyses yet. Upload an image to populate real activity metrics.
        </div>
      ) : (
        <div className="flex h-44 items-end gap-3 pt-4">
          {series.map((point) => {
            const pct = Math.max(8, Math.round((point.detections / maxVal) * 100));
            return (
              <div key={point.label} className="group flex flex-1 flex-col items-center gap-2">
                <div className="relative flex h-32 w-full items-end justify-center rounded-lg bg-[#050d1d] p-1">
                  <div
                    style={{ height: `${pct}%` }}
                    className="w-full max-w-[36px] rounded-md bg-gradient-to-t from-blue-600 to-cyan-400 transition-all duration-300 group-hover:from-cyan-500 group-hover:to-cyan-300"
                    title={`${point.label}: ${point.detections} detections`}
                  />
                  <span className="absolute -top-5 font-mono text-[11px] font-semibold text-cyan-300">
                    {point.detections}
                  </span>
                </div>
                <span className="max-w-full truncate font-mono text-[10px] text-slate-400">
                  {point.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DamageSeverityChart({ dataset, isDemo }) {
  const counts = { high: 0, moderate: 0, low: 0, unknown: 0 };

  for (const item of dataset) {
    const level = String(
      item.finalReport?.damageAssessment?.overallDamageLevel ||
        item.finalReport?.summary?.observedSeverity ||
        'unknown'
    ).toLowerCase();
    if (counts[level] !== undefined) {
      counts[level] += 1;
    } else {
      counts.unknown += 1;
    }
  }

  const total = Math.max(1, dataset.length);
  const rows = [
    { key: 'high', label: 'High Severity', count: counts.high, bar: 'bg-rose-500', text: 'text-rose-300' },
    { key: 'moderate', label: 'Moderate Severity', count: counts.moderate, bar: 'bg-amber-400', text: 'text-amber-300' },
    { key: 'low', label: 'Low Severity', count: counts.low, bar: 'bg-emerald-400', text: 'text-emerald-300' },
    { key: 'unknown', label: 'Unknown / Occluded', count: counts.unknown, bar: 'bg-slate-400', text: 'text-slate-300' },
  ];

  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#081329] p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
            <PieChart className="h-4 w-4 text-cyan-400" />
            Damage Severity Distribution
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            {isDemo ? 'DEMO DATA: Sample severity breakdown' : 'Classification across live analyses'}
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400">{dataset.length} total</span>
      </div>

      {dataset.length === 0 ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-slate-800 text-xs text-slate-500">
          No severity classifications yet in Live Workspace.
        </div>
      ) : (
        <div className="space-y-3.5 pt-1">
          {rows.map((r) => {
            const pct = Math.round((r.count / total) * 100);
            return (
              <div key={r.key}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className={`font-medium ${r.text}`}>{r.label}</span>
                  <span className="font-mono text-slate-300">
                    {r.count} ({pct}%)
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#050d1d]">
                  <div
                    className={`h-full rounded-full ${r.bar} transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
