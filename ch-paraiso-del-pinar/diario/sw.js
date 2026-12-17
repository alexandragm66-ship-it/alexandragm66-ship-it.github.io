/* Paraíso del Pinar — service worker básico.
   Red primero para la página (nunca servir una versión vieja si hay conexión);
   caché solo como reserva sin conexión. Los datos y cualquier origen externo
   pasan directos, sin cachear: los datos siempre son los de la base de datos. */
var CACHE="paraiso-del-pinar-v12-icono-logo-20261217";
var CORE=["./","./index.html","./manifest.webmanifest","./icon.svg","./apple-touch-icon.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(CORE)}).then(function(){return self.skipWaiting()}));
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}));
});
self.addEventListener("fetch",function(e){
  var req=e.request;
  if(req.method!=="GET")return;
  var url=new URL(req.url);
  if(url.origin!==self.location.origin)return; /* Datos, fuentes, etc.: directo */
  if(req.mode==="navigate"){
    e.respondWith(fetch(req).then(function(res){
      var copy=res.clone();
      caches.open(CACHE).then(function(c){c.put("./index.html",copy)});
      return res;
    }).catch(function(){return caches.match("./index.html")}));
    return;
  }
  e.respondWith(caches.match(req).then(function(hit){
    var net=fetch(req).then(function(res){
      if(res.ok){var copy=res.clone();caches.open(CACHE).then(function(c){c.put(req,copy)})}
      return res;
    }).catch(function(){return hit});
    return hit||net;
  }));
});
