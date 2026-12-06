const CACHE_NAME="aula-shell-v24";
const CORE_FILES=["./","./index.html","./features.js","./syllabus.js","./ai-worker.js","./manifest.webmanifest","./app-icon.svg"];
self.addEventListener("install",event=>{
 event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(CORE_FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("aula-shell-")&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 const codeOrNavigation=request.mode==="navigate"||request.destination==="script"||request.destination==="style"||/\.(?:js|css|webmanifest|svg)$/i.test(url.pathname);
 if(codeOrNavigation){
  event.respondWith(fetch(request,{cache:"no-store"}).then(response=>{
   if(response&&response.ok)caches.open(CACHE_NAME).then(cache=>cache.put(request,response.clone()));
   return response;
  }).catch(()=>caches.match(request).then(cached=>cached||caches.match("./index.html"))));
  return;
 }
 event.respondWith(caches.match(request).then(cached=>{
  if(cached)return cached;
  return fetch(request).then(response=>{
   if(response&&response.ok)caches.open(CACHE_NAME).then(cache=>cache.put(request,response.clone()));
   return response;
  });
 }));
});