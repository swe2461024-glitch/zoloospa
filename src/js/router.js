const DEFAULT_ROUTE = "#/track";

export function initRouter(routes) {
  let cleanup = null; // өмнөх хуудасны цэвэрлэх функц (таймер, газрын зураг гэх мэт)
  let renderId = 0;

  // Одоо нээлттэй хуудасны цэсийг тодруулна
  function markActiveLink(hash) {
    document.querySelectorAll("#topNavbar a.navbar-item[href^='#/']").forEach((link) => {
      link.classList.toggle("is-active", link.getAttribute("href") === hash);
    });
  }

  async function renderRoute() {
    const hash = window.location.hash || DEFAULT_ROUTE;
    const page = routes[hash] || routes["#/404"];
    const id = ++renderId;

    if (cleanup) {
      try {
        cleanup();
      } catch (error) {
        console.error("Page cleanup failed:", error);
      }
      cleanup = null;
    }

    markActiveLink(hash);
    window.scrollTo(0, 0);

    // Хуудас зурах функц нь цэвэрлэх функц буцааж болно.
    const result = await page?.();
    if (typeof result === "function") {
      if (id === renderId) cleanup = result;
      else result(); // хэрэглэгч аль хэдийн өөр хуудас руу шилжсэн
    }
  }

  // Хуудас анх ачаалагдахад renderRoute() ажиллана
  window.addEventListener("load", renderRoute);

  // URL-ийн # хэсэг өөрчлөгдөх бүрд renderRoute() дахин ажиллана
  window.addEventListener("hashchange", renderRoute);
}
