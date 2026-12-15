import { renderSplitPageLayout } from "../layouts/splitPageLayout.js";
import { renderPageLayout } from "../layouts/pageLayout.js";
import { renderNotification } from "../layouts/notificationLayout.js";
import { renderMap, bindMapEvents } from "../components/map.js";
import { renderOverviewText } from "../components/overviewText.js";
import { renderInfoModal, bindModalEvents } from "../components/infoModal.js";
import { getHorses } from "../services/horseService.js";
import { loadTxt } from "../services/txtService.js";
import { getCurrentLanguage, t } from "../i18n/i18n.js";
export async function renderOverviewPage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({
    content: renderNotification(t("notification.loadingData")),
  });
  try {
    const horseData = await getHorses();
    await loadTxt();
    const lang = getCurrentLanguage() || "en";
    app.innerHTML =
      renderSplitPageLayout({
        pageId: "overview",
        pageTitle: t("overview.title"),
        leftContent: renderMap(),
        rightContent: renderOverviewText(lang),
      }) + renderInfoModal();
    // Modal-ийн event-үүдийг холбоно.
    bindModalEvents();
    await bindMapEvents(horseData, lang);
  } catch (error) {
    app.innerHTML = renderPageLayout({
      content: renderNotification(t("notification.failedToLoadData"), "danger"),
    });
    console.error("Failed to render overview page:", error);
  }
}
