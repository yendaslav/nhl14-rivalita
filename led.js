/* =========================================================
   NHL 14 RIVALITA — LED
   Úvodní kluziště s fotkami, role, odznáčky, zajímavosti,
   přehled sezóny a nová sekce odznaků.
   Načítá se před app.js; funkce se volají až po jeho načtení.
   ========================================================= */

/* ---------- Role: podle posledních 5 zápasů ---------- */
function formOf(comp, p) {
  const last = comp.sorted.slice(-5), real = last.filter(m => !isSeries(m)), n = real.length || 1;
  return {
    n: real.length,
    gf: real.reduce((a, m) => a + m.s[p], 0) / n,
    ga: real.reduce((a, m) => a + m.s[1 - p], 0) / n,
    close: last.filter(m => m.s[p] < m.s[1 - p] && (m.ot || m.s[1 - p] - m.s[p] === 1)).length,
  };
}
// [název, proč, podmínka]. Bere se první, která sedí.
const ROLES_GOOD = [
  ['Král ledu', 'pět výher v řadě', s => s.cur >= 5],
  ['Rozjetá rolba', 'tři výhry v řadě', s => s.cur >= 3],
  ['Ostřelovač', 'pět a víc gólů na zápas', (s, f) => f.n >= 3 && f.gf >= 5],
  ['Zeď', 'pouští nejvýš dva góly', (s, f) => f.n >= 3 && f.ga <= 2],
  ['Hráč', 'lepší forma', () => true],
];
const ROLES_BAD = [
  ['Čistič laviček', 'pět proher v řadě', s => s.cur <= -5],
  ['Pytel na góly', 'dostává šest a víc gólů', (s, f) => f.n >= 3 && f.ga >= 6],
  ['Bez nábojů', 'dává nejvýš dva góly', (s, f) => f.n >= 3 && f.gf <= 2],
  ['Smolař', 'prohry o gól', (s, f) => f.close >= 2],
  ['Sráč', 'horší forma', () => true],
];
function roleInfo(comp, p) {
  const side = roleOf(comp, p);
  if (!side) return comp.sorted.length ? { kind: 'none', name: 'Na vážkách', why: 'vyrovnaná forma' } : { kind: 'none', name: 'Nováček', why: 'ještě nehrál' };
  const r = (side === 'hrac' ? ROLES_GOOD : ROLES_BAD).find(x => x[2](comp.st[p], formOf(comp, p)));
  return { kind: side, name: r[0], why: r[1] };
}

/* ---------- Odznáčky u jména: dlouhodobé vlastnosti ---------- */
function traitsOf(comp, p) {
  const s = comp.st[p], o = comp.st[1 - p], t = [];
  const add = (ok, name) => { if (ok) t.push(name); };
  add(s.cups > 0, s.cups > 1 ? `${s.cups}× pohár` : 'Držitel poháru');
  const past = Object.keys(comp.seasons).filter(k => k < monthKey(nowISO())).sort();
  add(past.length && comp.seasons[past.at(-1)].champ === p, 'Šampion měsíce');
  add(s.byMode.SO.w >= 3 && s.byMode.SO.w > o.byMode.SO.w, 'Nájezdový mág');
  add(s.otW >= 2 && s.otW > o.otW, 'Král prodloužení');
  add(s.skillTotal >= 5 && s.skillTotal > o.skillTotal, 'Kouzelník');
  add(s.chDone >= 3 && s.chDone > o.chDone, 'Plnič výzev');
  add(data.penalties.filter(x => x.loser === p && !x.done).length >= 2, 'Trestanec');
  const net = ledgerBalance();
  add(net !== 0 && (net > 0 ? 0 : 1) === p, 'Dlužník');
  return t.slice(0, 3);
}

/* ---------- Zajímavosti ---------- */
function teamRecords(comp) {
  const r = [{}, {}];
  for (const m of comp.sorted) for (const p of [0, 1]) {
    const t = m.teams?.[p]; if (!t) continue;
    const x = r[p][t] = r[p][t] || { w: 0, n: 0 };
    x.n++; if (m.s[p] > m.s[1 - p]) x.w++;
  }
  return r;
}
function factsOf(comp) {
  const all = comp.sorted, [a, b] = comp.st, f = [];
  if (!all.length) return ['Zapište první zápas a začnou se tu sypat zajímavosti.'];
  const real = all.filter(m => !isSeries(m));
  const zap = n => plural(n, 'zápas', 'zápasy', 'zápasů');
  const last = all.slice(-5), w0 = last.filter(m => m.s[0] > m.s[1]).length, w1 = last.length - w0;
  if (last.length >= 3 && w0 !== w1) f.push(`${nm(w0 > w1 ? 0 : 1)} vyhrál ${Math.max(w0, w1)} z posledních ${last.length} zápasů.`);
  for (const p of [0, 1]) if (comp.st[p].cur >= 2) f.push(`${nm(p)} jede sérii ${comp.st[p].cur} výher v řadě.`);
  const bigP = (a.big?.diff || 0) >= (b.big?.diff || 0) ? 0 : 1;
  if (comp.st[bigP].big) f.push(`Nejvyšší výhra v historii: ${nm(bigP)} ${comp.st[bigP].big.score}.`);
  const avg = s => s.goalGames ? s.gf / s.goalGames : 0;
  if (real.length >= 3) { const p = avg(a) >= avg(b) ? 0 : 1; f.push(`${nm(p)} dává průměrně ${avg(comp.st[p]).toFixed(1).replace('.', ',')} gólu na zápas.`); }
  if (a.gf + b.gf >= 10) f.push(`Dohromady jste nastříleli ${a.gf + b.gf} gólů.`);
  const one = real.filter(m => Math.abs(m.s[0] - m.s[1]) === 1).length;
  if (one >= 2) f.push(`Zápasy o jediný gól: ${one} z celkem ${real.length}.`);
  if (a.otW + b.otW > 0) f.push(`Prodloužení a nájezdy: ${nm(0)} ${a.otW} : ${b.otW} ${nm(1)}.`);
  const rec = teamRecords(comp);
  for (const p of [0, 1]) {
    const list = Object.entries(rec[p]);
    const sure = list.filter(([, x]) => x.n >= 2 && x.w === x.n).sort((x, y) => y[1].n - x[1].n)[0];
    const curse = list.filter(([, x]) => x.n >= 2 && x.w === 0).sort((x, y) => y[1].n - x[1].n)[0];
    const fav = list.sort((x, y) => y[1].n - x[1].n)[0];
    if (sure) f.push(`${nm(p)} za ${esc(sure[0])} ještě neprohrál (${sure[1].n} ${zap(sure[1].n)}).`);
    if (curse) f.push(`${nm(p)} za ${esc(curse[0])} ještě nevyhrál (${curse[1].n} ${zap(curse[1].n)}).`);
    if (fav && fav[1].n >= 3) f.push(`Nejoblíbenější tým: ${nm(p)} hrál ${fav[1].n}× za ${esc(fav[0])}.`);
  }
  const days = ['v neděli', 'v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu'], byDay = {};
  for (const m of all) { const d = new Date(m.date).getDay(), x = byDay[d] = byDay[d] || [0, 0]; x[m.s[0] > m.s[1] ? 0 : 1]++; }
  for (const d in byDay) { const [x, y] = byDay[d]; if (x + y >= 3 && (x === 0 || y === 0)) f.push(`${days[d][0].toUpperCase() + days[d].slice(1)} zatím vždycky vyhrál ${nm(x ? 0 : 1)}.`); }
  if (a.xp !== b.xp) f.push(`V XP vede ${nm(a.xp > b.xp ? 0 : 1)} o ${fmtNum(Math.abs(a.xp - b.xp))}.`);
  for (const p of [0, 1]) { const lv = comp.st[p].lv; if (lv.need - lv.into <= 60) f.push(`${nm(p)} má do levelu ${lv.lvl + 1} už jen ${lv.need - lv.into} XP.`); }
  if (a.skillTotal + b.skillTotal >= 3) f.push(`Skill shoty: ${nm(0)} ${a.skillTotal} : ${b.skillTotal} ${nm(1)}.`);
  const past = Object.keys(comp.seasons).filter(k => k < monthKey(nowISO())).sort().at(-1);
  if (past) { const s = comp.seasons[past]; f.push(s.champ === null ? `Sezóna ${monthName(past)} skončila remízou ${s.w[0]} : ${s.w[1]}.` : `Sezónu ${monthName(past)} vyhrál ${nm(s.champ)} ${s.w[s.champ]} : ${s.w[1 - s.champ]}.`); }
  return f;
}
let factIdx = Math.floor(Date.now() / 6e4);
function factCard(comp) {
  const f = factsOf(comp), i = factIdx % f.length;
  return `<section class="card fact"><div class="fact-h"><h2 class="sect">Věděli jste?</h2><span>${i + 1} / ${f.length}</span></div>
    <p>${f[i]}</p>${f.length > 1 ? `<button class="pill" data-a="fact-next">Další zajímavost</button>` : ''}</section>`;
}

/* ---------- Úvod: kluziště s fotkami ---------- */
function quipOf(comp) {
  const n = comp.sorted.length;
  if (!n) return ['Rivalita začíná', 'kdo dá první gól?'];
  const head = comp.leader === null ? 'Vyrovnáno' : `Vede ${nm(comp.leader)} o ${Math.abs(comp.lead)}`;
  const m = comp.sorted.at(-1), w = m.s[0] > m.s[1] ? 0 : 1, hot = [0, 1].find(p => comp.st[p].cur >= 3);
  const tail = hot !== undefined ? `${nm(hot)} je k nezastavení`
    : m.ot ? 'naposledy rozhodlo prodloužení'
    : !isSeries(m) && Math.abs(m.s[0] - m.s[1]) >= 5 ? `naposledy to byl masakr, ${m.s[w]}:${m.s[1 - w]}`
    : `naposledy vyhrál ${nm(w)}`;
  return [head, `${n} ${plural(n, 'zápas', 'zápasy', 'zápasů')}, ${tail}`];
}
function homeRink(comp) {
  const side = p => {
    const s = comp.st[p], r = roleInfo(comp, p), tr = traitsOf(comp, p);
    return `<div class="rk-p p${p}">
      ${screenOf(p)}
      <span class="rk-n">${nameBadge(comp, p)}</span>
      <b class="rk-s ${s.w > 99 ? 'sm' : ''}">${s.w}</b>
      <span class="role ${r.kind}">${r.name}</span>
      <small class="rk-w">${r.why}</small>
      <div class="rk-l"><b>Level ${s.lv.lvl}${s.lv.prestige ? ` ★${s.lv.prestige}` : ''}</b><span>${fmtNum(s.lv.into)} / ${fmtNum(s.lv.need)} XP</span></div>
      <div class="xpb"><i style="width:${s.lv.pct}%"></i></div>
      <small class="rk-t">${levelTitle({ ...s.lv, prestige: 0 })}</small>
      ${tr.length ? `<div class="rk-tr">${tr.map(x => `<i>${x}</i>`).join('')}</div>` : ''}
    </div>`;
  };
  const [head, tail] = quipOf(comp);
  return `<div class="hero-ph" role="img" aria-label="Společná fotka"></div><section class="rink">
    <i class="rl b1"></i><i class="rl b2"></i><i class="rl c"></i><i class="rl o"></i>
    <div class="rk-g">${side(0)}${side(1)}</div>
    <p class="rk-q"><b>${head}</b><span>${tail}</span></p>
  </section>`;
}

/* ---------- Sezóna: přehled jednoho měsíce ---------- */
function seasonStats(comp, key) {
  const ms = comp.sorted.filter(m => monthKey(m.date) === key);
  const st = [0, 1].map(() => ({ w: 0, gf: 0, ga: 0, n: 0, cur: 0, best: 0, big: null, ot: 0, teams: {} }));
  for (const m of ms) for (const p of [0, 1]) {
    const s = st[p], gf = m.s[p], ga = m.s[1 - p], win = gf > ga, ser = isSeries(m);
    if (!ser) { s.gf += gf; s.ga += ga; s.n++; }
    if (win) { s.w++; s.cur++; s.best = Math.max(s.best, s.cur); if (m.ot) s.ot++; if (!ser && (!s.big || gf - ga > s.big.d)) s.big = { d: gf - ga, t: `${gf}:${ga}` }; } else s.cur = 0;
    const t = m.teams?.[p]; if (t) s.teams[t] = (s.teams[t] || 0) + 1;
  }
  for (const s of st) s.fav = Object.entries(s.teams).sort((x, y) => y[1] - x[1])[0]?.[0] || '';
  return { ms, st };
}
function viewSeason(comp) {
  const keys = Object.keys(comp.seasons).sort(), key = keys.includes(ui.season) ? ui.season : keys.at(-1);
  const head = `<div class="title sub"><button class="backb" data-a="season-back" aria-label="Zpět na Statistiky">${icon('back')}</button><span>Sezó<em>na</em></span></div>`;
  if (!key) return `${head}<div class="wrap"><div class="card empty">Zatím žádná sezóna. Zapište první zápas.</div></div>`;
  const i = keys.indexOf(key), se = comp.seasons[key], { ms, st } = seasonStats(comp, key), live = key === monthKey(nowISO());
  const avg = s => s.n ? (s.gf / s.n).toFixed(1).replace('.', ',') : '–';
  const rows = [['Góly', st[0].gf, st[1].gf], ['Průměr gólů', avg(st[0]), avg(st[1]), st[0].n ? st[0].gf / st[0].n : 0, st[1].n ? st[1].gf / st[1].n : 0],
    ['Nejvyšší výhra', st[0].big?.t || '–', st[1].big?.t || '–', st[0].big?.d || 0, st[1].big?.d || 0], ['Nejdelší série', st[0].best, st[1].best],
    ['Výhry v prodloužení', st[0].ot, st[1].ot]];
  const inMonth = x => monthKey(x.date || '') === key;
  const pens = data.penalties.filter(inMonth), rews = data.rewards.filter(inMonth);
  const nav = (k, label, dir) => k ? `<button class="pill" data-a="season-open" data-v="${k}">${dir < 0 ? '‹ ' : ''}${label}${dir > 0 ? ' ›' : ''}</button>` : '<span></span>';
  const thisYear = new Date().getFullYear();
  return `${head}
  <div class="wrap">
    <div class="snav">${nav(keys[i - 1], 'Starší', -1)}<b>${monthName(key)}</b>${nav(keys[i + 1], 'Novější', 1)}</div>
    <section class="card sesc">
      <div class="ses-g">${[0, 1].map(p => `<div class="p${p}"><span>${nm(p)}</span><b>${se.w[p]}</b></div>`).join('')}</div>
      <p class="ses-c">${live ? `Sezóna ještě běží, ${se.n} ${plural(se.n, 'zápas', 'zápasy', 'zápasů')}` : se.champ === null ? 'Sezóna skončila remízou' : `Šampion sezóny: ${nm(se.champ)}`}</p>
    </section>
    <section class="card"><h2 class="sect">Čísla sezóny</h2>
      ${rows.map(([l, x, y, nx = x, ny = y]) => `<div class="cmpr"><b class="${nx > ny ? 'best' : ''}">${x}</b><span>${l}</span><b class="${ny > nx ? 'best' : ''}">${y}</b></div>`).join('')}
      <div class="cmpr txt"><b>${esc(st[0].fav) || '–'}</b><span>Nejčastější tým</span><b>${esc(st[1].fav) || '–'}</b></div>
    </section>
    ${pens.length || rews.length ? `<section class="card"><h2 class="sect">Tresty a odměny</h2>
      ${pens.map(x => `<div class="hrow"><span><b>${nm(x.loser)}</b>, trest: ${esc(x.text)}</span><span class="${x.done ? 'st-done' : 'st-failed'}">${x.done ? 'splněno' : 'dluží'}</span></div>`).join('')}
      ${rews.map(x => `<div class="hrow"><span><b>${nm(x.p)}</b>, odměna: ${esc(x.text)}</span><span class="${x.done ? 'st-done' : 'st-expired'}">${x.done ? 'vybráno' : 'čeká'}</span></div>`).join('')}
    </section>` : ''}
    <section class="card last"><h2 class="sect">Zápasy sezóny (${ms.length})</h2>
      ${[...ms].reverse().map(m => {
        const w = m.s[0] > m.s[1] ? 0 : 1, t = m.teams || ['', ''], d = new Date(m.date);
        const day = d.getFullYear() === thisYear ? d.toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' }) : fmtDate(m.date);
        return `<div class="lm"><span class="lm-t"><b>Vyhrál ${nm(w)}</b><small>${day}, ${isSeries(m) ? `nájezdy na ${m.series}` : m.mode === 'SO' ? 'nájezdy' : MODES[m.mode].label}${m.ot ? ', prodl.' : ''}</small></span>
          <span class="lm-b">${teamBadge(t[0], 'sm')}</span><span class="lm-s"><i class="${w === 0 ? 'w' : ''}">${m.s[0]}</i>:<i class="${w === 1 ? 'w' : ''}">${m.s[1]}</i></span><span class="lm-b">${teamBadge(t[1], 'sm')}</span></div>`;
      }).join('')}
    </section>
  </div>`;
}
/** Karta na úvodu: poslední dohraná sezóna. */
function lastSeasonCard(comp) {
  const key = Object.keys(comp.seasons).filter(k => k < monthKey(nowISO())).sort().at(-1);
  if (!key) return '';
  const s = comp.seasons[key];
  return `<button class="card seasc" data-a="season-open" data-v="${key}">
    <span><small>Minulá sezóna, ${monthName(key)}</small><b>${s.champ === null ? `Remíza ${s.w[0]} : ${s.w[1]}` : `Vyhrál ${nm(s.champ)} ${s.w[s.champ]} : ${s.w[1 - s.champ]}`}</b></span><i>Projít</i></button>`;
}

/* ---------- Odznaky: nové kusy ---------- */
const ACH_MORE = [
  { id: 'w10', ic: '🔟', name: 'Desítka', desc: '10 výher', test: c => c.s.w >= 10 },
  { id: 'w25', ic: '🥈', name: 'Čtvrtstovka', desc: '25 výher', test: c => c.s.w >= 25 },
  { id: 'w50', ic: '🥇', name: 'Půlstovka', desc: '50 výher', test: c => c.s.w >= 50 },
  { id: 's7', ic: '🌊', name: 'Na vlně', desc: '7 výher v řadě', test: c => c.s.cur >= 7 },
  { id: 's10', ic: '👑', name: 'Nesmrtelný', desc: '10 výher v řadě', test: c => c.s.cur >= 10 },
  { id: 'fous', ic: '🪒', name: 'O fous', desc: '5 výher o jediný gól' },
  { id: 'pomsta', ic: '😈', name: 'Pomsta', desc: 'Výhra hned po prohře o 5 a víc gólů' },
  { id: 'g100', ic: '🚨', name: 'Stovka gólů', desc: '100 vstřelených gólů', test: c => c.s.gf >= 100 },
  { id: 'g250', ic: '🏭', name: 'Továrna na góly', desc: '250 vstřelených gólů', test: c => c.s.gf >= 250 },
  { id: 'sedma', ic: '🎰', name: 'Šťastná sedma', desc: 'Výhra se sedmi vstřelenými góly', test: c => c.win && c.gf === 7 },
  { id: 'prestrelka', ic: '🎆', name: 'Přestřelka', desc: 'Zápas, ve kterém padlo 12 a víc gólů', test: c => c.gf + c.ga >= 12 },
  { id: 'skrblik', ic: '🤏', name: 'Skrblík', desc: 'Výhra 1:0', test: c => c.win && c.gf === 1 && c.ga === 0 },
  { id: 'nula3', ic: '🔒', name: 'Zámek', desc: '3 výhry s čistým kontem' },
  { id: 'vseumel', ic: '🧰', name: 'Všeuměl', desc: 'Výhra v každém herním módu', test: c => MODE_ORDER.every(k => c.s.byMode[k].w > 0) },
  { id: 'cest5', ic: '🧳', name: 'Cestovatel', desc: 'Výhra s 5 různými týmy' },
  { id: 'cest15', ic: '🌍', name: 'Světoběžník', desc: 'Výhra s 15 různými týmy' },
  { id: 'srdcar', ic: '❤️', name: 'Srdcař', desc: '10 výher s jedním týmem' },
  { id: 'nocni', ic: '🦉', name: 'Noční směna', desc: 'Výhra mezi půlnocí a pátou ráno' },
  { id: 'nadilka', ic: '🎁', name: 'Nadílka', desc: 'Výhra o Vánocích, 24. až 26. 12.' },
  { id: 'gauc', ic: '🛋️', name: 'Maraton na gauči', desc: '5 zápasů za jediný den' },
  { id: 'zoldak', ic: '🗡️', name: 'Žoldák', desc: 'V turnaji ukrást soupeři tým' },
  { id: 'druhy', ic: '🥲', name: 'Věčně druhý', desc: 'Prohrát finále Rivality Cupu' },
  { id: 'sezona', ic: '📅', name: 'Šampion měsíce', desc: 'Vyhrát měsíční sezónu' },
  { id: 'sezona3', ic: '🏛️', name: 'Tři tituly', desc: 'Vyhrát tři měsíční sezóny' },
  { id: 'sazkar', ic: '🎲', name: 'Sázkař', desc: 'Vyhrát 3 zápasy z Balíčku se sázkou' },
  { id: 'recidiva', ic: '⛓️', name: 'Recidivista', desc: 'Nasbírat 10 trestů' },
  { id: 'vyberci', ic: '🛎️', name: 'Výběrčí', desc: 'Vybrat si 5 odměn' },
  { id: 'lvl5', ic: '🖐️', name: 'Pátý level', desc: 'Dosáhnout levelu 5' },
];
const ACH_CATS = [['win', 'Výhry'], ['goal', 'Góly'], ['skill', 'Šikovnost'], ['cup', 'Poháry'], ['grind', 'Vytrvalost'], ['meta', 'Výzvy a tresty'], ['fun', 'Ostuda']];
const ACH_CAT = {
  win: 'first hattrick unbeat comeback nervy w10 w25 w50 s7 s10 fous pomsta',
  goal: 'kanonyr shutout ponizeni g100 g250 sedma prestrelka skrblik nula3',
  skill: 'magic mlynek bekhend michigan soSpec sweep retro94 vseumel',
  cup: 'xmascup rcup rcup3 zoldak sezona sezona3',
  grind: 'marathon stovka kmet veteran prestiz cest5 cest15 srdcar nocni nadilka gauc lvl5',
  meta: 'master golman plnic sluha zolik sazkar vyberci',
  fun: 'cednik rohlik lavicka smolar druhy recidiva',
};
const achCatOf = id => Object.keys(ACH_CAT).find(k => ACH_CAT[k].split(' ').includes(id)) || 'grind';

/** Odznaky, které potřebují počítat napříč zápasy, turnaji a sezónami. Volá compute(). */
function achExtra(st, sorted) {
  const give = (p, id, date) => { if (!st[p].ach[id]) st[p].ach[id] = date || sorted.at(-1)?.date || nowISO(); };
  const t = [0, 1].map(() => ({ fous: 0, so: 0, ld: 0, tw: {}, day: '', dn: 0 }));
  for (const m of sorted) for (const p of [0, 1]) {
    const x = t[p], gf = m.s[p], ga = m.s[1 - p], win = gf > ga, d = new Date(m.date);
    if (!isSeries(m)) {
      if (win && gf - ga === 1 && ++x.fous >= 5) give(p, 'fous', m.date);
      if (win && ga === 0 && ++x.so >= 3) give(p, 'nula3', m.date);
      if (win && x.ld <= -5) give(p, 'pomsta', m.date);
      x.ld = gf - ga;
    }
    const tm = m.teams?.[p];
    if (win && tm) {
      x.tw[tm] = (x.tw[tm] || 0) + 1;
      const k = Object.keys(x.tw).length;
      if (k >= 5) give(p, 'cest5', m.date);
      if (k >= 15) give(p, 'cest15', m.date);
      if (x.tw[tm] >= 10) give(p, 'srdcar', m.date);
    }
    if (win && d.getHours() < 5) give(p, 'nocni', m.date);
    if (win && d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 26) give(p, 'nadilka', m.date);
    const day = d.toDateString(); x.dn = x.day === day ? x.dn + 1 : 1; x.day = day;
    if (x.dn >= 5) give(p, 'gauc', m.date);
  }
  for (const tr of data.tours) {
    if (tr.done && (tr.winner === 0 || tr.winner === 1)) give(1 - tr.winner, 'druhy', tr.doneAt);
    for (const mt of (tr.rounds || []).flat()) if (mt.steal) { const m = data.matches.find(x => x.id === mt.mid); if (m) give(m.s[0] > m.s[1] ? 0 : 1, 'zoldak', m.date); }
  }
  const seasons = seasonTable(sorted), cur = monthKey(nowISO()), titles = [0, 0];
  for (const k of Object.keys(seasons).filter(k => k < cur).sort()) {
    const c = seasons[k].champ; if (c === null) continue;
    titles[c]++; give(c, 'sezona', k + '-28T12:00:00.000Z'); if (titles[c] === 3) give(c, 'sezona3', k + '-28T12:00:00.000Z');
  }
  for (const p of [0, 1]) {
    const bets = data.rewards.filter(x => x.p === p && x.source === 'sázka zápasu').sort((x, y) => x.date.localeCompare(y.date));
    if (bets.length >= 3) give(p, 'sazkar', bets[2].date);
    const pens = data.penalties.filter(x => x.loser === p).sort((x, y) => x.date.localeCompare(y.date));
    if (pens.length >= 10) give(p, 'recidiva', pens[9].date);
    if (data.rewards.filter(x => x.p === p && x.done).length >= 5) give(p, 'vyberci');
    if (st[p].lv.lvl >= 5 || st[p].lv.prestige > 0) give(p, 'lvl5');
  }
}

/* ---------- Odznaky: obrazovka ---------- */
function achView(comp) {
  const cnt = p => ACH.filter(a => comp.st[p].ach[a.id]).length;
  const cat = ui.achCat || 'all';
  const list = ACH.filter(a => cat === 'all' || achCatOf(a.id) === cat);
  const recent = ACH.flatMap(a => [0, 1].filter(p => comp.st[p].ach[a.id]).map(p => ({ a, p, d: comp.st[p].ach[a.id] }))).sort((x, y) => String(y.d).localeCompare(String(x.d))).slice(0, 3);
  return `
    <section class="card achtop">${[0, 1].map(p => `<div class="p${p}"><div class="row"><b>${nm(p)}</b><span>${cnt(p)} z ${ACH.length}</span></div><div class="xpb"><i style="width:${Math.round(cnt(p) / ACH.length * 100)}%"></i></div></div>`).join('')}</section>
    ${recent.length ? `<section class="card"><h2 class="sect">Naposledy získané</h2>${recent.map(({ a, p, d }) => `<div class="ach"><div class="ic">${a.ic}</div><div class="tx"><b>${a.name}</b><span>${nm(p)}, ${fmtDate(d)}</span></div></div>`).join('')}</section>` : ''}
    <div class="filters achf">${[['all', 'Všechny'], ...ACH_CATS].map(([k, l]) => `<button class="fbtn ${cat === k ? 'on' : ''}" data-a="ach-cat" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="agrid">${list.map(a => {
      const got = [0, 1].map(p => comp.st[p].ach[a.id]);
      return `<div class="at ${got[0] || got[1] ? '' : 'locked'}"><div class="ic">${a.ic}</div><b>${a.name}</b><span>${a.desc}</span>
        <div class="at-w">${[0, 1].map(p => `<i class="p${p} ${got[p] ? 'on' : ''}">${esc(rawNm(p).slice(0, 1).toUpperCase())}</i>`).join('')}</div></div>`;
    }).join('')}</div>`;
}

/* ---------- Výchozí fotky ---------- */
const DEFAULT_PHOTOS = ['foto-modry.jpg', 'foto-bily.jpg'];
function defaultPhoto(p) { return DEFAULT_PHOTOS[data.settings.photoSwap ? 1 - p : p]; }
function photoSwapCard() {
  return `<div class="card"><div class="h">Profilové fotky</div>
    <div class="swp">${[0, 1].map(p => `<span><img src="${esc(photoOf(p))}" alt=""><b>${nm(p)}</b></span>`).join('')}</div>
    <button class="btn ghost" data-a="photo-swap">Prohodit fotky</button>
    <div class="small mut" style="margin-top:8px">Vlastní fotku nahrajete ťuknutím na fotku na úvodu.</div></div>`;
}

/* ---------- Ovládání ---------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const v = el.dataset.v;
  switch (el.dataset.a) {
    case 'photo-swap': mutate(() => { data.settings.photoSwap = !data.settings.photoSwap; }); break;
    case 'fact-next': factIdx++; render(); break;
    case 'ach-cat': ui.achCat = v; render(); break;
    case 'season-open': ui.season = v; ui.tab = 'season'; render(); window.scrollTo(0, 0); break;
    case 'season-back': ui.tab = 'stats'; ui.statSub = 'season'; render(); window.scrollTo(0, 0); break;
  }
});
