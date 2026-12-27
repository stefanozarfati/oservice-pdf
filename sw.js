// La versione e' la stessa che si legge in Home ("Versione NN"): un numero
// solo, usato per il nome della cache e per l'aggiornamento automatico.
const VERSIONE='66';
const CACHE='oservice-suite-v'+VERSIONE;
const ASSETS=[
  './','./index.html','./attestati.html','./impaginatore.html','./comprimi.html','./classifiche.html','./retro-foto-orienteering.html','./modifica-pdf.html','./font.html','./volantini.html','./correggi-stampa.html','./manifest.json',
  './gs/gs.js',  // gs.wasm (~15MB) NON in precache: cache-first al primo uso
  './lib/pdfium/pdfium.js',  // pdfium.wasm (~4,6MB) NON in precache: cache-first al primo uso (come gs.wasm)
  './versione.js','./lib/pdf-lib-bundle.js','./lib/fontkit.js','./lib/font-manager.js',
  './icon-192.png','./icon-512.png','./icon-512-maskable.png',
  './tesseract/tesseract.min.js','./tesseract/worker.min.js','./tesseract/ita.traineddata',
  './tesseract/core/tesseract-core-simd-lstm.wasm','./tesseract/core/tesseract-core-simd-lstm.wasm.js',
  './tesseract/core/tesseract-core-lstm.wasm','./tesseract/core/tesseract-core-lstm.wasm.js',
  './pdfjs/pdf.min.js','./pdfjs/pdf.worker.min.js',
  './fonts/manifest.json',
  // I font della Suite si caricano SEMPRE come .ttf (fonts/manifest.json e font-manager.js):
  // pdf-lib non sa incorporare un .woff2, e nessuno li chiede. In cache vanno quelli veri.
  './fonts/cinzel/cinzel-400.ttf','./fonts/cinzel/cinzel-700.ttf',
  './fonts/allura/allura-400.ttf',
  './fonts/abril-fatface/abril-fatface-400.ttf',
  './fonts/playfair-display/playfair-display-400.ttf','./fonts/playfair-display/playfair-display-400i.ttf',
  './fonts/playfair-display/playfair-display-700.ttf','./fonts/playfair-display/playfair-display-700i.ttf',
  './fonts/lora/lora-400.ttf','./fonts/lora/lora-400i.ttf',
  './fonts/lora/lora-700.ttf','./fonts/lora/lora-700i.ttf',
  './fonts/cormorant-garamond/cormorant-garamond-400.ttf','./fonts/cormorant-garamond/cormorant-garamond-400i.ttf',
  './fonts/cormorant-garamond/cormorant-garamond-700.ttf','./fonts/cormorant-garamond/cormorant-garamond-700i.ttf',
  './fonts/pt-serif/pt-serif-400.ttf','./fonts/pt-serif/pt-serif-400i.ttf',
  './fonts/pt-serif/pt-serif-700.ttf','./fonts/pt-serif/pt-serif-700i.ttf',
  './fonts/open-sans/open-sans-400.ttf','./fonts/open-sans/open-sans-400i.ttf',
  './fonts/open-sans/open-sans-700.ttf','./fonts/open-sans/open-sans-700i.ttf',
  './fonts/montserrat/montserrat-400.ttf','./fonts/montserrat/montserrat-400i.ttf',
  './fonts/montserrat/montserrat-700.ttf','./fonts/montserrat/montserrat-700i.ttf',
  './fonts/oswald/oswald-400.ttf','./fonts/oswald/oswald-700.ttf',
  './fonts/roboto-mono/roboto-mono-400.ttf','./fonts/roboto-mono/roboto-mono-400i.ttf',
  './fonts/roboto-mono/roboto-mono-700.ttf','./fonts/roboto-mono/roboto-mono-700i.ttf',
  './fonts/dancing-script/dancing-script-400.ttf','./fonts/dancing-script/dancing-script-700.ttf',
  './fonts/sacramento/sacramento-400.ttf'
];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('message',e=>{ if(e.data==='aggiornati')self.skipWaiting(); });

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  // Questi due non si mettono MAI in cache: sono quelli che segnalano le novita'.
  if(url.pathname.indexOf('versione.json')>=0||url.pathname.indexOf('versione.js')>=0)return;
  const isHTML = e.request.mode==='navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/') || url.pathname==='';
  if(isHTML){
    // network-first: quando online prende sempre la versione aggiornata; offline ripiega sulla cache
    e.respondWith(
      // cache:'no-cache' = chiede sempre al server se la pagina è cambiata, invece di usare la copia
      // tenuta dal browser per 10 minuti (GitHub Pages manda max-age=600)
      fetch(e.request,{cache:'no-cache'}).catch(()=>fetch(e.request)).then(resp=>{
        if(resp.ok){const cp=resp.clone();caches.open(CACHE).then(c=>{try{c.put(e.request,cp);}catch(_){}});}
        return resp;
      }).catch(()=>caches.match(e.request).then(r=>r||caches.match('./index.html')))
    );
  } else {
    // cache-first per i file statici pesanti (tesseract, pdfjs, librerie, icone)
    e.respondWith(
      caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{
        if(resp.ok){const cp=resp.clone();caches.open(CACHE).then(c=>{try{c.put(e.request,cp);}catch(_){}});}
        return resp;
      }).catch(()=>r))
    );
  }
});
