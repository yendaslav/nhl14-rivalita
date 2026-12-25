/* =========================================================
   NHL 14 RIVALITA — rozšíření
   Role a XP na kostce, edice trestů a odměn, losování týmů,
   balíček zápasu (mód + týmy + situace + handicapy + sázka)
   a turnaj Rivality Cup (pavouk).
   Načítá se PŘED app.js: jsou tu jen deklarace, nic se nespouští hned.
   ========================================================= */
'use strict';

/* ---------- Edice: tresty a odměny navíc k seznamům z Nastavení ---------- */
const PACKS = {
  extra: {
    label: 'Nové tresty a odměny',
    pun: [
      'Hned teď 20 kliků',
      'Příští zápas hraje ve stoje',
      'Vítěz mu vybere tým na příští zápas',
      'Příští zápas hraje s kamerou, kterou vybere vítěz',
      'Deset dřepů za každý gól, který příště dostane',
      'Do příští výhry má vítěze v telefonu uloženého jako „Mistr“',
      'Udělá vítězi toast nebo sendvič',
      'Příští zápas nahlas komentuje vlastní chyby',
      'Vyfotí se s cedulkou „Prohrál jsem“ a pošle to vítězi',
      'Příští zápas nesmí použít pauzu',
      'Nahraje hlasovku, kde chválí vítězův hokej',
      'Do konce večera vstává pro všechno, co vítěz potřebuje',
    ],
    rew: [
      'Vybírá herní situaci na příští zápas',
      'Smí dát soupeři jeden handicap na příští zápas',
      'Příští zápas vybírá kameru oběma',
      'Poražený mu u každého gólu musí zatleskat',
      'Poražený mu zaplatí kafe',
      'Smí jednou vrátit zápas a hrát ho znovu',
      'Poražený o něm natočí oslavné video',
    ],
  },
  xmas: {
    label: 'Vánoční edice',
    pun: ['Zazpívá vítězi celou koledu', 'Umyje nádobí po večeři', 'Příští zápas hraje v čepici', 'Dá vítězi svůj nejlepší kousek cukroví',
      'Rozbalí vítězi bonbon z kolekce a podá mu ho', 'Řekne básničku jako u stromečku'],
    rew: ['Poražený mu naservíruje talíř cukroví', 'Vybírá vánoční film na dnešní večer', 'Poražený mu uvaří svařák nebo čaj', 'Poražený za něj zabalí jeden dárek',
      'První si bere z bramborového salátu'],
  },
  chill: {
    label: 'Zhulená edice',
    pun: [
      'Dojde pro svačinu a donese ji až ke gauči',
      'Namíchá vítězi pití podle jeho přání',
      'Pustí písničku, kterou vybere vítěz, a zatancuje na ni',
      'Řekne tři upřímné komplimenty vítězově hře',
      'Do konce večera nesmí říct „to byl lag“',
      'Objedná jídlo a vyřídí kurýra',
      'Vyvětrá a uklidí stůl',
      'Pět minut mluví jen šeptem',
    ],
    rew: [
      'Vybírá svačinu',
      'Má do konce večera nejlepší místo na gauči',
      'Poražený mu podrbe záda',
      'Vybírá, co se pustí po hraní',
      'Poražený mu donese deku a polštář',
    ],
  },
};
const packOn = k => k === 'xmas' ? cupActive() && data.settings.xmasOn !== false : k === 'chill' ? !!data.settings.chill : data.settings.extraOn !== false;
const isOff = t => (data.settings.off || []).includes(t);
const packItems = kind => Object.keys(PACKS).filter(packOn).flatMap(k => PACKS[k][kind]).filter(t => !isOff(t));

/* ---------- Herní situace: nastavení hry pro oba (so = jde i v nájezdech, ice = jen v zápase) ---------- */
const SITUATIONS = [
  { t: 'Bez ofsajdů: vypněte je v pravidlech hry' },
  { t: 'Bez zakázaného uvolnění: vypněte ho v pravidlech hry' },
  { t: 'Bez trestů: tresty stáhněte na nulu' },
  { t: 'Všechno se píská: tresty vytáhněte na maximum' },
  { t: 'Rychlost hry na maximum' },
  { t: 'Rychlost hry na minimum, šachy na ledě' },
  { t: 'Oba hrajete s kamerou shora' },
  { t: 'Oba hrajete s nejnižší kamerou u ledu' },
  { t: 'Jeden hraje hybridním ovládáním, druhý páčkou. Po třetině si to prohodíte' },
  { t: 'Jeden má ovládání „vždy nahoru“, druhý podle kamery. Po třetině si to prohodíte' },
  { t: 'Po druhé třetině si vyměníte ovladače i týmy' },
  { t: 'Oba celý zápas jen s jednou lajnou' },
  { t: 'První dvě minuty oba bez brankáře' },
  { t: 'Zlatý gól: hraje se do prvního gólu, pak konec' },
  { t: 'V první třetině se musíte aspoň jednou porvat' },
  { t: 'Ztlumte hru a komentujte si zápas sami', so: 1 },
  { t: 'Střílí se jen bekhendem', so: 2 },
  { t: 'Před každým nájezdem řekneš, kam budeš střílet', so: 2 },
  { t: 'Brankáře při nájezdu neovládáš, necháš ho být', so: 2 },
  { t: 'Nikdo nespěchá: rychlost dolů a po každé třetině svačinová pauza', chill: 1 },
  { t: 'Kdo se první zasměje při gólu soupeře, dostane trest z kola', chill: 1, so: 1 },
  { t: 'Komentujete jako sportovní komentátoři, každý svého soupeře', chill: 1, so: 1 },
  { t: 'Před každým buly si podáte ruce', chill: 1 },
];
/** Handicap pro jednoho hráče během zápasu. */
const HANDICAPS = [
  { t: 'Hraješ hybridním ovládáním, tlačítky místo páčky' },
  { t: 'Ovládání máš nastavené na „vždy nahoru“' },
  { t: 'Kameru ti vybere soupeř', so: 1 },
  { t: 'Celý zápas bez body checku' },
  { t: 'Střílíš jen bekhendem', so: 1 },
  { t: 'První třetinu bez sprintu' },
  { t: 'Střídáš jen při přerušení' },
  { t: 'Celý zápas jen jedna lajna' },
  { t: 'Platí ti jen góly z první' },
  { t: 'První dvě minuty držíš ovladač vzhůru nohama', so: 1 },
  { t: 'Nesmíš přihrát přes červenou čáru' },
  { t: 'Poslední dvě minuty hraješ bez brankáře, ať je stav jakýkoli' },
  { t: 'Hraješ ve stoje', so: 1 },
  { t: 'Nesmíš mluvit, dokud nedáš gól', so: 1 },
  { t: 'První třetinu střílíš jen z předbrankového prostoru' },
  { t: 'Tým ti vybere soupeř', so: 1 },
];
/** Výhoda pro jednoho hráče. */
const PERKS = [
  { t: 'Soupeř tě nechá dát první gól, začínáš 1 : 0' },
  { t: 'Tvůj první gól platí za dva' },
  { t: 'Jeden soupeřův gól smíš škrtnout, kromě vítězného v prodloužení' },
  { t: 'Soupeř hraje první minutu bez brankáře' },
  { t: 'Vybíráš kameru oběma', so: 1 },
  { t: 'Jednou za zápas zapauzuješ a soupeř na 10 sekund pustí ovladač' },
  { t: 'O přestávce smíš jednou vyměnit tým' },
  { t: 'Sporné momenty rozhoduješ ty', so: 1 },
  { t: 'Máš právo na jednu odvetu, která přepíše výsledek', so: 1 },
  { t: 'Vybíráš si tým jako první a soupeř nesmí vzít tým ze stejné divize', so: 1 },
  { t: 'Jeden nájezd smíš opakovat', so: 2 },
];
/** Co z daného seznamu jde v módu: so 2 = jen nájezdy, so 1 = všude, bez so = jen zápas. */
function fitList(list, mode) {
  const so = mode === 'SO';
  return list.filter(x => (so ? x.so : x.so !== 2) && (!x.chill || data.settings.chill) && !isOff(x.t)).map(x => x.t);
}
const situationList = mode => [...fitList(SITUATIONS, mode), ...(data.settings.mySit || [])];

const pickOne = a => a[rnd(a.length)];
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* =========================================================
   ROLE A XP NA KOSTCE
   Role se bere z posledních pěti zápasů; při shodě rozhoduje celkové vedení.
   ========================================================= */
function roleOf(comp, p) {
  const last = comp.sorted.slice(-5);
  if (!last.length) return null;
  const w = last.filter(m => m.s[p] > m.s[1 - p]).length, o = last.length - w;
  const d = w !== o ? w - o : (p === 0 ? comp.lead : -comp.lead);
  return d > 0 ? 'hrac' : d < 0 ? 'srac' : null;
}
const ROLE_LABEL = { hrac: 'Hráč', srac: 'Sráč' };

function cubeLevels(comp) {
  const n5 = Math.min(5, comp.sorted.length);
  const side = p => {
    const s = comp.st[p], r = roleOf(comp, p);
    return `<div class="lvl-p">
      <span class="role ${r || 'none'}">${r ? ROLE_LABEL[r] : 'Bez role'}</span>
      <b>Level ${s.lv.lvl}${s.lv.prestige ? ` ★${s.lv.prestige}` : ''}</b>
      <span class="lvl-t">${levelTitle({ ...s.lv, prestige: 0 })}</span>
      <div class="xpb ${r === 'hrac' ? 'gold' : ''}"><i style="width:${s.lv.pct}%"></i></div>
      <span class="lvl-x">${fmtNum(s.lv.into)} / ${fmtNum(s.lv.need)} XP</span>
      <span class="lvl-m">${moodTag(comp, p)}</span>
    </div>`;
  };
  return `<div class="lvl">${side(0)}${side(1)}</div>
    <p class="lvl-n">${n5 ? `Role podle ${n5 === 1 ? 'posledního zápasu' : `posledních ${n5} zápasů`}` : 'Role se rozdají po prvním zápase'}</p>`;
}

/* =========================================================
   PLÁN ZÁPASU (data.plan) — co platí pro další zápas
   { mode, t0, t1, sit, h0, h1, p0, p1, stake, prize }
   ========================================================= */
const blankPlan = () => ({ mode: '', t0: '', t1: '', sit: '', h0: '', h1: '', p0: '', p1: '', stake: '', prize: '' });
const planOf = () => (data.plan && typeof data.plan === 'object' ? { ...blankPlan(), ...data.plan } : null);
function setPlan(change) {
  data.plan = { ...(planOf() || blankPlan()), ...change };
  persist(); render();
}

function planCard() {
  const p = planOf();
  if (!p || !Object.values(p).some(Boolean)) return '';
  const line = (l, v) => v ? `<div class="pl-r"><span>${l}</span><b>${esc(v)}</b></div>` : '';
  const team = i => p['t' + i] ? `<span class="pl-t">${teamBadge(p['t' + i], 'sm')}<b>${esc(p['t' + i])}</b></span>` : `<span class="pl-t mut">tým si vybere</span>`;
  return `<section class="card plan">
    <div class="row"><h2 class="sect">Další zápas</h2>${p.mode ? `<span class="chip m">${MODES[p.mode].label}</span>` : ''}</div>
    ${p.t0 || p.t1 ? `<div class="pl-vs"><div><small>${nm(0)}</small>${team(0)}</div><div class="r"><small>${nm(1)}</small>${team(1)}</div></div>` : ''}
    ${line('Situace', p.sit)}
    ${line(`Handicap, ${nm(0)}`, p.h0)}${line(`Handicap, ${nm(1)}`, p.h1)}
    ${line(`Výhoda, ${nm(0)}`, p.p0)}${line(`Výhoda, ${nm(1)}`, p.p1)}
    ${line('Poražený', p.stake)}${line('Vítěz', p.prize)}
    <div class="pl-a"><button class="pill" data-a="mix-open">Upravit</button><button class="pill no" data-a="plan-clear">Zrušit</button></div>
  </section>`;
}

/* =========================================================
   LOSOVÁNÍ TÝMŮ A SITUACE (kolo štěstí)
   ========================================================= */
const teamDraw = { group: 'nhl' };
const groupPool = g => TEAM_LIST.filter(t => g === 'all' || t.group === g || (g === 'nhl' && t.group !== 'int')).map(t => t.name);
/** Týmy, které hráč p smí dostat: bez zakázaného vetem a bez týmu soupeře. */
function teamPoolFor(p, group, taken = '') {
  const banned = data.vetoes.filter(v => v.active && v.by === 1 - p).map(v => v.team);
  return groupPool(group).filter(n => n !== taken && !banned.includes(n));
}

function drawTeamsStart() {
  const pl = planOf() || blankPlan();
  showModal(`<h3>Týmy na další zápas</h3>
    <label class="lbl">Z čeho se losuje</label>
    <div class="seg">${[['nhl', 'NHL'], ['int', 'Reprezentace'], ['all', 'Vše']].map(([v, l]) => `<button class="${teamDraw.group === v ? 'on' : ''}" data-a="dt-grp" data-v="${v}">${l}</button>`).join('')}</div>
    <button class="btn" data-a="dt-go">Roztočit kolo pro oba</button>
    <label class="lbl">Nebo si vyberte sami</label>
    <div class="teams">${[0, 1].map(p => `<button class="tsel" data-a="dt-pick" data-v="${p}">
      ${pl['t' + p] ? teamBadge(pl['t' + p]) : '<span class="tbadge custom">?</span>'}<span class="n">${pl['t' + p] ? esc(pl['t' + p]) : `Tým ${nm(p)}`}</span></button>`).join('')}</div>
    <button class="btn ghost" data-a="modal-close">Hotovo</button>`);
}

async function drawTeams() {
  hideModal();
  const got = ['', ''];
  for (const p of [0, 1]) {
    for (;;) {
      const pool = teamPoolFor(p, teamDraw.group, got[0]);
      const i = rnd(pool.length);
      const v = await spinWheel({
        title: `Tým · ${rawNm(p)}`, icon: icon('jersey'), labels: pool, pick: i,
        result: `<div class="wheel-team">${teamBadge(pool[i])}</div><div class="big">${esc(rawNm(p))} hraje za <span style="color:var(--mint)">${esc(pool[i])}</span></div>`,
        actions: [{ v: 'ok', label: p === 0 ? `Beru, teď ${rawNm(1)}` : 'Beru' }, { v: 'again', label: 'Točit znovu', cls: 'ghost' }],
      });
      if (v === 'ok') { got[p] = pool[i]; break; }
    }
  }
  setPlan({ t0: got[0], t1: got[1] });
  toast('🏒', 'Týmy vylosovány', `${rawNm(0)}: ${got[0]} · ${rawNm(1)}: ${got[1]}`);
}

async function drawSituation() {
  const pl = planOf(), last = [...data.matches].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const mode = pl?.mode || data.drawnMode || last?.mode || '10';
  const pool = situationList(mode);
  if (!pool.length) { toast('⚠️', 'Žádné situace', 'Pro tenhle mód tu nic není', true); return; }
  const i = rnd(pool.length);
  const v = await spinWheel({
    title: `Herní situace · ${MODES[mode].label}`, icon: icon('rule'), labels: pool, pick: i,
    result: `<div class="big">${esc(pool[i])}</div><div class="sub">Platí pro oba. Nastavte to ve hře, než začnete.</div>`,
    actions: [{ v: 'ok', label: 'Platí' }, { v: 'again', label: 'Točit znovu', cls: 'ghost' }, { v: 'no', label: 'Zahodit', cls: 'ghost' }],
  });
  if (v === 'again') return drawSituation();
  if (v === 'ok') setPlan({ sit: pool[i] });
}

/* =========================================================
   BALÍČEK ZÁPASU — všechno na jeden zápas na jedné obrazovce
   ========================================================= */
let mix = null;      // { v: plán, lock: { klíč: true }, busy }
const MIX_ROWS = [
  ['mode', () => 'Mód'],
  ['t0', () => `Tým, ${nm(0)}`], ['t1', () => `Tým, ${nm(1)}`],
  ['sit', () => 'Herní situace pro oba'],
  ['h0', () => `Handicap, ${nm(0)}`], ['h1', () => `Handicap, ${nm(1)}`],
  ['p0', () => `Výhoda, ${nm(0)}`], ['p1', () => `Výhoda, ${nm(1)}`],
  ['stake', () => 'Trest pro poraženého'], ['prize', () => 'Odměna pro vítěze'],
];
function mixPool(k) {
  const mode = mix.v.mode || '10';
  if (k === 'mode') return MODE_ORDER;
  if (k === 't0' || k === 't1') return teamPoolFor(+k[1], 'nhl', mix.v['t' + (1 - k[1])]);
  if (k === 'sit') return situationList(mode);
  if (k[0] === 'h') return fitList(HANDICAPS, mode);
  if (k[0] === 'p') return fitList(PERKS, mode);
  return k === 'stake' ? punishList() : rewardList();
}
function mixOpen() {
  const last = [...data.matches].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  mix = { v: planOf() || { ...blankPlan(), mode: data.drawnMode || last?.mode || '10' }, lock: {} };
  if (!mix.v.mode) mix.v.mode = '10';
  ui.tab = 'mix'; render(); window.scrollTo(0, 0);
}
/** Vylosuje všechno, co není zamčené. Favorit (role Hráč) dostane handicap, outsider výhodu. */
function mixRandom() {
  const v = { ...mix.v }, free = k => !mix.lock[k];
  const comp = compute(), fav = [0, 1].find(p => roleOf(comp, p) === 'hrac');
  if (free('mode')) v.mode = pickOne(MODE_ORDER);
  mix.v = v;
  if (free('t0')) v.t0 = pickOne(teamPoolFor(0, 'nhl', free('t1') ? '' : v.t1));
  if (free('t1')) v.t1 = pickOne(teamPoolFor(1, 'nhl', v.t0));
  const sit = situationList(v.mode), hc = fitList(HANDICAPS, v.mode), pk = fitList(PERKS, v.mode);
  if (free('sit')) v.sit = sit.length ? pickOne(sit) : '';
  for (const p of [0, 1]) {
    const isFav = fav === p, noFav = fav === undefined;
    if (free('h' + p)) v['h' + p] = hc.length && (isFav || Math.random() < (noFav ? .5 : .25)) ? pickOne(hc) : '';
    if (free('p' + p)) v['p' + p] = pk.length && !isFav && Math.random() < (noFav ? .35 : .85) ? pickOne(pk) : '';
  }
  if (free('stake')) v.stake = punishList().length ? pickOne(punishList()) : '';
  if (free('prize')) v.prize = rewardList().length ? pickOne(rewardList()) : '';
  return v;
}
async function mixRollAll() {
  if (!mix || mix.busy) return;
  mix.busy = true;
  if (!calm.matches) {
    for (let i = 0; i < 9 && ui.tab === 'mix'; i++) { mix.v = mixRandom(); render(); await sleep(55 + i * 14); }
  }
  mix.v = mixRandom(); mix.busy = false;
  if (navigator.vibrate) navigator.vibrate(40);
  if (ui.tab === 'mix') render();
}
function mixShow(k) {
  const v = mix.v[k];
  if (!v) return k === 'mode' ? '' : k[0] === 't' ? 'vybere si sám' : 'nic';
  return k === 'mode' ? MODES[v].label : v;
}
function viewMix() {
  if (!mix) mix = { v: planOf() || { ...blankPlan(), mode: '10' }, lock: {} };
  return `
  <div class="title sub"><button class="backb" data-a="back-home" aria-label="Zpět na Domů">${icon('back')}</button>Balíček <em>zápasu</em></div>
  <div class="wrap">
    <p class="lead">Vylosujte si celý zápas naráz, nebo každou věc vyberte ručně. Zámek drží řádek při dalším losování.</p>
    <button class="btn" data-a="mix-all">${icon('dice')}Vylosovat všechno</button>
    <div class="card mxs">
      ${MIX_ROWS.map(([k, label]) => `<div class="mx ${mix.lock[k] ? 'lk' : ''} ${mix.v[k] ? '' : 'nil'}">
        <button class="mx-t" data-a="mix-pick" data-v="${k}"><span>${label()}</span><b>${k[0] === 't' && mix.v[k] ? teamBadge(mix.v[k], 'sm') + ' ' : ''}${esc(mixShow(k))}</b></button>
        <button class="mx-b" data-a="mix-roll" data-v="${k}" aria-label="Losovat: ${label()}">${icon('dice')}</button>
        <button class="mx-b ${mix.lock[k] ? 'on' : ''}" data-a="mix-lock" data-v="${k}" aria-label="${mix.lock[k] ? 'Odemknout' : 'Zamknout'}: ${label()}" aria-pressed="${!!mix.lock[k]}">${icon(mix.lock[k] ? 'lock' : 'unlock')}</button>
      </div>`).join('')}
    </div>
    <button class="card toggle" data-a="pack-toggle" data-v="chill">
      <span><b>Zhulená edice</b><span class="small mut" style="display:block">Přidá pohodové situace, tresty a odměny.</span></span>
      <span class="sw ${data.settings.chill ? 'on' : ''}"></span>
    </button>
    <button class="btn blue" data-a="mix-use">Tohle hrajeme</button>
    <p class="small mut" style="text-align:center">Po zápisu výsledku dostane poražený trest a vítěz odměnu samy.</p>
  </div>`;
}
function mixPick(k) {
  if (k[0] === 't') { openTeamPicker({ kind: 'mix', p: +k[1] }); return; }
  const pool = mixPool(k), cur = mix.v[k];
  const lab = MIX_ROWS.find(r => r[0] === k)[1]();
  showModal(`<h3>${lab}</h3>
    ${k === 'mode' ? '' : `<input class="field" id="mixCustom" maxlength="120" placeholder="Napiš vlastní" value="${pool.includes(cur) ? '' : esc(cur)}">
    <button class="btn ghost" data-a="mix-custom" data-v="${k}">Použít vlastní text</button>`}
    <div class="plist">${pool.map((t, i) => `<button class="${t === cur ? 'on' : ''}" data-a="mix-set" data-v="${k}" data-i="${i}">${esc(k === 'mode' ? MODES[t].label : t)}</button>`).join('')}</div>
    ${k === 'mode' ? '' : `<button class="btn ghost" data-a="mix-set" data-v="${k}" data-i="-1">Nic</button>`}
    <button class="btn ghost" data-a="modal-close">Zavřít</button>`);
}

/* =========================================================
   RIVALITY CUP — turnaj pavoukem
   tour = { id, date, mode, prize, stake, teams:[{ n, o }], rounds:[[{ a, b, s, w, bye, mid, steal }]], done, champ, winner }
   Každý tým má majitele. Zápas hrajete vždy proti sobě; když se potkají dva týmy
   jednoho majitele, soupeř nastoupí za ten druhý jako žoldák a při výhře mu tým zůstane.
   Pohár bere majitel týmu, který vyhraje finále.
   ========================================================= */
const TOUR_SIZES = [4, 6, 8, 10, 12, 16];
const TOUR_XP = 150;
let tourDraft = null;   // { n, mode, group, teams:[...], prize, stake }

const activeTour = () => data.tours.find(t => !t.done);
const doneTours = () => data.tours.filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
const cupTally = () => [0, 1].map(p => data.tours.filter(t => t.done && t.winner === p).length);
const tourCtl = (t, mt) => { const oa = t.teams[mt.a].o, ob = t.teams[mt.b].o; return oa !== ob ? [oa, ob] : [oa, 1 - oa]; };
function roundName(t, r) {
  const n = t.rounds[r].length;
  if (r === 0 && t.rounds[0].some(m => m.bye)) return 'Předkolo';
  return { 1: 'Finále', 2: 'Semifinále', 4: 'Čtvrtfinále', 8: 'Osmifinále' }[n] || `${r + 1}. kolo`;
}
const tourReady = mt => mt.a != null && mt.b != null && mt.w == null && !mt.bye;
function tourNext(t) {
  for (let r = 0; r < t.rounds.length; r++) for (let i = 0; i < t.rounds[r].length; i++) if (tourReady(t.rounds[r][i])) return { r, i };
  return null;
}

/** Pohár nakreslený jako SVG (zlatý, s uchy a podstavcem). */
function trophySvg(cls = '') {
  return `<svg class="trophy ${cls}" viewBox="0 0 120 150" aria-hidden="true">
    <path class="tr-h" d="M30 26H13c0 26 8 40 24 44M90 26h17c0 26-8 40-24 44"/>
    <path class="tr-c" d="M27 12h66c0 44-10 68-33 74C37 80 27 56 27 12z"/>
    <path class="tr-s" d="M40 20c0 30 5 46 14 54"/>
    <path class="tr-c" d="M53 86h14l3 22H50z"/>
    <path class="tr-b" d="M36 108h48l6 16H30z"/>
    <path class="tr-p" d="M24 124h72v16H24z"/>
    <path class="tr-k" d="m60 30 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z"/>
  </svg>`;
}

function tourStartDraft() {
  tourDraft = { n: 10, mode: '10', group: 'nhl', teams: Array(10).fill(''), prize: '', stake: '' };
  render(); window.scrollTo(0, 0);
}
function tourResize(n) {
  const t = tourDraft.teams.filter(Boolean).slice(0, n);
  tourDraft.n = n; tourDraft.teams = [...t, ...Array(n - t.length).fill('')];
}
function tourFill() {
  const used = new Set(tourDraft.teams.filter(Boolean));
  let pool = shuffle(groupPool(tourDraft.group).filter(n => !used.has(n)));
  tourDraft.teams = tourDraft.teams.map(t => t || pool.pop() || '');
}

/** Postaví pavouka. Sudé sloty patří hráči 1, liché hráči 2; první zápasy jsou pokud možno proti sobě. */
function tourCreate(d) {
  const teams = d.teams.map((n, i) => ({ n, o: i % 2 }));
  const N = teams.length, mine = p => shuffle(teams.map((t, i) => i).filter(i => teams[i].o === p));
  let S = 4; while (S < N) S *= 2;
  const J = mine(0), B = mine(1), real = N - S / 2, first = [];
  for (let i = real; i < N / 2; i++) first.push({ a: J[i], bye: true }, { a: B[i], bye: true });
  for (let i = 0; i < real; i++) first.push({ a: J[i], b: B[i] });
  const rounds = [first];
  for (let n = S / 4; n >= 1; n /= 2) rounds.push(Array.from({ length: n }, () => ({})));
  const t = { id: uid(), date: nowISO(), mode: d.mode, prize: d.prize.trim(), stake: d.stake.trim(), teams, rounds, done: false };
  first.forEach((m, i) => { if (m.bye) { m.w = 0; rounds[1][i >> 1][i % 2 ? 'b' : 'a'] = m.a; } });
  return t;
}

/** Zapíše výsledek zápasu do pavouka. Volá se při uložení nového zápasu s m.tour. */
function tourApply(m) {
  const t = data.tours.find(x => x.id === m.tour.id);
  const mt = t && !t.done && t.rounds[m.tour.r]?.[m.tour.i];
  if (!mt || !tourReady(mt)) return;
  const ctl = tourCtl(t, mt);
  mt.s = [m.s[ctl[0]], m.s[ctl[1]]]; mt.mid = m.id;
  const side = mt.s[0] > mt.s[1] ? 0 : 1, wt = side ? mt.b : mt.a, pw = ctl[side];
  mt.w = side;
  if (t.teams[wt].o !== pw) {
    t.teams[wt].o = pw; mt.steal = true;
    celebrate({ kind: 'red', ic: icon('jersey'), k: 'Krádež týmu', t: t.teams[wt].n, s: `${rawNm(pw)} vyhrál jako žoldák a tým si nechává.` });
  }
  if (m.tour.r < t.rounds.length - 1) { t.rounds[m.tour.r + 1][m.tour.i >> 1][m.tour.i % 2 ? 'b' : 'a'] = wt; return; }
  // finále
  const w = t.teams[wt].o;
  Object.assign(t, { done: true, doneAt: nowISO(), champ: wt, winner: w });
  data.xpAdj.push({ id: `tour-xp-${t.id}`, p: w, xp: TOUR_XP, reason: 'Rivality Cup', date: t.doneAt });
  const n = cupTally()[w];
  celebrate({ kind: 'gold', ic: trophySvg('big'), k: 'Rivality Cup', t: rawNm(w), s: `Pohár získal s týmem ${t.teams[wt].n}. Je to jeho ${n}. pohár, +${TOUR_XP} XP.`, confetti: true });
  if (t.prize) data.rewards.push({ id: `tour-${t.id}`, p: w, text: t.prize, source: 'Rivality Cup', date: t.doneAt, done: false });
  if (t.stake) addPenalty(1 - w, t.stake, 'Rivality Cup');
}

function tourOpenMatch(r, i) {
  const t = activeTour(), mt = t?.rounds[r]?.[i];
  if (!mt) return;
  if (mt.w != null) { toast('🏒', roundName(t, r), 'Tenhle zápas je odehraný'); return; }
  if (!tourReady(mt)) { toast('⏳', roundName(t, r), 'Soupeř ještě není známý'); return; }
  const ctl = tourCtl(t, mt), A = t.teams[mt.a], B = t.teams[mt.b], merc = A.o === B.o;
  const side = (tm, p) => `<div><small>${nm(p)}</small><span class="pl-t">${teamBadge(tm.n, 'sm')}<b>${esc(tm.n)}</b></span></div>`;
  showModal(`<h3>${roundName(t, r)}</h3>
    <div class="pl-vs">${side(A, ctl[0])}${side(B, ctl[1])}</div>
    ${merc ? `<p class="small">Oba týmy patří hráči ${nm(A.o)}. ${nm(ctl[1])} proto hraje za ${esc(B.n)} jako žoldák. Když vyhraje, tým mu zůstane.</p>` : ''}
    <p class="small mut">Hraje se ${MODES[t.mode].label}. Po zápase sem zapište výsledek.</p>
    <button class="btn" data-a="tm-go" data-r="${r}" data-i="${i}">Zapsat výsledek</button>
    <button class="btn ghost" data-a="modal-close">Zavřít</button>`);
}
function tourPlay(r, i) {
  const t = activeTour(), mt = t.rounds[r][i], ctl = tourCtl(t, mt);
  hideModal();
  openForm(null, { fresh: true });
  form.mode = t.mode; form.series = 0; form.s = [0, 0]; form.rounds = [];
  form.teams = ['', '']; form.teams[ctl[0]] = t.teams[mt.a].n; form.teams[ctl[1]] = t.teams[mt.b].n;
  form.tour = { id: t.id, r, i };
  renderForm();
}

function bracket(t) {
  const row = (ti, side, mt) => {
    if (ti == null) return `<div class="bm-r tbd"><span class="bm-n">čeká na vítěze</span></div>`;
    const tm = t.teams[ti];
    return `<div class="bm-r ${mt.w === side ? 'w' : mt.w != null ? 'l' : ''}">${teamBadge(tm.n, 'sm')}<span class="bm-n">${esc(tm.n)}</span><i class="own o${tm.o}" title="${nm(tm.o)}">${esc(rawNm(tm.o).slice(0, 1).toUpperCase())}</i><b>${mt.s ? mt.s[side] : ''}</b></div>`;
  };
  return `<div class="brk" tabindex="0" aria-label="Pavouk turnaje">${t.rounds.map((round, r) => {
    const list = round.map((mt, i) => [mt, i]).filter(([mt]) => !mt.bye);
    return `<div class="brk-c"><h3>${roundName(t, r)}</h3><div class="brk-m">${list.map(([mt, i]) =>
      `<button class="bm ${tourReady(mt) ? 'go' : ''}" data-a="tm" data-r="${r}" data-i="${i}">${row(mt.a, 0, mt)}${row(mt.b, 1, mt)}${mt.steal ? '<span class="bm-x">tým ukraden</span>' : ''}</button>`).join('')}</div></div>`;
  }).join('')}</div>`;
}

function tallyLine() {
  const c = cupTally();
  return `<div class="tally"><div><span>${nm(0)}</span><b>${c[0]}</b></div><i>poháry</i><div><span>${nm(1)}</span><b>${c[1]}</b></div></div>`;
}

function viewCup() {
  const t = activeTour(), d = tourDraft, hist = doneTours();
  const head = `<div class="title sub"><button class="backb" data-a="back-home" aria-label="Zpět na Domů">${icon('back')}</button>Rivality <em>Cup</em></div>`;
  if (d) {
    const full = d.teams.every(Boolean), uniq = new Set(d.teams.filter(Boolean)).size === d.teams.filter(Boolean).length;
    const slot = i => `<button class="tsel" data-a="td-slot" data-v="${i}">${d.teams[i] ? teamBadge(d.teams[i], 'sm') : '<span class="tbadge custom sm">?</span>'}<span class="n">${d.teams[i] ? esc(d.teams[i]) : 'Vybrat tým'}</span></button>`;
    return `${head}<div class="wrap">
      <div class="card"><h2 class="sect">Nový turnaj</h2>
        <label class="lbl">Kolik týmů</label>
        <div class="seg tight">${TOUR_SIZES.map(n => `<button class="${d.n === n ? 'on' : ''}" data-a="td-n" data-v="${n}">${n}</button>`).join('')}</div>
        <label class="lbl">Co se hraje</label>
        <div class="seg tight">${MODE_ORDER.map(k => `<button class="${d.mode === k ? 'on' : ''}" data-a="td-mode" data-v="${k}">${MODES[k].label}</button>`).join('')}</div>
      </div>
      <div class="card"><h2 class="sect">Týmy</h2>
        <p class="small mut" style="margin:4px 0 10px">Každý má ${d.n / 2} ${plural(d.n / 2, 'tým', 'týmy', 'týmů')}. Ťukni na políčko a vyber, nebo nech zbytek vylosovat.</p>
        <div class="td"><div><h3>${nm(0)}</h3>${d.teams.map((x, i) => i % 2 ? '' : slot(i)).join('')}</div><div><h3>${nm(1)}</h3>${d.teams.map((x, i) => i % 2 ? slot(i) : '').join('')}</div></div>
        <div class="seg" style="margin-top:12px">${[['nhl', 'NHL'], ['int', 'Reprezentace'], ['all', 'Vše']].map(([v, l]) => `<button class="${d.group === v ? 'on' : ''}" data-a="td-grp" data-v="${v}">${l}</button>`).join('')}</div>
        <div class="pl-a"><button class="pill" data-a="td-fill">${icon('dice')}Vylosovat ${d.teams.some(Boolean) ? 'zbytek' : 'týmy'}</button><button class="pill no" data-a="td-clear">Vyprázdnit</button></div>
        ${uniq ? '' : '<p class="tiewarn" style="margin-top:8px">Jeden tým je tam dvakrát.</p>'}
      </div>
      <div class="card"><h2 class="sect">O co se hraje</h2>
        <label class="lbl" for="tdPrize">Cena pro držitele poháru</label>
        <div class="inrow"><input class="field" id="tdPrize" maxlength="100" placeholder="třeba: poražený platí pizzu" value="${esc(d.prize)}"><button class="mx-b" data-a="td-roll" data-v="prize" aria-label="Vylosovat cenu">${icon('dice')}</button></div>
        <label class="lbl" for="tdStake">Trest pro poraženého</label>
        <div class="inrow"><input class="field" id="tdStake" maxlength="100" placeholder="třeba: uklízí po turnaji" value="${esc(d.stake)}"><button class="mx-b" data-a="td-roll" data-v="stake" aria-label="Vylosovat trest">${icon('dice')}</button></div>
      </div>
      <button class="btn" data-a="td-start" ${full && uniq ? '' : 'disabled'}>Rozlosovat pavouka</button>
      <button class="btn ghost" data-a="td-cancel">Zrušit</button>
    </div>`;
  }
  if (t) {
    const nx = tourNext(t), mine = [0, 1].map(p => t.teams.filter(x => x.o === p).length);
    const left = t.rounds.flat().filter(m => !m.bye && m.w == null).length;
    return `${head}
    <section class="cuph">${trophySvg()}<div><h2>${left === 1 ? 'Zbývá finále' : `Zbývá ${left} ${plural(left, 'zápas', 'zápasy', 'zápasů')}`}</h2>
      <p>${t.teams.length} týmů, ${MODES[t.mode].label}. Pohár bere majitel vítěze finále.</p></div></section>
    ${bracket(t)}
    <div class="wrap">
      ${nx ? `<button class="btn" data-a="tm" data-r="${nx.r}" data-i="${nx.i}">Další zápas: ${roundName(t, nx.r)}</button>` : ''}
      <div class="card">
        <div class="pl-r"><span>Týmy ${nm(0)} : ${nm(1)}</span><b>${mine[0]} : ${mine[1]}</b></div>
        ${t.prize ? `<div class="pl-r"><span>Cena</span><b>${esc(t.prize)}</b></div>` : ''}
        ${t.stake ? `<div class="pl-r"><span>Poražený</span><b>${esc(t.stake)}</b></div>` : ''}
        <p class="small mut" style="margin-top:8px">Písmeno u týmu je majitel. Potkají-li se dva týmy jednoho majitele, soupeř hraje za druhý jako žoldák a při výhře mu tým zůstane.</p>
      </div>
      <button class="btn danger" data-a="cup-cancel">Zrušit turnaj</button>
    </div>`;
  }
  return `${head}
    <section class="cuph">${trophySvg()}<div><h2>${hist.length ? `Pohár drží ${nm(hist[0].winner)}` : 'Pohár čeká na prvního držitele'}</h2>
      <p>Vyberte týmy, rozlosujte pavouka a hrajte až do finále.</p></div></section>
    <div class="wrap">
      ${tallyLine()}
      <button class="btn" data-a="cup-new">Nový turnaj</button>
      <div class="card"><h2 class="sect">Jak se hraje</h2>
        <ol class="howto"><li>Každý dostane půlku týmů. Vyberete si je sami, nebo je vylosuje appka.</li>
        <li>Každý zápas hrajete proti sobě a postupuje vítězný tým.</li>
        <li>Zápasy se počítají i do XP, levelů a statistik.</li>
        <li>Majitel vítěze finále bere pohár, ${TOUR_XP} XP a cenu. Poražený dostane trest.</li></ol>
      </div>
      ${hist.length ? `<div class="card"><h2 class="sect">Síň pohárů</h2>${hist.map(x => `<div class="hof">${trophySvg('sm')}
        <div><b>${nm(x.winner)}</b><span>${fmtDate(x.doneAt)} · ${x.teams.length} týmů · ${MODES[x.mode].label}</span></div>
        <span class="pl-t">${teamBadge(x.teams[x.champ].n, 'sm')}</span></div>`).join('')}</div>` : ''}
    </div>`;
}

/** Karta na Domů: běžící turnaj, nebo počty pohárů. */
function tourHomeCard() {
  const t = activeTour(), c = cupTally();
  if (t) {
    const nx = tourNext(t), mt = nx && t.rounds[nx.r][nx.i];
    return `<button class="card tourc" data-a="cup-open">${trophySvg('sm')}<span><b>Rivality Cup běží</b>
      <small>${nx ? `${roundName(t, nx.r)}: ${esc(t.teams[mt.a].n)} proti ${esc(t.teams[mt.b].n)}` : 'Otevřít pavouka'}</small></span></button>`;
  }
  if (!c[0] && !c[1]) return '';
  return `<button class="card tourc" data-a="cup-open">${trophySvg('sm')}<span><b>Rivality Cup</b><small>${nm(0)} ${c[0]} : ${c[1]} ${nm(1)} na poháry</small></span></button>`;
}

/* ---------- Výběr týmu pro plán, balíček a turnaj (volá app.js) ---------- */
function plusPickTitle(kind, p) {
  if (kind === 'tour') return `Tým do turnaje · ${nm(p % 2)}`;
  return kind === 'plan' || kind === 'mix' ? `Tým · ${nm(p)}` : '';
}
function plusPickCurrent(kind, p) {
  if (kind === 'tour') return tourDraft?.teams[p] || '';
  if (kind === 'mix') return mix?.v['t' + p] || '';
  return kind === 'plan' ? planOf()?.['t' + p] || '' : '';
}
function plusPicked(kind, p, name) {
  if (kind === 'tour' && tourDraft) { tourDraft.teams[p] = name; render(); return true; }
  if (kind === 'mix' && mix) { mix.v['t' + p] = name; render(); return true; }
  if (kind === 'plan') { setPlan({ ['t' + p]: name }); drawTeamsStart(); return true; }
  return false;
}

/* ---------- Nastavení: edice a jejich položky ---------- */
function setPacksCard() {
  const S = data.settings;
  const tog = (k, title, sub, on) => `<button class="toggle" data-a="pack-toggle" data-v="${k}"><span><b>${title}</b><span class="small mut" style="display:block">${sub}</span></span><span class="sw ${on ? 'on' : ''}"></span></button>`;
  const items = k => `<details class="pk"><summary>${PACKS[k].label}: ${PACKS[k].pun.length} trestů, ${PACKS[k].rew.length} odměn</summary>
    ${[['pun', 'Tresty'], ['rew', 'Odměny']].map(([kind, l]) => `<h4>${l}</h4>${PACKS[k][kind].map(t =>
      `<button class="pk-i ${isOff(t) ? 'off' : ''}" data-a="item-off" data-v="${esc(t)}" aria-pressed="${!isOff(t)}"><span>${esc(t)}</span><i>${isOff(t) ? 'vypnuto' : 'hraje'}</i></button>`).join('')}`).join('')}</details>`;
  return `<div class="card"><h2 class="sect">Edice</h2>
    <p class="small mut" style="margin:4px 0 6px">Edice přidávají tresty a odměny do kola. Co se vám nelíbí, vypněte ťuknutím.</p>
    ${tog('extra', 'Nové tresty a odměny', 'Hrají se pořád.', S.extraOn !== false)}
    ${tog('xmas', 'Vánoční edice', cupActive() ? `Hraje se do ${fmtDate(CUP.to + 'T12:00:00')}.` : 'Mimo Vánoce se nehraje.', cupActive() && S.xmasOn !== false)}
    ${tog('chill', 'Zhulená edice', 'Pohodové tresty, odměny a situace.', !!S.chill)}
    ${Object.keys(PACKS).map(items).join('')}
  </div>
  <div class="card"><h2 class="sect">Vlastní herní situace</h2>
    <p class="small mut" style="margin:4px 0 8px">Jeden řádek je jedna situace. Točí se spolu s těmi z appky.</p>
    <textarea class="field" id="sitList" rows="5">${esc((S.mySit || []).join('\n'))}</textarea>
  </div>`;
}

/* =========================================================
   OVLÁDÁNÍ nových tlačítek
   ========================================================= */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const a = el.dataset.a, v = el.dataset.v;
  switch (a) {
    case 'back-home': tourDraft = null; ui.tab = 'home'; render(); window.scrollTo(0, 0); break;

    /* plán, týmy, situace */
    case 'plan-clear': data.plan = null; persist(); render(); break;
    case 'draw-teams': drawTeamsStart(); break;
    case 'dt-grp': teamDraw.group = v; drawTeamsStart(); break;
    case 'dt-go': drawTeams(); break;
    case 'dt-pick': openTeamPicker({ kind: 'plan', p: +v }); break;
    case 'draw-sit': drawSituation(); break;

    /* balíček zápasu */
    case 'mix-open': mixOpen(); break;
    case 'mix-all': mixRollAll(); break;
    case 'mix-roll': {
      if (v === 'mode') { mix.v.mode = MODE_ORDER[(MODE_ORDER.indexOf(mix.v.mode) + 1 + rnd(MODE_ORDER.length - 1)) % MODE_ORDER.length]; render(); break; }
      const pool = mixPool(v).filter(t => t !== mix.v[v]);
      if (!pool.length) { toast('⚠️', 'Nic k losování', 'Pro tenhle mód tu nic není', true); break; }
      mix.v[v] = pickOne(pool); render(); break;
    }
    case 'mix-lock': mix.lock[v] = !mix.lock[v]; render(); break;
    case 'mix-pick': mixPick(v); break;
    case 'mix-set': mix.v[v] = +el.dataset.i < 0 ? '' : mixPool(v)[+el.dataset.i]; hideModal(); render(); break;
    case 'mix-custom': { const t = document.getElementById('mixCustom').value.trim(); if (t) { mix.v[v] = t; hideModal(); render(); } break; }
    case 'mix-use': data.drawnMode = null; data.plan = { ...mix.v }; mix = null; persist(); ui.tab = 'home'; render(); window.scrollTo(0, 0);
      toast('✅', 'Balíček platí', 'Odehrajte zápas a zapište výsledek'); break;

    /* edice */
    case 'pack-toggle': {
      const S = data.settings;
      if (v === 'chill') S.chill = !S.chill;
      else if (v === 'extra') S.extraOn = S.extraOn === false;
      else if (cupActive()) S.xmasOn = S.xmasOn === false;
      persist(); render(); break;
    }
    case 'item-off': {
      const S = data.settings, open = [...document.querySelectorAll('details.pk')].map(d => d.open);
      S.off = isOff(v) ? S.off.filter(t => t !== v) : [...(S.off || []), v];
      persist(); render();
      document.querySelectorAll('details.pk').forEach((d, i) => { d.open = !!open[i]; });
      break;
    }

    /* Rivality Cup */
    case 'cup-open': ui.tab = 'cup'; render(); window.scrollTo(0, 0); break;
    case 'cup-new': tourStartDraft(); break;
    case 'td-n': tourResize(+v); render(); break;
    case 'td-mode': tourDraft.mode = v; render(); break;
    case 'td-grp': tourDraft.group = v; render(); break;
    case 'td-slot': openTeamPicker({ kind: 'tour', p: +v }); break;
    case 'td-fill': tourFill(); render(); break;
    case 'td-clear': tourDraft.teams = tourDraft.teams.map(() => ''); render(); break;
    case 'td-cancel': tourDraft = null; render(); break;
    case 'td-roll': { const l = v === 'prize' ? rewardList() : punishList(); if (l.length) { tourDraft[v] = pickOne(l); render(); } break; }
    case 'td-start': {
      const t = tourCreate(tourDraft);
      data.tours.push(t); tourDraft = null; persist(); render(); window.scrollTo(0, 0);
      celebrate({ kind: 'gold', ic: trophySvg('big'), k: 'Rivality Cup', t: 'Pavouk je rozlosovaný', s: `${t.teams.length} týmů, hraje se ${MODES[t.mode].label}.` });
      break;
    }
    case 'tm': tourOpenMatch(+el.dataset.r, +el.dataset.i); break;
    case 'tm-go': tourPlay(+el.dataset.r, +el.dataset.i); break;
    case 'cup-cancel': {
      const t = activeTour();
      if (t && await confirmBox('Zrušit rozehraný turnaj? Odehrané zápasy zůstanou v historii, pavouk zmizí.', 'Zrušit turnaj')) {
        data.tours = data.tours.filter(x => x.id !== t.id); markDeleted(t.id); persist(); render();
      }
      break;
    }
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'tdPrize' && tourDraft) tourDraft.prize = t.value;
  else if (t.id === 'tdStake' && tourDraft) tourDraft.stake = t.value;
  else if (t.id === 'sitList') { data.settings.mySit = t.value.split('\n').map(x => x.trim()).filter(Boolean); persist(); }
});
