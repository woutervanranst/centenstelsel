/* Centenstelsel - de vraag van de week. Klare taal: korte zinnen, één idee per zin. */
(function (root) {
  'use strict';
  const E = (typeof module !== 'undefined' && module.exports) ? require('./engine.js') : root.Engine;
  const euro = E.euro;
  const pct = (x) => String(Math.round(x * 1000) / 10).replace('.', ',') + '%';
  const low = (s) => s.toLowerCase();

  function R(state, a, b) { return a + Math.floor(E.rand(state) * (b - a + 1)); }
  function anyGood(state) { return Math.floor(E.rand(state) * E.GOODS.length); }
  function anyPlanet(state) { return Math.floor(E.rand(state) * E.PLANETS.length); }

  // Elke optie: [tekst, juist?, fouttype]
  const T = [
    {
      id: 'aanbod-prijs', skill: 'vraag-aanbod', level: 1,
      gen: (s) => ({ p: anyPlanet(s), g: anyGood(s), hi: E.rand(s) < 0.5 ? 1 : 0 }),
      build: (x) => {
        const g = low(E.GOODS[x.g].name), p = E.PLANETS[x.p].name;
        const prompt = x.hi
          ? `Op ${p} zijn er heel veel ${g}. De voorraad is 90%. Wat gebeurt er meestal met de prijs?`
          : `Op ${p} zijn er bijna geen ${g}. De voorraad is 10%. Wat gebeurt er meestal met de prijs?`;
        return {
          prompt,
          options: [
            [x.hi ? 'De prijs is laag.' : 'De prijs is hoog.', true],
            [x.hi ? 'De prijs is hoog.' : 'De prijs is laag.', false, 'vraag-aanbod-omgekeerd'],
            ['De voorraad heeft geen invloed op de prijs.', false, 'begrip'],
            ['De prijs is altijd even hoog op elke planeet.', false, 'begrip']
          ],
          explain: x.hi
            ? 'Veel aanbod betekent: veel verkopers zoeken een koper. Dan daalt de prijs. Dat is de wet van vraag en aanbod.'
            : 'Weinig aanbod betekent: veel kopers willen iets dat bijna op is. Dan stijgt de prijs. Dat is de wet van vraag en aanbod.'
        };
      }
    },
    {
      id: 'vraag-verkopen', skill: 'vraag-aanbod', level: 1,
      gen: (s) => ({ p: anyPlanet(s), g: anyGood(s) }),
      build: (x) => {
        const g = low(E.GOODS[x.g].name), p = E.PLANETS[x.p].name;
        return {
          prompt: `Het nieuws zegt: op ${p} wil iedereen ${g}. Stel: je hebt ${g} in je laadruim. Wat doe je best?`,
          options: [
            [`Je verkoopt je ${g} op ${p}.`, true],
            [`Je koopt nog meer ${g} op ${p}.`, false, 'vraag-aanbod-omgekeerd'],
            [`Je gooit je ${g} weg.`, false, 'begrip'],
            [`Je vermijdt ${p}.`, false, 'vraag-aanbod-omgekeerd']
          ],
          explain: `Als de vraag stijgt, stijgt de prijs. Dan krijg je meer geld voor je ${g}. Verkoop dus waar de vraag groot is. Koop waar de vraag klein is.`
        };
      }
    },
    {
      id: 'verzekering', skill: 'risico', level: 1,
      gen: () => ({}),
      build: () => ({
        prompt: 'Je koopt een verzekering voor je volgende reis. Wat krijg je daarvoor?',
        options: [
          ['Je betaalt een klein bedrag. Bij schade betaalt de verzekeraar de schade.', true],
          ['Je krijgt elke week geld terug, ook zonder schade.', false, 'begrip'],
          ['Je schip kan geen schade meer krijgen.', false, 'begrip'],
          ['Je hoeft geen loon meer te betalen.', false, 'begrip']
        ],
        explain: 'Een verzekering verkleint je risico. Je betaalt zeker een kleine premie. Zo vermijd je een grote kost als er iets misgaat. De schade zelf blijft mogelijk.'
      })
    },
    {
      id: 'ticket-te-duur', skill: 'prijszetting', level: 1,
      gen: (s) => ({ t: R(s, 15, 25) * 10 }),
      build: (x) => ({
        prompt: `Je ticket kost ${euro(x.t)}. Er wachten 20 reizigers. Niemand stapt in. Wat doe je best?`,
        options: [
          ['Je verlaagt de prijs van je ticket.', true],
          ['Je verhoogt de prijs van je ticket.', false, 'vraag-aanbod-omgekeerd'],
          ['Je vertrekt zonder reizigers. De prijs maakt niet uit.', false, 'begrip'],
          ['Je koopt een groter schip.', false, 'begrip']
        ],
        explain: 'Hoe hoger de prijs, hoe minder mensen kopen. Is niemand bereid te betalen? Dan is je prijs te hoog. Met een lagere prijs verdien je per ticket minder, maar je verkoopt er meer.'
      })
    },
    {
      id: 'winst-doos', skill: 'winst', level: 1,
      gen: (s) => { const g = anyGood(s); const G = E.GOODS[g]; const a = R(s, G.min, Math.round((G.min + G.max) / 2)); return { g, a, b: a + R(s, 3, Math.max(4, Math.round((G.max - G.min) / 2))) }; },
      build: (x) => {
        const g = low(E.GOODS[x.g].name);
        return {
          prompt: `Je koopt één doos ${g} aan ${euro(x.a)}. Je verkoopt die doos aan ${euro(x.b)}. Hoeveel winst maak je?`,
          options: [
            [euro(x.b - x.a), true],
            [euro(x.b), false, 'omzet-is-winst'],
            [euro(x.a + x.b), false, 'kost-bijgeteld'],
            [euro(x.a), false, 'begrip']
          ],
          explain: `Winst = verkoopprijs - aankoopprijs. Hier: ${euro(x.b)} - ${euro(x.a)} = ${euro(x.b - x.a)}. De ${euro(x.b)} die je krijgt, heet de omzet. Dat is nog geen winst.`
        };
      }
    },
    {
      id: 'winst-dozen', skill: 'winst', level: 2,
      gen: (s) => { const g = anyGood(s); const G = E.GOODS[g]; const a = R(s, G.min, Math.round((G.min + G.max) / 2)); return { g, q: R(s, 2, 9) * 5, a, b: a + R(s, 2, 9) * 5 }; },
      build: (x) => {
        const g = low(E.GOODS[x.g].name);
        return {
          prompt: `Je koopt ${x.q} dozen ${g} aan ${euro(x.a)} per doos. Je verkoopt ze aan ${euro(x.b)} per doos. Hoeveel winst maak je in totaal?`,
          options: [
            [euro(x.q * (x.b - x.a)), true],
            [euro(x.q * x.b), false, 'omzet-is-winst'],
            [euro(x.b - x.a), false, 'per-stuk'],
            [euro(x.q * x.a), false, 'begrip']
          ],
          explain: `Winst per doos: ${euro(x.b)} - ${euro(x.a)} = ${euro(x.b - x.a)}. Je hebt ${x.q} dozen. Totale winst: ${x.q} × ${euro(x.b - x.a)} = ${euro(x.q * (x.b - x.a))}.`
        };
      }
    },
    {
      id: 'kosten-rest', skill: 'kosten', level: 2,
      gen: (s) => ({ s: R(s, 12, 30) * 100, f: R(s, 6, 20) * 10, l: R(s, 3, 6) * 100 }),
      build: (x) => ({
        prompt: `Je verkoopt lading voor ${euro(x.s)}. Je brandstof kostte ${euro(x.f)}. Het loon van je bemanning is ${euro(x.l)}. Hoeveel blijft er over na die kosten?`,
        options: [
          [euro(x.s - x.f - x.l), true],
          [euro(x.s - x.f), false, 'kost-vergeten'],
          [euro(x.s - x.l), false, 'kost-vergeten'],
          [euro(x.s + x.f + x.l), false, 'kost-bijgeteld']
        ],
        explain: `Trek elke kost af van wat je verdient. ${euro(x.s)} - ${euro(x.f)} - ${euro(x.l)} = ${euro(x.s - x.f - x.l)}. Vergeet geen enkele kost. Anders lijkt je winst groter dan ze is.`
      })
    },
    {
      id: 'rente-lening', skill: 'rente', level: 2,
      gen: (s) => { const me = E.player(s); const L = me.loan >= 1000 ? Math.round(me.loan / 100) * 100 : R(s, 10, 50) * 100; return { L }; },
      build: (x) => {
        const r = x.L * 0.05;
        return {
          prompt: `Je leent ${euro(x.L)} bij de Handelsbond. De rente is 5% per week. Hoeveel ben je na 1 week schuldig?`,
          options: [
            [euro(x.L + r), true],
            [euro(x.L), false, 'geen-rente'],
            [euro(x.L - r), false, 'rente-richting'],
            [euro(x.L * 1.5), false, 'procent-fout']
          ],
          explain: `5% van ${euro(x.L)} = ${euro(x.L)} × 5 ÷ 100 = ${euro(r)}. De rente komt bij je schuld. ${euro(x.L)} + ${euro(r)} = ${euro(x.L + r)}. Lenen kost dus geld.`
        };
      }
    },
    {
      id: 'rente-sparen', skill: 'rente', level: 2,
      gen: (s) => ({ S: R(s, 2, 20) * 1000 }),
      build: (x) => {
        const r = x.S * 0.01;
        return {
          prompt: `Je zet ${euro(x.S)} op je spaarrekening. De rente is 1% per week. Hoeveel rente krijg je na 1 week?`,
          options: [
            [euro(r), true],
            [euro(r * 10), false, 'procent-fout'],
            [euro(x.S + r), false, 'procent-fout'],
            [euro(0), false, 'geen-rente']
          ],
          explain: `1% = 1 ÷ 100 = 0,01. ${euro(x.S)} × 0,01 = ${euro(r)}. Je spaargeld wordt dan ${euro(x.S + r)}, maar de rente is ${euro(r)}. Bij sparen krijg jij rente. Bij lenen betaal jij rente.`
        };
      }
    },
    {
      id: 'invoertaks', skill: 'belasting', level: 2,
      gen: (s) => { const opts = E.PLANETS.map((p, i) => i).filter((i) => E.PLANETS[i].tax > 0); const p = opts[Math.floor(E.rand(s) * opts.length)]; return { p, S: R(s, 4, 30) * 100 }; },
      build: (x) => {
        const t = E.PLANETS[x.p].tax, tax = Math.round(x.S * t);
        return {
          prompt: `Je verkoopt lading op ${E.PLANETS[x.p].name} voor ${euro(x.S)}. De invoertaks is daar ${pct(t)}. Hoeveel taks betaal je?`,
          options: [
            [euro(tax), true],
            [euro(tax * 10), false, 'procent-fout'],
            [euro(x.S - tax), false, 'taks-rest'],
            [euro(Math.round(t * 100)), false, 'procent-fout']
          ],
          explain: `${pct(t)} van ${euro(x.S)} = ${euro(x.S)} × ${Math.round(t * 100)} ÷ 100 = ${euro(tax)}. Je houdt dus ${euro(x.S - tax)} over. Op Zandkuil betaal je geen invoertaks.`
        };
      }
    },
    {
      id: 'nettowaarde', skill: 'nettowaarde', level: 3,
      gen: (s) => ({ C: R(s, 10, 60) * 100, S: R(s, 2, 20) * 100, L: R(s, 5, 40) * 100 }),
      build: (x) => ({
        prompt: `Je hebt ${euro(x.C)} cash en ${euro(x.S)} spaargeld. Je lening is ${euro(x.L)}. Je hebt geen andere bezittingen. Wat is je nettowaarde?`,
        options: [
          [euro(x.C + x.S - x.L), true],
          [euro(x.C + x.S + x.L), false, 'schuld-bijgeteld'],
          [euro(x.C + x.S), false, 'schuld-vergeten'],
          [euro(x.C - x.L), false, 'deel-vergeten']
        ],
        explain: `Nettowaarde = alles wat je bezit - alles wat je schuldig bent. Bezit: ${euro(x.C)} + ${euro(x.S)} = ${euro(x.C + x.S)}. Min de lening: ${euro(x.C + x.S)} - ${euro(x.L)} = ${euro(x.C + x.S - x.L)}.`
      })
    },
    {
      id: 'winst-procent', skill: 'winst', level: 3,
      gen: (s) => { const pairs = [[20, 25, 25], [40, 50, 25], [50, 60, 20], [80, 100, 25], [200, 250, 25], [100, 150, 50], [60, 75, 25], [300, 360, 20]]; return { i: Math.floor(E.rand(s) * pairs.length), pairs }; },
      build: (x) => {
        const [a, b, p] = x.pairs[x.i];
        return {
          prompt: `Je koopt een doos aan ${euro(a)}. Je verkoopt ze aan ${euro(b)}. Hoeveel procent winst maak je op de aankoopprijs?`,
          options: [
            [`${p}%`, true],
            [`${b - a}%`, false, 'procent-fout'],
            [`${Math.round((b - a) / b * 100)}%`, false, 'verkeerde-basis'],
            [`${Math.round(b / a * 100)}%`, false, 'procent-fout']
          ],
          explain: `Winst: ${euro(b)} - ${euro(a)} = ${euro(b - a)}. Deel door de aankoopprijs: ${b - a} ÷ ${a} = ${p / 100}. Maal 100 = ${p}%.`
        };
      }
    },
    {
      id: 'flitslening', skill: 'rente', level: 3,
      gen: (s) => ({ L: R(s, 1, 5) * 1000 }),
      build: (x) => ({
        prompt: `RapCenten vraagt 8% rente per week. De Handelsbond vraagt 5% per week. Je leent ${euro(x.L)} voor 1 week. Hoeveel rente betaal je méér bij RapCenten?`,
        options: [
          [euro(x.L * 0.03), true],
          [euro(x.L * 0.08), false, 'deel-vergeten'],
          [euro(x.L * 0.05), false, 'deel-vergeten'],
          [euro(x.L * 0.3), false, 'procent-fout']
        ],
        explain: `RapCenten: 8% van ${euro(x.L)} = ${euro(x.L * 0.08)}. Handelsbond: 5% van ${euro(x.L)} = ${euro(x.L * 0.05)}. Verschil: ${euro(x.L * 0.03)}. Een snelle lening is bijna altijd duur.`
      })
    },
    {
      id: 'spreiden', skill: 'risico', level: 3,
      gen: () => ({}),
      build: () => ({
        prompt: 'Je wil aandelen kopen. Hoe maak je je risico kleiner?',
        options: [
          ['Je verdeelt je geld over aandelen van verschillende beurzen.', true],
          ['Je zet al je geld op één beurs.', false, 'begrip'],
          ['Je leent geld om meer aandelen te kopen.', false, 'begrip'],
          ['Je houdt aandelen van een beurs die bijna op nul staat.', false, 'begrip']
        ],
        explain: 'Spreiden betekent: je verdeelt je geld. Daalt één beurs? Dan verlies je maar een deel. Met geleend geld beleggen maakt je risico groter.'
      })
    },
    {
      id: 'ticket-opbrengst', skill: 'prijszetting', level: 3,
      gen: (s) => { const a = R(s, 3, 6) * 10, n = R(s, 8, 12); return { a, n, b: a + 20, m: n - R(s, 4, 6) }; },
      build: (x) => {
        const A = x.a * x.n, B = x.b * x.m;
        const best = A > B ? 'a' : A < B ? 'b' : 'gelijk';
        return {
          prompt: `Bij een ticket van ${euro(x.a)} stappen ${x.n} reizigers in. Bij ${euro(x.b)} stappen ${x.m} reizigers in. Welke prijs brengt het meeste geld op?`,
          options: [
            [euro(x.a), best === 'a'],
            [euro(x.b), best === 'b'],
            ['Ze brengen evenveel op.', best === 'gelijk'],
            ['Dat kan je niet berekenen.', false, 'begrip']
          ].map((o) => o[1] ? o : [o[0], false, o[2] || 'prijs-opbrengst']),
          explain: `Opbrengst = prijs × aantal. ${euro(x.a)} × ${x.n} = ${euro(A)}. ${euro(x.b)} × ${x.m} = ${euro(B)}. Een hogere prijs geeft niet altijd meer geld. Je verliest ook klanten.`
        };
      }
    },
    {
      id: 'terugverdienen', skill: 'kosten', level: 3,
      gen: (s) => { const f = R(s, 4, 9) * 10, w = R(s, 10, 25); return { f, w }; },
      build: (x) => ({
        prompt: `Een tankstation kost ${euro(x.f * x.w)}. Het brengt ${euro(x.f)} per week op. Na hoeveel weken heb je het terugverdiend?`,
        options: [
          [`${x.w} weken`, true],
          [`${x.f} weken`, false, 'begrip'],
          [`${x.w * 2} weken`, false, 'begrip'],
          [`${Math.max(1, Math.round(x.w / 4))} weken`, false, 'begrip']
        ],
        explain: `Terugverdientijd = prijs ÷ opbrengst per week. ${euro(x.f * x.w)} ÷ ${euro(x.f)} = ${x.w} weken. Daarna is elke euro winst.`
      })
    }
  ];
  const BY = {};
  T.forEach((t) => { BY[t.id] = t; });

  const SKILLS = {
    'vraag-aanbod': 'Vraag en aanbod',
    winst: 'Winst berekenen',
    kosten: 'Kosten en terugverdienen',
    rente: 'Rente bij lenen en sparen',
    belasting: 'Belastingen',
    nettowaarde: 'Nettowaarde',
    risico: 'Risico en verzekering',
    prijszetting: 'Prijs en opbrengst'
  };
  const ERRORS = {
    'omzet-is-winst': 'Verwart omzet met winst',
    'per-stuk': 'Rekent winst voor één stuk in plaats van alles',
    'kost-vergeten': 'Vergeet een kost',
    'kost-bijgeteld': 'Telt een kost bij in plaats van af',
    'geen-rente': 'Vergeet de rente',
    'rente-richting': 'Trekt rente af in plaats van bij te tellen',
    'procent-fout': 'Rekent een percentage verkeerd uit',
    'taks-rest': 'Verwart de taks met het bedrag na taks',
    'schuld-bijgeteld': 'Telt schulden bij het bezit',
    'schuld-vergeten': 'Vergeet de schulden',
    'deel-vergeten': 'Vergeet een deel van de berekening',
    'verkeerde-basis': 'Berekent het percentage op de verkeerde basis',
    'vraag-aanbod-omgekeerd': 'Draait vraag en aanbod om',
    'prijs-opbrengst': 'Denkt dat een hogere prijs altijd meer opbrengt',
    begrip: 'Begrijpt het begrip nog niet'
  };

  function shuffleOrder(state, n) {
    const a = [...Array(n).keys()];
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(E.rand(state) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function levelFor(i) { return i < 3 ? 1 : i < 7 ? 2 : 3; }

  // Kies de volgende vraag. Een foute vraag komt terug na drie andere vragen.
  function next(state) {
    const q = state.q;
    let pick = null;
    const due = q.again.findIndex((a) => a.due <= q.asked);
    if (due >= 0) {
      pick = q.again.splice(due, 1)[0];
      pick.retry = true;
    } else if (q.prevWrong.length && q.asked < 3) {
      const tid = q.prevWrong.shift();
      if (BY[tid]) pick = { tid, params: BY[tid].gen(state) };
    }
    if (!pick) {
      const lvl = levelFor(q.asked);
      const lastSkill = q.lastSkill;
      let pool = T.filter((t) => t.level === lvl && t.skill !== lastSkill && !q.seen[t.id]);
      if (!pool.length) pool = T.filter((t) => t.level <= lvl && t.skill !== lastSkill && (q.seen[t.id] || 0) < 2);
      if (!pool.length) pool = T.filter((t) => t.level <= lvl);
      // Af en toe een vraag van een lager niveau, om af te wisselen.
      if (lvl > 1 && E.rand(state) < 0.25) {
        const lower = T.filter((t) => t.level < lvl && t.skill !== lastSkill);
        if (lower.length) pool = lower;
      }
      const t = pool[Math.floor(E.rand(state) * pool.length)];
      pick = { tid: t.id, params: t.gen(state) };
    }
    if (!pick.order) pick.order = shuffleOrder(state, 4);
    q.current = pick;
    return view(pick);
  }

  function view(pick) {
    const t = BY[pick.tid];
    const b = t.build(pick.params);
    const options = pick.order.map((i) => ({ text: b.options[i][0], correct: !!b.options[i][1], errorType: b.options[i][2] || null }));
    const right = options.find((o) => o.correct);
    return { tid: pick.tid, skill: t.skill, level: t.level, prompt: b.prompt, options, explain: b.explain, expected: right ? right.text : '', retry: !!pick.retry, item: itemId(pick) };
  }

  function itemId(pick) {
    const vals = Object.keys(pick.params).filter((k) => k !== 'pairs').map((k) => pick.params[k]).join('-');
    return (pick.tid + ':' + vals).slice(0, 64);
  }

  function answer(state, optionIndex) {
    const q = state.q;
    const pick = q.current;
    if (!pick) return null;
    const v = view(pick);
    const opt = v.options[optionIndex];
    q.asked++;
    q.seen[pick.tid] = (q.seen[pick.tid] || 0) + 1;
    q.lastSkill = v.skill;
    const me = E.player(state);
    let bonus = 0;
    if (opt.correct) {
      q.right++;
      bonus = E.RULES.questionBonus * v.level;
      me.cash += bonus;
    } else {
      q.again.push({ tid: pick.tid, params: pick.params, order: shuffleOrder(state, 4), due: q.asked + 3 });
      q.wrongIds = q.wrongIds || [];
      if (!q.wrongIds.includes(pick.tid)) q.wrongIds.push(pick.tid);
    }
    q.current = null;
    return { correct: opt.correct, errorType: opt.errorType, explain: v.explain, expected: v.expected, response: opt.text, bonus, skill: v.skill, item: v.item };
  }

  const api = { TEMPLATES: T, SKILLS, ERRORS, next, answer, view };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Questions = api;
})(typeof window !== 'undefined' ? window : globalThis);
