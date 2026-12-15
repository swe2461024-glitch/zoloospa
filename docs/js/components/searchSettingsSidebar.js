import { escapeHtml } from "../fn/format.js";
import { t } from "../i18n/i18n.js";

// Хайлтын үр дүнд харуулах хүснэгтийн төрлүүд. value нь horses.json доторх талбарын нэртэй таарна.
export const settingGroups = [
  {
    groupName: "sidebar.indicators",
    items: [
      { value: "body_measurements", label: "sidebar.body_measurements", checked: true },
      { value: "general_information", label: "sidebar.general_information", checked: true },
      { value: "adaptation", label: "sidebar.adaptation", checked: true },
    ],
  },
  {
    groupName: "sidebar.additionalInformation",
    items: [
      { value: "description", label: "sidebar.description", checked: false },
      { value: "images", label: "sidebar.images", checked: false },
    ],
  },
];

function renderSettingGroup(group) {
  return `
    <li>
      <a class="app-toggle-sublist" href="#" role="button">
        <span>${escapeHtml(t(group.groupName))}</span>
      </a>

      <ul class="app-sublist is-hidden">
        ${group.items
          .map(
            (item) => `
              <li>
                <label class="app-sublist-item">
                  <input type="checkbox" name="category" value="${escapeHtml(item.value)}" ${item.checked ? "checked" : ""}>
                  <span>${escapeHtml(t(item.label))}</span>
                </label>
              </li>
            `,
          )
          .join("")}
      </ul>
    </li>
  `;
}

export function renderSearchSettings() {
  return `
    <p class="menu-label app-menu-label">🛠 ${t("sidebar.searchSettings")}:</p>

    <ul class="menu-list">
      ${settingGroups.map(renderSettingGroup).join("")}
    </ul>
  `;
}
