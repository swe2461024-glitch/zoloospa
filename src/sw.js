/* Service worker: аппыг утсанд суулгах боломж олгож, сүлжээ тасарсан үед
   хамгийн сүүлд ачаалсан хувилбарыг нээнэ.
   Стратеги: эхлээд сүлжээнээс (шинэ хувилбар), болохгүй бол кэшээс. */

const CACHE = "bus-tracker-v1";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  // Зөвхөн өөрийн сайтын GET хүсэлтийг кэшлэнэ (газрын зургийн хавтан, Firebase-г оролцуулахгүй)
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true })),
  );
});

// Мэдэгдэл дээр дарахад аппыг нээнэ
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clients) => {
      if (clients.length) return clients[0].focus();
      return self.clients.openWindow("./index.html#/track");
    }),
  );
});
