import { escapeHtml } from "../fn/format.js";
import { t, getLocalizedValue } from "../i18n/i18n.js";
import {
  getFeedRequirements,
  getRequirementByWeightWorkload,
  getRequirementWeightOptions,
  getWeightLabel,
  getWeightObject,
} from "../services/feedRequirementService.js";
import { renderCalculationInfo } from "../components/calculationInfo.js";
import { renderTable } from "../layouts/tableLayout.js";

/* Тооцоолох үзүүлэлтүүд.
   id    = HTML id болон data-* attribute-д ашиглах товч нэр
   group = feeds.json / feedRequirements.json доторх бүлгийн нэр
   key   = тухайн бүлэг доторх талбарын нэр (1 кг тэжээлд ногдох хэмжээ) */
const MACROS = [
  { id: "dm", group: "composition", key: "Dry matter (kg)" },
  { id: "de", group: "composition", key: "Digestible energy (Mcal)" },
  { id: "cp", group: "composition", key: "Crude protein (g)" },
];
const MINERALS = [
  { id: "ca", group: "minerals", key: "Calcium (g)" },
  { id: "p", group: "minerals", key: "Phosphorus (g)" },
  { id: "mg", group: "minerals", key: "Magnesium (g)" },
  { id: "k", group: "minerals", key: "Potassium (g)" },
];
const ALL = [...MACROS, ...MINERALS];
const WORKLOADS = ["maintenance", "light", "moderate", "heavy"];
const DEFAULT_AMOUNT = 1; // кг

// Хэрэглэгчийн оруулсан хэмжээг (кг) тэжээл нэмэх/хасахад хадгалж үлдэнэ. code -> amount
const amounts = new Map();

function getValue(feed, nutrient) {
  return Number(feed?.[nutrient.group]?.[nutrient.key] ?? 0);
}
function getAmount(code) {
  return amounts.has(code) ? amounts.get(code) : DEFAULT_AMOUNT;
}
function formatPercent(intake, requirement) {
  if (!requirement || requirement <= 0) return "";
  return `${((intake / requirement) * 100).toFixed(1)}%`;
}
function removeButton(feed) {
  return `
    <button type="button" class="button is-small is-danger is-light remove-row-btn" data-code="${escapeHtml(feed.code)}">
      ×
    </button>
  `;
}
// Нэг үзүүлэлтийн багана: тэжээл бүрийн (1 кг-д ногдох хэмжээ × оруулсан кг)
function nutrientColumn(nutrient) {
  return {
    label: t(`feed.${nutrient.key}`),
    thClass: "has-text-right",
    tdClass: "has-text-right",
    render: (feed) => {
      const value = getValue(feed, nutrient) * getAmount(feed.code);
      return `<span id="${nutrient.id}-${escapeHtml(feed.code)}">${value.toFixed(2)}</span>`;
    },
  };
}
// Хүснэгтийн доод хэсэг: Нийт, Хэрэгцээ, Хэрэгцээний хувь
function footerCells(nutrients, prefix) {
  return nutrients.map((n) => `<td id="${prefix}-${n.id}" class="has-text-right"></td>`).join("");
}
function renderWeightOptions(weightOptions = [], selectedWeight = "") {
  return `
    <option value="" ${!selectedWeight ? "selected" : ""} disabled>${t("form.weight")}</option>
    ${weightOptions
      .map(
        (weight) => `
          <option value="${escapeHtml(weight.value)}" ${selectedWeight === weight.value ? "selected" : ""}>
            ${escapeHtml(getWeightLabel(weight.label))}
          </option>
        `,
      )
      .join("")}
  `;
}
function renderWorkloadOptions(selectedWorkload = "") {
  return `
    <option value="" ${!selectedWorkload ? "selected" : ""} disabled>${t("form.workload")}</option>
    ${WORKLOADS.map(
      (workload) => `
        <option value="${workload}" ${selectedWorkload === workload ? "selected" : ""}>
          ${t(`form.${workload}`)}
        </option>
      `,
    ).join("")}
  `;
}
// 1-р хүснэгт: хуурай бодис, энерги, уураг. Хэмжээ оруулах input болон жин/ачаалал сонгох select энд байна.
function renderMacrosTable(selectedFeeds, weightOptions, selectedWeight, selectedWorkload) {
  return renderTable({
    title: t("calculation.macroTitle"),
    rows: selectedFeeds,
    columns: [
      { label: t("table.feedName"), render: (feed) => escapeHtml(getLocalizedValue(feed.name)) },
      {
        label: `${t("calculation.amount")} (${t("calculation.kg")})`,
        render: (feed) => {
          const code = escapeHtml(feed.code);
          const data = ALL.map((n) => `data-${n.id}="${getValue(feed, n)}"`).join(" ");
          return `
            <input id="amount-${code}" class="input is-small amount-input" type="number" min="0" step="0.1"
              value="${getAmount(feed.code)}" data-code="${code}" ${data} />
          `;
        },
      },
      ...MACROS.map(nutrientColumn),
      { label: "", tdClass: "has-text-centered", render: removeButton },
    ],
    footer: `
      <tr class="has-background-light has-text-weight-semibold">
        <td>${t("calculation.total")}</td>
        <td id="total-amount" class="has-text-right"></td>
        ${footerCells(MACROS, "total")}
        <td></td>
      </tr>
      <tr class="has-text-weight-semibold">
        <td>
          <div class="select is-small is-fullwidth">
            <select id="requirement-weight">${renderWeightOptions(weightOptions, selectedWeight)}</select>
          </div>
        </td>
        <td>
          <div class="select is-small is-fullwidth">
            <select id="requirement-workload">${renderWorkloadOptions(selectedWorkload)}</select>
          </div>
        </td>
        ${footerCells(MACROS, "req")}
        <td></td>
      </tr>
      <tr>
        <td colspan="2" class="has-text-centered has-text-weight-semibold">${t("calculation.percentRequirement")}</td>
        ${footerCells(MACROS, "percent")}
        <td></td>
      </tr>
    `,
  });
}
// 2-р хүснэгт: эрдэс бодис (Ca, P, Mg, K)
function renderMineralsTable(selectedFeeds) {
  return renderTable({
    title: t("calculation.microTitle"),
    rows: selectedFeeds,
    columns: [
      { label: t("table.feedName"), render: (feed) => escapeHtml(getLocalizedValue(feed.name)) },
      {
        label: `${t("calculation.amount")} (${t("calculation.kg")})`,
        tdClass: "has-text-right",
        render: (feed) => `<span id="micro-amount-${escapeHtml(feed.code)}">${getAmount(feed.code).toFixed(2)}</span>`,
      },
      ...MINERALS.map(nutrientColumn),
      { label: "", tdClass: "has-text-centered", render: removeButton },
    ],
    footer: `
      <tr class="has-background-light has-text-weight-semibold">
        <td>${t("calculation.total")}</td>
        <td id="micro-total-amount" class="has-text-right"></td>
        ${footerCells(MINERALS, "total")}
        <td></td>
      </tr>
      <tr class="has-text-weight-semibold">
        <td id="selected-weight-micro"></td>
        <td id="selected-workload-micro"></td>
        ${footerCells(MINERALS, "req")}
        <td></td>
      </tr>
      <tr>
        <td colspan="2" class="has-text-centered has-text-weight-semibold">${t("calculation.percentRequirement")}</td>
        ${footerCells(MINERALS, "percent")}
        <td></td>
      </tr>
    `,
  });
}
export function renderCalculationTable(selectedFeeds = [], weightOptions = [], selectedWeight = "", selectedWorkload = "") {
  if (!selectedFeeds.length) return renderCalculationInfo();
  return `
    <div id="calculationTableWrap" class="mt-4">
      ${renderMacrosTable(selectedFeeds, weightOptions, selectedWeight, selectedWorkload)}
      ${renderMineralsTable(selectedFeeds)}
    </div>
  `;
}
// Бүх мөрийн (1 кг-д ногдох хэмжээ × кг)-ийг нэмж нийлбэрийг гаргана.
function collectTotals(container = document) {
  const totals = { amount: 0 };
  ALL.forEach((n) => (totals[n.id] = 0));
  container.querySelectorAll(".amount-input").forEach((input) => {
    const amount = Number(input.value) || 0;
    totals.amount += amount;
    ALL.forEach((n) => {
      totals[n.id] += (Number(input.dataset[n.id]) || 0) * amount;
    });
  });
  return totals;
}
// Хэмжээ өөрчлөгдөхөд тухайн мөрийн утгуудыг шинэчилнэ.
function updateRowValues(input) {
  const code = input.dataset.code;
  const amount = Number(input.value) || 0;
  ALL.forEach((n) => {
    const value = (Number(input.dataset[n.id]) || 0) * amount;
    document.getElementById(`${n.id}-${code}`)?.replaceChildren(value.toFixed(2));
  });
  document.getElementById(`micro-amount-${code}`)?.replaceChildren(amount.toFixed(2));
}
function setText(container, selector, value) {
  const el = container.querySelector(selector);
  if (el) el.textContent = value;
}
export function updateTotals(container = document) {
  const totals = collectTotals(container);
  setText(container, "#total-amount", totals.amount.toFixed(2));
  setText(container, "#micro-total-amount", totals.amount.toFixed(2));
  ALL.forEach((n) => setText(container, `#total-${n.id}`, totals[n.id].toFixed(2)));
}
// Сонгосон жин, ачааллын хоногийн хэрэгцээ болон түүний хэдэн хувийг хангаж буйг харуулна.
export async function updateRequirementSummary(container = document) {
  const weight = container.querySelector("#requirement-weight")?.value || "";
  const workload = container.querySelector("#requirement-workload")?.value || "";
  const totals = collectTotals(container);
  if (!weight || !workload) {
    setText(container, "#selected-weight-micro", "");
    setText(container, "#selected-workload-micro", "");
    ALL.forEach((n) => {
      setText(container, `#req-${n.id}`, "");
      setText(container, `#percent-${n.id}`, "");
    });
    return;
  }
  const requirement = await getRequirementByWeightWorkload(weight, workload);
  setText(container, "#selected-weight-micro", getLocalizedValue(await getWeightObject(weight)));
  setText(container, "#selected-workload-micro", t(`form.${workload}`));
  ALL.forEach((n) => {
    const required = getValue(requirement, n);
    setText(container, `#req-${n.id}`, required.toFixed(2));
    setText(container, `#percent-${n.id}`, formatPercent(totals[n.id], required));
  });
}
function bindRequirementEvents(container) {
  ["#requirement-weight", "#requirement-workload"].forEach((selector) => {
    container.querySelector(selector)?.addEventListener("change", async () => {
      await updateRequirementSummary(container);
    });
  });
}
function bindAmountEvents(container) {
  container.querySelectorAll(".amount-input").forEach((input) => {
    input.addEventListener("input", async () => {
      amounts.set(input.dataset.code, Number(input.value) || 0);
      updateRowValues(input);
      updateTotals(container);
      await updateRequirementSummary(container);
    });
  });
}
function bindRemoveEvents(container, feedData) {
  container.querySelectorAll(".remove-row-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const code = button.dataset.code;
      const checkbox = document.querySelector(`input[name="itemcode"][value="${code}"]`);
      if (checkbox) checkbox.checked = false;
      await refreshCalculationTable(feedData);
    });
  });
}
// Sidebar-т сонгогдсон тэжээлүүдээр хүснэгтийг дахин зурна.
export async function refreshCalculationTable(feedData) {
  const checkedCodes = [...document.querySelectorAll('input[name="itemcode"]:checked')].map((el) => el.value);
  const selectedFeeds = checkedCodes.map((code) => feedData.find((feed) => feed.code === code)).filter(Boolean);
  const resultBox = document.getElementById("resultCalculatedTbl");
  if (!resultBox) return;
  // Сонголтоос хасагдсан тэжээлийн хадгалсан хэмжээг арилгана.
  [...amounts.keys()].filter((code) => !checkedCodes.includes(code)).forEach((code) => amounts.delete(code));
  const currentWeight = resultBox.querySelector("#requirement-weight")?.value || "";
  const currentWorkload = resultBox.querySelector("#requirement-workload")?.value || "";
  const weightOptions = await getRequirementWeightOptions();
  resultBox.innerHTML = renderCalculationTable(selectedFeeds, weightOptions, currentWeight, currentWorkload);
  bindAmountEvents(resultBox);
  bindRemoveEvents(resultBox, feedData);
  bindRequirementEvents(resultBox);
  updateTotals(resultBox);
  await updateRequirementSummary(resultBox);
}
export async function preloadFeedRequirements() {
  await getFeedRequirements();
}
