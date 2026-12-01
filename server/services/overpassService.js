import { haversineDistanceKm } from '../utils/geo.js';
import { isValidCoordinatePair } from '../utils/validation.js';

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const overpassCache = new Map();

function getCacheKey(lat, lng) {
  return `${lat.toFixed(3)},${lng.toFixed(3)}`;
}

function getCachedContext(key) {
  const entry = overpassCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > CACHE_TTL_MS) {
    overpassCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedContext(key, data) {
  if (overpassCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = overpassCache.keys().next().value;
    if (oldestKey) overpassCache.delete(oldestKey);
  }
  overpassCache.set(key, { cachedAt: Date.now(), data });
}

export async function fetchNearbyGeospatialContext(latitude, longitude) {
  if (!isValidCoordinatePair(latitude, longitude)) {
    return {
      status: 'UNAVAILABLE',
      source: 'None (no valid geographic coordinates supplied)',
      radiusMeters: 0,
      facilities: [],
      roads: [],
      waterways: [],
      bridges: [],
      note: 'No valid latitude/longitude was supplied or present in EXIF metadata.',
    };
  }

  const cacheKey = getCacheKey(latitude, longitude);
  const cached = getCachedContext(cacheKey);
  if (cached) {
    return { ...cached, cached: true };
  }

  const radiusMeters = 5000;
  const timeoutMs = Number(process.env.OVERPASS_TIMEOUT_MS) || 7000;

  const query = `
    [out:json][timeout:6];
    (
      node["amenity"~"^(hospital|clinic|fire_station|police|shelter)$"](around:${radiusMeters},${latitude},${longitude});
      way["amenity"~"^(hospital|clinic|fire_station|police|shelter)$"](around:${radiusMeters},${latitude},${longitude});
      way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"]["name"](around:2500,${latitude},${longitude});
      way["waterway"~"^(river|stream|canal)$"](around:2500,${latitude},${longitude});
      way["bridge"="yes"]["highway"](around:2500,${latitude},${longitude});
    );
    out center 45;
  `;

  let lastErrorMsg = 'Unknown Overpass error';

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'DisasterAI-Hackathon-Prototype/1.0',
        },
        body: `data=${encodeURIComponent(query)}`,
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const payload = await response.json();
      if (!payload || !Array.isArray(payload.elements)) {
        throw new Error('Malformed Overpass response payload');
      }

      const facilities = [];
      const roadMap = new Map();
      const waterwayMap = new Map();
      const bridges = [];

      for (const el of payload.elements) {
        const tags = el?.tags || {};
        const elLat = el?.lat ?? el?.center?.lat;
        const elLng = el?.lon ?? el?.center?.lon;

        if (tags.amenity) {
          if (!isValidCoordinatePair(elLat, elLng)) continue;
          facilities.push({
            id: `${el.type}-${el.id}`,
            name: String(tags.name || `Unnamed ${tags.amenity.replace('_', ' ')}`).slice(0, 120),
            type: String(tags.amenity),
            latitude: Number(elLat.toFixed(6)),
            longitude: Number(elLng.toFixed(6)),
            distanceKm: haversineDistanceKm(latitude, longitude, elLat, elLng),
          });
        } else if (tags.bridge === 'yes' && tags.highway && isValidCoordinatePair(elLat, elLng)) {
          bridges.push({
            id: `bridge-${el.id}`,
            name: String(tags.name || `Unnamed ${tags.highway} bridge`).slice(0, 120),
            highwayClass: String(tags.highway),
            latitude: Number(elLat.toFixed(6)),
            longitude: Number(elLng.toFixed(6)),
            distanceKm: haversineDistanceKm(latitude, longitude, elLat, elLng),
            passabilityStatus: 'UNVERIFIED_OSM_REFERENCE',
          });
        } else if (tags.waterway) {
          const wKey = tags.name || `${tags.waterway}-${el.id}`;
          if (!waterwayMap.has(wKey) && isValidCoordinatePair(elLat, elLng)) {
            waterwayMap.set(wKey, {
              id: `waterway-${el.id}`,
              name: String(tags.name || `Unnamed ${tags.waterway}`).slice(0, 120),
              waterwayType: String(tags.waterway),
              latitude: Number(elLat.toFixed(6)),
              longitude: Number(elLng.toFixed(6)),
              distanceKm: haversineDistanceKm(latitude, longitude, elLat, elLng),
            });
          }
        } else if (tags.highway && tags.name) {
          if (!roadMap.has(tags.name)) {
            roadMap.set(tags.name, {
              id: `road-${el.id}`,
              name: String(tags.name).slice(0, 120),
              highwayClass: String(tags.highway),
              latitude: isValidCoordinatePair(elLat, elLng) ? Number(elLat.toFixed(6)) : null,
              longitude: isValidCoordinatePair(elLat, elLng) ? Number(elLng.toFixed(6)) : null,
              distanceKm: isValidCoordinatePair(elLat, elLng)
                ? haversineDistanceKm(latitude, longitude, elLat, elLng)
                : null,
              passabilityStatus: 'UNVERIFIED_OSM_REFERENCE',
            });
          }
        }
      }

      facilities.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
      bridges.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));
      const roads = Array.from(roadMap.values())
        .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
        .slice(0, 12);
      const waterways = Array.from(waterwayMap.values())
        .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
        .slice(0, 8);

      const result = {
        status: 'AVAILABLE',
        source: `OpenStreetMap Overpass API (${new URL(endpoint).hostname})`,
        radiusMeters,
        facilities: facilities.slice(0, 15),
        roads,
        waterways,
        bridges: bridges.slice(0, 8),
        note:
          facilities.length === 0 && roads.length === 0 && waterways.length === 0
            ? 'Overpass query succeeded, but no mapped emergency facilities, waterways, or named major roads were returned within search radius.'
            : 'Retrieved real OpenStreetMap context. Road and bridge passability during a disaster remains UNVERIFIED without field/live confirmation.',
      };

      setCachedContext(cacheKey, result);
      return result;
    } catch (err) {
      lastErrorMsg = err.message || 'Overpass request error';
    }
  }

  return {
    status: 'UNAVAILABLE',
    source: 'OpenStreetMap Overpass API (all mirrors failed or timed out)',
    radiusMeters,
    facilities: [],
    roads: [],
    waterways: [],
    bridges: [],
    note: `Could not retrieve live OpenStreetMap Overpass data (${lastErrorMsg}). No synthetic facilities, waterways, or roads were generated.`,
  };
}
