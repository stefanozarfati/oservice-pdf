// AGGIORNAMENTO AUTOMATICO — condiviso da tutte le pagine della suite.
// Ogni pagina porta il proprio timbro in window.VERSIONE; qui si confronta
// con versione.json sul server. Se differisce: cache svuotate, service
// worker aggiornato, pagina ricaricata. Una volta sola, mai in ciclo.
(function () {
  if (!window.VERSIONE) return;

  async function controllaVersione() {
    try {
      const r = await fetch('versione.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      if (!d.versione || d.versione === window.VERSIONE) return;
      if (sessionStorage.getItem('ricaricata') === d.versione) return;
      sessionStorage.setItem('ricaricata', d.versione);

      // Le cache NON si cancellano da qui. Ci pensa gia' il service worker: a ogni
      // versione cambia nome alla sua cache, la riempie in 'install' e cancella le
      // vecchie in 'activate'. Cancellarle qui lasciava la Suite SENZA copia offline
      // tutte le volte che il service worker nuovo era gia' attivo (altra scheda, o
      // pagina ripresa dalla cache con il timbro vecchio): update() non trovava niente
      // da installare e la cache restava vuota fino alla pubblicazione dopo.
      // Riprodotto il 27/12/2026: 68 file in cache diventati 1, e in gara senza rete
      // nessuno strumento si sarebbe aperto.
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          if (reg.waiting) reg.waiting.postMessage('aggiornati');
          await reg.update();
          // Si aspetta che il service worker nuovo sia davvero attivo (al massimo 8 secondi):
          // ricaricando subito, la pagina arrivava nuova dalla rete ma i file statici (librerie,
          // font) ancora dalla cache vecchia, e per un giro giravano disallineati.
          const nuovo = reg.installing || reg.waiting;
          if (nuovo) await new Promise(function (fatto) {
            const scadenza = setTimeout(fatto, 8000);
            nuovo.addEventListener('statechange', function () {
              if (nuovo.state === 'activated' || nuovo.state === 'redundant') { clearTimeout(scadenza); fatto(); }
            });
          });
        }
      }
      location.reload();
    } catch (e) { /* senza rete non si aggiorna: l'app funziona lo stesso */ }
  }

  window.controllaVersione = controllaVersione;
  controllaVersione();
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') controllaVersione();
  });
})();
