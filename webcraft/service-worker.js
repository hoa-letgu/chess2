'use strict';
const VERSION='5ee4c83726410470';
let activeCache='bh-shell-'+VERSION;
const scope=new URL(self.registration.scope),manifestURL=new URL('pwa-assets.json',scope);
const allowed=u=>u.origin===scope.origin&&u.pathname.startsWith(scope.pathname)&&!u.search&&!u.hash&&!u.pathname.includes('/api/')&&!u.pathname.includes('/.');
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const response=await fetch(manifestURL,{cache:'no-store'});if(!response.ok)throw Error('Missing PWA asset list');const manifest=await response.json();if(!/^[a-f0-9]{16}$/.test(manifest.version)||!Array.isArray(manifest.files)||manifest.files.length>500)throw Error('Invalid PWA manifest');
  if(manifest.version!==VERSION)throw Error('PWA version changed; retry update');const cache=await caches.open(activeCache);try{for(let i=0;i<manifest.files.length;i+=4)await Promise.all(manifest.files.slice(i,i+4).map(async path=>{const u=new URL(path,scope);if(!allowed(u)||path.includes('..'))throw Error('Invalid PWA asset path');const r=await fetch(u,{cache:'no-store',credentials:'omit',redirect:'error'});if(!r.ok)throw Error('PWA asset unavailable');await cache.put(u,r);}));await cache.put(manifestURL,new Response(JSON.stringify(manifest),{headers:{'Content-Type':'application/json'}}));}catch(e){await caches.delete(activeCache);throw e;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await self.clients.claim();const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});if(clients.length<=1){const keys=(await caches.keys()).filter(k=>k.startsWith('bh-shell-')&&k!==activeCache);for(const key of keys.slice(0,-2))await caches.delete(key);}})()));
self.addEventListener('message',event=>{if(event.data==='BH_ACTIVATE_UPDATE')self.skipWaiting();});
self.addEventListener('fetch',event=>{
  const request=event.request,u=new URL(request.url);if(request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
  if(u.pathname.endsWith('/service-worker.js')||u.pathname.endsWith('/pwa-assets.json'))return;
  event.respondWith((async()=>{if(!activeCache){const keys=(await caches.keys()).filter(k=>k.startsWith('bh-shell-'));activeCache=keys.at(-1);}const cache=activeCache?await caches.open(activeCache):null;
    const path=request.mode==='navigate'?(u.pathname.endsWith('/community/')||u.pathname.endsWith('/community/index.html')?'community/index.html':'index.html'):null;
    if(path){const cached=await cache?.match(new URL(path,scope));if(cached)return cached;}
    const key=new URL(u);key.search='';const cached=allowed(key)?await cache?.match(key):null;if(cached)return cached;return fetch(request);
  })());
});
