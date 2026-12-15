import { t } from "../i18n/i18n.js";
//  Үг бичиж хайх
export function renderSearchName() {
  return `    
    <!-- Үг бичиж хайх -->
    <p class="menu-label app-menu-label">🔍︎ ${t("sidebar.searchByName")}:</p>

    <div class="field">
      <p class="control has-icons-left">
        <input class="input is-primary" type="text" placeholder="${t("sidebar.horseName")}" id="searchTxt"/>
        <span class="icon is-small is-left">
          <i class="fa-solid fa-horse"></i>
        </span>
      </p>
    </div>

    <div class="field">
      <p class="control">
        <button class="button is-primary is-fullwidth" type="button" id="searchBtn">
          ${t("sidebar.searchButton")}
        </button>
      </p>
    </div>   
  `;
}
