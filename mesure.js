// Mesure d'audience F4MAK : sans cookie, sans identifiant gardé, sans contenu de formulaire.
// Si le serveur ne répond pas, le site continue normalement.
(() => {
  'use strict';
  const SERVEUR = 'https://philippe-serveur.tail6a5d37.ts.net:8443/public/mesure';
  const CLE = 'f4mak-mesure';                    // ne contient que le refus, jamais un identifiant
  let refus = false, vue = '', cumul = 0, depuis = null, envoye = 0;
  window.f4makMesure = () => {};
  try {
    const gh = location.hostname === 'philippe51000.github.io' && location.pathname.startsWith('/f4mak');
    if (!gh && location.hostname !== 'f4mak.fr') return;

    // Opposition : ?mesure=non (ou la case de la page Confidentialité) ; ?mesure=oui l'annule.
    const url = new URL(location.href), choix = url.searchParams.get('mesure');
    const garder = non => { refus = non; try { if (non) localStorage.setItem(CLE, 'non'); else localStorage.removeItem(CLE); } catch {} };
    if (choix === 'non' || choix === 'oui') {
      garder(choix === 'non');
      url.searchParams.delete('mesure');
      history.replaceState(history.state, '', url);
    } else { try { refus = localStorage.getItem(CLE) === 'non'; } catch {} }
    const signal = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';   // choix déjà exprimé dans le navigateur
    for (const c of document.querySelectorAll('input[data-mesure-refus]')) {
      c.checked = refus || signal; c.disabled = signal;
      c.addEventListener('change', () => { garder(c.checked); for (const a of document.querySelectorAll('input[data-mesure-refus]')) a.checked = c.checked; });
    }
    if (signal || navigator.webdriver) return;

    const envoyer = d => {
      if (refus) return;
      try {
        fetch(SERVEUR, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(d),
          keepalive: true, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }).catch(() => {});
      } catch {}
    };
    const ouvrir = origine => {
      vue = Array.from(crypto.getRandomValues(new Uint8Array(8)), o => o.toString(16).padStart(2, '0')).join('');   // valable pour cette page ouverte seulement
      cumul = 0; envoye = 0; depuis = document.hidden ? null : performance.now();
      envoyer({ t: 'vue', p: location.pathname.replace(/^\/f4mak/, '').toLowerCase() || '/', v: vue, r: origine });
    };
    const duree = () => {
      const s = Math.round((cumul + (depuis === null ? 0 : performance.now() - depuis)) / 1000);
      if (vue && s > envoye) { envoye = s; envoyer({ t: 'presence', v: vue, s }); }
    };
    const clic = nom => envoyer({ t: 'clic', e: nom });
    window.f4makMesure = clic;

    const demarrer = () => {
      let origine = '';                          // domaine seul : jamais l'adresse complète ni ses paramètres
      try { const h = new URL(document.referrer).hostname; if (h !== location.hostname) origine = h; } catch {}
      ouvrir(origine);
      setInterval(() => { if (!document.hidden) duree(); }, 60000);
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { duree(); if (depuis !== null) cumul += performance.now() - depuis; depuis = null; }
        else depuis = performance.now();
      });
      addEventListener('pagehide', duree);
      addEventListener('pageshow', e => { if (e.persisted) ouvrir(''); });

      const surClic = e => {
        if (!(e.target instanceof Element) || e.button > 1) return;
        const langue = e.target.closest('.languages button[lang]');
        if (langue && e.type === 'click') { if (langue.lang !== document.documentElement.lang) clic(langue.lang === 'en' ? 'langue_en' : 'langue_fr'); return; }
        const a = e.target.closest('a[href]');
        if (!a || !/^https?:$/.test(a.protocol) || a.hostname === location.hostname) return;
        const est = d => a.hostname === d || a.hostname.endsWith('.' + d);
        clic(est('qrz.com') ? 'qrz' : est('f8kho.fr') ? 'f8kho' : est('ref-51.fr') ? (/adrasec/i.test(a.textContent) ? 'adrasec51' : 'ref51') : 'lien_externe');
      };
      document.addEventListener('click', surClic, true);
      document.addEventListener('auxclick', surClic, true);
      // Seulement le fait qu'une recherche a été lancée : l'indicatif saisi n'est ni lu ni envoyé.
      document.addEventListener('submit', e => { if (e.target instanceof Element && e.target.matches('.logsearch, .logsearch form')) clic('clublog_recherche'); });
    };
    if (document.prerendering) document.addEventListener('prerenderingchange', demarrer, { once: true }); else demarrer();
  } catch { /* La mesure ne doit jamais gêner le site. */ }
})();
