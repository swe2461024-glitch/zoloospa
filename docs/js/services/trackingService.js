import {
  DEMO_MODE,
  FIREBASE_DB_URL,
  AVG_SPEED,
  DWELL_SECONDS,
  TERMINAL_WAIT_SECONDS,
  LIVE_TIMEOUT_MS,
  OFF_ROUTE_METERS,
} from "../config.js";
import { pointAt, projectOnPath } from "../fn/geo.js";
import { getRouteData } from "./routeService.js";

/* Автобусны байршлыг гурван эх сурвалжаас авна:
   1. Firebase Realtime Database — жолоочийн утаснаас интернэтээр (FIREBASE_DB_URL тохируулсан үед)
   2. BroadcastChannel / localStorage — нэг хөтчийн табуудын хооронд (туршилтад)
   3. Симуляци — DEMO_MODE = true үед GPS ирээгүй автобусыг хөдөлгөж харуулна */

const STORAGE_KEY = "busLivePositions";
const CHANNEL_NAME = "bus-tracker";

const live = new Map(); // busId -> { lat, lng, speed, acc, ts }
const directionMemory = new Map(); // busId -> { along, direction }
const listeners = new Set();

let routes = [];
let timer = null;
let started = false;
let channel = null;

/* ---------- Бодит байршил хүлээн авах ---------- */

function acceptLive(busId, position) {
  if (!position || typeof position !== "object") {
    live.delete(busId);
    return;
  }
  const lat = Number(position.lat);
  const lng = Number(position.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
  live.set(busId, {
    lat,
    lng,
    speed: Number(position.speed) || 0,
    acc: Number(position.acc) || 0,
    ts: Number(position.ts) || Date.now(),
  });
}

function readStorage() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    Object.entries(saved).forEach(([busId, position]) => acceptLive(busId, position));
  } catch {
    /* хадгалсан утга эвдэрсэн бол алгасна */
  }
}

function writeStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.fromEntries(live)));
  } catch {
    /* localStorage хаалттай байж болно */
  }
}

// Firebase REST streaming: https://firebase.google.com/docs/database/rest/retrieve-data#section-rest-streaming
function listenFirebase() {
  if (!FIREBASE_DB_URL || !("EventSource" in window)) return;
  const source = new EventSource(`${FIREBASE_DB_URL}/buses.json`);

  const handle = (event) => {
    try {
      const { path, data } = JSON.parse(event.data);
      if (path === "/") {
        if (event.type === "put") live.clear();
        Object.entries(data || {}).forEach(([busId, position]) => acceptLive(busId, position));
      } else {
        const [busId, field] = path.split("/").filter(Boolean);
        if (!field) acceptLive(busId, event.type === "patch" ? { ...live.get(busId), ...data } : data);
        else if (live.has(busId)) acceptLive(busId, { ...live.get(busId), [field]: data });
      }
    } catch (error) {
      console.error("Firebase stream error:", error);
    }
  };

  source.addEventListener("put", handle);
  source.addEventListener("patch", handle);
}

function start() {
  if (started) return;
  started = true;

  readStorage();
  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY) readStorage();
  });

  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel(CHANNEL_NAME);
    channel.addEventListener("message", (event) => {
      const { busId, position } = event.data || {};
      if (busId) acceptLive(busId, position);
    });
  }

  listenFirebase();
}

/* ---------- Симуляци ---------- */

/* Нэг бүтэн эргэлтийн цагийн хуваарь:
   эхний буудал дээр хүлээх -> буудал бүрд зогссоор эцсийн буудал хүрэх -> хүлээх -> буцах */
function buildTimeline(route) {
  const segments = [];
  let time = 0;
  const add = (duration, from, to, direction) => {
    segments.push({ t0: time, t1: time + duration, from, to, direction });
    time += duration;
  };

  const stops = route.stops;
  const lastIndex = stops.length - 1;

  for (let i = 0; i <= lastIndex; i++) {
    const terminal = i === 0 || i === lastIndex;
    add(terminal ? TERMINAL_WAIT_SECONDS : DWELL_SECONDS, stops[i].at, stops[i].at, 1);
    if (i < lastIndex) add((stops[i + 1].at - stops[i].at) / AVG_SPEED, stops[i].at, stops[i + 1].at, 1);
  }
  for (let i = lastIndex; i >= 0; i--) {
    const terminal = i === 0 || i === lastIndex;
    add(terminal ? TERMINAL_WAIT_SECONDS : DWELL_SECONDS, stops[i].at, stops[i].at, -1);
    if (i > 0) add((stops[i].at - stops[i - 1].at) / AVG_SPEED, stops[i].at, stops[i - 1].at, -1);
  }

  return { segments, total: time };
}

function simulate(route, index, now) {
  if (!route.timeline) route.timeline = buildTimeline(route);
  const { segments, total } = route.timeline;

  // Чиглэл бүрийг өөр өөр цагт эхлүүлж, автобуснууд зэрэг хөдлөхгүй болгоно
  const t = (now / 1000 + index * 197) % total;
  const segment = segments.find((s) => t < s.t1) || segments[segments.length - 1];
  const k = segment.t1 > segment.t0 ? (t - segment.t0) / (segment.t1 - segment.t0) : 0;
  const along = segment.from + (segment.to - segment.from) * k;
  const [lat, lng] = pointAt(route.path, route.cum, along);

  return {
    source: "demo",
    lat,
    lng,
    along,
    direction: segment.direction,
    speed: segment.from === segment.to ? 0 : AVG_SPEED,
    ts: now,
    offRoute: false,
  };
}

/* ---------- Төлөв тооцоолох ---------- */

function fromGps(route, position) {
  const busId = route.bus.id;
  const { along, offset } = projectOnPath(route.path, route.cum, [position.lat, position.lng]);

  // Явж буй чиглэлийг зам дагуух зайн өөрчлөлтөөр тодорхойлно
  let memory = directionMemory.get(busId);
  if (!memory) {
    // Эхний удаа: өглөө бол сургууль руу, үдээс хойш бол буцах чиглэл гэж үзнэ
    memory = { along, direction: new Date().getHours() < 12 ? 1 : -1 };
    directionMemory.set(busId, memory);
  } else if (Math.abs(along - memory.along) > 15) {
    memory.direction = along > memory.along ? 1 : -1;
    memory.along = along;
  }

  return {
    source: "gps",
    lat: position.lat,
    lng: position.lng,
    along,
    direction: memory.direction,
    speed: position.speed,
    acc: position.acc,
    ts: position.ts,
    offRoute: offset > OFF_ROUTE_METERS,
  };
}

// Бүх автобусны одоогийн төлөв: { [busId]: state }
export function computeStates(now = Date.now()) {
  const states = {};
  routes.forEach((route, index) => {
    const position = live.get(route.bus.id);
    if (position && now - position.ts < LIVE_TIMEOUT_MS) states[route.bus.id] = fromGps(route, position);
    else if (DEMO_MODE) states[route.bus.id] = simulate(route, index, now);
    else states[route.bus.id] = { source: "offline", ts: position?.ts || 0 };
  });
  return states;
}

function emit() {
  const states = computeStates();
  listeners.forEach((listener) => listener(states));
}

/* Автобусны байршлыг секунд тутам хүлээн авна.
   Буцаах утга: бүртгэлээ цуцлах функц. */
export async function subscribe(listener) {
  const data = await getRouteData();
  routes = data.routes;
  start();

  listeners.add(listener);
  listener(computeStates());
  if (!timer) timer = setInterval(emit, 1000);

  return () => {
    listeners.delete(listener);
    if (!listeners.size && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

/* ---------- Жолооч: байршил илгээх ---------- */

async function sendFirebase(busId, position) {
  if (!FIREBASE_DB_URL) return "local";
  const response = await fetch(`${FIREBASE_DB_URL}/buses/${busId}.json`, {
    method: position ? "PUT" : "DELETE",
    body: position ? JSON.stringify(position) : undefined,
  });
  if (!response.ok) throw new Error(`Firebase ${response.status}`);
  return "online";
}

// Буцаах утга: "online" (сервер рүү илгээсэн) | "local" (зөвхөн энэ төхөөрөмж дээр)
export async function publishPosition(busId, position) {
  start();
  acceptLive(busId, position);
  writeStorage();
  channel?.postMessage({ busId, position });
  return sendFirebase(busId, position);
}

export async function clearPosition(busId) {
  start();
  live.delete(busId);
  directionMemory.delete(busId);
  writeStorage();
  channel?.postMessage({ busId, position: null });
  return sendFirebase(busId, null);
}

export function isOnlineMode() {
  return Boolean(FIREBASE_DB_URL);
}
