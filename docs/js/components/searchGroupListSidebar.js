import { escapeHtml } from "../fn/format.js";
import { getLocalizedValue, t } from "../i18n/i18n.js";

function renderGroup(group) {
  return `
    <li>
      <a class="app-toggle-sublist" href="#" role="button">
        <span>${escapeHtml(getLocalizedValue(group.groupName))}</span>
      </a>

      <ul class="app-sublist is-hidden">
        ${group.items
          .map(
            (item) => `
              <li>
                <label class="app-sublist-item">
                  <input type="checkbox" name="itemcode" value="${escapeHtml(item.code)}">
                  <span>${escapeHtml(getLocalizedValue(item.name))}</span>
                </label>
              </li>
            `,
          )
          .join("")}
      </ul>
    </li>
  `;
}

export function renderGroupList(groups = [], label = t("sidebar.searchByGroups")) {
  return `
    <p class="menu-label app-menu-label">🔍︎ ${label}:</p>

    <ul class="menu-list">
      ${groups.map(renderGroup).join("")}
    </ul>
  `;
}
