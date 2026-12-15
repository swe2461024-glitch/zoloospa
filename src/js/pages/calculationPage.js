import { getFeeds } from "../services/feedService.js";
import { buildItemGroups } from "../fn/searchEvents.js";
import { renderSidebarPageLayout } from "../layouts/sidebarPageLayout.js";
import { bindSidebar, bindMenuListToggle } from "../fn/sidebarEvents.js";
import { renderPageLayout } from "../layouts/pageLayout.js";
import { renderNotification } from "../layouts/notificationLayout.js";
import { renderGroupList } from "../components/searchGroupListSidebar.js";
import { renderCalculationTable, refreshCalculationTable } from "../components/calculationTable.js";
import { t } from "../i18n/i18n.js";

let feedData = [];
let calculationEventsBound = false;

export async function renderCalculationPage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({
    content: renderNotification(t("notification.loadingData")),
  });
  try {
    feedData = await getFeeds();
    const groupedFeeds = buildItemGroups(feedData);
    app.innerHTML = renderSidebarPageLayout({
      sidebarContent: `${renderGroupList(groupedFeeds, t("sidebar.selectFeeds"))}`,
      pageId: "calculation",
      pageTitle: t("calculation.title"),
      mainContent: `
          <div id="resultCalculatedTbl">
           ${renderCalculationTable([])}
          </div>
        `,
    });
    bindSidebar();
    bindMenuListToggle();
    bindCalculationEvents();
  } catch (error) {
    app.innerHTML = renderPageLayout({
      content: renderNotification(t("notification.failedToLoadData"), "danger"),
    });
    console.error("Failed to load feed data:", error);
  }
}

// Sidebar-аас тэжээл сонгох/болих бүрд хүснэгтийг шинэчилнэ. Listener-ийг нэг л удаа холбоно.
function bindCalculationEvents() {
  if (calculationEventsBound) return;
  calculationEventsBound = true;
  document.addEventListener("change", async (event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    if (!document.getElementById("resultCalculatedTbl")) return; // Тооцоолуурын хуудас дээр биш бол алгасна.
    if (target.matches('input[name="itemcode"]')) {
      await refreshCalculationTable(feedData);
    }
  });
}
