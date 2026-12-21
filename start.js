/* Startseite: sechs Wege als Kacheln, je Weg, was MVF dazu schon hat. Fragen führen auf die Wegseite. */
(function () {
  'use strict';
  // Alte Sprungadressen (#weg=I&schritt=4, #akteur=gba, #frage=…) gehören zum Gesamtbild
  if (/(^|[#&])(weg|akteur|frage)=/.test(location.hash)) { location.replace('gesamt.html' + location.hash); return; }
  const { W, esc, fmt, strang, beitraege, wegSeite, RADAR, HUBS_URL, erkenne, fusszeile } = window.MVF;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  $('#null').innerHTML = `<span class="code">0</span><div><b>Worum es geht</b><p>${esc(W.ueber_anriss)} Diese Seiten führen die Wege, die Radare, die Knowledge-Hubs und die Beiträge von MVF zusammen.</p><span class="weiter">Mehr dazu</span></div>`;
  $('#kacheln').innerHTML = W.straenge.map(s => {
    const n = beitraege.filter(b => b.s.includes(s.code)).length;
    const fristen = s.schritte.filter(x => x.frist).length;
    const haben = (s.angebote || []).map(a => `<span class="hab radar">${esc(RADAR[a.art].name)}</span>`).join('') +
      (s.hubs && s.hubs.length ? `<span class="hab hub">${s.hubs.length === 1 ? 'Hub ' + esc(s.hubs[0].name) : s.hubs.length + ' Knowledge-Hubs'}</span>` : '');
    return `<a class="kachel" href="${wegSeite(s.code)}" data-s="${s.code}">
      <div class="kk"><span class="code">${s.code}</span><h2>${esc(s.titel)}</h2></div>
      <p class="zahlen">${s.schritte.length} Schritte, ${fristen} mit Frist${s.n_ev ? ` · <b>${fmt(s.n_ev)} Studien als Evidenz</b>` : ''} · ${fmt(n)} MVF-Beiträge</p>
      <div class="haben"><span class="lbl">Bei MVF</span>${haben}</div>
    </a>`;
  }).join('');
  $('#mehr').innerHTML = `<a class="kachel leise" href="gesamt.html"><h2>Alle sechs Wege in einem Bild</h2><p class="zahlen">Das Gesamtbild mit allen beteiligten Institutionen</p></a>
    <a class="kachel leise" href="${HUBS_URL}"><h2>Alle Knowledge-Hubs</h2><p class="zahlen">Die Themenportale von MVF mit Studien in deutscher Zusammenfassung</p></a>`;
  $('#fuss').innerHTML = fusszeile();

  // Fragen: ein Weg führt auf seine Seite, mehrere werden markiert
  // Mehrere Wege: direkt unter dem Feld als Knöpfe zum Weiterklicken, dazu die Kacheln markiert
  function markiere(codes, text) {
    $$('.kachel[data-s]').forEach(k => k.classList.toggle('kand', codes.includes(k.dataset.s)));
    $('#kacheln').classList.toggle('auswahl', codes.length > 0);
    $('#antwort').innerHTML = (text || '') + (codes.length ? '<div class="wahl">' +
      codes.map(c => `<a class="knopf leise" href="${wegSeite(c)}"><b>${c}</b> ${esc(strang[c].titel)}</a>`).join('') + '</div>' : '');
  }
  function frage(text, ziel) {
    if (ziel && ziel.length === 1) { location.href = wegSeite(ziel); return; }
    if (ziel) return markiere(ziel.split(''), `Dazu gehören ${ziel.length} Wege. Welchen wollen Sie sehen?`);
    const { treffer, akteure } = erkenne(text);
    if (!treffer.length && akteure.length) { location.href = 'gesamt.html#akteur=' + akteure[0]; return; }
    if (!treffer.length) return markiere([], 'Kein Weg erkannt. Begriffe, die das Feld kennt: Innovation, Arzneimittel, App, Förderung, Selektivvertrag, Pflegegrad, Methode, EBM, oder der Name einer Institution wie G-BA.');
    const top = treffer.filter(t => t.zahl === treffer[0].zahl);
    if (top.length === 1) { location.href = wegSeite(top[0].code); return; }
    markiere(top.map(t => t.code), `Zu „${esc(top[0].hits[0])}“ passen ${top.length} Wege. Welchen wollen Sie sehen?`);
  }
  const vs = W.vorschlaege || [];
  $('#frageListe').innerHTML = vs.map(v => `<option value="${esc(v.frage)}">`).join('');
  $('#vorschlaege').innerHTML = vs.filter(v => v.knopf).map(v => `<button type="button" data-frage="${esc(v.frage)}" data-ziel="${esc(v.ziel || '')}">${esc(v.frage)}</button>`).join('');
  $('#vorschlaege').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $('#frageText').value = b.dataset.frage;
    frage(b.dataset.frage, b.dataset.ziel);
  });
  $('#frage').addEventListener('submit', e => {
    e.preventDefault();
    const t = $('#frageText').value.trim(); if (!t) return;
    const v = vs.find(x => x.frage === t);
    frage(t, v && v.ziel);
  });
})();
