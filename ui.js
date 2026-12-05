/* Centenstelsel - scherm en Schoolwijs. */
(function () {
  'use strict';
  const E = window.Engine, Q = window.Questions;
  const $ = (s) => document.querySelector(s);
  const euro = E.euro;
  const P = E.PLANETS, GOODS = E.GOODS, SHIPS = E.SHIPS;
  const params = new URLSearchParams(location.search);
  const TEST = params.has('selftest');

  let sw = null;        // Schoolwijs-sessie, of null buiten Schoolwijs
  let S = null;         // spelstand
  const ui = { tab: 'markt', dest: null, open: -1, qty: {}, shownAt: 0, busy: false };
  const sent = [];
  const send = (p) => { if (p && p.catch) sent.push(p.catch((e) => console.warn(e && e.message))); };

  // ---------- Opslaan ----------
  const store = {
    async get(k) {
      try { if (sw) return await sw.storage.get(k); } catch (e) { /* SDK-fout: verder zonder */ }
      try { const v = localStorage.getItem('centenstelsel:' + k); return v ? JSON.parse(v) : null; } catch (e) { return null; }
    },
    async set(k, v) {
      try { if (sw) { await sw.storage.set(k, v); return; } } catch (e) { /* verder */ }
      try { localStorage.setItem('centenstelsel:' + k, JSON.stringify(v)); } catch (e) { /* geen opslag */ }
    }
  };
  let saveTimer = 0;
  function save() {
    if (TEST) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => store.set('spel', S), 400);
  }

  // ---------- Geluid (klein, gemaakt in de browser) ----------
  let ac = null;
  function soundOn() { return !sw || sw.context.preferences.sound !== false; }
  function beep(kind) {
    if (!soundOn() || TEST) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime;
      const notes = { cash: [880, 1320], go: [180, 90], right: [660, 990], wrong: [300, 220] }[kind] || [440];
      notes.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = kind === 'go' ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(f, t + i * 0.09);
        if (kind === 'go') o.frequency.exponentialRampToValueAtTime(40, t + 0.6);
        g.gain.setValueAtTime(0.0001, t + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + (kind === 'go' ? 0.6 : 0.18));
        o.connect(g).connect(ac.destination);
        o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.7);
      });
    } catch (e) { /* geen geluid */ }
  }

  // ---------- Hulpjes ----------
  const me = () => E.player(S);
  const here = () => P[me().planet];
  const planetImg = (pi) => `./img/${P[pi].id}.png`;
  function toast(msg, bad) {
    const t = $('#toast');
    t.textContent = msg || '';
    t.classList.toggle('bad', !!bad);
  }
  function result(r) {
    toast(r.msg, !r.ok);
    if (r.ok) { flushMilestones(); render(); save(); }
    return r;
  }
  function pctOf(v) { return Math.round(v * 100) + '%'; }
  function trendWord(t) { return t > 0.012 ? 'stijgt sterk' : t > 0 ? 'stijgt' : t > -0.012 ? 'daalt' : 'daalt sterk'; }

  // ---------- Statusbalk en kaart ----------
  function renderBar() {
    const c = me();
    $('#coName').textContent = c.name;
    $('#coDot').style.background = c.color;
    $('#week').textContent = `${S.week} / ${S.weeks}`;
    $('#cash').textContent = euro(c.cash);
    $('#worth').textContent = euro(E.netWorth(S, c));
    document.documentElement.dataset.planet = here().id;
    $('#bigname').textContent = here().name;
  }

  const SIZE = { ringveld: 150, groendal: 118, ijzerbuik: 130, zandkuil: 112, glimkust: 132, hoogmist: 120, kraterbeek: 128 };
  function shipPos(pi) {
    const p = P[pi], o = SIZE[p.id] / 2;
    return `translate(${p.x - o - 58}px,${p.y - o - 30}px)`;
  }
  function renderMap() {
    const c = me();
    const svg = $('#map');
    let out = '';
    P.forEach((p, pi) => {
      if (pi === c.planet) return;
      const a = P[c.planet];
      const sel = ui.dest === pi ? ' sel' : '';
      out += `<line class="route${sel}" x1="${a.x}" y1="${a.y}" x2="${p.x}" y2="${p.y}"/>`;
    });
    P.forEach((p, pi) => {
      const s = SIZE[p.id];
      const cls = ['pl', pi === c.planet ? 'here' : '', ui.dest === pi ? 'sel' : ''].join(' ');
      const rivals = S.companies.filter((x) => x.ai && !x.bankrupt && x.planet === pi);
      let rv = '';
      rivals.forEach((r, i) => {
        const rx = p.x + s / 2 - 4 - i * 26, ry = p.y - s / 2 + 8;
        rv += `<g><circle cx="${rx}" cy="${ry}" r="12" fill="${r.color}" stroke="#fff" stroke-width="2.5"/><text class="rival" x="${rx}" y="${ry + 5}">${r.name.replace(/^(Transport|De)\s+/, '')[0]}</text></g>`;
      });
      const label = pi === c.planet ? 'Je bent hier' : `${E.dist(c.planet, pi)} ver · ${E.travelDays(c, pi)} d.`;
      out += `<g class="${cls}" data-pl="${pi}" tabindex="0" role="button" aria-label="${p.name}. ${pi === c.planet ? 'Je bent hier.' : 'Kies als bestemming.'}">
        <circle class="ring" cx="${p.x}" cy="${p.y}" r="${s / 2 + 8}"/>
        <image href="${planetImg(pi)}" x="${p.x - s / 2}" y="${p.y - s / 2}" width="${s}" height="${s}"/>
        <text class="lab" x="${p.x}" y="${p.y + s / 2 + 22}" text-anchor="middle">${p.name}</text>
        <text class="sub" x="${p.x}" y="${p.y + s / 2 + 41}" text-anchor="middle">${label}</text>${rv}</g>`;
    });
    const p = P[c.planet];
    out += `<g class="ship" id="shipMark" style="transform:${shipPos(c.planet)}"><image href="./img/bakfiets.png" width="78" height="78"/></g>`;
    svg.innerHTML = out;
  }

  // ---------- Tabbladen ----------
  function tabs() {
    const t = [
      ['markt', 'Markt'], ['aanbod', 'Aanbod'], ['reis', 'Reizen'], ['reizigers', 'Reizigers'], ['schip', 'Schip'], ['geld', 'Bank'],
      ['beurs', 'Beurs'], ['nieuws', 'Nieuws'], ['special', here().specialName], ['stand', 'Stand']
    ];
    const bar = $('#tabs');
    const keep = bar.scrollLeft;
    bar.innerHTML = t.map(([id, name], i) => `<button type="button" role="tab" data-tab="${id}" aria-selected="${ui.tab === id}" class="${id === 'reis' ? 'go' : ''}" title="Toets ${(i + 1) % 10}">${name}</button>`).join('');
    bar.scrollLeft = keep;
    showTab();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(showTab);
  }
  // Houd het gekozen tabblad zichtbaar, ook nadat het lettertype geladen is.
  function showTab() {
    const bar = $('#tabs');
    const sel = bar && bar.querySelector('[aria-selected="true"]');
    if (!sel) return;
    const l = sel.offsetLeft - bar.offsetLeft, r = l + sel.offsetWidth;
    if (l < bar.scrollLeft) bar.scrollLeft = l - 8;
    else if (r > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = r - bar.clientWidth + 8;
  }
  window.addEventListener('resize', showTab);

  function render() {
    if (!S) return;
    renderBar();
    renderMap();
    tabs();
    const v = VIEWS[ui.tab] || VIEWS.markt;
    $('#view').innerHTML = v();
  }

  const VIEWS = {};

  // Markt
  VIEWS.markt = function () {
    const c = me(), pi = c.planet;
    const used = E.cargoUsed(c), cap = E.ship(c).cargo;
    const research = c.researchWeek === S.week;
    let html = `<h2>Markt van ${here().name}</h2>
      <div class="cargo-line"><span>Laadruim: <b class="num">${used} / ${cap}</b> dozen</span><span>Taks bij verkoop: ${pctOf(here().tax)}</span></div>
      <ul class="goods">`;
    GOODS.forEach((g, gi) => {
      const pr = E.price(S, pi, gi);
      const pos = (pr - g.min) / (g.max - g.min);
      const cls = pos < 0.34 ? 'cheap' : pos > 0.66 ? 'dear' : '';
      const word = pos < 0.34 ? 'goedkoop' : pos > 0.66 ? 'duur' : 'gemiddeld';
      const m = S.market[pi][gi];
      const cg = c.cargo[gi];
      const open = ui.open === gi;
      html += `<li class="good"><button type="button" class="head" data-open="${gi}" aria-expanded="${open}">
        <span class="tag ${cls}"><small>${word}</small>${euro(pr)}</span>
        <span><span class="gname">${g.name}</span><span class="gsub">${euro(pr / 10).replace(/\s/, ' ')} per ${g.piece} · ${m.stock} dozen te koop</span>
          <span class="range" title="Prijs tussen ${euro(g.min)} en ${euro(g.max)}"><i style="left:${Math.round(Math.max(0, Math.min(1, pos)) * 100)}%"></i></span></span>
        <span class="hold">${cg.q ? `<b>${cg.q}</b> in ruim<br><span class="muted">gekocht ${euro(cg.paid)}</span>` : '<span class="muted">—</span>'}</span>
      </button>`;
      if (open) html += tradeBox(gi, pr);
      html += '</li>';
    });
    html += '</ul>';
    if (research) html += allPrices();
    html += `<p class="lead">De prijs is voor een doos van 10 stuks. De streep toont of de prijs laag of hoog is, vergeleken met andere planeten.</p>`;
    return html;
  };
  function tradeBox(gi, pr) {
    const c = me();
    const maxBuy = E.canBuy(S, c, gi);
    const have = c.cargo[gi].q;
    const q = Math.max(0, ui.qty[gi] == null ? Math.min(maxBuy || have, 10) : ui.qty[gi]);
    const cost = q > 0 ? E.buyCost(S, c.planet, gi, q) : 0;
    const val = q > 0 && q <= have ? E.sellValue(S, c.planet, gi, q) : 0;
    const tax = Math.round(val * here().tax);
    let calc = `${q} dozen kopen kost ${euro(cost)}.`;
    if (q > 0 && q <= have) {
      const back = Math.min(q, c.here[gi].q);
      calc += back ? ` Dozen die je hier net kocht, geef je terug aan dezelfde prijs.` : ` Verkopen brengt ${euro(val - tax)} op na ${euro(tax)} taks. Je betaalde ${euro(Math.round(c.cargo[gi].paid * q))}.`;
    }
    return `<div class="trade">
      <div class="qty" role="group" aria-label="Aantal dozen">
        <button type="button" data-q="${gi}" data-d="-10">−10</button><button type="button" data-q="${gi}" data-d="-1">−1</button>
        <input class="amount" type="number" inputmode="numeric" min="0" value="${q}" data-qin="${gi}" aria-label="Aantal dozen">
        <button type="button" data-q="${gi}" data-d="1">+1</button><button type="button" data-q="${gi}" data-d="10">+10</button>
      </div>
      <div class="calc">${calc} Je kan er nu maximaal ${maxBuy} kopen.</div>
      <div class="row">
        <button type="button" class="btn yellow" data-act="buy" data-g="${gi}" ${q < 1 || q > maxBuy ? 'disabled' : ''}>Koop ${q}</button>
        <button type="button" class="btn alt" data-act="buymax" data-g="${gi}" ${maxBuy < 1 ? 'disabled' : ''}>Koop max. (${maxBuy})</button>
        <button type="button" class="btn" data-act="sell" data-g="${gi}" ${q < 1 || q > have ? 'disabled' : ''}>Verkoop ${q}</button>
        <button type="button" class="btn alt" data-act="sellall" data-g="${gi}" ${have < 1 ? 'disabled' : ''}>Verkoop alles (${have})</button>
      </div></div>`;
  }
  // Marktonderzoek (Groendal): verwachte prijs volgende week op elke planeet.
  function allPrices() {
    let h = `<h3>Marktonderzoek: volgende week</h3><p class="muted">▲ de prijs stijgt waarschijnlijk. ▼ de prijs daalt waarschijnlijk. Andere bedrijven en toeval kunnen dit nog veranderen.</p>
      <div style="overflow-x:auto"><table class="fc"><tr><th>Goed</th>${P.map((p) => `<th class="n">${p.name.slice(0, 5)}.</th>`).join('')}</tr>`;
    GOODS.forEach((g, gi) => {
      h += `<tr><td>${g.name}</td>${P.map((p, pi) => {
        const now = E.price(S, pi, gi), nx = E.forecast(S, pi, gi), d = (nx - now) / now;
        const a = d > 0.04 ? '<b class="up">▲</b>' : d < -0.04 ? '<b class="down">▼</b>' : '';
        return `<td class="n">${nx}${a}</td>`;
      }).join('')}</tr>`;
    });
    return h + '</table></div>';
  }

  // Aanbod: de markt van elke planeet bekijken voor je vertrekt (zoals de SUPPLY-tabel van het origineel).
  VIEWS.aanbod = function () {
    const c = me(), hp = c.planet;
    if (ui.look == null || ui.look === hp) ui.look = ui.dest != null && ui.dest !== hp ? ui.dest : P.findIndex((p, i) => i !== hp);
    const lp = ui.look;
    let html = `<h2>Aanbod op andere planeten</h2>
      <p class="lead">Kies een planeet. Je ziet hoeveel er van elk goed is en wat het nu kost. Weinig aanbod is een hoge prijs. Veel aanbod is een lage prijs.</p>
      <div class="chips" role="group" aria-label="Kies een planeet">${P.map((p, i) => i === hp ? '' : `<button type="button" class="chip" data-look="${i}" aria-pressed="${i === lp}">${p.name}</button>`).join('')}</div>
      <table class="supply"><tr><th>Goed</th><th>Aanbod</th><th class="n">Prijs daar</th><th class="n">Hier</th></tr>`;
    GOODS.forEach((g, gi) => {
      const s = S.market[lp][gi].s, there = E.price(S, lp, gi), mine = E.price(S, hp, gi);
      const d = there - mine;
      const cls = d > 0 ? 'more' : d < 0 ? 'less' : '';
      html += `<tr><td>${g.name}${c.cargo[gi].q ? ` <small class="muted">(${c.cargo[gi].q} in ruim)</small>` : ''}</td>
        <td><span class="sbar" title="Aanbod ${Math.round(s * 100)}%"><i style="width:${Math.round(s * 100)}%"></i></span><small>${Math.round(s * 100)}%</small></td>
        <td class="n"><b>${euro(there)}</b><br><small class="${cls}">${d === 0 ? 'zelfde' : (d > 0 ? '+' : '−') + euro(Math.abs(d))}</small></td>
        <td class="n muted">${euro(mine)}</td></tr>`;
    });
    html += '</table>';
    const held = GOODS.map((g, gi) => [g, gi]).filter(([, gi]) => c.cargo[gi].q > 0);
    if (held.length) {
      html += '<h3>Waar verkoop je je lading het duurst?</h3><ul class="plain">';
      held.forEach(([g, gi]) => {
        let best = 0;
        P.forEach((p, pi) => { if (E.price(S, pi, gi) * (1 - p.tax) > E.price(S, best, gi) * (1 - P[best].tax)) best = pi; });
        html += `<li><b>${g.name}</b>: op ${P[best].name}, ${euro(E.price(S, best, gi))} per doos (taks ${pctOf(P[best].tax)}). Jij betaalde ${euro(c.cargo[gi].paid)}.</li>`;
      });
      html += '</ul>';
    }
    html += `<p class="muted">Dit zijn de prijzen van nu. Tegen dat je aankomt, kunnen ze veranderd zijn. Andere bedrijven kopen en verkopen ook.</p>
      <button type="button" class="btn yellow" data-act="goto" data-p="${lp}">Reis naar ${P[lp].name}</button>`;
    return html;
  };

  // Reizen
  VIEWS.reis = function () {
    const c = me();
    const last = S.week >= S.weeks;
    let html = `<h2>${last ? 'Laatste week' : 'Reizen'}</h2>`;
    if (last) {
      return html + `<p>Dit is week ${S.week}. Het spel stopt na deze week. Verkoop eerst je lading. Lading telt mee aan de prijs die je betaalde.</p>
        <p>Je nettowaarde nu: <b>${euro(E.netWorth(S, c))}</b>.</p>
        <button type="button" class="btn big yellow" data-act="finish">Rond het spel af</button>`;
    }
    const ins = E.premium(S, c);
    const full = c.fuel >= E.ship(c).tank;
    html += `<p class="lead">Elke reis duurt een week. Controleer eerst deze lijst.</p><ul class="checks">
      <li><span>Loon bemanning: ${c.wageDue > 0 ? `<span class="st warn">${euro(c.wageDue)} open</span>` : '<span class="st okk">betaald</span>'}</span>${c.wageDue > 0 ? '<button type="button" class="btn alt" data-act="wages">Betaal het loon</button>' : ''}</li>
      <li><span>Brandstof: <b class="num">${Math.floor(c.fuel)} / ${E.ship(c).tank}</b> liter</span>${!full ? `<button type="button" class="btn alt" data-act="fill">Vul de tank (${euro(Math.ceil((E.ship(c).tank - c.fuel) * here().fuel))})</button>` : ''}</li>
      <li><span>Verzekering: ${c.insured ? '<span class="st okk">ja</span>' : '<span class="st warn">nee</span>'}</span>${!c.insured ? `<button type="button" class="btn alt" data-act="insure">Verzeker je reis (${euro(ins)})</button>` : ''}</li>
      <li><span>Ticketprijs: <b>${euro(c.ticket)}</b> · ${E.paxWilling(S, c)} reizigers stappen in</span><button type="button" class="btn alt" data-tab="reizigers">Pas aan</button></li>
    </ul>
    <h3>Kies je bestemming</h3><div class="dests">`;
    P.forEach((p, pi) => {
      if (pi === c.planet) return;
      const inf = E.travelInfo(S, pi);
      const warn = S.weather && S.weather.p === pi && S.weather.week === S.week + 1 ? ' · meteorieten!' : '';
      html += `<button type="button" class="dest" data-dest="${pi}" aria-pressed="${ui.dest === pi}"><b>${p.name}</b><span>${inf.dist} ver · ${inf.days} dagen · ${inf.fuel} liter${warn}</span></button>`;
    });
    html += '</div>';
    html += `<p><button type="button" class="btn alt" data-tab="aanbod">Vergelijk eerst de prijzen op ${ui.dest != null ? P[ui.dest].name : 'andere planeten'}</button></p>`;
    if (ui.dest != null) {
      const inf = E.travelInfo(S, ui.dest);
      if (!inf.canGo) html += `<p class="note bad">${inf.reasons.join(' ')}</p>`;
      html += `<button type="button" class="btn big yellow" data-act="go" ${inf.canGo ? '' : 'disabled'}>Vertrek naar ${P[ui.dest].name}</button>`;
    } else html += '<p class="muted">Klik op een planeet op de kaart of in de lijst.</p>';
    return html;
  };

  // Reizigers
  VIEWS.reizigers = function () {
    const c = me(), p = here();
    const wait = S.waiting[c.planet];
    const n = E.paxWilling(S, c);
    const gross = n * c.ticket;
    return `<h2>Reizigers</h2>
      <p>Op ${p.name} wachten <b>${wait}</b> reizigers. Je schip heeft <b>${E.ship(c).seats}</b> zitplaatsen. Een gewoon ticket kost hier ongeveer ${euro(p.ref)}.</p>
      <p class="lead">Is je ticket te duur? Dan stappen minder mensen in. Is het te goedkoop? Dan verdien je per persoon weinig.</p>
      <div class="row"><label for="ticket"><b>Jouw ticketprijs</b></label></div>
      <div class="row"><input id="ticket" type="range" min="0" max="${p.ref * 2}" step="5" value="${Math.min(c.ticket, p.ref * 2)}" data-ticket style="flex:1;min-width:10rem;accent-color:var(--cheap)">
        <input class="amount" type="number" min="0" max="999" value="${c.ticket}" data-ticket aria-label="Ticketprijs in euro"></div>
      <table style="margin-top:.6rem"><tr><td>Reizigers die instappen</td><td class="n"><b>${n}</b></td></tr>
      <tr><td>Opbrengst</td><td class="n">${euro(gross)}</td></tr>
      <tr><td>Reizigerstaks (10%)</td><td class="n">− ${euro(Math.round(gross * 0.1))}</td></tr>
      <tr><td>Wat je overhoudt</td><td class="n"><b>${euro(gross - Math.round(gross * 0.1))}</b></td></tr></table>
      <p class="muted">De reizigers betalen bij je vertrek.</p>
      <h3>Reclame voor reizigers</h3>
      ${adBlock('pax')}`;
  };
  function adBlock(kind) {
    const c = me();
    const cur = kind === 'pax' ? c.adPax : c.adGoods;
    const opts = [100, 250, 500, 1000];
    const what = kind === 'pax' ? 'reizigers' : 'dozen te koop';
    return `<p class="lead">Reclame werkt één keer: op de volgende planeet. ${cur ? `Je kocht al ${euro(cur)} reclame. Dat geeft ongeveer ${pctOf(E.adBoost(c, kind))} meer ${what}.` : ''}</p>
      <div class="row">${opts.map((a) => `<button type="button" class="btn alt" data-act="ad" data-kind="${kind}" data-amt="${a}">${euro(a)} → +${pctOf(E.adBoost(c, kind, cur + a))}</button>`).join('')}</div>`;
  }

  // Schip
  VIEWS.schip = function () {
    const c = me(), s = E.ship(c), p = here();
    const room = s.tank - Math.floor(c.fuel);
    return `<h2>${s.name}</h2>
      <table><tr><td>Laadruim</td><td class="n">${s.cargo} dozen</td></tr>
      <tr><td>Zitplaatsen</td><td class="n">${s.seats}</td></tr>
      <tr><td>Snelheid</td><td class="n">${Math.round(E.speed(c))} per dag${c.motor ? ` (motor +${c.motor * 20}%)` : ''}</td></tr>
      <tr><td>Verbruik</td><td class="n">${s.use} liter per afstand</td></tr>
      <tr><td>Bemanning</td><td class="n">${s.crew} personen × ${euro(E.wage(c))} per week</td></tr>
      <tr><td>Waarde bij inruil</td><td class="n">${euro(E.shipValue(c))}</td></tr></table>
      <h3>Brandstof</h3>
      <p>Je hebt <b>${Math.floor(c.fuel)} / ${s.tank}</b> liter. Een liter kost hier € ${p.fuel.toFixed(2).replace('.', ',')}.</p>
      <div class="row"><button type="button" class="btn alt" data-act="fuel" data-l="20" ${room < 1 ? 'disabled' : ''}>Tank 20 liter</button>
      <button type="button" class="btn" data-act="fill" ${room < 1 ? 'disabled' : ''}>Vul de tank</button></div>
      <h3>Loon</h3>
      <p>${c.wageDue > 0 ? `Je bemanning wacht op ${euro(c.wageDue)}. Betaal je niet? Dan kan je bemanning staken.` : 'Je bemanning is betaald.'}${c.vakbond ? ' Je hebt een akkoord met de vakbond: je bemanning staakt niet.' : ''}</p>
      ${c.wageDue > 0 ? '<button type="button" class="btn" data-act="wages">Betaal het loon</button>' : ''}
      <h3>Verzekering</h3>
      <p>De verzekering betaalt schade door meteorieten en diefstal door piraten. Ze geldt voor één reis. ${c.insured ? '<b>Je bent verzekerd.</b>' : `De premie is hier ${euro(E.premium(S, c))}.`}</p>
      ${c.insured ? '' : '<button type="button" class="btn" data-act="insure">Verzeker je reis</button>'}
      <h3>Reclame voor goederen</h3>
      ${adBlock('goods')}`;
  };

  // Bank
  VIEWS.geld = function () {
    const c = me();
    const flitsHere = here().special === 'rapcenten';
    const danger = c.loan > c.limit * 0.85;
    return `<h2>Bank</h2>
      <table><tr><td>Cash</td><td class="n"><b>${euro(c.cash)}</b></td></tr>
      <tr><td>Spaargeld (${pctOf(E.RULES.saveRate)} rente per week)</td><td class="n">${euro(c.savings)}</td></tr>
      <tr><td>Lening Handelsbond (${pctOf(c.rate || E.RULES.loanRate)} rente per week)</td><td class="n">${euro(c.loan)}</td></tr>
      <tr><td>Kredietlimiet Handelsbond</td><td class="n">${euro(c.limit)}</td></tr>
      <tr><td>Lening RapCenten (8% rente per week)</td><td class="n">${euro(c.flits)}</td></tr></table>
      ${danger ? '<p class="note bad">Let op. Je lening komt dicht bij je kredietlimiet. Gaat de lening er boven? Dan ben je failliet.</p>' : ''}
      <div class="row" style="margin:.7rem 0"><label for="amt"><b>Bedrag</b></label><input id="amt" class="amount" type="number" min="0" step="100" inputmode="numeric" value="${ui.amt || 1000}" data-amt></div>
      <h3>Sparen</h3>
      <div class="row"><button type="button" class="btn" data-act="deposit">Zet op spaarrekening</button><button type="button" class="btn alt" data-act="withdraw">Haal van spaarrekening</button></div>
      <h3>Handelsbond</h3>
      <p class="lead">Rente komt elke week bij je schuld. Je mag nooit boven je kredietlimiet gaan.</p>
      <div class="row"><button type="button" class="btn" data-act="borrow">Leen</button><button type="button" class="btn alt" data-act="repay">Betaal terug</button></div>
      <h3>RapCenten</h3>
      <p class="lead">Snel geld, maar duur: 8% rente per week. Lenen kan enkel op Glimkust. Terugbetalen kan overal. Limiet: ${euro(E.RULES.flitsLimit)}.</p>
      <div class="row">${flitsHere ? '<button type="button" class="btn" data-act="flits">Leen bij RapCenten</button>' : ''}<button type="button" class="btn alt" data-act="flitsback" ${c.flits ? '' : 'disabled'}>Betaal RapCenten terug</button></div>`;
  };

  // Beurs
  VIEWS.beurs = function () {
    const c = me(), pi = c.planet, ix = S.idx[pi];
    const pts = ix.hist;
    const mn = Math.min(...pts), mx = Math.max(...pts);
    const path = pts.map((v, i) => `${(i / Math.max(1, pts.length - 1) * 300).toFixed(1)},${(80 - (v - mn) / Math.max(1, mx - mn) * 70).toFixed(1)}`).join(' ');
    const maxN = E.maxShares(S, c);
    const bought = c.sharesBoughtWeek >= S.week;
    let rows = '';
    P.forEach((p, i) => {
      rows += `<tr><td>${p.name}${i === pi ? ' (hier)' : ''}</td><td class="n">${euro(S.idx[i].v)}</td><td class="n">${c.shares[i]}</td><td class="n">${euro(Math.round(c.shares[i] * S.idx[i].v))}</td></tr>`;
    });
    return `<h2>Beurs van ${here().name}</h2>
      <p>Eén aandeel kost nu <b>${euro(ix.v)}</b>. De koers ${trendWord(ix.t)}.</p>
      <svg class="spark" viewBox="-4 0 308 84" preserveAspectRatio="none" aria-label="Koers van de laatste weken"><polyline points="${path}" fill="none" stroke="var(--cheap)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>
      <p class="lead">Regels: je koopt hoogstens één keer per week. Je belegt hoogstens de helft van je cash. De makelaar vraagt 1%. Zakt de koers naar nul? Dan ben je alles kwijt.</p>
      <div class="row"><input class="amount" type="number" min="0" value="${Math.min(ui.shares || 10, Math.max(maxN, c.shares[pi]))}" data-shares aria-label="Aantal aandelen">
      <button type="button" class="btn" data-act="sharebuy" ${bought || maxN < 1 ? 'disabled' : ''}>Koop aandelen</button>
      <button type="button" class="btn alt" data-act="sharesell" ${c.shares[pi] ? '' : 'disabled'}>Verkoop aandelen</button></div>
      <p class="muted">${bought ? 'Je kocht deze week al aandelen.' : `Je kan nu hoogstens ${maxN} aandelen kopen.`}</p>
      <h3>Jouw aandelen</h3>
      <table><tr><th>Beurs</th><th class="n">Koers</th><th class="n">Aantal</th><th class="n">Waarde</th></tr>${rows}</table>
      <p class="muted">Aandelen van een andere planeet verkoop je op die planeet.</p>`;
  };

  // Nieuws
  VIEWS.nieuws = function () {
    const c = me();
    let html = '<h2>Nieuws</h2>';
    if (S.offers.length) {
      html += '<h3>Te koop</h3>';
      S.offers.forEach((f) => {
        html += `<p class="note">${f.art === 'het' ? 'Het' : 'De'} ${f.name.toLowerCase()} op ${P[f.p].name}. Prijs ${euro(f.price)}. Elk ander bedrijf dat daar landt, betaalt jou ${euro(f.fee)}. Je haalt dat geld op als je er zelf landt.<br>
          <button type="button" class="btn" style="margin-top:.4rem" data-act="facility" data-id="${f.id}" ${c.cash < f.price ? 'disabled' : ''}>Koop voor ${euro(f.price)}</button></p>`;
      });
    }
    const mine = S.facilities.filter((f) => f.owner === c.id);
    if (mine.length) html += `<p class="muted">Jouw gebouwen: ${mine.map((f) => `${f.name.toLowerCase()} op ${P[f.p].name} (${euro(f.revenue)} klaar)`).join(', ')}.</p>`;
    html += '<ul class="news">' + S.news.slice().reverse().slice(0, 18).map((n) => `<li><span class="wk">W${n.week}</span>${n.text}</li>`).join('') + '</ul>';
    return html;
  };

  // Speciaal per planeet
  VIEWS.special = function () {
    const c = me(), p = here();
    let html = `<h2>${p.specialName}</h2><p>${p.about}</p>`;
    switch (p.special) {
      case 'handelsbond':
        html += `<p>De Handelsbond bekijkt je nettowaarde. Ze geeft een kredietlimiet van 75% van je nettowaarde. Je limiet daalt nooit.</p>
          <p>Is je nettowaarde groter dan je lening? Dan daalt de rente op je lening ook met 1%. Lager dan 4% gaat ze niet. Je kan één keer per week iets vragen.</p>
          <p>Je limiet nu: <b>${euro(c.limit)}</b>. Je rente nu: <b>${pctOf(c.rate || E.RULES.loanRate)}</b>. Je nettowaarde: <b>${euro(E.netWorth(S, c))}</b>.</p>
          <button type="button" class="btn" data-act="limit">Vraag een betere lening</button>`;
        break;
      case 'werf': {
        html += '<h3>Een groter schip</h3><p class="lead">Je ruilt je schip in. Je krijgt 60% van de nieuwprijs terug.</p><table><tr><th>Schip</th><th class="n">Ruim</th><th class="n">Plaatsen</th><th class="n">Bijbetalen</th><th></th></tr>';
        SHIPS.forEach((s, si) => {
          const cost = E.shipOffer(c, si);
          html += `<tr><td>${s.name}${si === c.ship ? ' (jouw schip)' : ''}</td><td class="n">${s.cargo}</td><td class="n">${s.seats}</td><td class="n">${si > c.ship ? euro(cost) : '—'}</td>
            <td class="n">${si > c.ship ? `<button type="button" class="btn alt" data-act="ship" data-s="${si}" ${c.cash < cost ? 'disabled' : ''}>Koop</button>` : ''}</td></tr>`;
        });
        html += `</table><h3>Snellere motor</h3><p>Een snellere motor maakt je reizen korter. Zo kom je vaker vóór de anderen aan.</p>
          ${c.motor < 2 ? `<button type="button" class="btn" data-act="motor" ${c.cash < E.motorCost(c) ? 'disabled' : ''}>Bouw een motor van +20% (${euro(E.motorCost(c))})</button>` : '<p><b>Je motor is al de snelste.</b></p>'}`;
        break;
      }
      case 'vrijhaven':
        html += `<p>Op Zandkuil betaal je <b>geen invoertaks</b> als je verkoopt. Op andere planeten betaal je 4% tot 8%.</p>
          <p>Je betaalde tot nu toe <b>${euro(c.taxPaid)}</b> taks in het hele spel.</p>`;
        break;
      case 'rapcenten':
        html += `<p>RapCenten leent je snel geld zonder vragen. Maar de rente is 8% per week. Bij de Handelsbond is dat ${pctOf(c.rate || E.RULES.loanRate)}.</p>
          <p>Kan je RapCenten niet terugbetalen en gaat je schuld boven ${euro(E.RULES.flitsLimit)}? Dan neemt RapCenten je schip af.</p>
          <button type="button" class="btn alt" data-tab="geld">Naar de bank</button>`;
        break;
      case 'vakbond':
        html += `<p>Teken een akkoord met de vakbond. Je betaalt één keer ${euro(E.RULES.vakbondCost)}. Je bemanning krijgt ${euro(E.RULES.vakbondWage)} loon in plaats van ${euro(E.RULES.wage)}. In ruil staakt je bemanning nooit.</p>
          ${c.vakbond ? '<p><b>Je hebt een akkoord.</b></p>' : '<button type="button" class="btn" data-act="vakbond">Teken het akkoord</button>'}`;
        break;
      case 'onderzoek':
        html += `<p>De prijzen van nu zie je gratis bij Aanbod. Voor ${euro(E.RULES.researchCost)} zegt het marktonderzoek welke prijzen volgende week stijgen of dalen.</p>
          ${c.researchWeek === S.week ? allPrices() : '<button type="button" class="btn" data-act="research">Koop het marktonderzoek</button>'}`;
        break;
      case 'opkoper':
        html += `<p>De opkoper verkoopt een lot dozen voor ${euro(E.RULES.opkoperCost)}. Je weet niet wat erin zit. Soms is het een koopje. Soms is het waardeloos. Dat is risico.</p>
          <button type="button" class="btn" data-act="opkoper" ${c.opkoperWeek === S.week ? 'disabled' : ''}>Koop een lot zonder te kijken</button>`;
        break;
    }
    return html;
  };

  // Stand
  VIEWS.stand = function () {
    const st = E.standings(S);
    const max = Math.max(1, ...st.map((x) => x.worth));
    let html = `<h2>Stand</h2><p class="lead">Nettowaarde = cash + spaargeld + aandelen + lading + waarde van je schip − leningen.</p><div class="bars">`;
    st.forEach((x) => {
      html += `<div class="b"><span>${x.name}${x.id === 'speler' ? ' (jij)' : ''}${x.bankrupt ? ' — failliet' : ''}</span><span class="fill" style="width:${Math.max(0.5, x.worth / max * 100)}%;background:${x.color === '#1d1d1b' ? 'var(--text)' : x.color}"></span><b class="num">${euro(x.worth)}</b></div>`;
    });
    html += '</div><h3>Nettowaarde per week</h3>' + historyChart();
    const c = me();
    html += `<h3>Jouw bezit</h3><table>
      <tr><td>Cash</td><td class="n">${euro(c.cash)}</td></tr><tr><td>Spaargeld</td><td class="n">${euro(c.savings)}</td></tr>
      <tr><td>Aandelen</td><td class="n">${euro(E.stockValue(S, c))}</td></tr><tr><td>Lading (aan aankoopprijs)</td><td class="n">${euro(E.cargoValue(c))}</td></tr>
      <tr><td>Schip (inruilwaarde)</td><td class="n">${euro(E.shipValue(c))}</td></tr><tr><td>Leningen</td><td class="n">− ${euro(c.loan + c.flits)}</td></tr>
      <tr><td><b>Nettowaarde</b></td><td class="n"><b>${euro(E.netWorth(S, c))}</b></td></tr></table>`;
    return html;
  };
  function historyChart() {
    const all = S.companies.map((c) => c.history);
    if (Math.max(...all.map((h) => h.length)) < 2) return '<p class="muted">Na je eerste reis zie je hier een lijn per bedrijf.</p>';
    const n = Math.max(2, ...all.map((h) => h.length));
    const mx = Math.max(1, ...all.flat());
    let lines = '';
    S.companies.forEach((c) => {
      const pts = c.history.map((v, i) => `${(i / (n - 1) * 300).toFixed(1)},${(80 - v / mx * 74).toFixed(1)}`).join(' ');
      lines += `<polyline points="${pts}" fill="none" stroke="${c.ai ? c.color : 'var(--text)'}" stroke-width="${c.ai ? 2 : 4}" vector-effect="non-scaling-stroke"/>`;
    });
    return `<svg class="spark" viewBox="-4 0 308 84" preserveAspectRatio="none" aria-label="Nettowaarde van alle bedrijven per week">${lines}</svg>`;
  }

  // ---------- Acties ----------
  function act(name, el) {
    const c = me();
    const gi = el.dataset.g != null ? +el.dataset.g : -1;
    const qn = gi >= 0 ? Math.max(0, ui.qty[gi] == null ? Math.min(E.canBuy(S, c, gi) || c.cargo[gi].q, 10) : ui.qty[gi]) : 0;
    const amt = Math.max(0, Math.floor(+ui.amt || 0));
    switch (name) {
      case 'buy': return result(E.buy(S, gi, qn));
      case 'buymax': return result(E.buy(S, gi, E.canBuy(S, c, gi)));
      case 'sell': { const r = result(E.sell(S, gi, qn)); if (r.ok && r.profit > 0) beep('cash'); ui.qty[gi] = null; return r; }
      case 'sellall': { const r = result(E.sell(S, gi, c.cargo[gi].q)); if (r.ok && r.profit > 0) beep('cash'); ui.qty[gi] = null; return r; }
      case 'wages': return result(E.payWages(S));
      case 'fill': return result(E.refuel(S, 9999));
      case 'fuel': return result(E.refuel(S, +el.dataset.l));
      case 'insure': return result(E.insure(S));
      case 'ad': return result(E.advertise(S, el.dataset.kind, +el.dataset.amt));
      case 'deposit': return result(E.deposit(S, amt));
      case 'withdraw': return result(E.withdraw(S, amt));
      case 'borrow': return result(E.borrow(S, amt));
      case 'repay': return result(E.repay(S, amt));
      case 'flits': return result(E.borrowFlits(S, amt));
      case 'flitsback': return result(E.repayFlits(S, Math.min(amt || c.flits, c.flits)));
      case 'sharebuy': return result(E.buyShares(S, ui.shares || 0));
      case 'sharesell': return result(E.sellShares(S, Math.min(ui.shares || 0, c.shares[c.planet])));
      case 'ship': return result(E.buyShip(S, +el.dataset.s));
      case 'motor': return result(E.upgradeMotor(S));
      case 'facility': return result(E.buyFacility(S, el.dataset.id));
      case 'research': return result(E.research(S));
      case 'opkoper': return result(E.opkoper(S));
      case 'vakbond': return result(E.joinVakbond(S));
      case 'limit': return result(E.raiseLimit(S));
      case 'go': return travel(ui.dest);
      case 'finish': return endGame();
    }
    return null;
  }

  function travel(dest) {
    if (ui.busy || dest == null) return;
    const from = me().planet;
    const r = E.depart(S, dest);
    if (!r.ok) { toast(r.msg, true); return; }
    ui.busy = true;
    ui.dest = null; ui.open = -1; ui.qty = {};
    toast('');
    beep('go');
    const ship = $('#shipMark');
    const to = P[me().planet];
    const reduced = document.documentElement.dataset.swReducedMotion === 'true' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (ship && !r.strike && to !== P[from] && !reduced && !TEST) {
      ship.style.transform = shipPos(me().planet);
      setTimeout(() => arrive(r), 1050);
    } else arrive(r);
  }
  function arrive(r) {
    ui.busy = false;
    ui.tab = 'markt';
    render();
    if (sw) try { sw.progress(S.week - 1, S.weeks); } catch (e) { /* verder */ }
    flushMilestones();
    save();
    if (r.bankrupt) return showEnd(true, r.log);
    showWeek(r.log, false);
  }

  // ---------- Vraag van de week ----------
  function showWeek(log, first) {
    const v = Q.next(S);
    ui.shownAt = Date.now();
    const p = here();
    const d = $('#sheet');
    d.innerHTML = `<div class="top"><img src="${planetImg(me().planet)}" alt=""><div><p>Week ${S.week} van ${S.weeks}</p><h2 id="sheetTitle">${first ? 'Welkom op ' : 'Aangekomen op '}${p.name}</h2></div></div>
      <div class="body">${log.length ? `<ul class="report">${log.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}
      <div class="quiz"><div class="kicker">Vraag van de Handelsbond${v.retry ? ' · nog een keer' : ''}</div>
      <p class="prompt">${v.prompt}</p>
      <div class="opts">${v.options.map((o, i) => `<button type="button" class="opt" data-opt="${i}">${o.text}</button>`).join('')}</div>
      <div id="fb"></div></div></div>`;
    d.dataset.state = 'ask';
    openDialog(d);
    const firstOpt = d.querySelector('.opt');
    if (firstOpt) firstOpt.focus();
  }
  function answer(i) {
    const d = $('#sheet');
    if (d.dataset.state !== 'ask') return;
    d.dataset.state = 'done';
    const pick = S.q.current;
    const v = Q.view(pick);
    const r = Q.answer(S, i);
    // Maak plaats voor de uitleg: het verslag en de andere antwoorden verdwijnen.
    const rep = d.querySelector('.report');
    if (rep) rep.hidden = true;
    d.querySelectorAll('.opt').forEach((b, k) => {
      b.disabled = true;
      if (v.options[k].correct) b.classList.add('right');
      else if (k === i) b.classList.add('wrong');
      else b.hidden = true;
    });
    beep(r.correct ? 'right' : 'wrong');
    const ev = { item: r.item, skills: [r.skill], correct: r.correct, response: r.response.slice(0, 200), expected: r.expected.slice(0, 200), ms: Date.now() - ui.shownAt };
    if (!r.correct && r.errorType) ev.errorType = r.errorType;
    if (sw) send(sw.evidence.answer(ev));
    $('#fb').innerHTML = `<p class="fb">${r.correct ? `<b>Juist.</b> De Handelsbond geeft je ${euro(r.bonus)} subsidie. ` : `<b>Niet juist.</b> Het juiste antwoord is: ${r.expected}. `}${r.explain}${r.correct ? '' : ' Deze vraag komt later nog eens terug.'}</p>
      <div class="foot"><button type="button" class="btn big yellow" data-close>Verder</button></div>`;
    d.querySelector('[data-close]').focus();
    if (!r.correct) store.set('fout', (S.q.wrongIds || []).slice(-20));
    renderBar();
    save();
  }

  function openDialog(d) {
    try { if (!d.open) d.showModal(); } catch (e) { d.setAttribute('open', ''); }
  }
  function closeDialog(d) {
    try { d.close(); } catch (e) { d.removeAttribute('open'); }
  }

  // ---------- Mijlpalen ----------
  function flushMilestones() {
    while (S.pendingMilestones.length) {
      const id = S.pendingMilestones.shift();
      if (sw) send(sw.evidence.milestone(id));
      const t = $('#toast');
      t.textContent = `${t.textContent ? t.textContent + ' ' : ''}Mijlpaal: ${E.MILESTONES[id]}.`;
    }
  }

  // ---------- Einde ----------
  function endGame() {
    E.finish(S);
    showEnd(false, []);
  }
  async function showEnd(bankrupt, log) {
    S.over = true;
    const st = E.standings(S);
    const rank = st.findIndex((x) => x.id === 'speler') + 1;
    const d = $('#sheet');
    const ms = Object.keys(S.milestones).map((k) => E.MILESTONES[k]);
    d.innerHTML = `<div class="top"><img src="${planetImg(me().planet)}" alt=""><div><p>${bankrupt ? 'Failliet' : `Week ${S.week} van ${S.weeks}`}</p><h2 id="sheetTitle">${bankrupt ? 'Je bedrijf is failliet' : `Je eindigt op plaats ${rank}`}</h2></div></div>
      <div class="body">${log.length ? `<ul class="report">${log.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}
      <table>${st.map((x, i) => `<tr><td>${i + 1}. ${x.name}${x.id === 'speler' ? ' (jij)' : ''}</td><td>${x.ship}</td><td class="n"><b>${x.bankrupt ? 'failliet' : euro(x.worth)}</b></td></tr>`).join('')}</table>
      <p>Je beantwoordde <b>${S.q.right} van de ${S.q.asked}</b> vragen juist.${ms.length ? ` Mijlpalen: ${ms.join(', ')}.` : ''}</p>
      <p class="muted">Je startte met een nettowaarde van ${euro(S.startWorth)}.</p>
      ${!sw || sw.context.mode === 'standalone' ? '<div class="foot"><button type="button" class="btn alt" data-new>Begin een nieuw spel</button></div>' : ''}</div>`;
    d.dataset.state = 'end';
    openDialog(d);
    render();
    await store.set('spel', null);
    if (sw) {
      try { sw.progress(S.weeks, S.weeks); } catch (e) { /* verder */ }
      await Promise.all(sent);
      send(sw.evidence.complete({ score: S.q.right, max: Math.max(1, S.q.asked) }));
    }
  }

  // ---------- Uitleg ----------
  function showHelp() {
    const d = $('#help');
    d.innerHTML = `<div class="top"><div><p>Zo speel je</p><h2 id="helpTitle">Uitleg</h2></div></div><div class="body">
      <h3>Het doel</h3><p>Je hebt een transportbedrijf in het Centenstelsel. Koop goederen waar ze goedkoop zijn. Verkoop ze waar ze duur zijn. Wie na de laatste week de grootste nettowaarde heeft, wint.</p>
      <h3>Een week</h3><p>1. Verkoop je lading op de markt. 2. Kijk bij Aanbod wat de goederen op andere planeten kosten. 3. Koop nieuwe lading. 4. Betaal het loon en tank. 5. Kies een bestemming en vertrek. Elke reis duurt één week. Bij aankomst stelt de Handelsbond je een vraag.</p>
      <h3>Toetsen</h3><p>Cijfers 1 tot 9 en 0 openen de tabbladen. Tab en Enter werken overal.</p>
      <dl>
        <dt>Vraag en aanbod</dt><dd>Is er veel van een product? Dan is het goedkoop. Wil iedereen het? Dan is het duur.</dd>
        <dt>Omzet</dt><dd>Al het geld dat je krijgt als je verkoopt.</dd>
        <dt>Winst</dt><dd>Omzet min alle kosten. Is het getal negatief? Dan is het verlies.</dd>
        <dt>Kosten</dt><dd>Wat je moet betalen: lading, brandstof, loon, verzekering, taks en rente.</dd>
        <dt>Rente</dt><dd>Leen je geld? Dan betaal je rente. Spaar je? Dan krijg je rente. In het spel gaat alles sneller. Daarom is de rente per week.</dd>
        <dt>Kredietlimiet</dt><dd>Het hoogste bedrag dat je mag lenen. Ga je erboven? Dan ben je failliet.</dd>
        <dt>Nettowaarde</dt><dd>Alles wat je bezit min alles wat je schuldig bent.</dd>
        <dt>Verzekering</dt><dd>Je betaalt een premie. Bij schade betaalt de verzekeraar.</dd>
        <dt>Belasting</dt><dd>Invoertaks: als je lading verkoopt. Uitvoertaks: 2% als je vertrekt met lading van die planeet. Reizigerstaks: 10% van je tickets.</dd>
        <dt>Aandeel</dt><dd>Een klein deel van de bedrijven op een planeet. De koers stijgt of daalt. Dat is risico.</dd>
        <dt>Reclame</dt><dd>Reclame zorgt voor meer klanten of meer goederen op de volgende planeet.</dd>
        <dt>Terugverdientijd</dt><dd>Hoeveel weken een aankoop nodig heeft om zijn prijs op te brengen.</dd>
      </dl>
      <p class="muted">Centenstelsel is geïnspireerd op het spel Gazillionaire Deluxe.</p>
      <div class="foot"><button type="button" class="btn big yellow" data-closehelp>Sluit</button></div></div>`;
    openDialog(d);
    d.querySelector('[data-closehelp]').focus();
  }

  // ---------- Startscherm ----------
  const NAMES = ['Bakfiets Express', 'Komeet Koerier', 'Sterrenvracht', 'Centen & Co'];
  const COLORS = ['#1d1d1b', '#0f7b5f', '#c0287a', '#e07a10'];
  const setup = { name: NAMES[0], color: COLORS[0], weeks: 12, level: 'normaal' };
  function showStart(saved) {
    const st = $('#start');
    const fixed = sw && sw.context.assignment;
    document.documentElement.dataset.planet = 'ringveld';
    const choice = (key, list, label) => `<div class="label">${label}</div><div class="choice" data-key="${key}">${list.map(([v, t]) => `<button type="button" data-val="${v}" aria-pressed="${String(setup[key]) === String(v)}">${t}</button>`).join('')}</div>`;
    st.innerHTML = `<div class="hero"><h1>Centen<br>stelsel</h1><img src="./img/ringveld.png" alt="" style="right:8%;bottom:6%"><img src="./img/bakfiets.png" alt="" style="width:min(26%,9rem);left:10%;bottom:12%"></div>
      <div class="form"><h2>Start je bedrijf</h2>
      <p>Je krijgt ${euro(E.RULES.startCash)} en een ruimtebakfiets. Koop goederen goedkoop en verkoop ze duur. Drie andere bedrijven doen hetzelfde.</p>
      ${saved ? `<p class="note">Je hebt een spel dat nog loopt: week ${saved.week} van ${saved.weeks}.</p><div class="row"><button type="button" class="btn big yellow" data-resume>Speel verder</button></div><div class="label">Of begin opnieuw</div>` : ''}
      <div class="label">Naam van je bedrijf</div><div class="choice" data-key="name">${NAMES.map((n) => `<button type="button" data-val="${n}" aria-pressed="${setup.name === n}">${n}</button>`).join('')}</div>
      <div class="label">Kleur</div><div class="choice" data-key="color">${COLORS.map((c) => `<button type="button" class="sw" data-val="${c}" aria-pressed="${setup.color === c}" style="background:${c}" aria-label="Kleur ${c}"></button>`).join('')}</div>
      ${fixed ? `<p class="muted">Je leerkracht koos ${setup.weeks} weken en niveau ${setup.level}.</p>` : choice('weeks', [[8, '8 weken'], [12, '12 weken'], [16, '16 weken'], [20, '20 weken']], 'Hoe lang?') + choice('level', [['makkelijk', 'Makkelijk'], ['normaal', 'Normaal'], ['slim', 'Slim']], 'Hoe slim zijn de andere bedrijven?')}
      <div class="row" style="margin-top:.6rem"><button type="button" class="btn big ${saved ? 'alt' : 'yellow'}" data-begin>Start het spel</button></div></div>`;
    st.hidden = false;
    $('#app').hidden = true;
  }
  async function begin(resume) {
    if (resume) S = resume;
    else {
      const prev = (await store.get('fout')) || [];
      S = E.newGame({ seed: TEST ? 4242 : (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, weeks: setup.weeks, level: setup.level, name: setup.name, color: setup.color, prevWrong: Array.isArray(prev) ? prev.slice(0, 3) : [] });
    }
    $('#start').hidden = true;
    $('#app').hidden = false;
    ui.tab = 'markt';
    render();
    save();
    if (sw) try { sw.progress(S.week - 1, S.weeks); } catch (e) { /* verder */ }
    if (S.over) return showEnd(me().bankrupt, []);
    if (!resume) showWeek(['Je staat op Ringveld met een lege ruimtebakfiets.', 'Tip: bekijk de prijskaartjes. Geel is goedkoop, rood is duur.'], true);
    else if (S.q.asked < S.week) showWeek([], false);
  }

  // ---------- Invoer ----------
  function bind() {
    document.addEventListener('click', (e) => {
      const t = e.target.closest('button, [data-pl]');
      if (!t) return;
      if (t.dataset.tab) { ui.tab = t.dataset.tab; toast(''); render(); $('#view').scrollTop = 0; return; }
      if (t.dataset.pl != null) { pickDest(+t.dataset.pl); return; }
      if (t.dataset.dest != null) { pickDest(+t.dataset.dest); return; }
      if (t.dataset.look != null) { ui.look = +t.dataset.look; render(); const b = document.querySelector(`[data-look="${ui.look}"]`); if (b) b.focus(); return; }
      if (t.dataset.act === 'goto') { pickDest(+t.dataset.p); return; }
      if (t.dataset.open != null) { const g = +t.dataset.open; ui.open = ui.open === g ? -1 : g; render(); const b = document.querySelector(`[data-open="${g}"]`); if (b) b.focus(); return; }
      if (t.dataset.q != null) { const g = +t.dataset.q; const c = me(); const base = ui.qty[g] == null ? Math.min(E.canBuy(S, c, g) || c.cargo[g].q, 10) : ui.qty[g]; ui.qty[g] = Math.max(0, base + +t.dataset.d); render(); const b = document.querySelector(`[data-q="${g}"][data-d="${t.dataset.d}"]`); if (b) b.focus(); return; }
      if (t.dataset.act) { act(t.dataset.act, t); return; }
      if (t.dataset.opt != null) { answer(+t.dataset.opt); return; }
      if (t.hasAttribute('data-close')) { closeDialog($('#sheet')); render(); const v = $('#view'); if (v) v.focus(); return; }
      if (t.hasAttribute('data-closehelp')) { closeDialog($('#help')); return; }
      if (t.id === 'helpBtn') { showHelp(); return; }
      if (t.hasAttribute('data-new')) { closeDialog($('#sheet')); S = null; showStart(null); return; }
      if (t.hasAttribute('data-resume')) { store.get('spel').then((g) => begin(g)); return; }
      if (t.hasAttribute('data-begin')) { begin(null); return; }
      const ch = t.closest('.choice');
      if (ch && t.dataset.val != null) {
        const key = ch.dataset.key;
        setup[key] = key === 'weeks' ? +t.dataset.val : t.dataset.val;
        ch.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
      }
    });
    document.addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.qin != null) { ui.qty[+t.dataset.qin] = Math.max(0, Math.floor(+t.value || 0)); }
      if (t.hasAttribute('data-amt')) ui.amt = +t.value;
      if (t.hasAttribute('data-shares')) ui.shares = Math.max(0, Math.floor(+t.value || 0));
      if (t.hasAttribute('data-ticket')) { E.setTicket(S, +t.value); }
    });
    document.addEventListener('change', (e) => {
      const t = e.target;
      if (t.dataset.qin != null || t.hasAttribute('data-ticket')) {
        const sel = t.hasAttribute('data-ticket') ? (t.type === 'range' ? '#ticket' : 'input.amount[data-ticket]') : `[data-qin="${t.dataset.qin}"]`;
        render(); save();
        const n = document.querySelector(sel); if (n) n.focus();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const pl = e.target.closest && e.target.closest('[data-pl]');
        if (pl) { e.preventDefault(); pickDest(+pl.dataset.pl); return; }
      }
      if (e.key === 'Enter' && e.target.dataset && e.target.dataset.qin != null) { e.preventDefault(); render(); return; }
      const open = document.querySelector('dialog[open]');
      if (open) {
        if (open.id === 'sheet' && open.dataset.state === 'ask' && /^[1-4]$/.test(e.key)) answer(+e.key - 1);
        if (e.key === 'Escape' && open.id === 'sheet' && open.dataset.state !== 'done') e.preventDefault();
        return;
      }
      if (!S || $('#app').hidden || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (/^[0-9]$/.test(e.key)) {
        const b = document.querySelectorAll('#tabs button')[(+e.key + 9) % 10];
        if (b) { ui.tab = b.dataset.tab; render(); }
      }
    });
    $('#sheet').addEventListener('cancel', (e) => { if ($('#sheet').dataset.state === 'ask' || $('#sheet').dataset.state === 'end') e.preventDefault(); });
    $('#sheet').addEventListener('close', () => { if ($('#sheet').dataset.state === 'done') render(); });
  }
  function pickDest(pi) {
    if (!S || pi === me().planet) return;
    ui.dest = pi;
    ui.look = pi;
    ui.tab = 'reis';
    render();
    const b = document.querySelector(`.dest[data-dest="${pi}"]`);
    if (b && !b.matches(':focus')) b.focus();
  }

  // ---------- Zelftest (voor de bouwcontrole): ?selftest ----------
  async function selfTest() {
    const steps = [];
    setup.name = NAMES[0];
    await begin(null);
    const sheet = $('#sheet');
    const hudOk = ['#week', '#cash', '#worth'].every((s) => $(s).textContent.trim().length > 0) && document.querySelectorAll('#map .pl').length === 7;
    // Vraag beantwoorden
    const v = Q.view(S.q.current);
    answer(v.options.findIndex((o) => o.correct));
    const quizOk = S.q.right === 1;
    sheet.querySelector('[data-close]').click();
    // Kopen
    const cash0 = me().cash;
    const gi = E.G.hoesje;
    ui.tab = 'markt'; ui.open = gi; render();
    document.querySelector(`[data-act="buymax"][data-g="${gi}"]`).click();
    const bought = me().cargo[gi].q;
    // Prijzen op Kraterbeek bekijken voor vertrek
    ui.tab = 'aanbod'; ui.look = E.P.kraterbeek; render();
    const lookTxt = $('#view').textContent;
    const lookPrice = E.price(S, E.P.kraterbeek, gi);
    const lookOk = lookTxt.includes('Kraterbeek') && lookTxt.includes(euro(lookPrice));
    // Reizen naar Kraterbeek
    document.querySelector('[data-act="wages"]') || (ui.tab = 'reis', render());
    ui.tab = 'reis'; render();
    const w = document.querySelector('[data-act="wages"]'); if (w) w.click();
    pickDest(E.P.kraterbeek);
    const from = me().planet;
    document.querySelector('[data-act="go"]').click();
    await new Promise((r) => setTimeout(r, 50));
    const moved = me().planet !== from && S.week === 2;
    const qv = Q.view(S.q.current);
    answer(qv.options.findIndex((o) => o.correct));
    sheet.querySelector('[data-close]').click();
    ui.tab = 'markt'; ui.open = gi; render();
    const r = E.sell(S, gi, me().cargo[gi].q);
    render();
    steps.push({ step: 'move', passed: moved, detail: `reisde van ${P[from].name} naar ${here().name}, nu week ${S.week}` });
    steps.push({ step: 'look', passed: lookOk, detail: `zag voor vertrek de prijs van gsm-hoesjes op Kraterbeek: ${euro(lookPrice)}` });
    steps.push({ step: 'act', passed: bought > 0 && r.ok && quizOk, detail: `kocht ${bought} dozen gsm-hoesjes (cash ${euro(cash0)}), verkocht ze: ${r.msg} Vragen juist: ${S.q.right}/${S.q.asked}` });
    steps.push({ step: 'hud', passed: hudOk && $('#week').textContent.startsWith('2'), detail: `week ${$('#week').textContent}, cash ${$('#cash').textContent}, nettowaarde ${$('#worth').textContent}, 7 planeten op de kaart` });
    const out = { version: 1, steps };
    document.title = 'SELFTEST ' + JSON.stringify(out);
    window.__selftest = out;
    console.log('SELFTEST', JSON.stringify(out));
  }

  // ---------- Start ----------
  async function boot() {
    try {
      if (window.Schoolwijs) sw = await window.Schoolwijs.connect();
    } catch (e) { sw = null; }
    const set = (sw && sw.context.settings) || {};
    if (set.weeks) setup.weeks = +set.weeks;
    if (set.level) setup.level = String(set.level);
    if (params.get('weeks')) setup.weeks = +params.get('weeks');
    bind();
    if (TEST) { await selfTest(); return; }
    if (params.has('demo')) {
      await begin(null);
      if (params.get('answer')) answer(+params.get('answer'));
      if (params.get('tab')) { closeDialog($('#sheet')); ui.tab = params.get('tab'); render(); }
      return;
    }
    let saved = await store.get('spel');
    if (saved && (saved.v !== 1 || saved.over)) saved = null;
    showStart(saved);
    if (sw) try { sw.ready(); } catch (e) { /* verder */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
