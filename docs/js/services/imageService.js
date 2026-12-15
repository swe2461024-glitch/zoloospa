let imageMap = null;

// ./data/images.json файлаас бүх зургийн замыг авна.
export async function loadImages() {
  // Аль хэдийн ачаалагдсан бол дахин ачаалахгүй.
  if (imageMap) return;

  const response = await fetch("./data/images.json");
  if (!response.ok) {
    throw new Error("Failed to load images.json");
  }

  imageMap = await response.json(); // { "01_0001": ["img/horses/01_0001_001.jpg", ...], ... }
}

// "01_0001" --> ["img/horses/01_0001_001.jpg", "img/horses/01_0001_002.jpg"]
export function getImagesByCode(code) {
  return imageMap?.[code] || [];
}
