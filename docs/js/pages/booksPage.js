import { renderGridPageLayout } from "../layouts/gridPageLayout.js";
import { renderPageLayout } from "../layouts/pageLayout.js";
import { renderNotification } from "../layouts/notificationLayout.js";
import { renderBookCard } from "../components/bookCard.js";
import { renderPdfModal, bindPdfModalEvents } from "../components/pdfModal.js";
import { getBooks } from "../services/bookService.js";
import { t } from "../i18n/i18n.js";
export async function renderBooksPage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({
    content: renderNotification(t("notification.loadingData")),
  });
  try {
    const books = getBooks();
    app.innerHTML =
      renderGridPageLayout({
        pageId: "books",
        pageTitle: t("books.title"),
        columnClass: "column is-half-tablet is-one-third-desktop",
        items: books,
        renderItem: renderBookCard,
        emptyContent: renderNotification(t("notification.noMatchFound"), "warning"),
      }) + renderPdfModal();
    bindPdfModalEvents();
  } catch (error) {
    app.innerHTML = renderPageLayout({
      content: renderNotification(t("notification.failedToLoadData"), "danger"),
    });
    console.error("Failed to render books page:", error);
  }
}
