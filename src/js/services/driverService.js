import { publishPosition, clearPosition } from "./trackingService.js";

/* Жолоочийн утасны GPS-ийг уншиж, байршлыг илгээнэ.
   Төлөв нь модулийн түвшинд хадгалагдах тул жолооч өөр хуудас руу шилжсэн ч илгээлт үргэлжилнэ. */

const MIN_INTERVAL_MS = 2000; // 2 секундээс ойр давтамжтай илгээхгүй
const HEARTBEAT_MS = 10000; // зогсож байх үед ч 10 секунд тутам дахин илгээнэ

const state = {
  sharing: false,
  busId: null,
  position: null, // { lat, lng, speed, acc, ts }
  sent: 0,
  mode: null, // "online" | "local"
  error: null, // "denied" | "unavailable" | "timeout" | "unsupported" | "network"
};

const listeners = new Set();
let watchId = null;
let heartbeat = null;
let lastSent = 0;
let wakeLock = null;

function notify() {
  listeners.forEach((listener) => listener({ ...state }));
}

export function getDriverState() {
  return { ...state };
}

export function onDriverChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function send() {
  if (!state.sharing || !state.position) return;
  lastSent = Date.now();
  try {
    state.mode = await publishPosition(state.busId, { ...state.position, ts: Date.now() });
    state.sent += 1;
    if (state.error === "network") state.error = null;
  } catch (error) {
    state.error = "network";
    console.error("Failed to send position:", error);
  }
  notify();
}

function handlePosition(geo) {
  const { latitude, longitude, speed, accuracy } = geo.coords;
  state.position = {
    lat: Number(latitude.toFixed(6)),
    lng: Number(longitude.toFixed(6)),
    speed: Number.isFinite(speed) && speed > 0 ? Number(speed.toFixed(1)) : 0,
    acc: Math.round(accuracy),
  };
  if (state.error !== "network") state.error = null;
  if (Date.now() - lastSent >= MIN_INTERVAL_MS) send();
  else notify();
}

function handleError(error) {
  state.error = error.code === 1 ? "denied" : error.code === 3 ? "timeout" : "unavailable";
  if (error.code === 1) stopSharing();
  else notify();
}

// Дэлгэц унтарвал GPS зогсдог тул дэлгэцийг асаалттай байлгана (дэмждэг хөтөч дээр)
async function keepAwake() {
  try {
    wakeLock = await navigator.wakeLock?.request("screen");
  } catch {
    wakeLock = null;
  }
}

document.addEventListener("visibilitychange", () => {
  if (state.sharing && document.visibilityState === "visible") keepAwake();
});

export function startSharing(busId) {
  if (state.sharing) return;
  if (!("geolocation" in navigator)) {
    state.error = "unsupported";
    notify();
    return;
  }

  Object.assign(state, { sharing: true, busId, position: null, sent: 0, mode: null, error: null });
  lastSent = 0;

  watchId = navigator.geolocation.watchPosition(handlePosition, handleError, {
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 20000,
  });
  heartbeat = setInterval(() => {
    if (Date.now() - lastSent >= HEARTBEAT_MS) send();
  }, 2000);

  keepAwake();
  notify();
}

export function stopSharing() {
  if (!state.sharing) return;
  if (watchId !== null) navigator.geolocation.clearWatch(watchId);
  clearInterval(heartbeat);
  watchId = null;
  heartbeat = null;

  const busId = state.busId;
  state.sharing = false;
  wakeLock?.release?.().catch(() => {});
  wakeLock = null;

  clearPosition(busId).catch((error) => console.error("Failed to clear position:", error));
  notify();
}
