import React from 'react';
import {
  Activity,
  Bot,
  FileSpreadsheet,
  LayoutDashboard,
  MapPin,
  Radio,
  ScanSearch,
  Settings,
  ShieldAlert,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analysis', label: 'Image Analysis', icon: ScanSearch },
  { id: 'map', label: 'Disaster Map', icon: MapPin },
  { id: 'agents', label: 'AI Agents', icon: Bot },
  { id: 'response', label: 'Emergency Response', icon: ShieldAlert },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activePage,
  onSelectPage,
  dataMode,
  isOpenMobile,
  onCloseMobile,
  liveCount,
}) {
  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800/90 bg-[#060e20] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20">
              <Radio className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-white">DisasterAI</span>
                <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300 border border-cyan-500/30">
                  CMD
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Emergency Intelligence</p>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Workspace Mode Indicator */}
        <div className="px-4 pt-4">
          <div
            className={`rounded-xl border px-3 py-2.5 text-xs ${
              dataMode === 'demo'
                ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200'
            }`}
          >
            <div className="flex items-center justify-between font-semibold">
              <span className="flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5" />
                {dataMode === 'demo' ? 'DEMO DATA MODE' : 'LIVE AI WORKSPACE'}
              </span>
              <span className="font-mono text-[10px] opacity-80">
                {dataMode === 'demo' ? 'SAMPLE' : `${liveCount} RUNS`}
              </span>
            </div>
            <p className="mt-1 text-[11px] opacity-80">
              {dataMode === 'demo'
                ? 'Showing labelled sample data. Never mixed with live AI.'
                : 'Showing real Gemini API & geospatial records.'}
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary navigation" className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  onSelectPage(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/15 text-cyan-300 border border-cyan-500/35 shadow-sm shadow-cyan-950/50'
                    : 'text-slate-400 border border-transparent hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className={`h-4 w-4 transition-colors ${
                    active ? 'text-cyan-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Human Verification Notice */}
        <div className="border-t border-slate-800/80 p-4">
          <div className="rounded-xl border border-slate-800 bg-[#081329] p-3 text-[11px] text-slate-400">
            <p className="font-semibold text-slate-200">Decision-Support Protocol</p>
            <p className="mt-1 leading-relaxed">
              All AI assessments &amp; routes require human emergency operator verification before field action.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
