export class AppError extends Error {
  constructor(message, statusCode = 400, code = 'BAD_REQUEST', details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export function parseOptionalCoordinates(latInput, lngInput) {
  const hasLat = latInput !== undefined && latInput !== null && String(latInput).trim() !== '';
  const hasLng = lngInput !== undefined && lngInput !== null && String(lngInput).trim() !== '';

  if (!hasLat && !hasLng) {
    return null;
  }

  if (hasLat !== hasLng) {
    throw new AppError(
      'Both latitude and longitude must be provided together.',
      400,
      'INCOMPLETE_COORDINATES'
    );
  }

  const lat = Number(latInput);
  const lng = Number(lngInput);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new AppError(
      'Latitude and longitude must be valid finite numbers.',
      400,
      'INVALID_COORDINATES'
    );
  }

  if (lat < -90 || lat > 90) {
    throw new AppError(
      'Latitude must be between -90 and 90 degrees.',
      400,
      'LATITUDE_OUT_OF_RANGE'
    );
  }

  if (lng < -180 || lng > 180) {
    throw new AppError(
      'Longitude must be between -180 and 180 degrees.',
      400,
      'LONGITUDE_OUT_OF_RANGE'
    );
  }

  return {
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
  };
}

export function isValidCoordinatePair(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}
