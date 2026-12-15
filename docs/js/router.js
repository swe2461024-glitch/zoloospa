export function initRouter(routes) {
  function renderRoute() {
    const hash = window.location.hash || "#/overview";
    const page = routes[hash];

    // Тохирох хуудас байвал зурна, байхгүй бол 404 хуудсыг зурна.
    if (page) page();
    else routes["#/404"]?.();
  }

  // Хуудас анх ачаалагдахад renderRoute() ажиллана
  window.addEventListener("load", renderRoute);

  // URL-ийн # хэсэг өөрчлөгдөх бүрд renderRoute() дахин ажиллана
  window.addEventListener("hashchange", renderRoute);
}
