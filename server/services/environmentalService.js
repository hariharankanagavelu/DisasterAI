
import { isValidCoordinatePair } from '../utils/validation.js';

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const envCache = new Map();

function getCacheKey(lat, lng) {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

function calculatePast24HourPrecipitation(hourlyData) {
  const hourlyPrecip = hourlyData?.precipitation;
  const hourlyTimes = hourlyData?.time;

  if (
    !Array.isArray(hourlyPrecip) ||
    !Array.isArray(hourlyTimes) ||
    hourlyPrecip.length !== hourlyTimes.length
  ) {
    return null;
  }

  const now = Date.now();
  const twentyFourHoursAgo = now - 24 * 60 * 60 * 1000;

  let totalPrecipitation = 0;
  let validReadings = 0;

  for (let i = 0; i < hourlyTimes.length; i++) {
    const timestamp = new Date(hourlyTimes[i]).getTime();
    const precipitation = hourlyPrecip[i];

    if (
      Number.isFinite(timestamp) &&
      timestamp >= twentyFourHoursAgo &&
      timestamp <= now &&
      typeof precipitation === 'number' &&
      Number.isFinite(precipitation) &&
      precipitation >= 0
    ) {
      totalPrecipitation += precipitation;
      validReadings++;
    }
  }

  if (validReadings === 0) {
    return null;
  }

  return Number(totalPrecipitation.toFixed(2));
}

export async function fetchEnvironmentalContext(latitude, longitude) {
  if (!isValidCoordinatePair(latitude, longitude)) {
    return {
      status: 'UNAVAILABLE',
      source: 'None (no valid geographic coordinates supplied)',
      elevationMeters: null,
      currentPrecipitationMm: null,
      past24hPrecipitationMm: null,
      weatherCode: null,
      summary:
        'Environmental and elevation context unavailable without valid coordinates.',
      note: 'No synthetic weather or forecast values were generated.',
    };
  }

  const key = getCacheKey(latitude, longitude);
  const cached = envCache.get(key);

  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return {
      ...cached.data,
      cached: true,
    };
  }

  const timeoutMs = Number(process.env.ENV_TIMEOUT_MS) || 5000;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}` +
    `&longitude=${longitude}` +
    '&current=precipitation,rain,weather_code' +
    '&hourly=precipitation' +
    '&past_days=1' +
    '&forecast_days=1' +
    '&timezone=UTC';

  const elevationUrl =
    `https://api.open-meteo.com/v1/elevation?latitude=${latitude}` +
    `&longitude=${longitude}`;

  try {
    const [weatherRes, elevRes] = await Promise.allSettled([
      fetch(weatherUrl, {
        signal: AbortSignal.timeout(timeoutMs),
      }),
      fetch(elevationUrl, {
        signal: AbortSignal.timeout(timeoutMs),
      }),
    ]);

    let elevationMeters = null;
    let currentPrecipitationMm = null;
    let past24hPrecipitationMm = null;
    let weatherCode = null;

    const sourcesUsed = [];

    // Process elevation data.
    if (elevRes.status === 'fulfilled' && elevRes.value.ok) {
      const elevJson = await elevRes.value.json();
      const elevation = elevJson?.elevation?.[0];

      if (
        typeof elevation === 'number' &&
        Number.isFinite(elevation)
      ) {
        elevationMeters = Number(elevation.toFixed(1));
        sourcesUsed.push('Open-Meteo Elevation API');
      }
    }

    // Process weather data.
    if (weatherRes.status === 'fulfilled' && weatherRes.value.ok) {
      const weatherJson = await weatherRes.value.json();

      const currentPrecipitation =
        weatherJson?.current?.precipitation;

      const currentWeatherCode =
        weatherJson?.current?.weather_code;

      if (
        typeof currentPrecipitation === 'number' &&
        Number.isFinite(currentPrecipitation)
      ) {
        currentPrecipitationMm = Number(
          currentPrecipitation.toFixed(2)
        );
      }

      if (
        typeof currentWeatherCode === 'number' &&
        Number.isFinite(currentWeatherCode)
      ) {
        weatherCode = currentWeatherCode;
      }

      // Calculate precipitation from actual timestamps.
      past24hPrecipitationMm =
        calculatePast24HourPrecipitation(
          weatherJson?.hourly
        );

      sourcesUsed.push('Open-Meteo Weather API');
    }

    // If neither API returned usable data, report unavailable.
    if (sourcesUsed.length === 0) {
      throw new Error(
        'Open-Meteo endpoints returned no usable data'
      );
    }

    const result = {
      status: 'AVAILABLE',
      source: sourcesUsed.join(' & '),

      elevationMeters,
      currentPrecipitationMm,
      past24hPrecipitationMm,
      weatherCode,

      summary:
        `Observed elevation: ${
          elevationMeters !== null
            ? `${elevationMeters} m`
            : 'N/A'
        }; past-24h precipitation: ${
          past24hPrecipitationMm !== null
            ? `${past24hPrecipitationMm} mm`
            : 'N/A'
        }; current precipitation: ${
          currentPrecipitationMm !== null
            ? `${currentPrecipitationMm} mm`
            : 'N/A'
        }.`,

      note:
        'Real environmental telemetry snapshot only; does not constitute a hydrological or meteorological forecast.',
    };

    // Maintain a limited in-memory cache.
    if (envCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = envCache.keys().next().value;

      if (oldest) {
        envCache.delete(oldest);
      }
    }

    envCache.set(key, {
      cachedAt: Date.now(),
      data: result,
    });

    return result;
  } catch (err) {
    return {
      status: 'UNAVAILABLE',
      source: 'Open-Meteo API (unreachable or timed out)',

      elevationMeters: null,
      currentPrecipitationMm: null,
      past24hPrecipitationMm: null,
      weatherCode: null,

      summary:
        `Environmental telemetry unavailable (${
          err.message || 'Unknown error'
        }).`,

      note:
        'No synthetic rainfall or elevation estimates were fabricated.',
    };
  }
}
