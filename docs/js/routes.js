import { renderTrackPage } from "./pages/trackPage.js";
import { renderRoutesPage } from "./pages/routesPage.js";
import { renderDriverPage } from "./pages/driverPage.js";
import { renderGuidePage } from "./pages/guidePage.js";
import { renderContactPage } from "./pages/contactPage.js";
import { renderNotFoundPage } from "./pages/notFoundPage.js";

export const routes = {
  "#/track": renderTrackPage,
  "#/routes": renderRoutesPage,
  "#/driver": renderDriverPage,
  "#/guide": renderGuidePage,
  "#/contact": renderContactPage,
  "#/404": renderNotFoundPage,
};
