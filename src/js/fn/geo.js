// Газарзүйн тооцооллын туслах функцууд. Цэгийг [lat, lng] массиваар илэрхийлнэ.

const EARTH_RADIUS = 6371000; // метр
const toRad = (deg) => (deg * Math.PI) / 180;

// Хоёр цэгийн хоорондох зай (метр) — haversine томьёо
export function distance(a, b) {
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS * Math.asin(Math.sqrt(h));
}

// Замын эхнээс цэг бүр хүртэлх хуримтлагдсан зай: [0, d1, d1+d2, ...]
export function buildCumulative(path) {
  const cum = [0];
  for (let i = 1; i < path.length; i++) {
    cum.push(cum[i - 1] + distance(path[i - 1], path[i]));
  }
  return cum;
}

// Замын эхнээс d метр яваад хүрэх цэг
export function pointAt(path, cum, d) {
  const total = cum[cum.length - 1];
  if (d <= 0) return path[0];
  if (d >= total) return path[path.length - 1];

  // хоёртын хайлтаар d орших хэрчмийг олно
  let lo = 0;
  let hi = cum.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (cum[mid] <= d) lo = mid;
    else hi = mid;
  }
  const segment = cum[hi] - cum[lo];
  const k = segment > 0 ? (d - cum[lo]) / segment : 0;
  return [path[lo][0] + (path[hi][0] - path[lo][0]) * k, path[lo][1] + (path[hi][1] - path[lo][1]) * k];
}

/* p цэгийг зам дээр тусгана (хамгийн ойр цэгийг олно).
   Буцаах утга: { along: замын эхнээс тусгал хүртэлх зай, offset: замаас хазайсан зай }
   minAlong: энэ зайнаас өмнөх хэсгийг тооцохгүй (буудлуудыг дарааллаар нь байрлуулахад хэрэгтэй). */
export function projectOnPath(path, cum, p, minAlong = 0) {
  const kx = 111320 * Math.cos(toRad(p[0])); // 1 градус уртраг = kx метр
  const ky = 110540; // 1 градус өргөрөг = ky метр
  const candidates = [];
  let best = Infinity;

  for (let i = 0; i < path.length - 1; i++) {
    const ax = (path[i][1] - p[1]) * kx;
    const ay = (path[i][0] - p[0]) * ky;
    const bx = (path[i + 1][1] - p[1]) * kx;
    const by = (path[i + 1][0] - p[0]) * ky;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const k = len2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
    const along = cum[i] + (cum[i + 1] - cum[i]) * k;
    if (along < minAlong) continue;
    const offset = Math.hypot(ax + dx * k, ay + dy * k);
    candidates.push({ along, offset });
    if (offset < best) best = offset;
  }

  if (!candidates.length) return { along: cum[cum.length - 1], offset: 0 };
  // Зам өөрийгөө давхцаж өнгөрдөг бол хамгийн эхний тохирох хэсгийг сонгоно
  return candidates.find((c) => c.offset <= best + 2);
}
