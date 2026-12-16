import { renderPageLayout } from "../layouts/pageLayout.js";
import { renderNotification } from "../layouts/notificationLayout.js";
import { getRouteData } from "../services/routeService.js";
import { getDriverState, onDriverChange, startSharing, stopSharing } from "../services/driverService.js";
import { isOnlineMode } from "../services/trackingService.js";
import { loadSetting, saveSetting } from "../fn/storage.js";
import { getLocalizedValue as name, t } from "../i18n/i18n.js";
import { DRIVER_PIN } from "../config.js";

const ERROR_KEYS = {
  denied: "driver.errorDenied",
  unavailable: "driver.errorUnavailable",
  timeout: "driver.errorTimeout",
  unsupported: "driver.errorUnsupported",
  network: "driver.errorNetwork",
};

export async function renderDriverPage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({ content: renderNotification(t("notification.loadingData")) });

  let data;
  try {
    data = await getRouteData();
  } catch (error) {
    app.innerHTML = renderPageLayout({ content: renderNotification(t("notification.failedToLoadData"), "danger") });
    console.error("Failed to render driver page:", error);
    return;
  }

  const savedBus = getDriverState().busId || loadSetting("driverBus");
  const options = data.routes
    .map((route) => `<option value="${route.bus.id}" ${route.bus.id === savedBus ? "selected" : ""}>${route.bus.plate} — ${name(route.name)}</option>`)
    .join("");

  app.innerHTML = renderPageLayout({
    id: "driver",
    title: t("driver.title"),
    containerClass: "container is-max-tablet",
    content: `
      <p class="mb-4">${t("driver.intro")}</p>

      <form id="driverForm" class="box" autocomplete="off">
        <div class="field">
          <label class="label" for="driverBus">${t("driver.bus")}</label>
          <div class="select is-fullwidth"><select id="driverBus">${options}</select></div>
        </div>
        <div class="field" id="pinField">
          <label class="label" for="driverPin">${t("driver.pin")}</label>
          <input id="driverPin" class="input" type="password" inputmode="numeric" placeholder="${t("driver.pinPlaceholder")}" />
          <p id="pinError" class="help is-danger is-hidden">${t("driver.wrongPin")}</p>
        </div>
        <button id="startBtn" class="button is-primary is-fullwidth is-medium" type="submit">
          <span class="icon"><i class="fas fa-play"></i></span><span>${t("driver.start")}</span>
        </button>
        <button id="stopBtn" class="button is-danger is-fullwidth is-medium is-hidden" type="button">
          <span class="icon"><i class="fas fa-stop"></i></span><span>${t("driver.stop")}</span>
        </button>
      </form>

      <div class="box" aria-live="polite">
        <p id="driverStatus" class="driver-status"></p>
        <p id="driverError" class="notification is-danger is-light is-hidden"></p>
        <dl class="bus-facts">
          <dt>${t("driver.latitude")}</dt><dd id="dLat">—</dd>
          <dt>${t("driver.longitude")}</dt><dd id="dLng">—</dd>
          <dt>${t("driver.accuracy")}</dt><dd id="dAcc">—</dd>
          <dt>${t("driver.speed")}</dt><dd id="dSpeed">—</dd>
          <dt>${t("driver.sent")}</dt><dd id="dSent">0</dd>
        </dl>
        <p class="help">${isOnlineMode() ? t("driver.modeOnline") : t("driver.modeLocal")}</p>
        <a class="custom-link" href="#/track">${t("driver.viewOnMap")} →</a>
      </div>

      <div class="content">
        <h2 class="bus-box-title">${t("driver.tipsTitle")}</h2>
        <ul>
          <li>${t("driver.tip1")}</li>
          <li>${t("driver.tip2")}</li>
          <li>${t("driver.tip3")}</li>
        </ul>
      </div>
    `,
  });

  const $ = (id) => document.getElementById(id);

  function render(state) {
    $("startBtn").classList.toggle("is-hidden", state.sharing);
    $("stopBtn").classList.toggle("is-hidden", !state.sharing);
    $("pinField").classList.toggle("is-hidden", state.sharing);
    $("driverBus").disabled = state.sharing;

    const status = $("driverStatus");
    status.classList.toggle("is-live", state.sharing && Boolean(state.position));
    status.textContent = !state.sharing ? t("driver.statusIdle") : state.position ? `● ${t("driver.statusSharing")}` : t("driver.statusWaiting");

    const error = $("driverError");
    error.classList.toggle("is-hidden", !state.error);
    error.textContent = state.error ? t(ERROR_KEYS[state.error]) : "";

    const position = state.sharing ? state.position : null;
    $("dLat").textContent = position ? position.lat.toFixed(5) : "—";
    $("dLng").textContent = position ? position.lng.toFixed(5) : "—";
    $("dAcc").textContent = position ? `±${position.acc} ${t("driver.meters")}` : "—";
    $("dSpeed").textContent = position ? `${Math.round(position.speed * 3.6)} ${t("track.kmh")}` : "—";
    $("dSent").textContent = state.sent;
  }

  $("driverForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const wrongPin = $("driverPin").value.trim() !== DRIVER_PIN;
    $("pinError").classList.toggle("is-hidden", !wrongPin);
    if (wrongPin) return;

    $("driverPin").value = "";
    saveSetting("driverBus", $("driverBus").value);
    startSharing($("driverBus").value);
  });

  $("stopBtn").addEventListener("click", stopSharing);

  render(getDriverState());
  return onDriverChange(render); // хуудаснаас гарахад сонсогчийг салгана (илгээлт үргэлжилнэ)
}
