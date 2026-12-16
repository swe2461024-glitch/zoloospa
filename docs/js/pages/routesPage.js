import { renderPageLayout } from "../layouts/pageLayout.js";
import { renderNotification } from "../layouts/notificationLayout.js";
import { getRouteData } from "../services/routeService.js";
import { scheduledOffset } from "../fn/eta.js";
import { saveSetting } from "../fn/storage.js";
import { getLocalizedValue as name, t } from "../i18n/i18n.js";

// "07:20" + секунд -> "07:26"
function addTime(start, seconds) {
  const [hours, minutes] = start.split(":").map(Number);
  const total = hours * 60 + minutes + Math.round(seconds / 60);
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function renderRouteCard(route, schedule) {
  const rows = route.stops
    .map(
      (stop, index) => `
        <tr>
          <td>${index + 1}. ${name(stop.name)}</td>
          ${schedule.map((trip) => `<td class="has-text-centered">${addTime(trip.start, scheduledOffset(route, index, trip.direction))}</td>`).join("")}
        </tr>`,
    )
    .join("");

  return `
    <div class="box route-card" style="--route-color:${route.color}">
      <h2 class="route-card-title">
        <span class="route-dot" style="background:${route.color}"></span>
        ${name(route.name)}
      </h2>
      <p class="route-card-meta">
        <span><i class="fas fa-bus fa-fw"></i> ${route.bus.plate}</span>
        <span><i class="fas fa-user fa-fw"></i> ${name(route.bus.driver)}</span>
        <span><i class="fas fa-phone fa-fw"></i> <a class="custom-link" href="tel:${route.bus.phone.replace(/\D/g, "")}">${route.bus.phone}</a></span>
        <span><i class="fas fa-chair fa-fw"></i> ${t("routes.seats")}: ${route.bus.seats}</span>
        <span><i class="fas fa-road fa-fw"></i> ${t("routes.length")}: ${(route.length / 1000).toFixed(1)} ${t("routes.km")} · ${route.stops.length} ${t("routes.stopsCount")}</span>
      </p>
      <div class="table-container">
        <table class="table is-striped is-hoverable is-fullwidth is-narrow">
          <thead>
            <tr>
              <th>${t("routes.stop")}</th>
              ${schedule.map((trip) => `<th class="has-text-centered">${name(trip.label)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <a class="button is-primary is-small" href="#/track" data-show-route="${route.id}">
        <span class="icon"><i class="fas fa-map-location-dot"></i></span>
        <span>${t("routes.showOnMap")}</span>
      </a>
    </div>
  `;
}

export async function renderRoutesPage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({ content: renderNotification(t("notification.loadingData")) });

  try {
    const data = await getRouteData();
    app.innerHTML = renderPageLayout({
      id: "routes",
      title: t("routes.title"),
      content: `
        ${renderNotification(t("routes.sampleNote"), "warning")}
        <div class="columns is-multiline">
          ${data.routes.map((route) => `<div class="column is-12-tablet is-6-desktop">${renderRouteCard(route, data.schedule)}</div>`).join("")}
        </div>
      `,
    });

    // "Газрын зураг дээр харах" — сонгосон чиглэлийг хадгалаад хянах хуудас руу шилжинэ
    app.querySelectorAll("[data-show-route]").forEach((link) => {
      link.addEventListener("click", () => saveSetting("selectedRoute", link.dataset.showRoute));
    });
  } catch (error) {
    app.innerHTML = renderPageLayout({ content: renderNotification(t("notification.failedToLoadData"), "danger") });
    console.error("Failed to render routes page:", error);
  }
}
