const EARTH_RADIUS_METERS = 6_371_000;
const DEG_TO_RAD = Math.PI / 180;

/**
 * Validates that latitude is within [-90, 90] and longitude is within [-180, 180].
 */
export function isValidCoordinates(latitude: number, longitude: number): boolean {
  return (
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  );
}

/**
 * Calculates the approximate straight-line (great-circle) geographic distance
 * in metres between two WGS84 coordinate pairs using the Haversine formula.
 *
 * This represents straight-line geographic distance, not walking or driving distance.
 * No rounding is applied so callers and sorters retain full floating-point precision.
 *
 * @throws {RangeError} When either coordinate pair is invalid.
 */
export function calculateDistanceMeters(
  fromLatitude: number,
  fromLongitude: number,
  toLatitude: number,
  toLongitude: number,
): number {
  if (!isValidCoordinates(fromLatitude, fromLongitude)) {
    throw new RangeError("Invalid origin coordinates for distance calculation.");
  }
  if (!isValidCoordinates(toLatitude, toLongitude)) {
    throw new RangeError("Invalid target coordinates for distance calculation.");
  }

  if (fromLatitude === toLatitude && fromLongitude === toLongitude) {
    return 0;
  }

  const deltaLat = (toLatitude - fromLatitude) * DEG_TO_RAD;
  const deltaLon = (toLongitude - fromLongitude) * DEG_TO_RAD;
  const originLatRad = fromLatitude * DEG_TO_RAD;
  const targetLatRad = toLatitude * DEG_TO_RAD;

  const sinHalfLat = Math.sin(deltaLat / 2);
  const sinHalfLon = Math.sin(deltaLon / 2);

  const haversine =
    sinHalfLat * sinHalfLat +
    Math.cos(originLatRad) * Math.cos(targetLatRad) * sinHalfLon * sinHalfLon;

  const clampedHaversine = Math.min(1, Math.max(0, haversine));
  const centralAngle = 2 * Math.atan2(Math.sqrt(clampedHaversine), Math.sqrt(1 - clampedHaversine));

  return EARTH_RADIUS_METERS * centralAngle;
}
