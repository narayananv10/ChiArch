// Convert Illinois East State Plane coordinates (NAD83, US survey feet;
// EPSG:3435, used by City of Chicago datasets' x_coord / y_coord) to WGS84
// latitude/longitude. Inverse transverse Mercator, Snyder (1987) formulas.

const FT = 1200 / 3937; // US survey foot in metres
const a = 6378137; // GRS80
const f = 1 / 298.257222101;
const e2 = f * (2 - f);
const ep2 = e2 / (1 - e2);
const k0 = 0.999975;
const lat0 = (36 + 40 / 60) * (Math.PI / 180);
const lon0 = -(88 + 20 / 60) * (Math.PI / 180);
const x0 = 300000; // metres
const y0 = 0;

const e4 = e2 * e2;
const e6 = e4 * e2;
const meridian = (phi) =>
  a *
  ((1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256) * phi -
    ((3 * e2) / 8 + (3 * e4) / 32 + (45 * e6) / 1024) * Math.sin(2 * phi) +
    ((15 * e4) / 256 + (45 * e6) / 1024) * Math.sin(4 * phi) -
    ((35 * e6) / 3072) * Math.sin(6 * phi));
const M0 = meridian(lat0);
const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));

/** @returns {{lat: number, lng: number}} */
export function statePlaneToLatLng(xFeet, yFeet) {
  const x = xFeet * FT - x0;
  const y = yFeet * FT - y0;

  const M = M0 + y / k0;
  const mu = M / (a * (1 - e2 / 4 - (3 * e4) / 64 - (5 * e6) / 256));
  const phi1 =
    mu +
    ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * e1 ** 3) / 96) * Math.sin(6 * mu) +
    ((1097 * e1 ** 4) / 512) * Math.sin(8 * mu);

  const sin = Math.sin(phi1);
  const cos = Math.cos(phi1);
  const tan = Math.tan(phi1);
  const C1 = ep2 * cos * cos;
  const T1 = tan * tan;
  const N1 = a / Math.sqrt(1 - e2 * sin * sin);
  const R1 = (a * (1 - e2)) / (1 - e2 * sin * sin) ** 1.5;
  const D = x / (N1 * k0);

  const lat =
    phi1 -
    ((N1 * tan) / R1) *
      (D ** 2 / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 ** 2 - 9 * ep2) * D ** 4) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 ** 2 - 252 * ep2 - 3 * C1 ** 2) * D ** 6) / 720);
  const lng =
    lon0 +
    (D -
      ((1 + 2 * T1 + C1) * D ** 3) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 ** 2 + 8 * ep2 + 24 * T1 ** 2) * D ** 5) / 120) /
      cos;

  return { lat: (lat * 180) / Math.PI, lng: (lng * 180) / Math.PI };
}
