/* Paraíso del Pinar — service worker básico.
   Red primero para la página (nunca servir una versión vieja si hay conexión);
   caché solo como reserva sin conexión. Los datos y cualquier origen externo
   pasan directos, sin cachear: los datos siempre son los de la base de datos.
   Iconos PNG: se guardan decodificados desde su .b64 para que la pantalla de
   inicio tenga el logo aunque el servidor aún no sirva el PNG directo. */
var CACHE="paraiso-del-pinar-v20-google-preview-20261219";
var CORE=["./","./index.html","./manifest.webmanifest","./icon.svg"];
var ICONS=["../diario/apple-touch-icon.png","../diario/icon-192.png","../diario/icon-512.png"];
function iconResponse(path){
  return fetch(path+".b64",{cache:"no-cache"}).then(function(r){
    if(!r.ok)throw new Error("icon b64 "+r.status);
    return r.text();
  }).then(function(t){
    var bin=atob(t.trim()),b=new Uint8Array(bin.length);
    for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
    return new Response(b,{headers:{"Content-Type":"image/png","Cache-Control":"public, max-age=86400"}});
  });
}
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(CORE.map(function(u){return fetch(u,{cache:"no-store"}).then(function(r){if(r.ok)return c.put(u,r)}).catch(function(){})})).then(function(){
      return Promise.all(ICONS.map(function(p){
        return iconResponse(p).then(function(res){return c.put(p,res)}).catch(function(){});
      }));
    });
  }).then(function(){return self.skipWaiting()}));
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
  var icon=ICONS.filter(function(p){return url.pathname.endsWith(p.slice(1))})[0];
  if(icon){
    e.respondWith(caches.match(icon).then(function(hit){
      if(hit)return hit;
      return fetch(req).then(function(res){
        if(res.ok)return res;
        return iconResponse(icon).then(function(png){
          var copy=png.clone();
          caches.open(CACHE).then(function(c){c.put(icon,copy)});
          return png;
        });
      }).catch(function(){return iconResponse(icon)});
    }));
    return;
  }
  if(req.mode==="navigate"){
    e.respondWith(fetch(req.url,{cache:"no-store"}).then(function(res){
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
