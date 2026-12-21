/* Interaktive Fassung des Schaubilds 2D. Läuft lokal per Doppelklick, ohne Server und ohne KI.
   Daten: window.WEGE aus interaktiv-daten.js (gebaut von werkzeuge/schaubild_interaktiv.py). */
(function () {
  'use strict';
  // Gemeinsame Bausteine (Radar, Hubs, Beitragsliste, Fragen) aus gemeinsam.js
  const { W, esc, fmt, erkenne, radarBlock, hubBlock, fusszeile, kiSatz, liste, strang, beitraege, RADAR } = window.MVF;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const NS = 'http://www.w3.org/2000/svg';
  const bild = $('#bild'), route = $('#route');
  const SCHRITT_MS = 480;
  let uhr = [], aktuell = { code: null, n: null, akteur: null };

  // Zahl der MVF-Beiträge an jeder Station, beim Innovationsfonds dazu die Radar-Zahl
  W.straenge.forEach(s => s.schritte.forEach((x, k) => {
    const [sx, sy, sw, sh] = W.geo[s.code][k];
    const st = document.querySelector(`.st[data-s="${s.code}"][data-n="${x.n}"]`);
    const marke = (text, rechts, klasse, titel, oben) => {
      const b = text.length * 5.6 + 10;
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'marke ' + klasse);
      g.innerHTML = `<title>${esc(titel)}</title><rect x="${rechts - b}" y="${oben}" width="${b}" height="13" rx="6.5"/>` +
        `<text x="${rechts - b / 2}" y="${oben + 9.6}" text-anchor="middle">${esc(text)}</text>`;
      st.appendChild(g);
      return b;
    };
    // MVF-Zahl oben rechts, Radar-Zahl unten rechts neben der Fundstelle
    // Beide Zahlen oben rechts, R steht für das Innovationsfonds-Radar (Legende unten im Bild)
    const b1 = marke(String(x.b.length), sx + sw - 5, 'mvf', `${x.b.length} MVF-Beiträge zu diesem Schritt`, sy + 4);
    // R: Innovationsfonds-Radar, Z: Zulassungsradar der Knowledge-Hubs, N: AMNOG-Radar (Nutzenbewertung)
    if (x.radar) marke((x.radar.art || 'R') + ' ' + x.radar.zahl, sx + sw - 8 - b1, 'rad', `${RADAR[x.radar.art || 'R'].name}, ${x.radar.titel}: ${x.radar.zahl}`, sy + 4);
  }));

  // Leuchtfilter einmal anlegen
  bild.insertAdjacentHTML('afterbegin', '<defs><filter id="leuchten" x="-20%" y="-20%" width="140%" height="140%">' +
    '<feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#0051A1" flood-opacity=".55"/></filter></defs>');

  // ---------- Fragen ohne KI: Schlagwörter je Strang, Akteursnamen
  // ---------- Fragen ohne KI: erkenne() aus gemeinsam.js
  function frage(text, wahlCode) {
    const { treffer, akteure } = erkenne(text);
    const antwort = $('#antwort');
    if (!treffer.length && !akteure.length) {
      antwort.innerHTML = 'Kein Weg erkannt. Begriffe, die das Feld kennt: Innovation, Arzneimittel, App, Förderung, Selektivvertrag, Pflegegrad, Methode, EBM, oder der Name einer Institution wie G-BA.';
      return;
    }
    if (!treffer.length) {
      antwort.innerHTML = `Gefunden: ${akteure.map(id => esc(W.akteure[id].name)).join(', ')}.`;
      return zeigeAkteur(akteure[0]);
    }
    const top = treffer.filter(t => t.zahl === treffer[0].zahl);
    if (top.length === 1 && !wahlCode) {
      antwort.innerHTML = `Weg: <b>${esc(strang[top[0].code].titel)}</b> (erkannt an: ${top[0].hits.map(esc).join(', ')}).`;
      return zeigeWeg(top[0].code, null, true);
    }
    // Mehrere Wege passen gleich gut: Auswahl anbieten, Kandidaten im Bild markieren
    antwort.innerHTML = `Zu „${esc(top[0].hits[0])}“ passen ${top.length} Wege. Welchen wollen Sie sehen?<div class="wahl">` +
      top.map(t => `<button class="knopf leise" data-wahl="${t.code}"><b>${t.code}</b> ${esc(strang[t.code].titel)}</button>`).join('') + '</div>';
    $$('#antwort [data-wahl]').forEach(b => b.onclick = () => {
      $$('#antwort [data-wahl]').forEach(x => x.classList.toggle('leise', x !== b));
      zeigeWeg(b.dataset.wahl, null, true);
    });
    if (wahlCode) {
      const b = $(`#antwort [data-wahl="${wahlCode}"]`);
      if (b) b.classList.remove('leise');
      return;
    }
    leeren();
    bild.classList.add('kandidaten');
    top.forEach(t => $(`.band[data-s="${t.code}"]`).classList.add('kand'));
  }

  // ---------- Zustand im Bild
  function leeren() {
    uhr.forEach(clearTimeout); uhr = [];
    bild.classList.remove('fokus', 'kandidaten');
    $$('#bild .an, #bild .jetzt, #bild .teil, #bild .kand').forEach(e => e.classList.remove('an', 'jetzt', 'teil', 'kand'));
    route.innerHTML = '';
    $$('#wege button').forEach(b => b.classList.remove('an'));
    aktuell = { code: null, n: null, akteur: null };
  }
  const el = (tag, attr) => { const e = document.createElementNS(NS, tag); for (const k in attr) e.setAttribute(k, attr[k]); return e; };

  function zeigeWeg(code, bis, animiert) {
    const s = strang[code];
    const gleich = aktuell.code === code && !aktuell.akteur;
    if (gleich && bis) return setzeSchritt(code, bis, true);
    leeren();
    aktuell.code = code;
    bild.classList.add('fokus');
    $(`.band[data-s="${code}"]`).classList.add('an');
    $(`#wege button[data-s="${code}"]`).classList.add('an');
    // Route über den Stationen: Linie, Haltepunkte, Wagen
    const g = W.geo[code];
    const pts = g.map(([x, y, w, h]) => [x + w / 2, y + h + 4]);  // Linie unter den Stationen
    const linie = el('path', { class: 'linie', d: 'M' + pts.map(p => p.join(',')).join(' L') });
    route.appendChild(linie);
    const laenge = pts[pts.length - 1][0] - pts[0][0];
    linie.style.strokeDasharray = laenge + 'px';
    linie.style.strokeDashoffset = laenge + 'px';
    const halte = pts.map(([x, y]) => route.appendChild(el('circle', { class: 'halt', cx: x, cy: y, r: 5 })));
    const wagen = route.appendChild(el('circle', { class: 'wagen', cx: 0, cy: 0, r: 8 }));
    wagen.style.transform = `translate(${pts[0][0]}px,${pts[0][1]}px)`;
    const ziel = bis || 1;  // ohne gewählten Schritt: Weg ganz zeichnen, Fenster beim ersten Schritt
    const takt = animiert ? SCHRITT_MS : 0;
    if (takt) {
      linie.style.transition = `stroke-dashoffset ${takt}ms linear`;
      wagen.style.transition = `transform ${takt}ms linear`;
    }
    const gehe = i => {
      const st = $(`.st[data-s="${code}"][data-n="${i}"]`);
      st.classList.add('an');
      halte[i - 1].classList.add('da');
      s.schritte[i - 1].knoten.forEach(a => { const k = $(`.ak[data-a="${a}"]`); if (k) k.classList.add('an'); });
      linie.style.strokeDashoffset = (laenge - (pts[i - 1][0] - pts[0][0])) + 'px';
      wagen.style.transform = `translate(${pts[i - 1][0]}px,${pts[i - 1][1]}px)`;
    };
    for (let i = 1; i <= s.schritte.length; i++) {
      if (takt) uhr.push(setTimeout(() => gehe(i), (i - 1) * takt)); else gehe(i);
    }
    const fertig = () => {
      // Endstand fest setzen: Linie ganz, Wagen am gewählten Schritt
      linie.style.transition = 'none';
      linie.style.strokeDashoffset = '0px';
      wagen.style.transform = `translate(${pts[ziel - 1][0]}px,${pts[ziel - 1][1]}px)`;
      setzeSchritt(code, ziel, false);
    };
    if (takt) uhr.push(setTimeout(fertig, s.schritte.length * takt)); else fertig();
    panelWeg(code, ziel);
    sichtbar(code, ziel);
  }
  function setzeSchritt(code, n, panelNeu) {
    aktuell.n = n;
    $$('#bild .st.jetzt').forEach(e => e.classList.remove('jetzt'));
    $(`.st[data-s="${code}"][data-n="${n}"]`).classList.add('jetzt');
    $$('#route .puls').forEach(e => e.remove());
    const [x, y, w, h] = W.geo[code][n - 1];
    route.appendChild(el('circle', { class: 'puls', cx: x + w / 2, cy: y + h + 4, r: 6 }));
    if (panelNeu) panelWeg(code, n); else $$('details.schritt').forEach(d => d.classList.toggle('jetzt', +d.dataset.n === n));
    sichtbar(code, n);
  }
  function sichtbar(code, n) {
    // Auf schmalem Schirm rollt das Bild zum Schritt, oberhalb des Panels
    const r = $('#bildrahmen');
    if (r.scrollWidth <= r.clientWidth + 4 && r.scrollHeight <= r.clientHeight + 4) return;
    const f = bild.getBoundingClientRect().width / bild.viewBox.baseVal.width;
    const [x, y, w] = W.geo[code][(n || 1) - 1];
    r.scrollTo({ left: Math.max(0, (x + w / 2) * f - r.clientWidth / 2), top: Math.max(0, (y - 60) * f), behavior: 'auto' });
  }

  function zeigeAkteur(id) {
    leeren();
    aktuell.akteur = id;
    bild.classList.add('fokus');
    const k = $(`.ak[data-a="${id}"]`); if (k) k.classList.add('an');
    $$('#bild .st').filter(st => st.dataset.k.split(' ').includes(id)).forEach(st => {
      st.classList.add('an');
      st.closest('.band').classList.add('teil');
    });
    panelAkteur(id);
  }

  // ---------- Panel
  function oeffne(html) {
    $('#inhalt').innerHTML = html;
    $('#panel').hidden = false;
    $('#panel').scrollTop = 0;
    document.body.classList.add('panel-offen');
  }
  $('#zu').onclick = () => { $('#panel').hidden = true; document.body.classList.remove('panel-offen'); leeren(); $('#antwort').innerHTML = ''; history.replaceState(null, '', location.pathname); };

  // Beiträge je Schritt kommen fertig aus dem Bau: [Index, Punkte] nach Stichwörtern und Paragraf
  function zumSchritt(s, x) {
    return x.b.map(([i, p]) => Object.assign({ p }, beitraege[i]));
  }
  function leute(liste) {
    return '<div class="leute">' + liste.map(a => `<button data-akteur="${a}" title="${esc(W.akteure[a].name)}">${esc(W.akteure[a].kurz)}</button>`).join('') + '</div>';
  }
  function panelWeg(code, n) {
    const s = strang[code];
    const alle = beitraege.filter(b => b.s.includes(code));
    const fristen = s.schritte.filter(x => x.frist).length;
    let h = `<h2><span class="code">${code}</span>${esc(s.titel)}</h2>
      <p class="klein">${s.schritte.length} Schritte nach dem Gesetzeswortlaut, ${fristen} davon mit Frist. ${fmt(alle.length)} MVF-Beiträge nennen diesen Weg.</p>`;
    h += `<p class="klein"><a href="${window.MVF.wegSeite(code)}">Eigene Seite zu diesem Weg</a>` +
      (s.angebote || []).map(a => ` · <a href="${RADAR[a.art].url}" target="_blank" rel="noopener">${RADAR[a.art].name} öffnen</a>`).join('') + '</p>';
    h += '<h3>Der Weg Schritt für Schritt</h3>';
    s.schritte.forEach(x => {
      const news = zumSchritt(s, x);
      h += `<details class="schritt${x.n === n ? ' jetzt' : ''}" data-n="${x.n}"${x.n === n ? ' open' : ''}>
        <summary><span class="nr">${code}${x.n}</span><span>${esc(x.kurz)}</span><span class="anz">${fmt(news.length)} Beiträge</span></summary>
        <div class="koerper">
          ${x.frist ? `<div class="frist">${esc(x.frist)}</div>` : ''}
          <p>${esc(x.text)}</p>
          <p class="fund">${x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.fundstelle)}</a>` : esc(x.fundstelle)}</p>
          ${leute(x.knoten)}
          ${x.kurz_ki ? `<div class="kifassung"><p>${esc(x.kurz_ki)}</p><div class="klein">${kiSatz()}</div></div>` : ''}
          ${radarBlock(x.radar)}
          <div data-liste="schritt-${x.n}"></div>
        </div></details>`;
    });
    h += hubBlock(s);
    h += `<h3>Alle MVF-Beiträge zu diesem Weg</h3><div data-liste="alle"></div>`;
    h += fusszeile();
    oeffne(h);
    liste($('[data-liste="alle"]'), alle, 30);
    $$('details.schritt').forEach(d => {
      const x = s.schritte[+d.dataset.n - 1];
      const fuellen = () => { const z = d.querySelector('[data-liste]'); if (!z.dataset.voll) { z.dataset.voll = 1; liste(z, zumSchritt(s, x), 8, true, true); } };
      if (d.open) fuellen();
      d.addEventListener('toggle', () => { if (d.open) { fuellen(); if (aktuell.code === code) setzeSchritt(code, x.n, false); } });
    });
    const offen = $('details.schritt[open]');
    if (offen && n) setTimeout(() => offen.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
  }
  function panelAkteur(id) {
    const a = W.akteure[id];
    const vorkommen = [];
    W.straenge.forEach(s => s.schritte.forEach(x => { if (x.knoten.includes(id)) vorkommen.push([s.code, x]); }));
    const news = beitraege.filter(b => b.a.includes(a.i));
    let h = `<h2>${esc(a.name)}</h2><p class="klein">${esc(a.norm)}</p><p>${esc(a.text)}</p>`;
    h += `<h3>Schritte, in denen ${esc(a.kurz)} vorkommt (${vorkommen.length})</h3>`;
    h += vorkommen.length ? '<div class="leute">' + vorkommen.map(([c, x]) =>
      `<button data-schritt="${c}-${x.n}"><b>${c}${x.n}</b> ${esc(x.kurz)}</button>`).join('') + '</div>'
      : '<p class="klein">In keinem der Stränge genannt.</p>';
    h += `<h3>MVF-Beiträge, die ${esc(a.kurz)} nennen</h3><div data-liste="akteur"></div>` + fusszeile();
    oeffne(h);
    liste($('[data-liste="akteur"]'), news, 30);
  }
  // ---------- Bedienung
  $('#wege').innerHTML = W.straenge.map(s => `<button data-s="${s.code}"><b>${s.code}</b>${esc(s.titel)}</button>`).join('');
  $('#wege').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { $('#antwort').innerHTML = ''; zeigeWeg(b.dataset.s, null, true); } });
  // Vorgegebene Fragen: Knöpfe unter dem Feld, der Rest hinter „weitere Fragen“, alle als Vorschlag beim Tippen
  const vs = W.vorschlaege || [];
  $('#frageListe').innerHTML = vs.map(v => `<option value="${esc(v.frage)}">`).join('');
  const vKnopf = v => `<button type="button" data-frage="${esc(v.frage)}">${esc(v.frage)}</button>`;
  const rest = vs.filter(v => !v.knopf);
  $('#vorschlaege').innerHTML = vs.filter(v => v.knopf).map(vKnopf).join('') +
    (rest.length ? `<button type="button" class="weitere" aria-expanded="false">weitere Fragen (${rest.length})</button><div class="rest" hidden>${rest.map(vKnopf).join('')}</div>` : '');
  $('#vorschlaege').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('weitere')) {
      const r = $('#vorschlaege .rest'); r.hidden = !r.hidden;
      b.setAttribute('aria-expanded', String(!r.hidden));
      b.textContent = r.hidden ? `weitere Fragen (${rest.length})` : 'weniger Fragen';
      return;
    }
    $('#frageText').value = b.dataset.frage;
    $('#vorschlaege .rest').hidden = true;
    frage(b.dataset.frage);
  });
  $('#frage').addEventListener('submit', e => { e.preventDefault(); const t = $('#frageText').value.trim(); if (t) frage(t); });
  bild.addEventListener('click', e => {
    const st = e.target.closest('.st'), ak = e.target.closest('.ak');
    if (st) zeigeWeg(st.dataset.s, +st.dataset.n, aktuell.code !== st.dataset.s);
    else if (ak) zeigeAkteur(ak.dataset.a);
  });
  $('#panel').addEventListener('click', e => {
    const a = e.target.closest('[data-akteur]'), sc = e.target.closest('[data-schritt]');
    if (a) zeigeAkteur(a.dataset.akteur);
    if (sc) { const [c, n] = sc.dataset.schritt.split('-'); zeigeWeg(c, +n, true); }
  });
  // Auf schmalem Schirm: Antippen der Griffleiste vergrößert das Blatt
  $('#panel').addEventListener('click', e => { if (e.target.id === 'panel' && e.offsetY < 20) $('#panel').classList.toggle('gross'); });

  // Sprungadressen: #frage=…&weg=I&schritt=4 oder #akteur=gba
  const p = new URLSearchParams(location.hash.slice(1));
  if (p.get('standbild')) document.body.classList.add('standbild');  // für Aufnahmen ohne Übergänge
  window.addEventListener('error', e => { document.body.dataset.fehler = e.message; });
  if (p.get('frage')) { $('#frageText').value = p.get('frage'); frage(p.get('frage'), p.get('weg')); }
  if (p.get('weg') && strang[p.get('weg')]) zeigeWeg(p.get('weg'), +p.get('schritt') || null, true);
  else if (p.get('akteur') && W.akteure[p.get('akteur')]) zeigeAkteur(p.get('akteur'));
  if (p.get('pruefen')) setTimeout(() => {
    const r = $('#bildrahmen');
    document.body.dataset.pruef = JSON.stringify({ links: Math.round(r.scrollLeft), oben: Math.round(r.scrollTop),
      sw: r.scrollWidth, cw: r.clientWidth, sh: r.scrollHeight, ch: r.clientHeight, an: $$('#bild .an').length,
      fokus: bild.classList.contains('fokus'), panel: !$('#panel').hidden });
  }, 8000);
})();
