import React from 'react';
import { AlertOctagon, Bot, Boxes, Building2, MapPin } from 'lucide-react';

export default function StatCards({ dataset, stages, isDemo }) {
  const totalObjects = dataset.reduce((sum, item) => {
    const objs = item.finalReport?.summary?.visibleObjects || [];
    return sum + objs.reduce((s, o) => s + (o.countEstimate || 1), 0);
  }, 0);

  const affectedLocations = dataset.reduce((sum, item) => {
    const locs = item.finalReport?.geospatial?.affectedLocations || [];
    return sum + locs.length;
  }, 0);

  const highPriorityLocations = dataset.reduce((sum, item) => {
    const areas = item.finalReport?.riskPrioritisation?.prioritisedAreas || [];
    return (
      sum +
      areas.filter((a) => ['critical', 'high'].includes(String(a.priorityLevel).toLowerCase())).length
    );
  }, 0);

  const infraObservations = dataset.reduce((sum, item) => {
    const obs = item.finalReport?.summary?.visibleInfrastructureDamage || [];
    return sum + obs.length;
  }, 0);

  const agentsCompleted = (stages || []).filter((s) => s.status === 'completed').length;

  const cards = [
    {
      title: 'Total Detected Objects',
      value: totalObjects,
      subtitle: isDemo ? 'DEMO DATA observations' : 'Verified Gemini detections',
      icon: Boxes,
      accent: 'text-cyan-400 bg-cyan-500/15 border-cyan-500/30',
    },
    {
      title: 'Affected Locations',
      value: affectedLocations,
      subtitle: 'Georeferenced zones',
      icon: MapPin,
      accent: 'text-blue-400 bg-blue-500/15 border-blue-500/30',
    },
    {
      title: 'High-Priority Locations',
      value: highPriorityLocations,
      subtitle: 'Critical / High rank',
      icon: AlertOctagon,
      accent: 'text-rose-400 bg-rose-500/15 border-rose-500/30',
    },
    {
      title: 'Infrastructure Damage Obs.',
      value: infraObservations,
      subtitle: 'Structural & road flags',
      icon: Building2,
      accent: 'text-amber-400 bg-amber-500/15 border-amber-500/30',
    },
    {
      title: 'AI Agents Completed',
      value: `${agentsCompleted} / 5`,
      subtitle: 'Current active pipeline',
      icon: Bot,
      accent: 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="relative overflow-hidden rounded-2xl border border-slate-800/90 bg-[#081329] p-4 shadow-lg shadow-black/25 transition hover:border-cyan-500/40"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-400">{card.title}</p>
                <p className="mt-2 font-mono text-2xl font-bold text-white">{card.value}</p>
              </div>
              <div className={`rounded-xl border p-2.5 ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
              <span>{card.subtitle}</span>
              {isDemo && (
                <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                  DEMO
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
