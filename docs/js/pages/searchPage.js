import { getHorses } from "../services/horseService.js"; // Адууны үүлдэр, омгийн өгөгдлийг авна.
import {
  buildItemGroups,
  bindSearchEvents,
  renderDefaultTables,
  initHorseData,
  applyPendingSelectedHorsesFromOverview,
} from "../fn/searchEvents.js";
import { renderSidebarPageLayout } from "../layouts/sidebarPageLayout.js"; // Sidebar-тай хуудасны layout-г үүсгэх
import { bindSidebar, bindMenuListToggle } from "../fn/sidebarEvents.js";
import { renderPageLayout } from "../layouts/pageLayout.js";
import { renderNotification } from "../layouts/notificationLayout.js";
import { renderSearchName } from "../components/searchNameSidebar.js";
import { renderSearchSettings } from "../components/searchSettingsSidebar.js";
import { renderGroupList } from "../components/searchGroupListSidebar.js";
import { loadImages } from "../services/imageService.js";
import { renderImageModal, bindImageModalEvents } from "../components/imageModal.js";
import { t } from "../i18n/i18n.js";
export async function renderSearchPage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({
    content: renderNotification(t("notification.loadingData")),
  });
  try {
    const horseData = await getHorses(); // Адууны JSON өгөгдлийг авна.
    await loadImages(); // Зургийн JSON өгөгдлийг ачаална.
    initHorseData(horseData);
    const groupedHorses = buildItemGroups(horseData); // group бүрээр багцалсан code, name-үүд
    app.innerHTML =
      renderSidebarPageLayout({
        sidebarContent: `${renderSearchName()} ${renderSearchSettings()} ${renderGroupList(groupedHorses)}`,
        pageId: "search",
        pageTitle: t("search.title"),
        mainContent: `
      <div id="resultTbl">
        ${renderDefaultTables(horseData)}
      </div>
    `,
      }) + renderImageModal();
    bindSidebar();
    bindMenuListToggle();
    bindSearchEvents();
    bindImageModalEvents(); // Дотроо нэг л удаа холбогдоно.
    applyPendingSelectedHorsesFromOverview(); // Тойм хуудасны газрын зургаас сонгосон адуунуудыг автоматаар хайна.
  } catch (error) {
    app.innerHTML = renderPageLayout({
      content: renderNotification(t("notification.failedToLoadData"), "danger"),
    });
    console.error("Failed to load horse data:", error);
  }
}
