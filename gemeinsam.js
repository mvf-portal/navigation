/* Gemeinsame Bausteine für Startseite, Wegseiten und Gesamtbild.
   Daten: window.WEGE aus interaktiv-daten.js (gebaut von werkzeuge/schaubild_interaktiv.py).
   Jeder Erklärsatz zu Radar, Hubs und Herkunft steht nur hier, damit er nicht an drei Stellen auseinanderläuft. */
(function () {
  'use strict';
  const W = window.WEGE;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => n.toLocaleString('de-DE');
  const datumDe = d => d.split('-').reverse().join('.');
  const falten = s => s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const strang = {}; W.straenge.forEach(s => { strang[s.code] = s; });
  const beitraege = W.beitraege.map(b => ({ d: b[0], abs: b[1], t: b[2], l: b[3], a: b[4], s: b[5] }));
  const wegSeite = code => 'weg-' + code.toLowerCase() + '.html';
  // Kurzname je Weg für die Leiste im Kopf, der volle Titel steht auf der Seite
  const KURZ = { A: 'AMNOG', D: 'DiGA', I: 'Innovationsfonds', S: 'Selektivverträge', P: 'Pflegegrad', M: 'Neue Methode, EBM' };

  // Die Radare von MVF: Name, Adresse, Stand, Herkunft der Zahlen
  const RADAR = {
    R: { name: 'Innovationsfonds-Radar', url: 'https://innofonds.m-vf.de/', stand: W.radar_stand,
         herkunft: 'Aus dem Innovationsfonds-Radar' },
    Z: { name: 'Zulassungsradar', url: 'https://wissen.m-vf.de/zulassungen.html', stand: W.zul_stand,
         herkunft: 'Aus dem Zulassungsradar der Knowledge-Hubs (EMA, BfArM)' },
    N: { name: 'AMNOG-Radar', url: 'https://amnog.m-vf.de/', stand: W.amnog_stand,
         herkunft: 'Aus dem AMNOG-Radar (G-BA, GKV-Spitzenverband)' }
  };
  const HUBS_URL = 'https://knowledge-hubs.m-vf.de/';

  // Fragen ohne KI: Schlagwörter je Strang, Akteursnamen
  function erkenne(frage) {
    const f = ' ' + falten(frage) + ' ';
    const treffer = [];
    for (const [code, woerter] of Object.entries(W.fragen)) {
      const hits = woerter.filter(w => new RegExp('[^a-z0-9]' + reEsc(falten(w))).test(f));
      if (hits.length) treffer.push({ code, hits, zahl: hits.length });
    }
    treffer.sort((a, b) => b.zahl - a.zahl);
    const akteure = Object.entries(W.akteure).filter(([, a]) => {
      const namen = [a.name, a.kurz].filter(x => x.length >= 3).map(falten);
      return namen.some(n => new RegExp('[^a-z0-9]' + reEsc(n) + '[^a-z0-9]').test(f));
    }).map(([id]) => id);
    return { treffer, akteure };
  }

  function radarBlock(r) {
    if (!r) return '';
    const q = RADAR[r.art || 'R'];
    let h = `<div class="radar"><b>${esc(r.titel)}: ${fmt(r.zahl)}</b>`;
    if (r.aufteilung) h += '<div class="klein">' + r.aufteilung.map(([k, n]) => `${esc(k)}: ${fmt(n)}`).join(' · ') + '</div>';
    const hubs = e => e.h && e.h.length ? ' <span class="hubs">' + e.h.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">Hub ${esc(n)}</a>`).join(' ') + '</span>' : '';
    h += '<ul class="news">' + r.eintraege.map(e => `<li><a href="${esc(e.u)}" target="_blank" rel="noopener">${esc(e.t)}</a>${e.d ? `<small>${esc(e.d)}</small>` : ''}${hubs(e)}</li>`).join('') + '</ul>';
    if (r.zahl > r.eintraege.length) h += `<div class="klein">Die ${r.eintraege.length} jüngsten von ${fmt(r.zahl)}.</div>`;
    if (r.hinweis) h += `<div class="klein">${esc(r.hinweis)}</div>`;
    return h + `<div class="klein">${q.herkunft}, Stand ${esc(q.stand)}. <a href="${q.url}" target="_blank" rel="noopener">${q.name} öffnen</a></div></div>`;
  }

  // Knowledge-Hubs zum Weg: Studienzahl je Hub, bei AMNOG und DiGA dazu die Einträge im Zulassungsradar
  function hubBlock(s) {
    if (!s.hubs || !s.hubs.length) return '';
    return '<h3>Studien in den Knowledge-Hubs</h3><div class="hubliste">' + s.hubs.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener"><b>${esc(x.name)}</b><span>${fmt(x.n)} Studien${x.z ? `, ${fmt(x.z)} im Zulassungsradar` : ''}</span></a>`).join('') +
      `</div><p class="klein">${hubSatz(s)}</p>`;
  }
  function hubSatz(s) {
    return `Ausgewählte Studien mit deutscher Zusammenfassung aus den Knowledge-Hubs von MVF, Stand ${esc(W.hub_stand)}.` +
      (s.hubs.some(x => x.z) ? ' Die Hubs folgen aus den Arzneimitteln und DiGA im Zulassungsradar.' : '');
  }

  // Evidenz aus den Knowledge-Hubs: Studien je Schritt, je Weg
  const studien = (W.studien || []).map(s => ({ t: s[0], j: s[1], z: s[2], h: s[3], u: s[4], n: s[5] }));
  const evSatz = () => `Studien aus den Knowledge-Hubs von MVF, die Evidenz zu diesem Schritt liefern. Zugeordnet über die Wirkstoffnamen im AMNOG-Radar und im Zulassungsradar, dazu von Claude Haiku 5.5 vorgeschlagen und in einer zweiten Prüfung einzeln bestätigt, Stand ${esc(W.ev_stand)}. Die Zuordnung bewertet die Studien nicht.`;
  function evidenzListe(ziel, indizes, schritt) {
    if (!indizes.length) { ziel.innerHTML = '<p class="klein">Keine Studie zugeordnet.</p>'; return; }
    ziel.innerHTML = '<div class="klein" data-zahl></div><ul class="news ev"></ul><button class="knopf leise mehr" hidden>weitere anzeigen</button>';
    const ul = ziel.querySelector('ul'), mehr = ziel.querySelector('.mehr');
    let n = schritt;
    const malen = () => {
      ul.innerHTML = indizes.slice(0, n).map(i => studien[i]).map(s => `<li><a href="${esc(s.u)}" target="_blank" rel="noopener">${esc(s.t)}</a><small>${esc(s.j)} · ${esc(s.z)} · Hub ${esc(s.h)}${s.n ? ' · ' + s.n.map(([n, u, q]) => `<a class="ev-name" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)} im ${esc(q)}</a>`).join(', ') : ''}</small></li>`).join('');
      mehr.hidden = n >= indizes.length;
      ziel.querySelector('[data-zahl]').textContent = `${fmt(indizes.length)} Studien, passendste zuerst`;
    };
    mehr.onclick = () => { n += 20; malen(); };
    malen();
  }

  function fusszeile() {
    return `<p class="klein fuss">${W.ki_stand ? `Beiträge je Schritt zugeordnet von Claude Haiku 5.5, Stand ${datumDe(W.ki_stand)}. ` : ''}Zuordnung zu Wegen und Beteiligten über Namen und Kürzel, Stand ${datumDe(W.zuordnung)}, ${fmt(W.gesamt)} Beiträge geprüft. Gesetzeswortlaut geprüft am ${W.stand}. © Monitor Versorgungsforschung</p>`;
  }
  const kiSatz = () => `Was MVF dazu berichtet hat. Zusammenfassung mit KI aus den passendsten Beiträgen, Stand ${datumDe(W.ki_stand)}.`;

  // Beitragsliste: nach Datum sortiert, filterbar nach Wort, Jahr und Art
  function liste(ziel, eintraege, schritt, knapp, passend) {
    // passend: nach Punkten, bei Gleichstand neueste zuerst. Sonst nur nach Datum
    eintraege = eintraege.slice().sort((a, b) => (passend ? b.p - a.p : 0) || b.d.localeCompare(a.d));
    if (!eintraege.length) { ziel.innerHTML = '<p class="klein">Keine Beiträge zugeordnet.</p>'; return; }
    const jahre = [...new Set(eintraege.map(b => b.d.slice(0, 4)))].sort().reverse();
    ziel.innerHTML = (knapp ? '' : `<div class="filter">
        <input type="search" placeholder="in Titeln suchen" data-f="q">
        <select data-f="jahr"><option value="">alle Jahre</option>${jahre.map(j => `<option>${j}</option>`).join('')}</select>
        <select data-f="art"><option value="">News und Abstracts</option><option value="0">nur News</option><option value="1">nur Abstracts</option></select>
      </div>`) + '<div class="klein" data-zahl></div><ul class="news"></ul><button class="knopf leise mehr" hidden>weitere anzeigen</button>';
    const ul = ziel.querySelector('ul'), mehr = ziel.querySelector('.mehr'), zahl = ziel.querySelector('[data-zahl]');
    let sicht = [], n = schritt;
    const zeile = b => `<li><a href="${esc(b.l)}" target="_blank" rel="noopener">${esc(b.t)}</a><small>${datumDe(b.d)} · ${b.abs ? 'Abstract' : 'News'}</small></li>`;
    const malen = () => { ul.innerHTML = sicht.slice(0, n).map(zeile).join(''); mehr.hidden = n >= sicht.length; zahl.textContent = `${fmt(sicht.length)} Beiträge, ${passend ? 'passendste zuerst' : 'neueste zuerst'}`; };
    const filtern = () => {
      const q = falten((ziel.querySelector('[data-f="q"]') || {}).value || '');
      const j = (ziel.querySelector('[data-f="jahr"]') || {}).value || '';
      const art = (ziel.querySelector('[data-f="art"]') || {}).value || '';
      sicht = eintraege.filter(b => (!q || falten(b.t).includes(q)) && (!j || b.d.startsWith(j)) && (art === '' || String(b.abs) === art));
      n = schritt; malen();
    };
    ziel.querySelectorAll('[data-f]').forEach(e => e.addEventListener('input', filtern));
    mehr.onclick = () => { n += 30; malen(); };
    filtern();
  }

  // Leiste im Kopf der Unterseiten: 0 Worum es geht, die sechs Wege, Gesamtbild
  function leiste(ziel, jetzt) {
    const a = (href, code, text, klasse) => `<a href="${href}"${code === jetzt ? ' class="an" aria-current="page"' : (klasse ? ` class="${klasse}"` : '')}>${code !== null ? `<b>${code}</b>` : ''}${esc(text)}</a>`;
    ziel.innerHTML = a('ueber.html', '0', 'Worum es geht') + W.straenge.map(t => a(wegSeite(t.code), t.code, KURZ[t.code] || t.titel)).join('') +
      a('gesamt.html', null, 'Gesamtbild', 'alle');
  }

  window.MVF = { leiste, studien, evSatz, evidenzListe, W, esc, fmt, datumDe, falten, strang, beitraege, wegSeite, KURZ, RADAR, HUBS_URL,
                 erkenne, radarBlock, hubBlock, hubSatz, fusszeile, kiSatz, liste };
})();
