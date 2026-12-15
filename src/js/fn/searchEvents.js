import { renderNotification } from "../layouts/notificationLayout.js";
import { renderDataTables } from "../components/dataTables.js";
import { settingGroups } from "../components/searchSettingsSidebar.js";
import { getLocalizedValue, t } from "../i18n/i18n.js";
// group бүрээр бүлэглэсэн code, name авна. Жишээ нь: "Foreign breeds" → [{ code: "04_0002", name: "Arabian" }, ...]. Адуу болон тэжээлийн өгөгдөлд хоёуланд нь ашиглана.
export function buildItemGroups(data) {
  const grouped = new Map(); // Map бол (key → value) хэлбэрээр өгөгдөл хадгалах бүтэц юм. grouped объект үүсгэв.
  for (const item of data) {
    const groupKey = item.group?.en || "Other";
    if (!grouped.has(groupKey)) {
      grouped.set(groupKey, {
        groupName: item.group,
        items: new Map(),
      });
    }
    const groupData = grouped.get(groupKey);
    groupData.items.set(item.code, {
      code: item.code,
      name: item.name,
    });
  }
  return Array.from(grouped.values()).map((group) => ({
    groupName: group.groupName,
    items: Array.from(group.items.values()).sort((a, b) => getLocalizedValue(a.name).localeCompare(getLocalizedValue(b.name))),
  }));
}
let horseData = [];
export function initHorseData(data) {
  horseData = data;
}
// const DEFAULT_TYPES = ["body_measurements", "general_information", "adaptation"];
const DEFAULT_TYPES = settingGroups
  .flatMap((group) => group.items)
  .filter((item) => item.checked)
  .map((item) => item.value);
const DEFAULT_ITEM_COUNT = 4;
let documentEventsBound = false;
// UI дээрх бүх event (click, change, keydown)-уудыг холбож өгдөг функц
export function bindSearchEvents() {
  const searchRoot = document;
  const searchBtn = document.getElementById("searchBtn");
  const searchTxt = document.getElementById("searchTxt");
  if (!searchRoot) return;
  // button дээр товшиж нэрээр хайна.
  searchBtn?.addEventListener("click", handleTextSearch);
  // Текст бичээд Enter товч дарж нэрээр хайна.
  searchTxt?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleTextSearch();
    }
  });
  // itemcode, category checkbox-уудын event
  // document дээрх listener-ийг зөвхөн нэг удаа холбоно (хуудас дахин зурагдахад давхардахгүй).
  if (documentEventsBound) return;
  documentEventsBound = true;
  searchRoot.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (!document.getElementById("resultTbl")) return; // Хайлтын хуудас дээр биш бол алгасна.
    if (target.matches('input[name="itemcode"]')) {
      handleCodeSearch();
      return;
    }
    if (target.matches('input[name="category"]')) {
      rerenderCurrentSelection();
    }
  });
}
// Текст бичиж нэрээр хайх функц
function handleTextSearch() {
  clearCheckedCodes(); // Жагсаалтаас сонгож хайх checkbox-уудыг бүгдийг нь uncheck болгов.
  const keyword = getSearchKeyword(); // input-ээс хайх текстийг авна.
  // Хайх үг хоосон бол анхааруулах мессеж харуулна.
  if (!keyword) {
    setResultHtml(renderNotification(t("notification.enterHorseName")));
    return;
  }
  renderCurrentResults();
}
// Жагсаалтаас сонгож code-оор хайх функц
function handleCodeSearch() {
  const searchTxt = document.getElementById("searchTxt");
  if (searchTxt) {
    searchTxt.value = "";
  }
  const selectedCodes = getSelectedCodes();
  if (!selectedCodes.length) {
    setResultHtml(renderDefaultTables(horseData));
    return;
  }
  renderCurrentResults();
}
function rerenderCurrentSelection() {
  renderCurrentResults();
}
// Жагсаалтаас сонгосон checkbox-уудын code болон input-ээс авсан keyword хоёроор horseData-ыг шүүж харуулна. Хэрэв хоёулаа хоосон бол эхний хэдэн элементийг харуулна.
function renderCurrentResults() {
  const matched = getMatchedItems();
  const selectedTypes = getSelectedTypes();
  setResultHtml(renderDataTables(matched, selectedTypes));
}
// Жагсаалтаас сонгосон checkbox-уудын code болон input-ээс авсан keyword хоёроор horseData-ыг шүүж харуулна. Хэрэв хоёулаа хоосон бол эхний хэдэн элементийг харуулна.
function getMatchedItems() {
  const selectedCodes = getSelectedCodes();
  const keyword = getSearchKeyword();
  if (selectedCodes.length) {
    return horseData.filter((item) => selectedCodes.includes(item.code));
  }
  if (keyword) {
    // 2-оос бага тэмдэгт бол хайхгүй
    if (keyword.length < 2) {
      return [];
    }
    return horseData.filter((item) => {
      const itemName = getLocalizedValue(item.name).toLowerCase();
      // Үгээр хайх
      const words = itemName.split(/\s+/);
      return words.some((word) => word.startsWith(keyword));
    });
  }
  return horseData.slice(0, DEFAULT_ITEM_COUNT);
}
// Хайх үгийг авна. Хэрэв хоосон бол "" гэж авна.
function getSearchKeyword() {
  return document.getElementById("searchTxt")?.value.trim().toLowerCase() || "";
}
// Жагсаалтаас сонгосон checkbox-уудын code утгуудыг массив хэлбэрээр авна. Жишээ нь: ["01_0106", "01_0107", ...]
function getSelectedCodes() {
  return Array.from(document.querySelectorAll('input[name="itemcode"]:checked')).map((checkbox) => checkbox.value);
}
// category-ээс сонгосон бүх checkbox-уудын утгыг авна. Жишээ нь: body_measurements, general_information, adaptation гэх мэт.
function getSelectedTypes() {
  return Array.from(document.querySelectorAll('input[name="category"]:checked')).map((checkbox) => checkbox.value);
}
// Жагсаалтаас сонгож хайх checkbox-уудыг бүгдийг нь uncheck болгох функц.
function clearCheckedCodes() {
  document.querySelectorAll('input[name="itemcode"]:checked').forEach((checkbox) => {
    checkbox.checked = false;
  });
}
// // Үр дүн харуулах хэсэг рүү HTML-ийг гаргана.
function setResultHtml(html) {
  const resultTbl = document.getElementById("resultTbl");
  if (resultTbl) {
    resultTbl.innerHTML = html;
  }
}
// Эхний хэдэн элементийг харуулж байна. DEFAULT_TYPES = ["body_measurements", "general_information", "adaptation"] гэсэн category-үүдийг харуулж байна.
export function renderDefaultTables(data) {
  const defaultItems = data.slice(0, DEFAULT_ITEM_COUNT);
  return renderDataTables(defaultItems, DEFAULT_TYPES);
}
// Overview page-аас шилжихдээ хайх үгийг хадгалсан бол тэр үгээр хайх үйлдлийг автоматаар хийх функц
export function applyPendingSelectedHorsesFromOverview() {
  const raw = sessionStorage.getItem("pendingSelectedHorses");
  if (!raw) return;
  let selectedHorses = [];
  try {
    selectedHorses = JSON.parse(raw);
  } catch (error) {
    console.error("Invalid pendingSelectedHorses:", error);
    sessionStorage.removeItem("pendingSelectedHorses");
    return;
  }
  if (!Array.isArray(selectedHorses) || !selectedHorses.length) {
    sessionStorage.removeItem("pendingSelectedHorses");
    return;
  }
  const searchTxt = document.getElementById("searchTxt");
  const searchSection = document.getElementById("search");
  if (searchTxt) {
    searchTxt.value = "";
  }
  document.querySelectorAll('input[name="itemcode"]').forEach((checkbox) => {
    checkbox.checked = false;
  });
  selectedHorses.forEach((horse) => {
    const checkbox = document.querySelector(`input[name="itemcode"][value="${horse.code}"]`);
    if (checkbox) {
      checkbox.checked = true;
    }
  });
  handleCodeSearch();
  if (searchSection) {
    searchSection.scrollIntoView({ behavior: "smooth" });
  }
  sessionStorage.removeItem("pendingSelectedHorses");
}
