import { getLocalizedValue } from "../i18n/i18n.js";

let requirementsCache = null;

// Адууны хоногийн тэжээлийн хэрэгцээ (биеийн жин × ажлын ачаалал)
export async function getFeedRequirements() {
  if (requirementsCache) return requirementsCache;
  const response = await fetch("./data/feedRequirements.json");
  if (!response.ok) {
    throw new Error("Failed to load feed requirements data");
  }
  const data = await response.json();
  requirementsCache = Array.isArray(data) ? data : [];
  return requirementsCache;
}

// { en: "300 kg", mn: "300 кг" } -> "300 kg" (select-ийн value болгон ашиглана)
export function getWeightValue(weight) {
  if (weight && typeof weight === "object") {
    return weight.en || "";
  }
  return weight || "";
}

export function getWeightLabel(weight) {
  return getLocalizedValue(weight);
}

export async function getRequirementByWeightWorkload(weight, workload) {
  const data = await getFeedRequirements();
  return data.find((item) => getWeightValue(item.weight) === weight && item.workload === workload) || null;
}

// Давхардалгүй жингийн сонголтууд: [{ value: "300 kg", label: {en, mn} }, ...]
export async function getRequirementWeightOptions() {
  const data = await getFeedRequirements();
  const weightMap = new Map();
  data.forEach((item) => {
    const value = getWeightValue(item.weight);
    if (!weightMap.has(value)) {
      weightMap.set(value, item.weight);
    }
  });
  return [...weightMap.entries()].map(([value, label]) => ({ value, label }));
}

export async function getWeightObject(weightValue) {
  const data = await getFeedRequirements();
  const item = data.find((row) => getWeightValue(row.weight) === weightValue);
  return item?.weight || weightValue;
}
