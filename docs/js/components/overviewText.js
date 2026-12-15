// Танилцуулгын текст хэсгийг дүрслэх. txt.json доторх хоосон мөрөөр тусгаарласан хэсэг бүрийг нэг догол мөр болгоно.
import { getTxt } from "../services/txtService.js";
import { escapeHtml } from "../fn/format.js";
export function renderOverviewText(lang = "en") {
  const paragraphs = getTxt(lang, "overviewText")
    .split(/\n\s*\n/)
    .filter(Boolean);
  return `
    <div class="app-overview-text">
      ${paragraphs.map((text) => `<p class="app-txt">${escapeHtml(text)}</p>`).join("")}
    </div>
  `;
}
