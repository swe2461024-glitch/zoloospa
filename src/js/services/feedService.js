import { DATA_MODE, LOCAL_FEEDS_URL, API_FEEDS_URL } from "../config.js";

let feedCache = null;

// Тэжээлийн найрлагын JSON өгөгдлийг авна (1 кг тэжээлд ногдох хэмжээ).
export async function getFeeds() {
  if (feedCache) {
    return feedCache;
  }

  const url = DATA_MODE === "api" ? API_FEEDS_URL : LOCAL_FEEDS_URL;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to load feeds data");
  }

  feedCache = await response.json();
  return feedCache;
}
