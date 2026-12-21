/* Seite 0 „Worum es geht“: der Text kommt aus daten/ueber-text.md, alle Zahlen werden hier aus den Daten gerechnet. */
(function () {
  'use strict';
  const M = window.MVF;
  const { W, esc, fmt, beitraege, wegSeite, RADAR, HUBS_URL } = M;
  const $ = s => document.querySelector(s);
  M.leiste($('#wege'), '0');

  // Radare: je Radar die Wege, an denen es hängt, mit den Zahlen der Schritte
  const radare = {};
  W.straenge.forEach(s => (s.angebote || []).forEach(a => {
    (radare[a.art] = radare[a.art] || []).push([s, a.zeilen]);
  }));
  const kacheln = Object.entries(radare).map(([art, wege]) => {
    const q = RADAR[art];
    return `<a class="kachel" href="${q.url}" target="_blank" rel="noopener"><span class="art">Radar</span><h3>${q.name}</h3>
      <ul class="zeilen">${wege.map(([s, z]) => z.map(([c, t, n]) => `<li><b>${fmt(n)}</b> ${esc(t)} <span class="klein">${c}</span></li>`).join('')).join('')}</ul>
      <span class="klein">Weg ${wege.map(([s]) => s.code).join(', ')} · Stand ${esc(q.stand)}</span></a>`;
  });
  const h = W.hubs_alle;
  kacheln.push(`<a class="kachel" href="${HUBS_URL}" target="_blank" rel="noopener"><span class="art">Knowledge-Hubs</span><h3>${fmt(h.anzahl)} Themenportale</h3>
    <ul class="zeilen"><li><b>${fmt(h.studien)}</b> Studien mit deutscher Zusammenfassung</li></ul><span class="klein">Stand ${esc(W.hub_stand)}</span></a>`);
  const nEv = new Set(W.straenge.flatMap(s => s.schritte.flatMap(x => x.ev || []))).size;
  if (nEv) kacheln.unshift(`<div class="kachel ev"><span class="art">Knowledge-Hubs</span><h3>Evidenz zu den Wegen</h3>
    <ul class="zeilen"><li><b>${fmt(nEv)}</b> Hub-Studien einem Schritt zugeordnet</li>${W.straenge.map(s => `<li><b>${fmt(s.n_ev || 0)}</b> zu Weg ${s.code}</li>`).join('')}</ul>
    <span class="klein">Über Wirkstoffnamen und KI mit Nachprüfung, Stand ${esc(W.ev_stand)}</span></div>`);
  const zugeordnet = beitraege.filter(b => b.s).length;
  const kurz = W.straenge.reduce((n, s) => n + s.schritte.filter(x => x.kurz_ki).length, 0);
  kacheln.push(`<div class="kachel"><span class="art">Monitor Versorgungsforschung</span><h3>MVF-Beiträge</h3>
    <ul class="zeilen"><li><b>${fmt(W.gesamt)}</b> Beiträge geprüft</li><li><b>${fmt(zugeordnet)}</b> davon einem Weg zugeordnet</li>${kurz ? `<li><b>${fmt(kurz)}</b> Kurzfassungen je Schritt</li>` : ''}</ul>
    <span class="klein">Stand ${M.datumDe(W.zuordnung)}</span></div>`);
  $('#verknuepft').innerHTML = kacheln.join('');

  $('#wegliste').innerHTML = W.straenge.map(s => `<a class="kachel" href="${wegSeite(s.code)}"><div class="kk"><span class="code">${s.code}</span><h3>${esc(s.titel)}</h3></div>
    <p class="zahlen">${s.schritte.length} Schritte · ${s.recht.join(', ')}</p></a>`).join('');
  $('#fuss').innerHTML = M.fusszeile();
})();
