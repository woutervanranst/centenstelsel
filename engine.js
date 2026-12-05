/* Centenstelsel - spelregels. Geen DOM: dit bestand draait ook in Node (tests). */
(function (root) {
  'use strict';

  // ---------- Vaste gegevens ----------

  // Prijzen per doos van 10 stuks, in euro.
  const GOODS = [
    { id: 'snoep', name: 'Snoep', mass: true, piece: 'zak', min: 10, max: 30 },
    { id: 'bubbelthee', name: 'Bubbelthee', mass: true, piece: 'beker', min: 25, max: 60 },
    { id: 'drinkbus', name: 'Drinkbussen', piece: 'drinkbus', min: 60, max: 200 },
    { id: 'hoesje', name: 'Gsm-hoesjes', piece: 'hoesje', min: 50, max: 180 },
    { id: 'fietslicht', name: 'Fietslichtjes', piece: 'set', min: 50, max: 160 },
    { id: 'ruilkaart', name: 'Ruilkaarten', piece: 'pakje', min: 30, max: 90 },
    { id: 'hoodie', name: 'Hoodies', piece: 'hoodie', min: 200, max: 450 },
    { id: 'oortjes', name: 'Oortjes', piece: 'paar', min: 200, max: 700 },
    { id: 'controller', name: 'Gamecontrollers', piece: 'controller', min: 300, max: 650 },
    { id: 'sneakers', name: 'Sneakers', piece: 'paar', min: 400, max: 1100 }
  ];
  const G = {};
  GOODS.forEach((g, i) => { G[g.id] = i; });

  // supply: 0 = zeldzaam (duur), 1 = veel (goedkoop). Volgorde = GOODS.
  const PLANETS = [
    { id: 'ringveld', name: 'Ringveld', x: 500, y: 300, tax: 0.04, pax: 30, ref: 70, fuel: 3.0, ins: 1.0,
      supply: [0.5, 0.45, 0.5, 0.5, 0.5, 0.5, 0.5, 0.45, 0.45, 0.5], index: 40,
      special: 'handelsbond', specialName: 'Handelsbond',
      about: 'De hoofdplaneet. Hier staat het kantoor van de Handelsbond. Alles kost hier een gemiddelde prijs.' },
    { id: 'groendal', name: 'Groendal', x: 470, y: 95, tax: 0.05, pax: 16, ref: 60, fuel: 3.4, ins: 0.9,
      supply: [0.6, 0.55, 0.85, 0.35, 0.5, 0.55, 0.9, 0.2, 0.15, 0.5], index: 25,
      special: 'onderzoek', specialName: 'Marktonderzoek',
      about: 'Een groene planeet met naaiateliers. Hoodies en drinkbussen maken ze hier zelf.' },
    { id: 'ijzerbuik', name: 'IJzerbuik', x: 820, y: 170, tax: 0.06, pax: 18, ref: 75, fuel: 2.4, ins: 1.2,
      supply: [0.2, 0.15, 0.6, 0.9, 0.75, 0.4, 0.3, 0.85, 0.8, 0.35], index: 55,
      special: 'werf', specialName: 'Scheepswerf',
      about: 'Een planeet vol fabrieken. Elektronica is hier goedkoop. Eten en drinken is duur.' },
    { id: 'zandkuil', name: 'Zandkuil', x: 840, y: 450, tax: 0.0, pax: 14, ref: 80, fuel: 3.6, ins: 1.1,
      supply: [0.4, 0.15, 0.05, 0.55, 0.6, 0.3, 0.55, 0.45, 0.35, 0.9], index: 20,
      special: 'vrijhaven', specialName: 'Vrijhaven',
      about: 'Een woestijnplaneet. Water is schaars. Je betaalt hier geen invoertaks.' },
    { id: 'glimkust', name: 'Glimkust', x: 540, y: 520, tax: 0.08, pax: 35, ref: 90, fuel: 3.2, ins: 1.0,
      supply: [0.1, 0.6, 0.35, 0.25, 0.55, 0.2, 0.45, 0.4, 0.35, 0.15], index: 35,
      special: 'rapcenten', specialName: 'RapCenten',
      about: 'Een planeet met stranden en veel toeristen. Toeristen kopen graag snoep en sneakers.' },
    { id: 'hoogmist', name: 'Hoogmist', x: 160, y: 460, tax: 0.07, pax: 10, ref: 65, fuel: 3.8, ins: 1.3,
      supply: [0.5, 0.35, 0.6, 0.5, 0.05, 0.85, 0.1, 0.4, 0.65, 0.45], index: 30,
      special: 'vakbond', specialName: 'Vakbondshuis',
      about: 'Het is hier altijd koud en mistig. Mensen blijven binnen en spelen met ruilkaarten.' },
    { id: 'kraterbeek', name: 'Kraterbeek', x: 190, y: 170, tax: 0.05, pax: 12, ref: 55, fuel: 2.8, ins: 0.9,
      supply: [0.9, 0.85, 0.45, 0.15, 0.4, 0.45, 0.5, 0.1, 0.15, 0.3], index: 45,
      special: 'opkoper', specialName: 'Opkoper',
      about: 'Een landbouwplaneet. Snoep en bubbelthee maken ze hier zelf. Elektronica is zeldzaam.' }
  ];
  const P = {};
  PLANETS.forEach((p, i) => { P[p.id] = i; });

  const SHIPS = [
    { id: 'bakfiets', name: 'Ruimtebakfiets', price: 8000, cargo: 40, seats: 6, tank: 120, speed: 12, use: 1.0, crew: 2 },
    { id: 'bestel', name: 'Bestelraket', price: 25000, cargo: 90, seats: 12, tank: 200, speed: 14, use: 1.6, crew: 3 },
    { id: 'vracht', name: 'Vrachtraket', price: 60000, cargo: 180, seats: 24, tank: 320, speed: 16, use: 2.4, crew: 5 },
    { id: 'container', name: 'Containerkruiser', price: 130000, cargo: 350, seats: 40, tank: 500, speed: 18, use: 3.5, crew: 8 }
  ];

  const RULES = {
    startCash: 5000,
    tradeIn: 0.6,            // je krijgt 60% van de nieuwprijs terug voor je oude schip
    supplyScale: 400,        // 400 dozen kopen of verkopen = voorraad van 0% naar 100%
    priceNoise: 0.08,        // prijzen schommelen elke week tot 8%
    drift: 0.35,             // voorraad keert elke week 35% terug naar normaal
    // Uit GAZ2.EXE (p-code segment 82, nieuw spel): lening 5%, sparen 1% per beurt,
    // kredietlimiet 100.000 en startgeld 50.000 kubar (segment 11). Hier gedeeld door 10.
    loanRate: 0.05,          // Handelsbond: 5% per week (82:288c)
    loanRateMin: 0.04,       // de Handelsbond verlaagt pas als de rente boven 4% ligt (61:282c)
    loanRateStep: 0.01,      // per stap 1 procentpunt (61:2b06)
    loanLimit: 10000,        // 100.000 kubar / 10 (82:28ae)
    flitsRate: 0.08,         // RapCenten: 8% per week (bewust duurder dan het origineel)
    flitsLimit: 20000,       // 200.000 kubar / 10 (82:2b46)
    saveRate: 0.01,          // spaarrekening: 1% per week (82:29f8)
    wage: 150,               // loon per bemanningslid per week
    vakbondWage: 165,
    vakbondCost: 1000,
    strikeChance: 0.4,
    exportTax: 0.02,         // uitvoertaks op lading die je hier kocht
    paxTax: 0.10,            // taks op ticketinkomsten
    insRate: 0.015,          // premie: 1,5% van schip + lading
    commission: 0.01,        // makelaar op de beurs
    investShare: 0.5,        // max. 50% van je geld per week in aandelen
    eventChance: 0.2,
    researchCost: 150,
    opkoperCost: 300,
    motorBase: 2000,
    questionBonus: 100,
    facilityEvery: 3
  };

  const LEVELS = {
    makkelijk: { noise: 0.25, use: 0.5, pick: 0.35 },
    normaal: { noise: 0.12, use: 0.75, pick: 0.15 },
    slim: { noise: 0.04, use: 0.95, pick: 0.0 }
  };

  const RIVALS = [
    { name: 'Transport Vandeputte', color: '#d1452b', style: 'voorzichtig' },
    { name: 'Peeters & Dochters', color: '#2a5bd7', style: 'durver' },
    { name: 'De Smet Logistiek', color: '#7a3fa0', style: 'belegger' }
  ];

  // ---------- Toeval ----------
  function rand(state) {
    let t = (state.rng = (state.rng + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const between = (s, a, b) => a + (b - a) * rand(s);
  const pickOne = (s, list) => list[Math.floor(rand(s) * list.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const round = Math.round;

  // ---------- Markt ----------
  function priceAt(gi, s, noise) {
    const g = GOODS[gi];
    return Math.max(1, round((g.min + (g.max - g.min) * (1 - clamp(s, 0, 1))) * (1 + noise)));
  }
  function price(state, pi, gi) {
    const m = state.market[pi][gi];
    return priceAt(gi, m.s, m.n);
  }
  // Wat kost het om q dozen te kopen? De prijs stijgt terwijl je koopt.
  function buyCost(state, pi, gi, q) {
    const m = state.market[pi][gi];
    return q * priceAt(gi, m.s - q / (2 * RULES.supplyScale), m.n);
  }
  function sellValue(state, pi, gi, q) {
    const m = state.market[pi][gi];
    return q * priceAt(gi, m.s + q / (2 * RULES.supplyScale), m.n);
  }
  // Verwachte prijs volgende week: de voorraad keert terug naar normaal, nieuws telt mee.
  // Zonder toeval en zonder wat andere bedrijven nog kopen of verkopen.
  function forecast(state, pi, gi) {
    const m = state.market[pi][gi];
    let sh = 0;
    state.events.forEach((e) => { if (e.p === pi && e.g === gi && e.until >= state.week + 1) sh += e.shift; });
    const target = clamp(PLANETS[pi].supply[gi] + sh, 0, 1);
    return priceAt(gi, m.s + (target - m.s) * RULES.drift, 0);
  }
  function eventShift(state, pi, gi) {
    let sh = 0;
    state.events.forEach((e) => { if (e.p === pi && e.g === gi && e.until >= state.week) sh += e.shift; });
    return sh;
  }
  function restock(state, pi, gi) {
    const m = state.market[pi][gi];
    m.stock = round(10 + 140 * clamp(m.s, 0, 1));
  }

  // ---------- Bedrijven ----------
  function makeCompany(id, name, color, ai) {
    return {
      id, name, color, ai,
      planet: P.ringveld, ship: 0, motor: 0,
      cash: RULES.startCash, savings: 0, loan: 0, rate: RULES.loanRate, flits: 0, everBorrowed: false,
      limit: RULES.loanLimit,
      cargo: GOODS.map(() => ({ q: 0, paid: 0, weeks: 0 })),
      here: GOODS.map(() => ({ q: 0, cost: 0 })),
      fuel: SHIPS[0].tank, wageDue: SHIPS[0].crew * RULES.wage, unpaidWeeks: 0, vakbond: false,
      insured: false, claims: 0, adPax: 0, adGoods: 0, ticket: PLANETS[0].ref,
      shares: PLANETS.map(() => 0), sharesBoughtWeek: 0, investCap: RULES.startCash * RULES.investShare,
      taxPaid: 0, history: [], dest: null, days: 0, late: false, bankrupt: false, revenue: 0, profitMade: false
    };
  }
  function ship(c) { return SHIPS[c.ship]; }
  function speed(c) { return ship(c).speed * (1 + 0.2 * c.motor); }
  function cargoUsed(c) { return c.cargo.reduce((a, x) => a + x.q, 0); }
  function cargoValue(c) { return c.cargo.reduce((a, x) => a + round(x.q * x.paid), 0); }
  function shipValue(c) { return round(ship(c).price * RULES.tradeIn); }
  function wage(c) { return c.vakbond ? RULES.vakbondWage : RULES.wage; }
  function stockValue(state, c) {
    return c.shares.reduce((a, n, pi) => a + round(n * state.idx[pi].v), 0);
  }
  function netWorth(state, c) {
    return c.cash + c.savings + stockValue(state, c) + cargoValue(c) + shipValue(c) - c.loan - c.flits;
  }
  function player(state) { return state.companies[0]; }

  function dist(a, b) {
    const pa = PLANETS[a], pb = PLANETS[b];
    return round(Math.hypot(pa.x - pb.x, pa.y - pb.y) / 8);
  }
  function fuelNeed(c, dest) { return Math.ceil(dist(c.planet, dest) * ship(c).use); }
  function travelDays(c, dest) { return Math.max(1, Math.ceil(dist(c.planet, dest) / speed(c))); }

  // Geld uitgeven. Te weinig cash? Dan leent de Handelsbond automatisch het tekort.
  function spend(c, amount, log) {
    c.cash -= amount;
    if (c.cash < 0) {
      const short = -c.cash;
      c.loan += short;
      c.cash = 0;
      c.everBorrowed = true;
      if (log) log.push(`Je had te weinig cash. De Handelsbond leende je automatisch ${euro(short)}.`);
    }
  }

  function euro(n) {
    const v = round(n);
    const s = Math.abs(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (v < 0 ? '-€ ' : '€ ') + s;
  }

  // ---------- Nieuw spel ----------
  function newGame(opts) {
    const o = opts || {};
    const state = {
      v: 1, rng: (o.seed >>> 0) || 12345, weeks: o.weeks || 12, level: o.level || 'normaal',
      week: 1, over: false, finished: false,
      market: [], idx: [], events: [], weather: null, news: [], offers: [], facilities: [],
      companies: [], q: { asked: 0, right: 0, again: [], seen: {}, prevWrong: o.prevWrong || [], current: null },
      milestones: {}, pendingMilestones: [], startWorth: 0, nextFacility: RULES.facilityEvery
    };
    PLANETS.forEach((p, pi) => {
      state.market.push(GOODS.map((g, gi) => ({ s: clamp(p.supply[gi] + between(state, -0.08, 0.08), 0, 1), n: between(state, -RULES.priceNoise, RULES.priceNoise), stock: 0 })));
      GOODS.forEach((g, gi) => restock(state, pi, gi));
      state.idx.push({ v: p.index, t: 0.01, hist: [p.index] });
    });
    state.companies.push(makeCompany('speler', o.name || 'Jouw bedrijf', o.color || '#1d1d1b', null));
    RIVALS.slice(0, o.rivals == null ? 3 : o.rivals).forEach((r, i) => {
      const c = makeCompany('ai' + i, r.name, r.color, { style: r.style });
      state.companies.push(c);
    });
    state.waiting = PLANETS.map((p) => round(p.pax * between(state, 0.7, 1.3)));
    state.startWorth = netWorth(state, player(state));
    state.companies.forEach((c) => c.history.push(netWorth(state, c)));
    state.news.push({ week: 1, text: 'De Handelsbond opent het Centenstelsel. Vier transportbedrijven starten op Ringveld.' });
    // Computerbedrijven kiezen hun eerste lading.
    return state;
  }

  // ---------- Acties van de speler ----------
  function ok(msg) { return { ok: true, msg }; }
  function no(msg) { return { ok: false, msg }; }

  function canBuy(state, c, gi) {
    const m = state.market[c.planet][gi];
    const free = ship(c).cargo - cargoUsed(c);
    let q = Math.min(free, m.stock);
    while (q > 0 && buyCost(state, c.planet, gi, q) > c.cash) q--;
    return Math.max(0, q);
  }
  function buy(state, gi, q, who) {
    const c = who || player(state);
    q = Math.floor(q);
    if (q <= 0) return no('Kies hoeveel dozen je wil kopen.');
    const m = state.market[c.planet][gi];
    if (q > m.stock) return no(`Er zijn maar ${m.stock} dozen te koop.`);
    if (q > ship(c).cargo - cargoUsed(c)) return no('Je laadruim is te klein.');
    const cost = buyCost(state, c.planet, gi, q);
    if (cost > c.cash) return no(`Je hebt te weinig cash. Dit kost ${euro(cost)}.`);
    c.cash -= cost;
    const cg = c.cargo[gi];
    cg.paid = (cg.paid * cg.q + cost) / (cg.q + q);
    cg.q += q;
    c.here[gi].q += q;
    c.here[gi].cost += cost;
    m.s = clamp(m.s - q / RULES.supplyScale, 0, 1);
    m.stock -= q;
    return ok(`Je kocht ${q} dozen ${GOODS[gi].name.toLowerCase()} voor ${euro(cost)}.`);
  }
  function sell(state, gi, q, who) {
    const c = who || player(state);
    q = Math.floor(q);
    const cg = c.cargo[gi];
    if (q <= 0) return no('Kies hoeveel dozen je wil verkopen.');
    if (q > cg.q) return no(`Je hebt maar ${cg.q} dozen.`);
    const m = state.market[c.planet][gi];
    const h = c.here[gi];
    // Dozen die je hier net kocht, geef je terug aan dezelfde prijs.
    const back = Math.min(q, h.q);
    let income = 0, tax = 0, profit = 0, refund = 0;
    const paidBefore = cg.paid * cg.q;
    const avgBefore = cg.paid;
    if (back > 0) {
      refund = round(h.cost * back / h.q);
      income += refund;
      h.cost -= refund;
      h.q -= back;
    }
    const rest = q - back;
    if (rest > 0) {
      const value = sellValue(state, c.planet, gi, rest);
      tax = round(value * PLANETS[c.planet].tax);
      income += value - tax;
      profit = value - tax - round(cg.paid * rest);
      c.taxPaid += tax;
    }
    c.cash += income;
    cg.q -= q;
    cg.paid = cg.q > 0 ? Math.max(0, (paidBefore - refund - avgBefore * rest) / cg.q) : 0;
    if (cg.q <= 0) { cg.q = 0; cg.paid = 0; cg.weeks = 0; }
    m.s = clamp(m.s + q / RULES.supplyScale, 0, 1);
    m.stock += q;
    if (profit > 0 && rest > 0 && !c.ai) {
      c.profitMade = true;
      award(state, 'eerste-winst');
    }
    let msg = `Je verkocht ${q} dozen voor ${euro(income)}.`;
    if (tax > 0) msg += ` Je betaalde ${euro(tax)} invoertaks.`;
    if (rest > 0) msg += profit >= 0 ? ` Winst: ${euro(profit)}.` : ` Verlies: ${euro(-profit)}.`;
    return { ok: true, msg, income, tax, profit };
  }

  function refuel(state, liters, who) {
    const c = who || player(state);
    const room = ship(c).tank - c.fuel;
    const l = Math.min(Math.floor(liters), room);
    if (l <= 0) return no('Je tank is vol.');
    const pr = PLANETS[c.planet].fuel;
    const cost = Math.ceil(l * pr);
    if (cost > c.cash) return no(`Je hebt te weinig cash. ${l} liter kost ${euro(cost)}.`);
    c.cash -= cost;
    c.fuel += l;
    return ok(`Je tankte ${l} liter voor ${euro(cost)}.`);
  }
  function payWages(state, who) {
    const c = who || player(state);
    if (c.wageDue <= 0) return no('Je bemanning is al betaald.');
    if (c.wageDue > c.cash) return no(`Je hebt te weinig cash. Het loon is ${euro(c.wageDue)}.`);
    const paid = c.wageDue;
    c.cash -= paid;
    c.wageDue = 0;
    c.unpaidWeeks = 0;
    return ok(`Je betaalde ${euro(paid)} loon. Je bemanning is tevreden.`);
  }
  function premium(state, c) {
    return Math.max(50, round(RULES.insRate * (shipValue(c) + cargoValue(c)) * PLANETS[c.planet].ins * (1 + 0.25 * c.claims)));
  }
  function insure(state, who) {
    const c = who || player(state);
    if (c.insured) return no('Je bent al verzekerd voor de volgende reis.');
    const p = premium(state, c);
    if (p > c.cash) return no(`Je hebt te weinig cash. De premie is ${euro(p)}.`);
    c.cash -= p;
    c.insured = true;
    return ok(`Je bent verzekerd voor de volgende reis. Premie: ${euro(p)}.`);
  }
  function advertise(state, kind, amount, who) {
    const c = who || player(state);
    amount = Math.floor(amount);
    if (amount <= 0) return no('Kies een bedrag.');
    if (amount > c.cash) return no('Je hebt te weinig cash.');
    c.cash -= amount;
    if (kind === 'pax') c.adPax += amount; else c.adGoods += amount;
    return ok(`Je kocht reclame voor ${euro(amount)}. Die werkt op de volgende planeet.`);
  }
  function adBoost(c, kind, amount) {
    const a = amount == null ? (kind === 'pax' ? c.adPax : c.adGoods) : amount;
    const k = kind === 'pax' ? 30 * ship(c).seats : 15 * ship(c).cargo;
    return a / (a + k);
  }
  function setTicket(state, value, who) {
    const c = who || player(state);
    c.ticket = clamp(Math.floor(value), 0, 999);
    return ok(`Je ticket kost nu ${euro(c.ticket)}.`);
  }
  function paxWilling(state, c, ticket) {
    const p = PLANETS[c.planet];
    const t = ticket == null ? c.ticket : ticket;
    const wait = state.waiting[c.planet];
    return Math.min(ship(c).seats, wait, round(wait * clamp(1.6 - 0.8 * t / p.ref, 0, 1)));
  }

  function deposit(state, amount, who) {
    const c = who || player(state);
    amount = Math.floor(amount);
    if (amount <= 0 || amount > c.cash) return no('Kies een bedrag dat je in cash hebt.');
    c.cash -= amount; c.savings += amount;
    return ok(`Je zette ${euro(amount)} op je spaarrekening.`);
  }
  function withdraw(state, amount, who) {
    const c = who || player(state);
    amount = Math.floor(amount);
    if (amount <= 0 || amount > c.savings) return no('Zoveel staat er niet op je spaarrekening.');
    c.savings -= amount; c.cash += amount;
    return ok(`Je haalde ${euro(amount)} van je spaarrekening.`);
  }
  function borrow(state, amount, who) {
    const c = who || player(state);
    amount = Math.floor(amount);
    if (amount <= 0) return no('Kies een bedrag.');
    if (c.loan + amount > c.limit) return no(`Je kredietlimiet is ${euro(c.limit)}. Je kan nog ${euro(c.limit - c.loan)} lenen.`);
    c.loan += amount; c.cash += amount; c.everBorrowed = true;
    return ok(`Je leende ${euro(amount)} bij de Handelsbond.`);
  }
  function repay(state, amount, who) {
    const c = who || player(state);
    amount = Math.min(Math.floor(amount), c.loan);
    if (amount <= 0) return no('Je hebt geen lening bij de Handelsbond.');
    if (amount > c.cash) return no('Je hebt te weinig cash.');
    c.cash -= amount; c.loan -= amount;
    if (c.loan === 0 && c.flits === 0 && c.everBorrowed && !c.ai) award(state, 'lening-afgelost');
    return ok(`Je betaalde ${euro(amount)} terug aan de Handelsbond.`);
  }
  function borrowFlits(state, amount, who) {
    const c = who || player(state);
    amount = Math.floor(amount);
    if (PLANETS[c.planet].special !== 'rapcenten') return no('RapCenten heeft enkel een kantoor op Glimkust.');
    if (amount <= 0) return no('Kies een bedrag.');
    if (c.flits + amount > RULES.flitsLimit) return no(`RapCenten leent maximaal ${euro(RULES.flitsLimit)}.`);
    c.flits += amount; c.cash += amount; c.everBorrowed = true;
    return ok(`Je leende ${euro(amount)} bij RapCenten. De rente is 8% per week.`);
  }
  function repayFlits(state, amount, who) {
    const c = who || player(state);
    amount = Math.min(Math.floor(amount), c.flits);
    if (amount <= 0) return no('Je hebt geen lening bij RapCenten.');
    if (amount > c.cash) return no('Je hebt te weinig cash.');
    c.cash -= amount; c.flits -= amount;
    if (c.loan === 0 && c.flits === 0 && c.everBorrowed && !c.ai) award(state, 'lening-afgelost');
    return ok(`Je betaalde ${euro(amount)} terug aan RapCenten.`);
  }

  function maxShares(state, c) {
    const v = state.idx[c.planet].v * (1 + RULES.commission);
    const budget = Math.min(c.cash, c.investCap);
    return Math.max(0, Math.floor(budget / v));
  }
  function buyShares(state, n, who) {
    const c = who || player(state);
    n = Math.floor(n);
    if (c.sharesBoughtWeek >= state.week) return no('Je mag maar één keer per week aandelen kopen.');
    if (n <= 0) return no('Kies hoeveel aandelen je wil kopen.');
    const v = state.idx[c.planet].v;
    const cost = Math.ceil(n * v * (1 + RULES.commission));
    if (cost > c.cash) return no('Je hebt te weinig cash.');
    if (cost > c.investCap) return no(`Je mag deze week maximaal ${euro(c.investCap)} beleggen. Dat is de helft van je cash.`);
    c.cash -= cost;
    c.shares[c.planet] += n;
    c.sharesBoughtWeek = state.week;
    return ok(`Je kocht ${n} aandelen voor ${euro(cost)}. Daarin zit ${euro(Math.ceil(n * v * RULES.commission))} voor de makelaar.`);
  }
  function sellShares(state, n, who) {
    const c = who || player(state);
    n = Math.floor(n);
    if (n <= 0 || n > c.shares[c.planet]) return no('Zoveel aandelen van deze beurs heb je niet.');
    const v = state.idx[c.planet].v;
    const income = Math.floor(n * v * (1 - RULES.commission));
    c.cash += income;
    c.shares[c.planet] -= n;
    return ok(`Je verkocht ${n} aandelen voor ${euro(income)}.`);
  }

  function shipOffer(c, si) {
    return SHIPS[si].price - shipValue(c);
  }
  function buyShip(state, si, who) {
    const c = who || player(state);
    if (PLANETS[c.planet].special !== 'werf') return no('Schepen koop je op de scheepswerf van IJzerbuik.');
    if (si <= c.ship) return no('Kies een groter schip.');
    const cost = shipOffer(c, si);
    if (cost > c.cash) return no(`Je hebt te weinig cash. Je moet ${euro(cost)} bijbetalen.`);
    c.cash -= cost;
    c.ship = si;
    c.motor = 0;
    c.fuel = Math.min(c.fuel, ship(c).tank);
    if (!c.ai) award(state, 'groter-schip');
    return ok(`Je hebt nu een ${SHIPS[si].name}. Je betaalde ${euro(cost)} bij.`);
  }
  function motorCost(c) { return RULES.motorBase * (c.ship + 1) * (c.motor + 1); }
  function upgradeMotor(state, who) {
    const c = who || player(state);
    if (PLANETS[c.planet].special !== 'werf') return no('Een motor koop je op de scheepswerf van IJzerbuik.');
    if (c.motor >= 2) return no('Je motor is al de snelste.');
    const cost = motorCost(c);
    if (cost > c.cash) return no('Je hebt te weinig cash.');
    c.cash -= cost; c.motor++;
    return ok(`Je schip is nu ${c.motor * 20}% sneller.`);
  }
  function buyFacility(state, offerId, who) {
    const c = who || player(state);
    const f = state.offers.find((x) => x.id === offerId);
    if (!f) return no('Dit gebouw is niet meer te koop.');
    if (f.price > c.cash) return no(`Je hebt te weinig cash. Het kost ${euro(f.price)}.`);
    c.cash -= f.price;
    state.offers = state.offers.filter((x) => x !== f);
    state.facilities.push({ id: f.id, p: f.p, type: f.type, name: f.name, art: f.art, fee: f.fee, owner: c.id, revenue: 0 });
    state.news.push({ week: state.week, text: `${c.name} kocht ${f.art} ${f.name.toLowerCase()} op ${PLANETS[f.p].name}.` });
    return ok(`Je bent nu eigenaar van ${f.art} ${f.name.toLowerCase()} op ${PLANETS[f.p].name}.`);
  }
  function research(state) {
    const c = player(state);
    if (PLANETS[c.planet].special !== 'onderzoek') return no('Marktonderzoek koop je op Groendal.');
    if (c.researchWeek === state.week) return no('Je hebt het onderzoek van deze week al.');
    if (RULES.researchCost > c.cash) return no('Je hebt te weinig cash.');
    c.cash -= RULES.researchCost;
    c.researchWeek = state.week;
    return ok('Je ziet nu welke prijzen volgende week stijgen of dalen.');
  }
  function opkoper(state) {
    const c = player(state);
    if (PLANETS[c.planet].special !== 'opkoper') return no('De opkoper zit op Kraterbeek.');
    if (c.opkoperWeek === state.week) return no('De opkoper heeft deze week niets meer.');
    if (RULES.opkoperCost > c.cash) return no('Je hebt te weinig cash.');
    const free = ship(c).cargo - cargoUsed(c);
    if (free < 1) return no('Je laadruim is vol.');
    c.cash -= RULES.opkoperCost;
    c.opkoperWeek = state.week;
    const r = rand(state);
    if (r < 0.35) return ok('Pech. De dozen zijn leeg of kapot. Je bent je geld kwijt.');
    const gi = Math.floor(rand(state) * GOODS.length);
    const q = Math.min(free, r < 0.85 ? 3 : 8);
    const cg = c.cargo[gi];
    cg.paid = (cg.paid * cg.q + RULES.opkoperCost) / (cg.q + q);
    cg.q += q;
    return ok(`In het lot zitten ${q} dozen ${GOODS[gi].name.toLowerCase()}. Ze staan nu in je laadruim.`);
  }
  function joinVakbond(state) {
    const c = player(state);
    if (PLANETS[c.planet].special !== 'vakbond') return no('Het Vakbondshuis staat op Hoogmist.');
    if (c.vakbond) return no('Je hebt al een akkoord met de vakbond.');
    if (RULES.vakbondCost > c.cash) return no('Je hebt te weinig cash.');
    c.cash -= RULES.vakbondCost;
    c.vakbond = true;
    return ok('Je tekende een akkoord. Je bemanning staakt nooit meer. Het loon stijgt naar € 165 per persoon.');
  }
  function raiseLimit(state) {
    const c = player(state);
    if (PLANETS[c.planet].special !== 'handelsbond') return no('Dat kan enkel op Ringveld.');
    if (c.askedWeek === state.week) return no('Je vroeg deze week al iets aan de Handelsbond. Kom volgende week terug.');
    const nw = netWorth(state, c);
    const nl = Math.max(c.limit, round(nw * 0.75 / 1000) * 1000);
    const lower = (c.rate || RULES.loanRate) > RULES.loanRateMin + 1e-9 && nw > c.loan;
    if (nl <= c.limit && !lower) return no('Je nettowaarde is te klein. De Handelsbond geeft 75% van je nettowaarde als limiet.');
    c.askedWeek = state.week;
    const msg = [];
    if (nl > c.limit) { c.limit = nl; msg.push(`Je nieuwe kredietlimiet is ${euro(nl)}.`); }
    if (lower) {
      const old = c.rate || RULES.loanRate;
      c.rate = Math.round((old - RULES.loanRateStep) * 100) / 100;
      msg.push(`Je bedrijf is betrouwbaar. De rente op je lening daalt van ${Math.round(old * 100)}% naar ${Math.round(c.rate * 100)}%.`);
    }
    return ok(msg.join(' '));
  }

  // ---------- Reizen ----------
  function travelInfo(state, dest, who) {
    const c = who || player(state);
    const d = dist(c.planet, dest);
    const need = fuelNeed(c, dest);
    const reasons = [];
    if (dest === c.planet) reasons.push('Je bent al op deze planeet.');
    if (need > ship(c).tank) reasons.push('Je tank is te klein voor deze reis.');
    else if (need > c.fuel) reasons.push(`Je hebt ${need} liter nodig. Je hebt ${Math.floor(c.fuel)} liter. Tank eerst bij.`);
    if (state.week >= state.weeks) reasons.push('Dit is de laatste week. Rond het spel af.');
    return { dist: d, days: travelDays(c, dest), fuel: need, canGo: reasons.length === 0, reasons };
  }

  function travelEvent(state, c, log, mine) {
    let chance = RULES.eventChance;
    if (state.weather && state.weather.p === c.dest && state.weather.week === state.week) chance *= 2;
    if (rand(state) > chance) return null;
    const roll = rand(state) * 11;
    const who = mine ? 'Je' : c.name;
    if (roll < 3) {
      const dmg = round(shipValue(c) * between(state, 0.04, 0.1));
      if (c.insured) { c.claims++; if (mine) log.push(`Meteorietenregen. Je schip heeft schade van ${euro(dmg)}. Je verzekering betaalt de herstelling.`); }
      else { spend(c, dmg, mine ? log : null); if (mine) log.push(`Meteorietenregen. Je herstelt je schip voor ${euro(dmg)}. Je had geen verzekering.`); }
      return 'meteoor';
    }
    if (roll < 5) {
      let lost = 0;
      c.cargo.forEach((cg) => { const q = Math.floor(cg.q * between(state, 0.3, 0.6)); lost += round(q * cg.paid); cg.q -= q; if (cg.q === 0) cg.paid = 0; });
      if (lost === 0) { lost = round(c.cash * 0.05); c.cash -= lost; }
      if (c.insured) { c.claims++; c.cash += lost; if (mine) log.push(`Ruimtepiraten stalen voor ${euro(lost)}. Je verzekering betaalt dat terug.`); }
      else if (mine) log.push(`Ruimtepiraten stalen voor ${euro(lost)}. Je had geen verzekering.`);
      return 'piraten';
    }
    if (roll < 7) {
      const extra = Math.ceil(fuelNeedFrom(c) * between(state, 0.15, 0.3));
      if (c.fuel >= extra) { c.fuel -= extra; if (mine) log.push(`Een zonnestorm. Je verbruikte ${extra} liter extra brandstof.`); }
      else { c.fuel = 0; spend(c, 300, mine ? log : null); if (mine) log.push('Een zonnestorm. Je brandstof was op. Een sleepboot bracht je binnen voor € 300.'); }
      return 'storm';
    }
    if (roll < 8) {
      const lost = Math.floor(c.fuel * 0.25);
      c.fuel -= lost;
      if (mine) log.push(`Een lek in je tank. Je verloor ${lost} liter brandstof.`);
      return 'lek';
    }
    if (roll < 10) {
      const gi = Math.floor(rand(state) * GOODS.length);
      const q = Math.min(ship(c).cargo - cargoUsed(c), 2 + Math.floor(rand(state) * 4));
      if (q > 0) {
        const cg = c.cargo[gi];
        cg.paid = (cg.paid * cg.q) / (cg.q + q);
        cg.q += q;
        if (mine) log.push(`Je vond ${q} dozen ${GOODS[gi].name.toLowerCase()} die in de ruimte zweefden. Ze zijn nu van jou.`);
      }
      return 'vondst';
    }
    if (cargoUsed(c) > 0) {
      const fine = 100 + Math.floor(rand(state) * 3) * 100;
      spend(c, fine, mine ? log : null);
      if (mine) log.push(`Douanecontrole. Je papieren waren niet in orde. Boete: ${euro(fine)}.`);
      return 'douane';
    }
    return null;
  }
  function fuelNeedFrom(c) { return c.lastTrip || 20; }

  // Een computerbedrijf komt aan en verkoopt.
  function aiArrive(state, c) {
    const pi = c.planet;
    const lvl = LEVELS[state.level];
    c.cargo.forEach((cg, gi) => {
      if (cg.q <= 0) return;
      const pr = price(state, pi, gi) * (1 - PLANETS[pi].tax);
      if (pr > cg.paid * 1.05 || cg.weeks >= 2 || rand(state) < lvl.pick) sell(state, gi, cg.q, c);
    });
    arriveCommon(state, c, []);
    // Beleggen
    if (c.ai.style === 'belegger' || (c.ai.style === 'durver' && rand(state) < 0.3)) {
      const ix = state.idx[pi];
      if (c.shares[pi] > 0 && ix.t < 0) sellShares(state, c.shares[pi], c);
      else if (ix.t > 0.008 && c.cash > 4000) {
        const n = Math.floor(Math.min(c.investCap, c.cash * 0.3) / (ix.v * 1.01));
        if (n > 0) buyShares(state, n, c);
      }
    }
    // Groter schip
    if (PLANETS[pi].special === 'werf' && c.ship < SHIPS.length - 1) {
      const cost = shipOffer(c, c.ship + 1);
      if (c.cash - cost > 3000 + c.loan * 0.5) buyShip(state, c.ship + 1, c);
    }
  }

  function aiDepart(state, c) {
    const lvl = LEVELS[state.level];
    const here = c.planet;
    const s = ship(c);
    // Schulden afbetalen als er veel cash is
    if (c.flits > 0 && c.cash > c.flits + 3000) repayFlits(state, c.flits, c);
    if (c.loan > 0 && c.cash > c.loan + 6000) repay(state, c.loan, c);
    if (c.wageDue > 0) { spend(c, c.wageDue); c.wageDue = 0; c.unpaidWeeks = 0; }
    // Bestemming kiezen
    let best = null;
    PLANETS.forEach((p, d) => {
      if (d === here) return;
      const need = Math.ceil(dist(here, d) * s.use);
      if (need > s.tank) return;
      const fuelCost = Math.max(0, need - c.fuel) * PLANETS[here].fuel;
      let budget = c.cash * lvl.use - fuelCost - 300;
      if (c.ai.style === 'durver' && c.loan < c.limit * 0.4) budget += (c.limit * 0.4 - c.loan);
      let gain = 0, good = -1, qty = 0;
      const free = s.cargo - cargoUsed(c);
      GOODS.forEach((g, gi) => {
        const bp = price(state, here, gi);
        const est = price(state, d, gi) * (1 + between(state, -lvl.noise, lvl.noise));
        const margin = est * (1 - p.tax) - bp * (1 + RULES.exportTax);
        if (margin <= 0) return;
        const q = Math.max(0, Math.min(free, Math.floor(state.market[here][gi].stock * 0.6), Math.floor(budget / bp)));
        if (margin * q > gain) { gain = margin * q; good = gi; qty = q; }
      });
      let carried = 0;
      c.cargo.forEach((cg, gi) => { if (cg.q > 0) carried += cg.q * (price(state, d, gi) * (1 - p.tax) - cg.paid); });
      let score = gain + carried - fuelCost + p.pax * p.ref * 0.3;
      if (p.special === 'werf' && c.ship < SHIPS.length - 1 && c.cash > shipOffer(c, c.ship + 1) + 3000) score += 4000;
      score *= 1 + between(state, -lvl.noise, lvl.noise);
      if (!best || score > best.score) best = { d, score, good, qty, need };
    });
    if (!best) best = { d: here === 0 ? 1 : 0, good: -1, qty: 0, need: fuelNeed(c, here === 0 ? 1 : 0) };
    if (best.good >= 0 && best.qty > 0) {
      const needCash = buyCost(state, here, best.good, best.qty);
      if (needCash > c.cash && c.ai.style === 'durver') borrow(state, Math.min(c.limit - c.loan, needCash - c.cash + 500), c);
      let q = best.qty;
      while (q > 0 && buyCost(state, here, best.good, q) > c.cash) q--;
      if (q > 0) buy(state, best.good, q, c);
    }
    // Tanken
    if (c.fuel < best.need + 10) {
      const l = Math.min(s.tank - c.fuel, best.need + 20 - c.fuel);
      const cost = Math.ceil(l * PLANETS[here].fuel);
      spend(c, cost); c.fuel += l;
    }
    if (c.ai.style !== 'durver' && c.cash > premium(state, c) * 4) insure(state, c);
    c.ticket = PLANETS[here].ref;
    // Faciliteit kopen
    state.offers.forEach((f) => {
      if (f.sold) return;
      const want = c.ai.style === 'durver' ? 0.4 : 0.2;
      if (c.cash > f.price * 2.5 && rand(state) < want) { buyFacility(state, f.id, c); f.sold = true; }
    });
    c.dest = best.d;
  }

  function leavePlanet(state, c, log, mine) {
    const p = PLANETS[c.planet];
    // Reizigers
    const board = paxWilling(state, c);
    if (board > 0) {
      const gross = board * c.ticket;
      const tax = round(gross * RULES.paxTax);
      c.cash += gross - tax;
      c.taxPaid += tax;
      state.waiting[c.planet] -= board;
      if (mine) log.push(`${board} reizigers stapten in. Ze betaalden ${euro(gross)}. Reizigerstaks: ${euro(tax)}.`);
    } else if (mine && ship(c).seats > 0) log.push('Er stapten geen reizigers in.');
    // Uitvoertaks op lading die je hier kocht
    const bought = c.here.reduce((a, h) => a + h.cost, 0);
    if (bought > 0) {
      const tax = round(bought * RULES.exportTax);
      spend(c, tax, mine ? log : null);
      c.taxPaid += tax;
      if (mine) log.push(`Uitvoertaks op je lading van ${p.name}: ${euro(tax)}.`);
    }
    c.here = GOODS.map(() => ({ q: 0, cost: 0 }));
    const need = fuelNeed(c, c.dest);
    c.fuel = Math.max(0, c.fuel - need);
    c.lastTrip = need;
    c.days = travelDays(c, c.dest);
  }

  function arriveCommon(state, c, log, mine) {
    const pi = c.planet;
    // Gebouwen van anderen: je betaalt een vergoeding.
    state.facilities.forEach((f) => {
      if (f.p !== pi) return;
      if (f.owner === c.id) {
        if (f.revenue > 0) {
          c.cash += f.revenue;
          if (mine) log.push(`Je ${f.name.toLowerCase()} bracht ${euro(f.revenue)} op. Je haalde het geld op.`);
          f.revenue = 0;
        }
      } else {
        spend(c, f.fee, mine ? log : null);
        f.revenue += f.fee;
        if (mine) {
          const owner = state.companies.find((x) => x.id === f.owner);
          log.push(`${owner ? owner.name : 'Iemand'} heeft hier een ${f.name.toLowerCase()}. Je betaalde ${euro(f.fee)}.`);
        }
      }
    });
    // Reclame voor goederen: meer dozen te koop voor jou.
    if (c.adGoods > 0) {
      const b = adBoost(c, 'goods');
      state.market[pi].forEach((m) => { m.stock = round(m.stock * (1 + b)); });
      if (mine) log.push(`Je reclame werkte. Er zijn ${round(b * 100)}% meer dozen te koop.`);
      c.adGoods = 0;
    }
    if (c.adPax > 0) {
      const b = adBoost(c, 'pax');
      state.waiting[pi] = round(state.waiting[pi] * (1 + b));
      if (mine) log.push(`Je reclame werkte. Er wachten ${round(b * 100)}% meer reizigers.`);
      c.adPax = 0;
    }
    c.investCap = Math.floor(c.cash * RULES.investShare);
  }

  // Een week voorbij: rente, loon, markten, beurs, nieuws.
  function tick(state, log) {
    state.week++;
    state.companies.forEach((c) => {
      if (c.bankrupt) return;
      const mine = !c.ai;
      const li = round(c.loan * (c.rate || RULES.loanRate)), fi = round(c.flits * RULES.flitsRate), si = round(c.savings * RULES.saveRate);
      c.loan += li; c.flits += fi; c.savings += si;
      if (mine && li > 0) log.push(`Rente op je lening bij de Handelsbond: ${euro(li)}.`);
      if (mine && fi > 0) log.push(`Rente op je lening bij RapCenten: ${euro(fi)}.`);
      if (mine && si > 0) log.push(`Je spaargeld bracht ${euro(si)} rente op.`);
      if (c.wageDue > 0) c.unpaidWeeks++;
      c.wageDue += ship(c).crew * wage(c);
      c.cargo.forEach((cg) => { if (cg.q > 0) cg.weeks++; });
    });
    // Nieuws over de markt
    state.events = state.events.filter((e) => e.until >= state.week);
    if (rand(state) < 0.7) {
      const pi = Math.floor(rand(state) * PLANETS.length);
      const gi = Math.floor(rand(state) * GOODS.length);
      const up = rand(state) < 0.55; // vraag stijgt = voorraad daalt
      const shift = up ? -between(state, 0.3, 0.5) : between(state, 0.3, 0.5);
      const text = marketNewsText(state, pi, gi, up);
      state.events.push({ p: pi, g: gi, shift, until: state.week + 2, text });
      state.news.push({ week: state.week, text, p: pi, g: gi });
    }
    state.market.forEach((row, pi) => {
      row.forEach((m, gi) => {
        const target = clamp(PLANETS[pi].supply[gi] + eventShift(state, pi, gi), 0, 1);
        m.s = clamp(m.s + (target - m.s) * RULES.drift + between(state, -0.05, 0.05), 0, 1);
        m.n = between(state, -RULES.priceNoise, RULES.priceNoise);
        restock(state, pi, gi);
      });
    });
    state.waiting = PLANETS.map((p) => round(p.pax * between(state, 0.7, 1.3)));
    // Beurs
    let shock = null;
    if (rand(state) < 0.25) {
      const pi = Math.floor(rand(state) * PLANETS.length);
      const good = rand(state) < 0.5;
      shock = { pi, d: good ? 0.06 : -0.08 };
      state.news.push({ week: state.week, text: good ? `Goede cijfers op ${PLANETS[pi].name}. De beurs van ${PLANETS[pi].name} stijgt.` : `Slecht nieuws op ${PLANETS[pi].name}. De beurs van ${PLANETS[pi].name} daalt.` });
    }
    state.idx.forEach((ix, pi) => {
      let ch = ix.t + (rand(state) + rand(state) + rand(state) - 1.5) * 0.05;
      if (shock && shock.pi === pi) ch += shock.d;
      ix.v = Math.round(ix.v * (1 + ch) * 100) / 100;
      if (ch > 0) ix.t = Math.min(ix.t + 0.005, 0.05);
      else ix.t = Math.max(ix.t - 0.01, -0.06);
      if (rand(state) < 0.08) ix.t = -ix.t;
      if (ix.v < 2) {
        state.news.push({ week: state.week, text: `Beurskrach op ${PLANETS[pi].name}. Wie aandelen had, is alles kwijt.` });
        state.companies.forEach((c) => {
          if (c.shares[pi] > 0 && !c.ai) log.push(`Beurskrach op ${PLANETS[pi].name}. Je ${c.shares[pi]} aandelen zijn niets meer waard.`);
          c.shares[pi] = 0;
        });
        ix.v = 15; ix.t = 0.01;
      }
      ix.hist.push(ix.v);
      if (ix.hist.length > 20) ix.hist.shift();
    });
    // Weerbericht
    if (rand(state) < 0.4) {
      const pi = Math.floor(rand(state) * PLANETS.length);
      state.weather = { p: pi, week: state.week + 1 };
      state.news.push({ week: state.week, text: `Weerbericht: volgende week is er een meteorietenregen rond ${PLANETS[pi].name}. Reis je daarheen? Dan is de kans op schade dubbel zo groot.`, weather: true });
    }
    // Gebouwen te koop
    state.offers = state.offers.filter((f) => f.until >= state.week && !f.sold);
    if (state.week >= state.nextFacility) {
      state.nextFacility += RULES.facilityEvery;
      const types = [
        { type: 'tank', name: 'Tankstation', art: 'het', fee: 60 },
        { type: 'pad', name: 'Landingsplatform', art: 'het', fee: 90 },
        { type: 'ticket', name: 'Ticketbalie', art: 'de', fee: 75 }
      ];
      const t = pickOne(state, types);
      const pi = Math.floor(rand(state) * PLANETS.length);
      if (!state.facilities.some((f) => f.p === pi && f.type === t.type)) {
        const f = { id: `${t.type}-${pi}-${state.week}`, p: pi, type: t.type, name: t.name, art: t.art, fee: t.fee, price: t.fee * 15, until: state.week + 2 };
        state.offers.push(f);
        state.news.push({ week: state.week, text: `Te koop: ${t.art} ${t.name.toLowerCase()} op ${PLANETS[pi].name}. Prijs: ${euro(f.price)}. Elk ander bedrijf dat landt, betaalt de eigenaar ${euro(t.fee)}.` });
      }
    }
    if (state.news.length > 40) state.news.splice(0, state.news.length - 40);
  }

  const UP = {
    snoep: 'Er is een groot schoolfeest', bubbelthee: 'Een nieuwe smaak gaat viraal', drinkbus: 'Er is een hittegolf',
    hoesje: 'Er is een nieuw gsm-model', fietslicht: 'De dagen worden korter', ruilkaart: 'Er is een nieuwe reeks ruilkaarten',
    hoodie: 'Het wordt plots erg koud', oortjes: 'Een muziekdienst is nu gratis', controller: 'Er komt een nieuwe game uit',
    sneakers: 'Een bekende sporter draagt nieuwe sneakers'
  };
  function marketNewsText(state, pi, gi, up) {
    const p = PLANETS[pi].name, g = GOODS[gi].name.toLowerCase();
    if (up) return `${p}: ${UP[GOODS[gi].id].toLowerCase()}. Iedereen wil ${g}. De prijs stijgt.`;
    const downs = [`${p}: een fabriek maakte te veel ${g}. De prijs daalt.`, `${p}: een groot vrachtschip bracht ${g}. De prijs daalt.`, `${p}: ${g} ${GOODS[gi].mass ? 'is' : 'zijn'} uit de mode. De prijs daalt.`];
    return pickOne(state, downs);
  }

  // De speler vertrekt naar dest. Geeft een verslag terug.
  function depart(state, dest) {
    const me = player(state);
    const info = travelInfo(state, dest);
    if (!info.canGo) return { ok: false, msg: info.reasons[0] };
    const log = [];
    // Computerbedrijven die vorige week later aankwamen, verkopen nu.
    state.companies.forEach((c) => { if (c.ai && c.late && !c.bankrupt) { c.late = false; aiArrive(state, c); } });
    // Staking?
    let strike = false;
    if (me.unpaidWeeks > 0 && me.wageDue > 0 && !me.vakbond && rand(state) < RULES.strikeChance) strike = true;
    me.dest = dest;
    if (strike) {
      log.push('Je bemanning staakt. Je betaalde hun loon niet. Je schip blijft een week op de grond.');
      me.dest = me.planet;
      me.days = 0;
    } else {
      leavePlanet(state, me, log, true);
    }
    state.companies.forEach((c) => {
      if (!c.ai || c.bankrupt) return;
      aiDepart(state, c);
      leavePlanet(state, c, [], false);
    });
    // Onderweg
    const events = [];
    state.companies.forEach((c) => {
      if (c.bankrupt || c.dest === c.planet) return;
      const e = travelEvent(state, c, log, !c.ai);
      if (e && c.ai) events.push(`${c.name}: ${eventName(e)}.`);
      c.insured = false;
    });
    if (!strike) me.insured = false;
    tick(state, log);
    // Aankomst
    const myDays = strike ? 0 : me.days;
    state.companies.forEach((c) => {
      if (c.bankrupt) return;
      c.planet = c.dest;
      if (!c.ai) return;
      if (c.dest === me.dest && (c.days > myDays || (c.days === myDays && rand(state) < 0.5))) c.late = true;
      else aiArrive(state, c);
    });
    me.planet = me.dest;
    arriveCommon(state, me, log, true);
    const earlier = state.companies.filter((c) => c.ai && !c.late && c.planet === me.planet && !c.bankrupt);
    const later = state.companies.filter((c) => c.ai && c.late);
    if (earlier.length) log.push(`${earlier.map((c) => c.name).join(' en ')} ${earlier.length > 1 ? 'waren' : 'was'} hier eerder dan jij.`);
    if (later.length && !strike) log.push(`${later.map((c) => c.name).join(' en ')} ${later.length > 1 ? 'komen' : 'komt'} na jou aan.`);
    // Failliet?
    state.companies.forEach((c) => {
      if (c.bankrupt) return;
      if (c.loan > c.limit || c.flits > RULES.flitsLimit) {
        c.bankrupt = true;
        state.news.push({ week: state.week, text: `${c.name} is failliet. De schuld was groter dan de kredietlimiet.` });
        if (!c.ai) log.push(c.flits > RULES.flitsLimit ? 'Je schuld bij RapCenten is groter dan de limiet. RapCenten neemt je schip af. Je bent failliet.' : 'Je lening is groter dan je kredietlimiet. De Handelsbond sluit je bedrijf. Je bent failliet.');
      }
    });
    state.companies.forEach((c) => c.history.push(netWorth(state, c)));
    if (netWorth(state, me) >= state.startWorth * 2) award(state, 'nettowaarde-dubbel');
    if (me.bankrupt) state.over = true;
    return { ok: true, log, events, strike, days: myDays, bankrupt: me.bankrupt };
  }
  function eventName(e) {
    return { meteoor: 'schade door meteorieten', piraten: 'bestolen door piraten', storm: 'een zonnestorm', lek: 'een lek in de tank', vondst: 'vond gratis lading', douane: 'een boete van de douane' }[e];
  }

  function finish(state) {
    state.over = true;
    state.finished = true;
    return standings(state);
  }
  function standings(state) {
    return state.companies.map((c) => ({ id: c.id, name: c.name, color: c.color, worth: c.bankrupt ? 0 : netWorth(state, c), bankrupt: c.bankrupt, ship: ship(c).name }))
      .sort((a, b) => b.worth - a.worth);
  }

  function award(state, id) {
    if (state.milestones[id]) return;
    state.milestones[id] = state.week;
    state.pendingMilestones.push(id);
  }

  const MILESTONES = {
    'eerste-winst': 'Eerste winst',
    'lening-afgelost': 'Lening afbetaald',
    'groter-schip': 'Een groter schip',
    'nettowaarde-dubbel': 'Nettowaarde verdubbeld'
  };

  const api = {
    GOODS, PLANETS, SHIPS, RULES, LEVELS, RIVALS, MILESTONES, P, G,
    newGame, price, forecast, buyCost, sellValue, canBuy, buy, sell, refuel, payWages, premium, insure, advertise, adBoost,
    setTicket, paxWilling, deposit, withdraw, borrow, repay, borrowFlits, repayFlits, maxShares, buyShares, sellShares,
    shipOffer, buyShip, motorCost, upgradeMotor, buyFacility, research, opkoper, joinVakbond, raiseLimit,
    travelInfo, depart, finish, standings, netWorth, stockValue, cargoValue, cargoUsed, shipValue, ship, speed, wage,
    dist, fuelNeed, travelDays, player, euro, rand, between, clamp, award
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
