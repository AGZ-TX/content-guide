const CACHE='content-guide-20261218-15'
const files=['./','towns.txt','index.html','shell.js','swipe.js','missions.js','worldwide.js','interactions.js','interactions.css','bundle.js','manifest.webmanifest','icon.svg','icon180.png','icon192.png','icon512.png',
 'style.css','maplibre-gl.css','inter-latin-500.woff2','inter-tight-latin-700.woff2','geist-mono-latin-500.woff2',
 'guide/index.html','guide/app.js','guide/places.js','guide/composition.js','guide/frames.js','guide/montages.js','guide/crowds.js','guide/spots.json','guide/style.css',
 ...Array.from({length:45},(_,i)=>'guide/reels/'+i+'.webp'),
 ...Array.from({length:64},(_,i)=>'guide/daniel/'+i+'.webp'),
 ...Array.from({length:41},(_,i)=>'guide/assets/'+i+'.webp')]
const urls=files.map(x=>new URL(x,self.registration.scope).href)
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('content-guide-')&&k!==CACHE)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 url.search=''
 if(e.request.method!=='GET'||!urls.includes(url.href))return
 e.respondWith(caches.open(CACHE).then(async cache=>(await cache.match(url.href))||fetch(e.request)))
})
