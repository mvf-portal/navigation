/* Wegseite: ein Weg, was MVF dazu hat, die Schritte, die Beteiligten, die Beiträge.
   Welcher Weg, steht in <body data-weg="A">. Sprungadresse: #schritt=3 oder #akteur=gba */
(function () {
  'use strict';
  const M = window.MVF;
  const { W, esc, fmt, strang, beitraege, wegSeite, RADAR, HUBS_URL } = M;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const code = document.body.dataset.weg;
  const s = strang[code];
  const alle = beitraege.filter(b => b.s.includes(code));
  const zumSchritt = x => x.b.map(([i, p]) => Object.assign({ p }, beitraege[i]));
  const fristen = s.schritte.filter(x => x.frist).length;
  const HUBS_ZEIGEN = 3;  // oben nur die drei größten, alle stehen weiter unten

  // Wegeleiste im Kopf: sechs Seiten, die jetzige hervorgehoben
  M.leiste($('#wege'), code);

  $('#titel').innerHTML = `<span class="code">${code}</span>${esc(s.titel)}`;
  $('#unterzeile').textContent = `${s.schritte.length} Schritte nach dem Gesetzeswortlaut, ${fristen} davon mit Frist. Rechtsgrundlagen: ${s.recht.join(', ')}.`;

  // Was MVF zu diesem Weg hat: Radare, Hubs, Beiträge
  const kacheln = [];
  (s.angebote || []).forEach(a => {
    const q = RADAR[a.art];
    kacheln.push(`<a class="kachel" href="${q.url}" target="_blank" rel="noopener"><span class="art">Radar</span><h3>${q.name}</h3>
      <ul class="zeilen">${a.zeilen.map(([c, t, n]) => `<li><b>${fmt(n)}</b> ${esc(t)} <span class="klein">${c}</span></li>`).join('')}</ul>
      <span class="klein">Stand ${esc(q.stand)}</span></a>`);
  });
  (s.hubs || []).slice(0, HUBS_ZEIGEN).forEach(x => {
    kacheln.push(`<a class="kachel" href="${esc(x.url)}" target="_blank" rel="noopener"><span class="art">Knowledge-Hub</span><h3>${esc(x.name)}</h3>
      <ul class="zeilen"><li><b>${fmt(x.n)}</b> Studien mit deutscher Zusammenfassung</li>${x.z ? `<li><b>${fmt(x.z)}</b> Einträge im Zulassungsradar</li>` : ''}</ul></a>`);
  });
  if ((s.hubs || []).length > HUBS_ZEIGEN) kacheln.push(`<a class="kachel leise" href="#hubs"><span class="art">Knowledge-Hubs</span><h3>${s.hubs.length - HUBS_ZEIGEN} weitere Hubs</h3><ul class="zeilen"><li>alle unten in der Liste</li></ul></a>`);
  if (s.n_ev) kacheln.unshift(`<a class="kachel ev" href="#evidenz"><span class="art">Knowledge-Hubs</span><h3>Evidenz zu diesem Weg</h3>
    <ul class="zeilen"><li><b>${fmt(s.n_ev)}</b> Studien aus den Hubs, den Schritten zugeordnet</li></ul><span class="klein">Stand ${esc(W.ev_stand)}</span></a>`);
  kacheln.push(`<a class="kachel" href="#beitraege"><span class="art">Monitor Versorgungsforschung</span><h3>MVF-Beiträge</h3>
    <ul class="zeilen"><li><b>${fmt(alle.length)}</b> News und Abstracts nennen diesen Weg</li></ul></a>`);
  $('#haben').innerHTML = kacheln.join('');

  // Schritte als Karten, darunter das Fenster zum gewählten Schritt
  $('#schritte').innerHTML = s.schritte.map(x => `<button class="station" data-n="${x.n}">
      <span class="nr">${code}${x.n}</span><span class="kurz">${esc(x.kurz)}</span>
      ${x.frist ? `<span class="frist">${esc(x.frist)}</span>` : ''}
      <span class="marken">${x.ev && x.ev.length ? `<span class="m evm" title="Studien aus den Knowledge-Hubs">E ${fmt(x.ev.length)}</span>` : ''}<span class="m mvf" title="MVF-Beiträge zu diesem Schritt">${fmt(x.b.length)}</span>${x.radar ? `<span class="m rad" title="${RADAR[x.radar.art || 'R'].name}: ${esc(x.radar.titel)}">${x.radar.art || 'R'} ${fmt(x.radar.zahl)}</span>` : ''}</span>
    </button>`).join('');
  function zeigeSchritt(n, rollen) {
    const x = s.schritte[n - 1];
    $$('.station').forEach(b => b.classList.toggle('an', +b.dataset.n === n));
    const d = $('#detail');
    d.hidden = false;
    d.innerHTML = `<h3><span class="nr">${code}${x.n}</span> ${esc(x.kurz)}</h3>
      ${x.frist ? `<div class="frist">${esc(x.frist)}</div>` : ''}
      <div class="spalten"><div>
        <p>${esc(x.text)}</p>
        <p class="fund">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.fundstelle)}</a>` : esc(x.fundstelle)}</p>
        <div class="leute">${x.knoten.map(a => `<a href="#akteur=${a}" title="${esc(W.akteure[a].name)}">${esc(W.akteure[a].kurz)}</a>`).join('')}</div>
        ${x.kurz_ki ? `<div class="kifassung"><p>${esc(x.kurz_ki)}</p><div class="klein">${M.kiSatz()}</div></div>` : ''}
      </div><div>
        ${x.ev && x.ev.length ? `<h4>Evidenz aus den Knowledge-Hubs</h4><div data-ev></div><p class="klein">${M.evSatz()}</p>` : ''}
        ${M.radarBlock(x.radar)}
        <h4>MVF-Beiträge zu diesem Schritt</h4><div data-liste></div>
      </div></div>`;
    M.liste(d.querySelector('[data-liste]'), zumSchritt(x), 8, true, true);
    if (x.ev && x.ev.length) M.evidenzListe(d.querySelector('[data-ev]'), x.ev, 6);
    history.replaceState(null, '', '#schritt=' + n);
    if (rollen) d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  $('#schritte').addEventListener('click', e => { const b = e.target.closest('.station'); if (b) zeigeSchritt(+b.dataset.n, true); });

  // Beteiligte Institutionen dieses Wegs, in der Reihenfolge ihres ersten Auftretens
  const ids = [];
  s.schritte.forEach(x => x.knoten.forEach(a => { if (!ids.includes(a)) ids.push(a); }));
  $('#beteiligte').innerHTML = ids.map(id => {
    const a = W.akteure[id];
    const hier = s.schritte.filter(x => x.knoten.includes(id)).map(x => `<button data-schritt="${x.n}">${code}${x.n} ${esc(x.kurz)}</button>`).join('');
    const sonst = W.straenge.filter(t => t.code !== code && t.schritte.some(x => x.knoten.includes(id)))
      .map(t => `<a href="${wegSeite(t.code)}">${t.code} ${esc(t.titel)}</a>`).join('');
    return `<details class="akteur" id="ak-${id}"><summary><b>${esc(a.name)}</b><span class="klein">${esc(a.norm)}</span></summary>
      <p>${esc(a.text)}</p>
      <div class="leute">${hier}</div>
      ${sonst ? `<p class="klein">Auch beteiligt an:</p><div class="leute">${sonst}</div>` : ''}
      <p class="klein"><a href="gesamt.html#akteur=${id}">Alle MVF-Beiträge, die ${esc(a.kurz)} nennen</a></p></details>`;
  }).join('');
  $('#beteiligte').addEventListener('click', e => { const b = e.target.closest('[data-schritt]'); if (b) zeigeSchritt(+b.dataset.schritt, true); });
  function zeigeAkteur(id) {
    const d = $('#ak-' + id); if (!d) return;
    d.open = true;
    d.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  $('#hubliste').innerHTML = M.hubBlock(s).replace('<h3>Studien in den Knowledge-Hubs</h3>', '') +
    `<p class="klein"><a href="${HUBS_URL}" target="_blank" rel="noopener">Alle Knowledge-Hubs</a></p>`;
  if (!(s.hubs || []).length) $('#hubs').hidden = true;
  M.liste($('#alleBeitraege'), alle, 30);
  // Alle Studien zum Weg: je Studie einmal, in der Reihenfolge der Schritte
  const evAlle = [];
  s.schritte.forEach(x => (x.ev || []).forEach(i => { if (!evAlle.includes(i)) evAlle.push(i); }));
  if (evAlle.length) M.evidenzListe($('#evidenzListe'), evAlle, 20); else $('#evidenz').hidden = true;
  $('#fuss').innerHTML = M.fusszeile();

  // Sprungadressen
  function lesen() {
    const p = new URLSearchParams(location.hash.slice(1));
    if (p.get('akteur')) zeigeAkteur(p.get('akteur'));
    else zeigeSchritt(Math.min(Math.max(+p.get('schritt') || 1, 1), s.schritte.length), !!p.get('schritt'));
  }
  window.addEventListener('hashchange', lesen);
  lesen();
})();
