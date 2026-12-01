import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Menu,
  Radio,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

export default function TopNav({
  onOpenMobile,
  healthStatus,
  analysisStatus,
  dataMode,
  onToggleMode,
  currentAnalysis,
}) {
  const statusPill = () => {
    if (analysisStatus === 'processing') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-3 py-1 text-xs font-medium text-cyan-300">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Agents Processing
        </span>
      );
    }
    if (analysisStatus === 'error') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-medium text-rose-300">
          <AlertTriangle className="h-3.5 w-3.5" />
          Analysis Error
        </span>
      );
    }
    if (currentAnalysis) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {dataMode === 'demo' ? 'Demo Loaded' : 'Analysis Ready'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs font-medium text-slate-300">
        Awaiting Upload
      </span>
    );
  };

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-[#060e20]/95 px-4 py-3 backdrop-blur-md lg:px-6">
      {/* Left: Mobile Menu + Brand Tagline */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:text-white lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 lg:hidden">
            <Radio className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white sm:text-base">
              DisasterAI Command Centre
            </h1>
            <p className="hidden text-xs text-slate-400 sm:block">
              From Disaster Images to Intelligent Emergency Decisions
            </p>
          </div>
        </div>
      </div>

      {/* Right: System Status, Analysis Status, Mode Switcher, Profile */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Backend & Gemini Health */}
        <div
          className={`hidden items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium md:inline-flex ${
            healthStatus.online && healthStatus.geminiConfigured
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : healthStatus.online
              ? 'border-amber-500/35 bg-amber-500/10 text-amber-300'
              : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
          }`}
          title={
            healthStatus.online
              ? healthStatus.geminiConfigured
                ? `Backend online · Model: ${healthStatus.geminiModel}`
                : 'Backend online · GEMINI_API_KEY missing in server/.env'
              : 'Backend server unreachable'
          }
        >
          <span
            className={`h-2 w-2 rounded-full ${
              healthStatus.online && healthStatus.geminiConfigured
                ? 'bg-emerald-400 animate-pulse'
                : healthStatus.online
                ? 'bg-amber-400'
                : 'bg-rose-500'
            }`}
          />
          {healthStatus.online
            ? healthStatus.geminiConfigured
              ? 'System & Gemini Ready'
              : 'API Key Unconfigured'
            : 'Backend Offline'}
        </div>

        {/* Current Analysis Status */}
        <div aria-live="polite">{statusPill()}</div>

        {/* Demo vs Live Mode Toggle */}
        <div
          role="group"
          aria-label="Workspace data mode"
          className="inline-flex rounded-lg border border-slate-700/80 bg-[#09152b] p-0.5 text-xs"
        >
          <button
            type="button"
            aria-pressed={dataMode === 'demo'}
            onClick={() => onToggleMode('demo')}
            className={`rounded-md px-2.5 py-1 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              dataMode === 'demo'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Demo Data
          </button>
          <button
            type="button"
            aria-pressed={dataMode === 'live'}
            onClick={() => onToggleMode('live')}
            className={`rounded-md px-2.5 py-1 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              dataMode === 'live'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Live AI
          </button>
        </div>

        {/* User Profile */}
        <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-[#09152b] px-3 py-1.5 sm:flex">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600/25 text-cyan-300 border border-cyan-500/30">
            <UserCheck className="h-3.5 w-3.5" />
          </div>
          <div className="leading-tight">
            <p className="text-xs font-medium text-slate-100">Ops Coordinator</p>
            <p className="flex items-center gap-1 text-[10px] text-slate-400">
              <ShieldCheck className="h-2.5 w-2.5 text-cyan-400" />
              Human-in-Loop
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
