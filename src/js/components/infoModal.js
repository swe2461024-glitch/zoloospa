import { escapeHtml } from "../fn/format.js";
import { getLocalizedValue, t } from "../i18n/i18n.js";
// Аймгийн мэдээлэл болон адууны жагсаалт харуулах modal
export function renderInfoModal() {
  return `
    <div class="modal" id="infoModal">
      <div class="modal-background"></div>
      <div class="modal-card">
        <header class="modal-card-head">
          <p class="modal-card-title" id="modalTitle">
            ${t("modal.province")}
          </p>
          <button class="delete" aria-label="close"></button>
        </header>
        <section class="modal-card-body">
          <div id="modalContent">
            ${t("modal.informationWillAppear")}
          </div>
        </section>
        <footer class="modal-card-foot is-flex is-justify-content-space-between">
          <div>
            <span
              id="selectedCount"
              class="tag is-warning is-light is-medium">
              0 ${t("modal.selected")}
            </span>
          </div>
          <div class="buttons">
            <button
              class="button is-link is-small"
              id="clearHorsesBtn"
              type="button">
              ${t("modal.clear")}
            </button>
            <button
              class="button is-link is-small"
              id="selectAllHorsesBtn"
              type="button">
              ${t("modal.selectAll")}
            </button>
            <button
              class="button is-primary is-small"
              id="searchSelectedHorsesBtn"
              type="button">
              ${t("modal.search")}
            </button>
            <button
              class="button modal-close-btn is-dark is-small"
              type="button">
              ${t("modal.close")}
            </button>
          </div>
        </footer>
      </div>
    </div>
  `;
}
// Modal дотор адууны жагсаалтыг checkbox хэлбэрээр гаргах
export function renderModalHorseList(horses) {
  return `
    <div class="content">
      ${horses
        .map((horse) => {
          const safeCode = escapeHtml(horse.code);
          const safeName = escapeHtml(getLocalizedValue(horse.name));
          return `
            <label class="checkbox is-block mb-2 app-sublist-item">
              <input
                type="checkbox"
                class="overview-horse-checkbox"
                value="${safeCode}"
                data-name="${safeName}"
              />
              <span>${safeName}</span>
            </label>
          `;
        })
        .join("")}
    </div>
  `;
}
// Сонгогдсон checkbox-ийн тоог шинэчилнэ
function updateSelectedCount() {
  const count = document.querySelectorAll(".overview-horse-checkbox:checked").length;
  const el = document.getElementById("selectedCount");
  if (el) {
    el.textContent = `${count} ${t("modal.selected")}`;
  }
}

// Modal нээх
export function openModal({ title, content }) {
  const modal = document.getElementById("infoModal");
  const titleEl = document.getElementById("modalTitle");
  const contentEl = document.getElementById("modalContent");
  if (!modal || !titleEl || !contentEl) return;
  titleEl.textContent = title;
  contentEl.innerHTML = content;
  modal.classList.add("is-active");
  // count reset
  setTimeout(() => {
    updateSelectedCount();
  }, 0);
}
// Modal хаах
export function closeModal() {
  const modal = document.getElementById("infoModal");
  if (modal) {
    modal.classList.remove("is-active");
  }
}
// Modal-ийн event-үүдийг холбоно
export function bindModalEvents() {
  const modal = document.getElementById("infoModal");
  if (!modal) return;
  const bg = modal.querySelector(".modal-background");
  const deleteBtn = modal.querySelector(".delete");
  const closeBtn = modal.querySelector(".modal-close-btn");
  const selectAllBtn = modal.querySelector("#selectAllHorsesBtn");
  const searchSelectedBtn = modal.querySelector("#searchSelectedHorsesBtn");
  const clearBtn = modal.querySelector("#clearHorsesBtn");
  bg?.addEventListener("click", closeModal);
  deleteBtn?.addEventListener("click", closeModal);
  closeBtn?.addEventListener("click", closeModal);
  // checkbox өөрчлөгдөх үед count update
  modal.addEventListener("change", (e) => {
    if (!e.target.classList.contains("overview-horse-checkbox")) return;
    updateSelectedCount();
  });
  // Clear all checkboxes
  clearBtn?.addEventListener("click", () => {
    document.querySelectorAll(".overview-horse-checkbox").forEach((checkbox) => {
      checkbox.checked = false;
    });
    updateSelectedCount();
  });
  // Select all checkboxes
  selectAllBtn?.addEventListener("click", () => {
    document.querySelectorAll(".overview-horse-checkbox").forEach((checkbox) => {
      checkbox.checked = true;
    });
    updateSelectedCount();
  });
  // Сонгосон адуунуудыг Хайлт хуудсанд дамжуулна
  searchSelectedBtn?.addEventListener("click", () => {
    const checkedHorses = Array.from(document.querySelectorAll(".overview-horse-checkbox:checked")).map((input) => ({
      code: input.value,
      name: input.dataset.name,
    }));
    if (!checkedHorses.length) {
      alert(t("notification.selectAtLeastOneHorse"));
      return;
    }
    sessionStorage.setItem("pendingSelectedHorses", JSON.stringify(checkedHorses));
    closeModal();
    window.location.hash = "#/search";
  });
}
