// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { AppError, isValidCoordinatePair, parseOptionalCoordinates } from '../../server/utils/validation.js';

describe('validation utilities', () => {
  it('AppError sets statusCode, code, and message', () => {
    const err = new AppError('Bad input', 400, 'BAD_INPUT');
    expect(err).toBeInstanceOf(Error);
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe('BAD_INPUT');
    expect(err.message).toBe('Bad input');
  });

  it('isValidCoordinatePair validates latitude and longitude bounds', () => {
    expect(isValidCoordinatePair(13.0827, 80.2707)).toBe(true);
    expect(isValidCoordinatePair(-90, 180)).toBe(true);
    expect(isValidCoordinatePair(91, 0)).toBe(false);
    expect(isValidCoordinatePair(0, -181)).toBe(false);
    expect(isValidCoordinatePair(NaN, 10)).toBe(false);
  });

  it('parseOptionalCoordinates returns null when both are omitted', () => {
    expect(parseOptionalCoordinates(undefined, undefined)).toBeNull();
    expect(parseOptionalCoordinates('', '')).toBeNull();
  });

  it('parseOptionalCoordinates parses valid numeric strings', () => {
    expect(parseOptionalCoordinates('13.0827', '80.2707')).toEqual({
      latitude: 13.0827,
      longitude: 80.2707,
    });
  });

  it('parseOptionalCoordinates throws AppError on invalid coordinates', () => {
    expect(() => parseOptionalCoordinates('999', '80')).toThrow(AppError);
  });
});
