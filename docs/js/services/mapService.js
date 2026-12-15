// SVG газрын зургийг ачаалах
export async function loadMapSvg() {
  const response = await fetch("./img/map.svg");
  if (!response.ok) {
    throw new Error("Failed to load map.svg");
  }
  return await response.text();
}
// Аймгийн нэрээр адууны өгөгдлийг шүүх
export function getHorsesByProvince(horseData, provinceNameEn) {
  if (!Array.isArray(horseData)) return [];
  return horseData.filter((item) => {
    const province = typeof item.province === "object" ? item.province?.en : item.province;
    return province === provinceNameEn;
  });
}
