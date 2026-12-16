import { ROUTES_URL } from "../config.js";
import { buildCumulative, projectOnPath } from "../fn/geo.js";

let cache = null;

/* routes.json-г ачаалж, чиглэл бүрд тооцооллын талбар нэмнэ:
   route.cum     — замын хуримтлагдсан зай
   route.length  — чиглэлийн нийт урт (м)
   stop.at       — буудал чиглэлийн эхнээс хэдэн метрт байгаа */
export async function getRouteData() {
  if (cache) return cache;

  const response = await fetch(ROUTES_URL);
  if (!response.ok) throw new Error(`Failed to load routes: ${response.status}`);
  const data = await response.json();

  data.routes.forEach((route) => {
    route.cum = buildCumulative(route.path);
    route.length = route.cum[route.cum.length - 1];
    let previous = 0;
    route.stops.forEach((stop, index) => {
      if (index === 0) stop.at = 0;
      else if (index === route.stops.length - 1) stop.at = route.length;
      else stop.at = projectOnPath(route.path, route.cum, [stop.lat, stop.lng], previous).along;
      previous = stop.at;
    });
  });

  cache = data;
  return data;
}
