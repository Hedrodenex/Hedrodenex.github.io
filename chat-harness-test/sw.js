'use strict';

const BUILD_MANIFEST = {"version":"f551c9d8cb5fe7bd","precache":["./index.html","./manifest.webmanifest?v=f551c9d8cb5fe7bd","./pwa/f551c9d8cb5fe7bd/icon-192.png","./pwa/f551c9d8cb5fe7bd/icon-512.png","./pwa/f551c9d8cb5fe7bd/icon-maskable-192.png","./pwa/f551c9d8cb5fe7bd/icon-maskable-512.png","./pwa/f551c9d8cb5fe7bd/apple-touch-icon.png","./pwa/f551c9d8cb5fe7bd/splash-1206x2622.png","./pwa/f551c9d8cb5fe7bd/splash-1320x2868.png","./pwa/f551c9d8cb5fe7bd/splash-1179x2556.png","./pwa/f551c9d8cb5fe7bd/splash-1290x2796.png","./pwa/f551c9d8cb5fe7bd/splash-1170x2532.png","./pwa/f551c9d8cb5fe7bd/splash-1284x2778.png","./pwa/f551c9d8cb5fe7bd/splash-1125x2436.png","./pwa/f551c9d8cb5fe7bd/splash-1242x2688.png","./pwa/f551c9d8cb5fe7bd/splash-828x1792.png","./pwa/f551c9d8cb5fe7bd/splash-750x1334.png","./pwa/f551c9d8cb5fe7bd/splash-640x1136.png"]};
const CACHE_PREFIX = 'chat-harness-shell-';
const CACHE_NAME = CACHE_PREFIX + BUILD_MANIFEST.version;
const SCOPE_URL = new URL(self.registration.scope);
const INDEX_URL = new URL('./index.html', SCOPE_URL).href;
const SHELL_URLS = new Set(
  BUILD_MANIFEST.precache.map(function(relative){
    return new URL(relative, SCOPE_URL).href;
  })
);

self.addEventListener('install', function(event){
  event.waitUntil((async function(){
    const cache = await caches.open(CACHE_NAME);
    try{
      await cache.addAll(BUILD_MANIFEST.precache.map(function(relative){
        return new Request(new URL(relative, SCOPE_URL).href, { cache: 'reload' });
      }));
    }catch(error){
      await caches.delete(CACHE_NAME);
      throw error;
    }
  })());
});

self.addEventListener('activate', function(event){
  event.waitUntil((async function(){
    const keys = await caches.keys();
    await Promise.all(keys.filter(function(key){
      return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME;
    }).map(function(key){
      return caches.delete(key);
    }));
    await self.clients.claim();
  })());
});

self.addEventListener('message', function(event){
  if(event.data && event.data.type === 'SKIP_WAITING'){
    self.skipWaiting();
  }
});

async function cachedResponse(url, fallbackRequest){
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(url);
  if(cached) return cached;
  return fetch(fallbackRequest);
}

self.addEventListener('fetch', function(event){
  const request = event.request;
  if(request.method !== 'GET') return;
  const url = new URL(request.url);
  if(url.origin !== SCOPE_URL.origin) return;

  if(request.mode === 'navigate'){
    event.respondWith(cachedResponse(INDEX_URL, request));
    return;
  }

  if(SHELL_URLS.has(url.href)){
    event.respondWith(cachedResponse(url.href, request));
  }
});
