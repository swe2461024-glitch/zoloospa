import { mountNavbar } from "./components/navbar.js";
import { mountFooter } from "./components/footer.js";
import { initRouter } from "./router.js";
import { routes } from "./routes.js";
import { initTheme } from "./i18n/theme.js";

initTheme();

const navbarRoot = document.getElementById("navbar");
mountNavbar(navbarRoot);

const footerRoot = document.getElementById("footer");
mountFooter(footerRoot);

initRouter(routes);

// Апп болгон суулгах (PWA) болон сүлжээ тасарсан үед нээгдэх боломжийг service worker олгоно
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => console.error("Service worker failed:", error));
  });
}
