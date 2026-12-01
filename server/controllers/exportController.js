import { buildCsvReport, buildGeoJsonReport } from '../utils/exportFormatters.js';
import { AppError } from '../utils/validation.js';

export function exportCsv(req, res, next) {
  try {
    const { records } = req.body || {};
    if (!Array.isArray(records) || records.length === 0) {
      throw new AppError('Provide at least one analysis record to export CSV.', 400, 'EMPTY_EXPORT');
    }

    const csv = buildCsvReport(records);
    const filename = `disasterai-report-${new Date().toISOString().slice(0, 10)}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

export function exportGeoJson(req, res, next) {
  try {
    const { records } = req.body || {};
    if (!Array.isArray(records) || records.length === 0) {
      throw new AppError('Provide at least one analysis record to export GeoJSON.', 400, 'EMPTY_EXPORT');
    }

    const geojson = buildGeoJsonReport(records);
    const filename = `disasterai-geospatial-${new Date().toISOString().slice(0, 10)}.geojson`;

    res.setHeader('Content-Type', 'application/geo+json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.json(geojson);
  } catch (err) {
    next(err);
  }
}
