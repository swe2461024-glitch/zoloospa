import { renderPageLayout } from "../layouts/pageLayout.js";
import { t } from "../i18n/i18n.js";

const steps = (keys) => `<ol>${keys.map((key) => `<li>${t(key)}</li>`).join("")}</ol>`;

export function renderGuidePage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({
    id: "guide",
    title: t("guide.title"),
    containerClass: "container is-max-desktop",
    content: `
      <div class="content">
        <h2 class="bus-box-title"><i class="fas fa-people-roof fa-fw has-text-primary"></i> ${t("guide.parentsTitle")}</h2>
        ${steps(["guide.parents1", "guide.parents2", "guide.parents3", "guide.parents4"])}
        <p><a class="button is-primary" href="#/track"><span class="icon"><i class="fas fa-location-dot"></i></span><span>${t("nav.track")}</span></a></p>

        <h2 class="bus-box-title"><i class="fas fa-mobile-screen fa-fw has-text-link"></i> ${t("guide.installTitle")}</h2>
        <ul>
          <li>${t("guide.installAndroid")}</li>
          <li>${t("guide.installIos")}</li>
        </ul>
        <p>${t("guide.installNote")}</p>

        <h2 class="bus-box-title"><i class="fas fa-id-card fa-fw has-text-warning"></i> ${t("guide.driversTitle")}</h2>
        ${steps(["guide.drivers1", "guide.drivers2", "guide.drivers3"])}

        <h2 class="bus-box-title"><i class="fas fa-satellite-dish fa-fw has-text-info"></i> ${t("guide.howTitle")}</h2>
        <p>${t("guide.howText")}</p>

        <h2 class="bus-box-title"><i class="fas fa-user-shield fa-fw has-text-danger"></i> ${t("guide.privacyTitle")}</h2>
        <p>${t("guide.privacyText")}</p>
      </div>
    `,
  });
}
