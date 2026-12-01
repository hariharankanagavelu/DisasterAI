import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, Download, FileJson, FileSpreadsheet, Loader2 } from 'lucide-react';
import { downloadCsvExport, downloadGeoJsonExport } from '../services/api';
import { formatConfidence, formatCoordinates, formatTimestamp, triggerFileDownload } from '../utils/formatters';

export default function ReportExports({ dataset, isDemo }) {
  const [exporting, setExporting] = useState(null);
  const [exportError, setExportError] = useState(null);

  const allRecords = dataset.flatMap((item) => item.finalReport?.exportRecords || []);
  const georeferencedCount = allRecords.filter(
    (r) => typeof r.latitude === 'number' && typeof r.longitude === 'number'
  ).length;

  const handleExportCsv = async () => {
    setExportError(null);
    setExporting('csv');
    try {
      const blob = await downloadCsvExport(allRecords);
      triggerFileDownload(
        blob,
        `disasterai-${isDemo ? 'demo-' : ''}report-${new Date().toISOString().slice(0, 10)}.csv`
      );
    } catch (err) {
      setExportError(err.message);
    } finally {
      setExporting(null);
    }
  };

  const handleExportGeoJson = async () => {
    setExportError(null);
    if (georeferencedCount === 0) {
      setExportError(
        'No records contain valid geographic coordinates. Supply coordinates on the Disaster Map before exporting GeoJSON.'
      );
      return;
    }
    setExporting('geojson');
    try {
      const blob = await downloadGeoJsonExport(allRecords);
      triggerFileDownload(
        blob,
        `disasterai-${isDemo ? 'demo-' : ''}geospatial-${new Date().toISOString().slice(0, 10)}.geojson`
      );
    } catch (err) {
      setExportError(err.message);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-white">Structured Assessment Reports</h2>
              {isDemo && (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                  DEMO DATA
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-400">
              {allRecords.length} exportable detection record(s) · {georeferencedCount} with valid geographic coordinates.
              GeoJSON exports omit non-georeferenced detections and never invent coordinates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={allRecords.length === 0 || exporting !== null}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              {exporting === 'csv' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              )}
              Export CSV
            </button>

            <button
              type="button"
              onClick={handleExportGeoJson}
              disabled={allRecords.length === 0 || georeferencedCount === 0 || exporting !== null}
              title={
                georeferencedCount === 0
                  ? 'GeoJSON export requires at least one record with valid coordinates'
                  : 'Download GeoJSON FeatureCollection'
              }
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-xs font-semibold text-white hover:from-cyan-400 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              {exporting === 'geojson' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <FileJson className="h-4 w-4" aria-hidden="true" />
              )}
              Export GeoJSON
            </button>
          </div>
        </div>

        {allRecords.length > 0 && georeferencedCount === 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
            GeoJSON export is disabled because none of the active records have valid latitude/longitude coordinates. Use Disaster Map to georeference records first, or export CSV.
          </div>
        )}

        {exportError && (
          <div role="alert" className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            {exportError}
          </div>
        )}
      </div>

      {/* Preview Table */}
      <div className="rounded-2xl border border-slate-800 bg-[#081329] p-5">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Download className="h-4 w-4 text-cyan-400" aria-hidden="true" />
          Export Record Preview
        </h3>

        {allRecords.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
            No live analysis records available yet. Run an image analysis or switch to Demo Data to preview reports.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 pr-4 font-medium">Object Class</th>
                  <th className="pb-2.5 pr-4 font-medium">Bounding Box</th>
                  <th className="pb-2.5 pr-4 font-medium">Coordinates</th>
                  <th className="pb-2.5 pr-4 font-medium">Severity</th>
                  <th className="pb-2.5 pr-4 font-medium">Impact Tier</th>
                  <th className="pb-2.5 pr-4 font-medium">Verification</th>
                  <th className="pb-2.5 pr-4 font-medium">Confidence</th>
                  <th className="pb-2.5 pr-4 font-medium">Source</th>
                  <th className="pb-2.5 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {allRecords.map((rec, idx) => (
                  <tr key={idx} className="text-slate-200">
                    <td className="py-2.5 pr-4 font-medium text-white">{rec.objectClass}</td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-400">
                      {Array.isArray(rec.boundingBox) ? JSON.stringify(rec.boundingBox) : '—'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-cyan-300">
                      {formatCoordinates(rec.latitude, rec.longitude)}
                    </td>
                    <td className="py-2.5 pr-4 uppercase font-semibold">{rec.severity}</td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-amber-300">
                      {rec.impactCategory || 'insufficient_data'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-slate-300">
                      {rec.verificationStatus || 'PENDING_HUMAN_REVIEW'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{formatConfidence(rec.confidence)}</td>
                    <td className="py-2.5 pr-4 font-mono text-[11px]">{rec.analysisSource}</td>
                    <td className="py-2.5 font-mono text-[11px] text-slate-400">
                      {formatTimestamp(rec.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
