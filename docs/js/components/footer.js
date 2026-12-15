import { t } from "../i18n/i18n.js";
export function mountFooter(root) {
  root.innerHTML = `
    <footer class="footer app-footer">
      <div class="container">
        <div class="columns is-multiline is-centered">
          <div class="column is-12-mobile is-6-tablet is-4-desktop">
            <div class="content">
              <h3 class="title is-5">${t("footer.links")}</h3>
              <ul>
                <li>
                  <i class="fas fa-university fa-fw" style="margin-right: 6px;"></i>
                  <a class="custom-link" href="https://muls.edu.mn" target="_blank" rel="noopener noreferrer">${t("footer.muls")}</a>
                </li>
                <li>
                  <i class="fas fa-landmark fa-fw" style="margin-right: 6px;"></i>
                  <a class="custom-link" href="https://www.mofa.gov.mn" target="_blank" rel="noopener noreferrer">${t("footer.mofali")}</a>
                </li>
                <li>
                  <i class="fas fa-tree fa-fw" style="margin-right: 6px;"></i>
                  <a class="custom-link" href="https://www.hustai.mn" target="_blank" rel="noopener noreferrer">${t("footer.hustai")}</a>
                </li>
              </ul>
            </div>
          </div>
          <div class="column is-12-mobile is-6-tablet is-4-desktop">
            <div class="content">
              <h3 class="title is-5">${t("footer.about")}</h3>
              <ul>
                <li><i class="fas fa-horse fa-fw" style="margin-right: 6px;"></i> ${t("footer.aboutText")}</li>
                <li><i class="fas fa-laptop-code fa-fw" style="margin-right: 6px;"></i> ${t("footer.softwareDeveloper")}</li>
              </ul>
            </div>
          </div>
          <div class="column is-12-mobile is-6-tablet is-4-desktop">
            <div class="content">
              <h3 class="title is-5">${t("footer.contactInformation")}</h3>
                <ul>
                  <li><i class="fas fa-university fa-fw" style="margin-right: 6px;"></i> ${t("footer.university")}</li>
                  <li><i class="fas fa-map-marker-alt fa-fw" style="margin-right: 6px;"></i> ${t("footer.address")}</li>
                  <li><i class="fas fa-envelope fa-fw" style="margin-right: 6px;"></i> ${t("footer.email")}: <a class="custom-link" href="mailto:swe2461024@muls.edu.mn">swe2461024@muls.edu.mn</a></li>
                </ul>
            </div>
          </div>
        </div>
      </div>
    </footer>
  `;
}
