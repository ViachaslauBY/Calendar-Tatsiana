const CACHE_NAME = 'tanya-v3';
const ASSETS = [
  './',
  './index.html',
  './css/normalize.css',
  './css/style.css',
  './js/main.js',
  './manifest.json',
  './img/icon-earnings.png',
  './img/icon-mode.png',
  './img/icon-penalty.png',
  './img/icon-vacation.png',
  './img/calendar_icon_192x192.png',
  './img/icon-work.png',
  './img/icon-charts.png',
  './img/icon-goal.png',
  './img/icon-avg.png',
  './img/icon-weekly.png',
  './img/icon-record.png'
];

// Установка — кэшируем файлы
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS).catch(err => {
        console.warn('Не все файлы закэшированы:', err);
      });
    })
  );
  self.skipWaiting();
});

// Активация — удаляем старые кэши
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

// Перехват запросов
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request);
    })
  );
});