import React from 'react';
import { CheckCircle2, KeyRound, Map, RefreshCw, Server, XCircle } from 'lucide-react';

export default function SettingsPage({
  healthStatus,
  onRefreshHealth,
  dataMode,
  onToggleMode,
  mapTheme,
  onChangeMapTheme,
}) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Backend & Gemini API Status */}
      <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Server className="h-5 w-5 text-cyan-400" />
            Backend &amp; Gemini API Configuration
          </h2>
          <button
            type="button"
            onClick={onRefreshHealth}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#050d1d] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Recheck
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#050d1d] p-3">
            <span className="text-slate-300">Express Backend Status</span>
            {healthStatus.online ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
                <XCircle className="h-4 w-4" />
                Unreachable
              </span>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#050d1d] p-3">
            <span className="text-slate-300">Gemini API Key (Backend .env)</span>
            {healthStatus.geminiConfigured ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Configured ({healthStatus.geminiModel})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                <KeyRound className="h-4 w-4" />
                Not Configured
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-800 bg-[#050d1d] p-3.5 text-xs text-slate-300">
          <p className="font-semibold text-cyan-300">Security Policy</p>
          <p className="mt-1 leading-relaxed text-slate-400">
            API credentials are stored exclusively in <code className="text-slate-200">server/.env</code> as{' '}
            <code className="text-slate-200">GEMINI_API_KEY</code> and are never exposed to the React frontend.
          </p>
        </div>
      </div>

      {/* Workspace & Map Preferences */}
      <div className="space-y-5">
        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
          <h3 className="text-base font-semibold text-white">Workspace Data Mode</h3>
          <p className="mt-1 text-xs text-slate-400">
            Sample Demonstration Mode lets judges explore the UI safely without mixing sample records with real Gemini outputs.
          </p>
          <div className="mt-4 flex gap-3">
            <button
              type="button"
              onClick={() => onToggleMode('demo')}
              className={`flex-1 rounded-xl border p-3 text-left text-xs transition ${
                dataMode === 'demo'
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                  : 'border-slate-800 bg-[#050d1d] text-slate-400 hover:text-slate-200'
              }`}
            >
              <p className="font-semibold">Demo Data Mode</p>
              <p className="mt-1 text-[11px] opacity-80">Labelled sample disaster scenarios</p>
            </button>
            <button
              type="button"
              onClick={() => onToggleMode('live')}
              className={`flex-1 rounded-xl border p-3 text-left text-xs transition ${
                dataMode === 'live'
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#050d1d] text-slate-400 hover:text-slate-200'
              }`}
            >
              <p className="font-semibold">Live AI Workspace</p>
              <p className="mt-1 text-[11px] opacity-80">Real Gemini API &amp; Overpass runs</p>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <Map className="h-4 w-4 text-cyan-400" />
            Map Tile Theme
          </h3>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={() => onChangeMapTheme('dark')}
              className={`flex-1 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                mapTheme === 'dark'
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#050d1d] text-slate-400'
              }`}
            >
              Dark Command Navy
            </button>
            <button
              type="button"
              onClick={() => onChangeMapTheme('osm')}
              className={`flex-1 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                mapTheme === 'osm'
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-[#050d1d] text-slate-400'
              }`}
            >
              Standard OpenStreetMap
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
