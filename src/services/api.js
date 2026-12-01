const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function parseJsonSafe(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { message: text || `HTTP ${response.status}` };
  }
}

export async function fetchHealthStatus() {
  const response = await fetch(`${API_BASE}/health`);
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || 'Backend health check failed');
  }
  return data;
}

export async function fetchStoredAnalyses() {
  const response = await fetch(`${API_BASE}/analyses`);
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || 'Failed to load stored analyses');
  }
  return data;
}

export async function persistVerificationStatus(analysisId, { status, operatorNote }) {
  const response = await fetch(`${API_BASE}/analyses/${encodeURIComponent(analysisId)}/verification`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status, operatorNote }),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || 'Failed to save verification status.');
  }
  return data;
}

export async function analyzeImageStream({ file, latitude, longitude, contextNote, onEvent }) {
  const formData = new FormData();
  formData.append('image', file);
  if (latitude !== '' && latitude !== undefined && latitude !== null) {
    formData.append('latitude', String(latitude).trim());
  }
  if (longitude !== '' && longitude !== undefined && longitude !== null) {
    formData.append('longitude', String(longitude).trim());
  }
  if (contextNote) {
    formData.append('contextNote', contextNote);
  }

  const response = await fetch(`${API_BASE}/analyze/stream`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok || !response.body) {
    const errData = await parseJsonSafe(response);
    throw new Error(errData.message || `Analysis failed (HTTP ${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const evt = JSON.parse(trimmed);
      onEvent?.(evt);
      if (evt.type === 'error') {
        const err = new Error(evt.message || 'Agent pipeline failed.');
        err.code = evt.code;
        err.analysisId = evt.analysisId;
        err.partialStages = evt.partialStages;
        throw err;
      }
      if (evt.type === 'complete') {
        finalResult = evt;
      }
    }
  }

  if (buffer.trim()) {
    const evt = JSON.parse(buffer.trim());
    onEvent?.(evt);
    if (evt.type === 'error') {
      const err = new Error(evt.message || 'Agent pipeline failed.');
      err.code = evt.code;
      err.analysisId = evt.analysisId;
      err.partialStages = evt.partialStages;
      throw err;
    }
    if (evt.type === 'complete') {
      finalResult = evt;
    }
  }

  if (!finalResult) {
    throw new Error('Analysis stream ended unexpectedly without a final report.');
  }

  return finalResult;
}

export async function analyzeLocationUpdate(payload) {
  const response = await fetch(`${API_BASE}/location/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || 'Failed to update geospatial analysis.');
  }
  return data;
}

export async function rerunAgentsPipeline(payload) {
  const response = await fetch(`${API_BASE}/agents/run`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw new Error(data.message || 'Failed to re-run agent stages.');
  }
  return data;
}

export async function downloadCsvExport(records) {
  const response = await fetch(`${API_BASE}/export/csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ records }),
  });
  if (!response.ok) {
    const data = await parseJsonSafe(response);
    throw new Error(data.message || 'CSV export failed.');
  }
  return response.blob();
}

export async function downloadGeoJsonExport(records) {
  const response = await fetch(`${API_BASE}/export/geojson`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ records }),
  });
  if (!response.ok) {
    const data = await parseJsonSafe(response);
    throw new Error(data.message || 'GeoJSON export failed.');
  }
  return response.blob();
}
