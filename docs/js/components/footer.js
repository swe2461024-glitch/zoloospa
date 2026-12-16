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
                  <i class="fas fa-location-dot fa-fw" style="margin-right: 6px;"></i>
                  <a class="custom-link" href="#/track">${t("nav.track")}</a>
                </li>
                <li>
                  <i class="fas fa-route fa-fw" style="margin-right: 6px;"></i>
                  <a class="custom-link" href="#/routes">${t("nav.routes")}</a>
                </li>
                <li>
                  <i class="fas fa-map fa-fw" style="margin-right: 6px;"></i>
                  <a class="custom-link" href="https://www.openstreetmap.org/#map=14/47.4766/101.4605" target="_blank" rel="noopener noreferrer">${t("footer.osm")}</a>
                </li>
              </ul>
            </div>
          </div>
          <div class="column is-12-mobile is-6-tablet is-4-desktop">
            <div class="content">
              <h3 class="title is-5">${t("footer.about")}</h3>
              <ul>
                <li><i class="fas fa-bus fa-fw" style="margin-right: 6px;"></i> ${t("footer.aboutText")}</li>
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
