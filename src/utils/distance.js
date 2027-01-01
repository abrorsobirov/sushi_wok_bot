const EARTH_KM = 6371;
const radians = (degrees) => (degrees * Math.PI) / 180;

/** Straight-line distance in km between two { lat, lon } points. */
export function distanceKm(a, b) {
  const h =
    Math.sin(radians(b.lat - a.lat) / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(radians(b.lon - a.lon) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

/** The point at the end of an order's location text, or null if the customer didn't share one. */
export function pointOf(location) {
  const found = location.match(/https:\/\/maps\.google\.com\/\?q=(-?[\d.]+),(-?[\d.]+)$/);
  return found && { lat: Number(found[1]), lon: Number(found[2]) };
}
