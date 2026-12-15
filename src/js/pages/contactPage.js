import { renderPageLayout } from "../layouts/pageLayout.js";
import { t } from "../i18n/i18n.js";

export function renderContactPage() {
  const app = document.getElementById("app");
  app.innerHTML = renderPageLayout({
    id: "contact",
    title: t("contact.title"),
    content: `
      <div class="content">
        <p>${t("contact.intro")}</p>
        <ul>
          <li><i class="fas fa-laptop-code fa-fw"></i> ${t("footer.softwareDeveloper")}</li>
          <li><i class="fas fa-university fa-fw"></i> ${t("footer.university")}</li>
          <li><i class="fas fa-map-marker-alt fa-fw"></i> ${t("footer.address")}</li>
          <li>
            <i class="fas fa-envelope fa-fw"></i> ${t("footer.email")}:
            <a class="custom-link" href="mailto:swe2461024@muls.edu.mn">swe2461024@muls.edu.mn</a>
          </li>
        </ul>
      </div>
    `,
  });
}
