import { DATA_MODE, LOCAL_HORSES_URL, API_HORSES_URL } from "../config.js";

let horseCache = null;

// Адууны үүлдэр, омгийн JSON өгөгдлийг авна. Нэг удаа ачаалаад cache-д хадгална.
export async function getHorses() {
  if (horseCache) {
    return horseCache;
  }

  const url = DATA_MODE === "api" ? API_HORSES_URL : LOCAL_HORSES_URL;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to load horses data");
  }

  horseCache = await response.json();
  return horseCache;
}
