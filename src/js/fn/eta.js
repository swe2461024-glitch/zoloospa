import { AVG_SPEED, DWELL_SECONDS } from "../config.js";

const PASSED_MARGIN = 30; // буудлаас ийм метр өнгөрвөл "өнгөрсөн" гэж үзнэ
const AT_STOP_RADIUS = 35; // буудлаас ийм метрийн дотор зогсвол "буудал дээр"

// Автобус явж буй чиглэлийн дагуу буудал хүртэл үлдсэн зай (м). Сөрөг бол өнгөрсөн.
function remaining(state, stop) {
  return (stop.at - state.along) * state.direction;
}

/* Автобус тухайн буудалд хүрэх хугацаа (секунд).
   null -> автобус энэ буудлыг аль хэдийн өнгөрсөн (эсвэл байршил тодорхойгүй). */
export function etaSeconds(route, state, stop) {
  if (!state || state.source === "offline") return null;
  const left = remaining(state, stop);
  if (left < -PASSED_MARGIN) return null;

  // Замд тааралдах буудал бүрд зогсох хугацааг нэмнэ
  const between = route.stops.filter((s) => {
    const d = remaining(state, s);
    return d > PASSED_MARGIN && d < left - 1;
  }).length;

  return Math.max(0, left) / AVG_SPEED + between * DWELL_SECONDS;
}

// Автобус одоо зогсож буй буудал (байхгүй бол null)
export function currentStop(route, state) {
  if (!state || state.source === "offline" || state.speed > 1) return null;
  return route.stops.find((s) => Math.abs(s.at - state.along) <= AT_STOP_RADIUS) || null;
}

// Дараагийн буудал
export function nextStop(route, state) {
  if (!state || state.source === "offline") return null;
  const ahead = route.stops.filter((s) => remaining(state, s) > AT_STOP_RADIUS);
  if (!ahead.length) return null;
  return ahead.reduce((a, b) => (remaining(state, a) < remaining(state, b) ? a : b));
}

// Хуваарийн дагуу эхний буудлаас тухайн буудал хүртэлх хугацаа (секунд)
export function scheduledOffset(route, stopIndex, direction) {
  const stop = route.stops[stopIndex];
  const last = route.stops.length - 1;
  if (direction === "backward") {
    return (route.length - stop.at) / AVG_SPEED + (last - stopIndex) * DWELL_SECONDS;
  }
  return stop.at / AVG_SPEED + stopIndex * DWELL_SECONDS;
}
