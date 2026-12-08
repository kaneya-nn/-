// 最小限のサービスワーカー（インストール可能にするため）
// キャッシュはせず、常にネットワークから取得する
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
