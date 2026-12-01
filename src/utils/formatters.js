export function getSeverityMeta(severity) {
  const normalized = String(severity || 'unknown').toLowerCase();
  switch (normalized) {
    case 'critical':
    case 'high':
      return {
        label: normalized.toUpperCase(),
        badgeClass: 'bg-rose-500/15 text-rose-300 border border-rose-500/40',
        dotClass: 'bg-rose-500',
        hex: '#f43f5e',
      };
    case 'moderate':
    case 'medium':
      return {
        label: normalized.toUpperCase(),
        badgeClass: 'bg-amber-500/15 text-amber-300 border border-amber-500/40',
        dotClass: 'bg-amber-400',
        hex: '#f59e0b',
      };
    case 'low':
      return {
        label: 'LOW',
        badgeClass: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40',
        dotClass: 'bg-emerald-400',
        hex: '#10b981',
      };
    default:
      return {
        label: 'UNKNOWN',
        badgeClass: 'bg-slate-500/20 text-slate-300 border border-slate-500/40',
        dotClass: 'bg-slate-400',
        hex: '#94a3b8',
      };
  }
}

export function formatConfidence(conf) {
  if (conf === null || conf === undefined || Number.isNaN(Number(conf))) return 'N/A';
  const num = Number(conf);
  const pct = num <= 1 ? Math.round(num * 100) : Math.round(num);
  return `${pct}%`;
}

export function formatTimestamp(ts) {
  if (!ts) return 'N/A';
  try {
    return new Date(ts).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return String(ts);
  }
}

export function formatCoordinates(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return 'Not georeferenced';
  }
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function triggerFileDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
