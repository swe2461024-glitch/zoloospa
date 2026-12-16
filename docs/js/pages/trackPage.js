import { renderPageLayout } from "../layouts/pageLayout.js";
import { renderNotification } from "../layouts/notificationLayout.js";
import { getRouteData } from "../services/routeService.js";
import { subscribe } from "../services/trackingService.js";
import { etaSeconds, currentStop, nextStop } from "../fn/eta.js";
import { loadSetting, saveSetting } from "../fn/storage.js";
import { getLocalizedValue as name, t } from "../i18n/i18n.js";
import { ALERT_SECONDS } from "../config.js";

const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';

function renderContent(routes) {
  const tabs = routes
    .map(
      (route) => `
        <button class="route-tab" type="button" role="tab" data-route="${route.id}">
          <span class="route-dot" style="background:${route.color}"></span>
          <span>${name(route.name)}</span>
        </button>`,
    )
    .join("");

  return `
    <div id="demoBanner" class="notification is-warning is-light bus-banner is-hidden">${t("track.demoBanner")}</div>
    <div id="alertBanner" class="notification is-success bus-alert is-hidden" role="alert"></div>

    <div class="route-tabs" role="tablist" aria-label="${t("track.chooseRoute")}">${tabs}</div>

    <div class="columns is-variable is-4">
      <div class="column is-12-mobile is-7-tablet is-8-desktop">
        <div id="busMap" class="bus-map"></div>
        <div class="buttons are-small bus-map-actions">
          <button id="followBtn" class="button" type="button" aria-pressed="false">
            <span class="icon"><i class="fas fa-crosshairs"></i></span><span>${t("track.follow")}</span>
          </button>
          <button id="locateBtn" class="button" type="button">
            <span class="icon"><i class="fas fa-street-view"></i></span><span>${t("track.myLocation")}</span>
          </button>
          <button id="alertBtn" class="button" type="button">
            <span class="icon"><i class="fas fa-bell"></i></span><span id="alertBtnText">${t("track.enableAlerts")}</span>
          </button>
        </div>
        <p id="mapNotice" class="help is-danger is-hidden"></p>
      </div>

      <div class="column is-12-mobile is-5-tablet is-4-desktop">
        <div class="box bus-card">
          <div class="bus-card-head">
            <strong id="busPlate" class="bus-plate"></strong>
            <span id="sourceTag" class="tag"></span>
          </div>
          <p id="busStatus" class="bus-status"></p>

          <div class="bus-eta">
            <p class="bus-eta-label">${t("track.etaToMyStop")}</p>
            <p id="etaValue" class="bus-eta-value">—</p>
            <p id="etaNote" class="bus-eta-note"></p>
          </div>

          <div class="field">
            <label class="label is-small" for="stopSelect">${t("track.myStop")}</label>
            <div class="select is-fullwidth">
              <select id="stopSelect"></select>
            </div>
          </div>

          <dl class="bus-facts">
            <dt>${t("track.direction")}</dt><dd id="factDirection">—</dd>
            <dt>${t("track.nextStop")}</dt><dd id="factNext">—</dd>
            <dt>${t("track.speed")}</dt><dd id="factSpeed">—</dd>
            <dt>${t("track.updated")}</dt><dd id="factUpdated">—</dd>
            <dt>${t("track.driver")}</dt><dd id="factDriver">—</dd>
          </dl>
        </div>

        <div class="box">
          <h2 class="bus-box-title">${t("track.stops")}</h2>
          <p class="help">${t("track.stopsHint")}</p>
          <ol id="stopList" class="stop-list"></ol>
        </div>
      </div>
    </div>
  `;
}

function formatEta(seconds) {
  if (seconds < 45) return t("track.lessThanMinute");
  return `≈ ${Math.round(seconds / 60)} ${t("track.minutes")}`;
}

function formatAge(ms) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 3) return t("track.justNow");
  if (seconds < 60) return `${seconds} ${t("track.secondsAgo")}`;
  return `${Math.round(seconds / 60)} ${t("track.minutesAgo")}`;
}

export async function renderTrackPage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({ content: renderNotification(t("notification.loadingData")) });

  let data;
  try {
    data = await getRouteData();
  } catch (error) {
    app.innerHTML = renderPageLayout({ content: renderNotification(t("notification.failedToLoadData"), "danger") });
    console.error("Failed to render track page:", error);
    return;
  }

  const routes = data.routes;
  app.innerHTML = renderPageLayout({ id: "track", title: t("track.title"), content: renderContent(routes) });

  const $ = (id) => document.getElementById(id);
  const L = window.L;
  if (!L) {
    $("busMap").innerHTML = renderNotification(t("notification.mapFailed"), "danger");
    return;
  }

  /* ---------- Төлөв ---------- */
  let route = routes.find((r) => r.id === loadSetting("selectedRoute")) || routes[0];
  let myStop = null;
  let states = {};
  let following = false;
  let alertedKey = null; // нэг ойртолтод нэг л удаа мэдэгдэнэ

  /* ---------- Газрын зураг ---------- */
  const map = L.map("busMap").setView(data.center, data.zoom);
  L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);

  const lines = {};
  const busMarkers = {};
  routes.forEach((r, index) => {
    lines[r.id] = L.polyline(r.path, { color: r.color }).addTo(map);
    lines[r.id].on("click", () => selectRoute(r.id));

    const icon = L.divIcon({
      className: "bus-marker",
      html: `<div class="bus-pin" style="--bus-color:${r.color}"><span class="bus-pin-icon">🚌</span><span class="bus-pin-label">${index + 1}</span></div>`,
      iconSize: [44, 44],
      iconAnchor: [22, 22],
    });
    busMarkers[r.bus.id] = L.marker(r.path[0], { icon, zIndexOffset: 1000, title: r.bus.plate });
    busMarkers[r.bus.id].on("click", () => selectRoute(r.id));
  });

  const stopLayer = L.layerGroup().addTo(map);
  let userMarker = null;

  /* ---------- Чиглэл, буудал сонгох ---------- */
  function drawStops() {
    stopLayer.clearLayers();
    route.stops.forEach((stop) => {
      const mine = myStop?.id === stop.id;
      L.circleMarker([stop.lat, stop.lng], {
        radius: mine ? 10 : 6,
        color: route.color,
        weight: mine ? 4 : 3,
        fillColor: mine ? "#ffd43b" : "#ffffff",
        fillOpacity: 1,
      })
        .bindTooltip(name(stop.name), { direction: "top", offset: [0, -6] })
        .on("click", () => setMyStop(stop.id))
        .addTo(stopLayer);
    });
  }

  function setMyStop(stopId) {
    myStop = route.stops.find((s) => s.id === stopId) || null;
    saveSetting(`myStop:${route.id}`, myStop?.id);
    alertedKey = null;
    $("stopSelect").value = myStop?.id || "";
    document.querySelectorAll("#stopList li").forEach((li) => {
      li.classList.toggle("is-mine", li.dataset.stop === myStop?.id);
    });
    drawStops();
    update(states);
  }

  function selectRoute(routeId, fit = true) {
    route = routes.find((r) => r.id === routeId) || routes[0];
    saveSetting("selectedRoute", route.id);

    document.querySelectorAll(".route-tab").forEach((tab) => {
      const active = tab.dataset.route === route.id;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    routes.forEach((r) => {
      const active = r.id === route.id;
      lines[r.id].setStyle({ weight: active ? 6 : 3, opacity: active ? 0.9 : 0.5 });
      if (active) lines[r.id].bringToFront();
    });

    $("busPlate").textContent = route.bus.plate;
    $("factDriver").innerHTML = `${name(route.bus.driver)} · <a class="custom-link" href="tel:${route.bus.phone.replace(/\D/g, "")}">${route.bus.phone}</a>`;

    $("stopSelect").innerHTML =
      `<option value="">${t("track.chooseStop")}</option>` +
      route.stops.map((stop) => `<option value="${stop.id}">${name(stop.name)}</option>`).join("");

    $("stopList").innerHTML = route.stops
      .map(
        (stop) => `
          <li data-stop="${stop.id}" tabindex="0" role="button" style="--route-color:${route.color}">
            <span class="stop-name">${name(stop.name)}</span>
            <span class="stop-eta"></span>
          </li>`,
      )
      .join("");

    if (fit) map.fitBounds(lines[route.id].getBounds(), { padding: [24, 24] });
    setMyStop(loadSetting(`myStop:${route.id}`));
  }

  /* ---------- Мэдэгдэл ---------- */
  function refreshAlertButton() {
    const button = $("alertBtn");
    if (!("Notification" in window)) {
      button.classList.add("is-hidden");
      return;
    }
    const permission = Notification.permission;
    button.classList.toggle("is-success", permission === "granted");
    button.disabled = permission !== "default";
    $("alertBtnText").textContent =
      permission === "granted" ? t("track.alertsOn") : permission === "denied" ? t("track.alertsBlocked") : t("track.enableAlerts");
  }

  async function pushNotification(body) {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const options = { body, icon: "./img/icon/icon.svg", tag: "bus-near" };
    try {
      // Android Chrome дээр зөвхөн service worker-оор мэдэгдэл гаргаж болдог
      const registration = await navigator.serviceWorker?.getRegistration();
      if (registration) await registration.showNotification(t("track.alertTitle"), options);
      else new Notification(t("track.alertTitle"), options);
    } catch (error) {
      console.error("Notification failed:", error);
    }
  }

  function handleAlert(state, eta) {
    const banner = $("alertBanner");
    const near = myStop && eta !== null && eta <= ALERT_SECONDS;
    banner.classList.toggle("is-hidden", !near);
    if (!near) {
      if (eta === null) alertedKey = null; // автобус өнгөрсөн — дараагийн эргэлтэд дахин мэдэгдэнэ
      return;
    }

    const minutes = Math.max(1, Math.round(eta / 60));
    const body = `${route.bus.plate} ${t("track.alertBody").replace("{min}", minutes)} ${name(myStop.name)}`;
    banner.innerHTML = `<strong>🔔 ${t("track.alertTitle")}</strong> ${body}`;

    const key = `${route.bus.id}|${myStop.id}|${state.direction}`;
    if (alertedKey !== key) {
      alertedKey = key;
      navigator.vibrate?.([200, 100, 200]);
      pushNotification(body);
    }
  }

  /* ---------- Секунд тутмын шинэчлэл ---------- */
  function updateCard(state) {
    const tag = $("sourceTag");
    const offline = !state || state.source === "offline";
    tag.className = `tag ${offline ? "is-light" : state.source === "gps" ? "is-success" : "is-warning"}`;
    tag.textContent = offline ? t("track.sourceOffline") : state.source === "gps" ? t("track.sourceGps") : t("track.sourceDemo");

    const stopItems = document.querySelectorAll("#stopList li");

    if (offline) {
      $("busStatus").textContent = t("track.offlineText");
      $("etaValue").textContent = "—";
      $("etaNote").textContent = myStop ? name(myStop.name) : t("track.pickStopHint");
      ["factDirection", "factNext", "factSpeed", "factUpdated"].forEach((id) => ($(id).textContent = "—"));
      stopItems.forEach((li) => {
        li.classList.remove("is-passed", "is-current");
        li.querySelector(".stop-eta").textContent = "";
      });
      handleAlert(state, null);
      return;
    }

    const here = currentStop(route, state);
    const next = nextStop(route, state);

    let status = here ? `${t("track.atStop")}: ${name(here.name)}` : state.speed > 0.5 ? t("track.moving") : t("track.stopped");
    if (state.offRoute) status += ` — ${t("track.offRoute")}`;
    $("busStatus").textContent = status;

    $("factDirection").textContent = state.direction === 1 ? `${t("track.toSchool")} → ${name(route.school)}` : t("track.toHome");
    $("factNext").textContent = next ? name(next.name) : "—";
    $("factSpeed").textContent = `${Math.round(state.speed * 3.6)} ${t("track.kmh")}`;
    $("factUpdated").textContent = formatAge(Date.now() - state.ts);

    // Буудал бүрд хүрэх хугацаа
    stopItems.forEach((li) => {
      const stop = route.stops.find((s) => s.id === li.dataset.stop);
      const eta = etaSeconds(route, state, stop);
      const current = here?.id === stop.id;
      li.classList.toggle("is-passed", eta === null && !current);
      li.classList.toggle("is-current", current);
      li.querySelector(".stop-eta").textContent = current ? t("track.atStop") : eta === null ? t("track.passed") : formatEta(eta);
    });

    // Миний буудал
    if (!myStop) {
      $("etaValue").textContent = "—";
      $("etaNote").textContent = t("track.pickStopHint");
      handleAlert(state, null);
      return;
    }

    const eta = here?.id === myStop.id ? 0 : etaSeconds(route, state, myStop);
    if (eta === null) {
      $("etaValue").textContent = t("track.passed");
      $("etaNote").textContent = t("track.passedMyStop");
    } else {
      $("etaValue").textContent = eta < 15 ? t("track.arrived") : formatEta(eta);
      $("etaNote").textContent = name(myStop.name);
    }
    handleAlert(state, eta);
  }

  function update(newStates) {
    states = newStates;

    let anyDemo = false;
    routes.forEach((r) => {
      const state = states[r.bus.id];
      const marker = busMarkers[r.bus.id];
      if (!state || state.source === "offline") {
        marker.remove();
        return;
      }
      if (state.source === "demo") anyDemo = true;
      marker.setLatLng([state.lat, state.lng]);
      if (!map.hasLayer(marker)) marker.addTo(map);
    });
    $("demoBanner").classList.toggle("is-hidden", !anyDemo);

    const state = states[route.bus.id];
    updateCard(state);
    if (following && state && state.source !== "offline") map.panTo([state.lat, state.lng]);
  }

  /* ---------- Үйлдлүүд ---------- */
  document.querySelector(".route-tabs").addEventListener("click", (event) => {
    const tab = event.target.closest(".route-tab");
    if (tab) selectRoute(tab.dataset.route);
  });

  $("stopSelect").addEventListener("change", (event) => setMyStop(event.target.value));

  const pickFromList = (event) => {
    const li = event.target.closest("li[data-stop]");
    if (li) setMyStop(li.dataset.stop);
  };
  $("stopList").addEventListener("click", pickFromList);
  $("stopList").addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pickFromList(event);
    }
  });

  $("followBtn").addEventListener("click", () => {
    following = !following;
    $("followBtn").classList.toggle("is-primary", following);
    $("followBtn").setAttribute("aria-pressed", String(following));
    update(states);
  });

  $("locateBtn").addEventListener("click", () => {
    const notice = $("mapNotice");
    const fail = () => {
      notice.textContent = t("track.locationFailed");
      notice.classList.remove("is-hidden");
    };
    if (!("geolocation" in navigator)) return fail();

    $("locateBtn").classList.add("is-loading");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        $("locateBtn").classList.remove("is-loading");
        notice.classList.add("is-hidden");
        const point = [position.coords.latitude, position.coords.longitude];
        if (!userMarker) {
          userMarker = L.circleMarker(point, { radius: 8, color: "#ffffff", weight: 3, fillColor: "#228be6", fillOpacity: 1 })
            .bindTooltip(t("track.myLocation"))
            .addTo(map);
        } else userMarker.setLatLng(point);
        map.setView(point, Math.max(map.getZoom(), 15));
      },
      () => {
        $("locateBtn").classList.remove("is-loading");
        fail();
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  });

  $("alertBtn").addEventListener("click", async () => {
    if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    refreshAlertButton();
  });

  /* ---------- Эхлүүлэх ---------- */
  refreshAlertButton();
  selectRoute(route.id);

  // Газрын зургийн хэмжээ өөрчлөгдөх бүрд (анхны байрлал, утас эргүүлэх г.м.) Leaflet-д мэдэгдэнэ
  // Хэрэглэгч газрын зургийг өөрөө хөдөлгөх хүртэл чиглэлийг бүтнээр нь багтааж харуулна
  let touched = false;
  ["pointerdown", "wheel"].forEach((type) => $("busMap").addEventListener(type, () => (touched = true), { passive: true }));
  const resizeObserver = new ResizeObserver(() => {
    map.invalidateSize();
    if (!touched && !following) map.fitBounds(lines[route.id].getBounds(), { padding: [24, 24], animate: false });
  });
  resizeObserver.observe($("busMap"));

  const unsubscribe = await subscribe(update);

  // Өөр хуудас руу шилжихэд таймер болон газрын зургийг цэвэрлэнэ
  return () => {
    unsubscribe();
    resizeObserver.disconnect();
    map.remove();
  };
}
