import { isValidCoordinatePair } from './validation.js';

function escapeCsvField(value) {
  if (value === null || value === undefined) return '';
  const str = typeof value === 'string' ? value : JSON.stringify(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvReport(records = []) {
  const headers = [
    'analysis_summary',
    'object_class',
    'bounding_box',
    'latitude',
    'longitude',
    'timestamp',
    'severity',
    'confidence',
    'analysis_source',
    'impact_category',
    'verification_status',
  ];

  const rows = [headers.join(',')];

  for (const record of records) {
    const hasCoords = isValidCoordinatePair(record.latitude, record.longitude);
    const lat = hasCoords ? record.latitude : '';
    const lng = hasCoords ? record.longitude : '';
    const bbox = Array.isArray(record.boundingBox) ? JSON.stringify(record.boundingBox) : '';

    const values = [
      record.analysisSummary || '',
      record.objectClass || '',
      bbox,
      lat,
      lng,
      record.timestamp || '',
      record.severity || 'unknown',
      record.confidence !== undefined && record.confidence !== null ? record.confidence : '',
      record.analysisSource || '',
      record.impactCategory || 'insufficient_data',
      record.verificationStatus || 'PENDING_HUMAN_REVIEW',
    ];

    rows.push(values.map(escapeCsvField).join(','));
  }

  return rows.join('\n');
}

export function buildGeoJsonReport(records = []) {
  const features = [];
  let excludedWithoutCoordinates = 0;

  for (const record of records) {
    if (!isValidCoordinatePair(record.latitude, record.longitude)) {
      excludedWithoutCoordinates += 1;
      continue;
    }

    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [Number(record.longitude), Number(record.latitude)],
      },
      properties: {
        analysis_summary: record.analysisSummary || '',
        object_class: record.objectClass || '',
        bounding_box: Array.isArray(record.boundingBox) ? record.boundingBox : null,
        latitude: Number(record.latitude),
        longitude: Number(record.longitude),
        timestamp: record.timestamp || null,
        severity: record.severity || 'unknown',
        confidence: record.confidence ?? null,
        analysis_source: record.analysisSource || 'UNKNOWN',
        coordinate_source: record.coordinateSource || 'UNKNOWN',
        impact_category: record.impactCategory || 'insufficient_data',
        verification_status: record.verificationStatus || 'PENDING_HUMAN_REVIEW',
        human_verification_required: true,
      },
    });
  }

  return {
    type: 'FeatureCollection',
    metadata: {
      generatedAt: new Date().toISOString(),
      totalInputRecords: records.length,
      exportedFeatures: features.length,
      excludedWithoutValidCoordinates: excludedWithoutCoordinates,
      positionalAccuracyDisclaimer:
        'Coordinates are exported only when valid geographic coordinates were supplied by the operator or extracted from image EXIF metadata. Image pixels do not yield real-world coordinates, and 10m positional accuracy is not claimed without ground-truth validation.',
    },
    features,
  };
}
