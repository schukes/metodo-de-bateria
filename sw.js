/* Método de Bateria — funciona offline depois da primeira visita.
   Ao publicar uma versão nova do site, troque o número da versão abaixo
   (v1 -> v2) para o app baixar os arquivos novos. */
var CACHE = "metodo-bateria-v2";
var ARQUIVOS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./maskable-512.png",
  "./apple-touch-icon.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ARQUIVOS);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (nomes) {
      return Promise.all(nomes.map(function (nome) {
        return nome === CACHE ? null : caches.delete(nome);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    /* página: tenta a rede primeiro (versão nova), sem internet usa a salva */
    event.respondWith(
      fetch(req).then(function (resp) {
        var copia = resp.clone();
        caches.open(CACHE).then(function (cache) { cache.put("./index.html", copia); });
        return resp;
      }).catch(function () {
        return caches.match("./index.html").then(function (salva) {
          return salva || caches.match("./");
        });
      })
    );
    return;
  }

  /* ícones e manifesto: usa o salvo e atualiza em segundo plano */
  event.respondWith(
    caches.match(req).then(function (salva) {
      var rede = fetch(req).then(function (resp) {
        if (resp && resp.ok) {
          var copia = resp.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copia); });
        }
        return resp;
      }).catch(function () { return salva; });
      return salva || rede;
    })
  );
});
