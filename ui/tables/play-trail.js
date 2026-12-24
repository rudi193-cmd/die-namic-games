/* The Trail, as play-trail plays it (adapters/stdlib/play-trail): a wagon trip
   west, 2000 miles from Independence to the Willamette Valley, from 1 March,
   with snow on 1 December. Buy at Independence and at each fort, travel at a
   pace on rations, rest, hunt, and at a river ford, ferry or wait. Hunger,
   sickness, wheels, oxen, storms, thieves, a river's depth and the hunt are
   all drawn from the seeded stream in the add-on's order, so the same seed
   and moves make the same trip here and on the record. */
/* ---- the rules ---- */
const MAX_MOVES = 300, GOAL = 2000, SNOW = 275, LEG = 14, CASH = 80000, PARTY = 5, FERRY = 2000;
const PRICES = { oxen: 3000, food: 20, ammo: 20, parts: 1000, medicine: 1200 };
const PACES = { steady: 10, strenuous: 13, grueling: 16 };
const RATIONS = { filling: 3, meager: 2, bare: 1 };
const NAMES = ["Ada", "Ben", "Clara", "Dev", "Eli", "Fay", "Gus", "Hana", "Ira", "Jo"];
const MONTHS = [["March", 31], ["April", 30], ["May", 31], ["June", 30], ["July", 31], ["August", 31], ["September", 30], ["October", 31], ["November", 30], ["December", 31]];
const LANDMARKS = [
  [102, "the Kansas River", "river"], [185, "the Big Blue River", "river"], [304, "Fort Kearney", "fort"],
  [554, "Chimney Rock", "sight"], [640, "Fort Laramie", "fort"], [830, "Independence Rock", "sight"],
  [932, "South Pass", "sight"], [989, "Fort Bridger", "fort"], [1224, "Fort Hall", "fort"],
  [1395, "the Snake River", "river"], [1534, "Fort Boise", "fort"], [1800, "The Dalles", "sight"],
  [GOAL, "the Willamette Valley", "end"],
];
const STORES = new Set([0, ...LANDMARKS.filter(([, , k]) => k === "fort").map(([m]) => m)]);
const money = (c) => `$${Math.floor(c / 100)}.${String(c % 100).padStart(2, "0")}`;
function dateOf(day) {
  for (const [month, days] of MONTHS.slice(0, -1)) { if (day < days) return `${month} ${day + 1}`; day -= days; }
  return `December ${day + 1}`;
}
function start(seedText) {
  const rng = Stream.fromText(seedText), names = rng.shuffled(NAMES).slice(0, PARTY);
  return [{ day: 0, miles: 0, next: 0, river: null, status: "open", cash: CASH, food: 0, ammo: 0, oxen: 0, parts: 0, medicine: 0,
    people: names.map((name) => ({ name, alive: true, ill: false })) }, rng];
}
const alive = (st) => st.people.filter((p) => p.alive);
const atStore = (st) => STORES.has(st.miles);
function report(st) {
  const party = alive(st).map((p) => p.name + (p.ill ? " (ill)" : "")).join(", ");
  return [`${dateOf(st.day)}: mile ${st.miles} of ${GOAL}. Food ${st.food} lb, ammo ${st.ammo}, oxen ${st.oxen}, parts ${st.parts}, medicine ${st.medicine}, cash ${money(st.cash)}.`,
    `Party: ${party}.`];
}
function over(st, status, told, line) { st.status = status; told.push(line); }
function die(st, person, told, how) {
  person.alive = false; person.ill = false;
  told.push(`${person.name} ${how}.`);
  if (person === st.people[0]) over(st, "lost", told, "The leader is dead; the party turns back.");
  else if (!alive(st).length) over(st, "lost", told, "Nobody is left.");
}
function day(st, rng, told, pace, ration, travel) {
  const people = alive(st), need = people.length * RATIONS[ration];
  if (st.food >= need) st.food -= need;
  else {
    st.food = 0; told.push("There is not enough to eat.");
    if (rng.below(100) < 15) die(st, rng.pick(people), told, "starves");
  }
  const paceI = Object.keys(PACES).indexOf(pace), rationI = Object.keys(RATIONS).indexOf(ration);
  for (const p of alive(st)) {
    if (p.ill) {
      if (st.medicine > 0) {
        st.medicine--;
        if (rng.below(100) < 80) { p.ill = false; told.push(`Medicine cures ${p.name}.`); }
        else told.push(`Medicine doesn't take hold in ${p.name}.`);
      }
      else {
        const r = rng.below(100);
        if (r < 5 + 4 * (ration === "bare" ? 1 : 0)) die(st, p, told, "dies of the fever");
        else if (r < 20) { p.ill = false; told.push(`${p.name} is well again.`); }
      }
    } else if (rng.below(1000) < 8 + 6 * paceI + 8 * rationI) { p.ill = true; told.push(`${p.name} falls ill.`); }
  }
  let miles = Math.floor(3 * Math.min(st.oxen, 5) * PACES[pace] / 10);
  if (travel) {
    if (rng.below(100) < 3) {
      if (st.parts > 0) { st.parts--; told.push("A wheel breaks; you fit a spare part."); }
      else { miles = 0; told.push("A wheel breaks and you've no spare; the day is lost."); }
    }
    if (rng.below(200) < 2 && st.oxen > 0) { st.oxen--; told.push("An ox dies."); }
    if (rng.below(100) < 8) { miles = Math.floor(miles / 2); told.push("A storm slows the wagon."); }
    if (rng.below(200) < 1) { const lost = Math.floor(st.food / 5); st.food -= lost; told.push(`Thieves take ${lost} lb of food in the night.`); }
  }
  st.day++;
  if (st.status === "open" && st.day >= SNOW) over(st, "lost", told, "Snow closes the trail; you winter where you are.");
  return travel ? miles : 0;
}
function arrive(st, rng, told) {
  const [, name, kind] = LANDMARKS[st.next];
  if (kind === "end") {
    st.next++;
    return over(st, "won", told, `You reach ${name} on ${dateOf(st.day)} with ${alive(st).length} of ${PARTY} alive. You win!`), true;
  }
  if (kind === "river") { st.river = 2 + rng.below(6); told.push(`You reach ${name}. It is ${st.river} feet deep.`); return true; }
  st.next++;
  told.push(kind === "fort" ? `You reach ${name}. Its store is open.` : `You pass ${name}.`);
  return kind === "fort";
}
function travel(st, rng, told, pace, ration) {
  if (st.oxen === 0) throw new Error("go: there are no oxen to pull the wagon");
  for (let i = 0; i < LEG; i++) {
    st.miles += day(st, rng, told, pace, ration, true);
    let stop = false;
    if (st.status === "open" && st.miles >= LANDMARKS[st.next][0]) { st.miles = LANDMARKS[st.next][0]; stop = arrive(st, rng, told); }
    if (stop || st.status !== "open" || st.oxen === 0) return;
  }
}
function cross(st, rng, told, how) {
  const depth = st.river;
  if (how === "wait") {
    day(st, rng, told, "steady", "filling", false);
    st.river = 2 + rng.below(6); told.push(`A day later the river is ${st.river} feet deep.`);
    return;
  }
  if (how === "ferry") {
    if (st.cash < FERRY) throw new Error(`ferry: it costs ${money(FERRY)} and you have ${money(st.cash)}`);
    st.cash -= FERRY; told.push(`You pay ${money(FERRY)} and the ferry takes you across.`);
  } else if (rng.below(100) < Math.max(0, depth - 2) * 12) {
    const lost = Math.floor(st.food / 2); st.food -= lost;
    told.push(`The wagon is swamped fording the river; ${lost} lb of food is lost.`);
    if (rng.below(100) < 40) die(st, rng.pick(alive(st)), told, "is swept away and drowns");
  } else told.push("You ford the river safely.");
  st.river = null; st.next++;
  day(st, rng, told, "steady", "filling", false);
}
function buy(st, told, spec) {
  if (!atStore(st)) throw new Error("buy: there's a store at Independence and at each fort only");
  let cost = 0; const got = {};
  for (const part of spec.split("+")) {
    const i = part.indexOf("="), name = i < 0 ? part : part.slice(0, i), n = i < 0 ? "" : part.slice(i + 1);
    if (!(name in PRICES) || !/^[0-9]+$/.test(n) || Number(n) < 1 || name in got) throw new Error(`buy/${spec}: '${part}' isn't thing=number, one of ${Object.keys(PRICES).join(", ")}`);
    got[name] = Number(n);
    cost += got[name] * (st.miles === 0 ? PRICES[name] : Math.floor(PRICES[name] * 5 / 4));
  }
  if (cost > st.cash) throw new Error(`buy/${spec}: that costs ${money(cost)} and you have ${money(st.cash)}`);
  st.cash -= cost;
  for (const [name, n] of Object.entries(got)) st[name] += n;
  told.push(`You buy ${Object.entries(got).map(([k, n]) => `${n} ${k}`).join(", ")} for ${money(cost)}.`);
}
function hunt(st, rng, told) {
  if (st.ammo < 1) throw new Error("hunt: there's no ammunition");
  const rounds = Math.min(st.ammo, 10);
  st.ammo -= rounds;
  day(st, rng, told, "steady", "filling", false);
  if (rng.below(100) < 30) told.push(`You fire ${rounds} rounds and bring nothing back.`);
  else { const meat = rounds * 10 + rng.below(50); st.food += meat; told.push(`You fire ${rounds} rounds and bring back ${meat} lb of meat.`); }
}
function choose(word, table, move) {
  if (!(word in table)) throw new Error(`${move}: '${word}' isn't one of ${Object.keys(table).join(", ")}`);
  return word;
}
function act(st, rng, move) {
  const told = [], [cmd, ...args] = move.split("/");
  if (st.river !== null && !["ford", "ferry", "wait"].includes(move)) throw new Error(`${move}: a river lies ahead; ford, ferry or wait`);
  if (cmd === "go" && (args.length === 0 || args.length === 2)) {
    const pace = args.length ? choose(args[0], PACES, move) : "steady", ration = args.length ? choose(args[1], RATIONS, move) : "filling";
    travel(st, rng, told, pace, ration);
  } else if (cmd === "rest" && args.length <= 1) {
    const ration = args.length ? choose(args[0], RATIONS, move) : "filling";
    for (let i = 0; i < 3; i++) if (st.status === "open") day(st, rng, told, "steady", ration, false);
  } else if (cmd === "hunt" && !args.length) hunt(st, rng, told);
  else if (["ford", "ferry", "wait"].includes(cmd) && !args.length) {
    if (st.river === null) throw new Error(`${move}: there's no river here`);
    cross(st, rng, told, cmd);
  } else if (cmd === "buy" && args.length === 1) buy(st, told, args[0]);
  else throw new Error(`${JSON.stringify(move)} isn't a move: go, go/<pace>/<rations>, rest, hunt, buy/oxen=4+food=800, ford, ferry or wait`);
  const stuck = st.oxen === 0 && !(atStore(st) && st.cash >= PRICES.oxen);
  if (st.status === "open" && stuck) over(st, "lost", told, "With no oxen you can go no further.");
  if (st.status === "open") told.push(...report(st));
  return told;
}
/* the whole game as the add-on's `game` gives it, for checking against it */
function playTrail(seedText, moves) {
  if (moves.length > MAX_MOVES) throw new Error(`at most ${MAX_MOVES} moves a game`);
  const [st, rng] = start(seedText), told = [];
  const opening = [`You leave Independence with ${money(st.cash)}. ${PARTY} in the party: ${st.people.map((p) => p.name).join(", ")} (the leader first).`,
    "The store sells " + Object.entries(PRICES).map(([k, v]) => `${k} at ${money(v)}`).join(", ") + "."];
  for (const m of moves) {
    if (st.status !== "open") throw new Error(`${m}: the game is already over; no more moves`);
    told.push(act(st, rng, m));
  }
  return { opening, moves, told, status: st.status, day: st.day, miles: st.miles, alive: alive(st).map((p) => p.name), food: st.food, ammo: st.ammo, oxen: st.oxen, cash: st.cash };
}
window.__trail = playTrail; // for checking against the add-on

/* ---- the page ---- */
/* The page draws the trip: a wagon on a scrolling landscape that changes with
   the miles, a card for everything that happens, a word on each landmark, and
   a gravestone for each of the dead. None of it is a rule; the rules above
   say what happens, and the same seed and moves make the same trip on the record. */
const KIT = { oxen: 4, food: 900, ammo: 100, parts: 3, medicine: 3 };
const SC = 0.55; // pixels of scenery to a mile
const LORE = {
  "the Kansas River": "The first big water west of Independence. The banks are soft, and the current pulls at the wheels.",
  "the Big Blue River": "Wide and muddy. Wagons have waited days here for the water to fall.",
  "Fort Kearney": "An army post on the Platte, with a store and a smith. The last sure supplies for a long way.",
  "Chimney Rock": "A spire of clay and ash standing high above the plain, in sight for days before you reach it.",
  "Fort Laramie": "A trading post where many roads meet. Wagons are mended here, and there is a store.",
  "Independence Rock": "A great granite dome where travellers scratch their names. The old saying is to be here by the Fourth of July.",
  "South Pass": "A broad, gentle saddle over the Divide, easier than anyone feared. From here the rivers run west.",
  "Fort Bridger": "A trading post with a smith and a store, and the mountains close ahead.",
  "Fort Hall": "A trading post on the Snake River plain. The road ahead is dry and long.",
  "the Snake River": "Swift, wide and cold, with a bad name. Wagons have been lost fording it.",
  "Fort Boise": "A last trading post before the Blue Mountains. Lay in what you can.",
  "The Dalles": "The mountains are behind you. Only the last stretch is left.",
};
const ICONS = [
  [/velociraptor/i, "🦖", "bad"],
  [/storm/i, "⛈️", "bad"], [/wheel breaks.*spare/i, "🛞", "warn"], [/wheel breaks/i, "🛞", "bad"], [/ox dies/i, "🐂", "bad"],
  [/Thieves/i, "🥷", "bad"], [/dies of the fever|starves|drowns|is dead|Nobody is left/i, "🪦", "bad"], [/falls ill/i, "🤒", "warn"],
  [/Medicine cures/i, "💊", "good"], [/Medicine doesn't/i, "💊", "warn"], [/well again/i, "🌿", "good"], [/not enough to eat/i, "🍽️", "bad"],
  [/swamped/i, "🌊", "bad"], [/ford the river safely/i, "🌊", "good"], [/ferry/i, "⛵", "good"], [/river is|feet deep/i, "🌊", "warn"],
  [/store is open/i, "🏰", "good"], [/You pass|You reach/i, "📍", "good"], [/bring back/i, "🦌", "good"], [/bring nothing/i, "🎯", "warn"],
  [/You buy/i, "🛒", "good"], [/Snow/i, "❄️", "bad"], [/You win/i, "🏞️", "good"], [/no oxen/i, "🐂", "bad"],
];
/* Easter eggs, on the page only: each of the ten has a habit, and the dead get a stone that says so. */
const QUIRK = { Ada: "read the whole manual", Ben: "packed a banjo", Clara: "kept the ledger", Dev: "wanted to take the shortcut", Eli: "has been on this trail before",
  Fay: "brought a very good rock", Gus: "named the oxen", Hana: "never lost the map", Ira: "forgot the spare part", Jo: "was far too keen to ford" };
const AFTER = { fever: "Should have rested.", hunger: "Packed light.", drowned: "Tried to ford it.", "dysentery and a velociraptor attack": "Dysentery and a velociraptor attack." };
const epitaph = (g) => `${g.name}, who ${QUIRK[g.name] || "did their best"}. ${AFTER[g.how] || ""}`.trim();
/* an Easter egg, on the page only: some fever deaths are told as the t-shirt has it. The record keeps the fever. */
let raptorNow = false;
function egg(l) {
  const m = /^(\w+) dies of the fever\./.exec(l);
  if (!m) return l;
  let h = 0; for (const c of seed + m[1]) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0;
  if (!/jurassic/i.test(seed) && h % 7 !== 0) return l;
  raptorNow = true;
  return `${m[1]} dies of dysentery and a velociraptor attack.`;
}
const SEV = { good: "#9ff0b4", warn: "#ffd34d", bad: "#ff9b85" };
const BIOMES = [[0, "#7fa650", "#5e8a3c"], [550, "#b59b5b", "#8f7a42"], [930, "#8d8a86", "#6e6c68"], [1400, "#4f7a45", "#3a5f34"]];
const biome = (m) => BIOMES.filter(([from]) => m >= from).pop();
let seed = seedWords(), G = null, sheet = [], pace = "steady", ration = "filling", want = { ...KIT };

/* ---- the scene: made once, so its wagon can roll ---- */
const scene = document.createElement("div");
scene.style.width = "100%";
(function buildScene() {
  const W = Math.round(GOAL * SC) + 900;
  const ground = BIOMES.map(([from, c], i) => { const to = (BIOMES[i + 1] || [GOAL + 300])[0]; return `<rect x="${170 + from * SC}" y="150" width="${(to - from) * SC + 2}" height="80" fill="${c}"/><rect x="${170 + from * SC}" y="150" width="${(to - from) * SC + 2}" height="6" fill="${BIOMES[i][2]}"/>`; }).join("");
  const farHills = []; // drawn in a slower layer: rolling hills, then mountains in the middle of the trip
  for (let m = -300; m < GOAL + 300; m += 70) {
    const x = 170 + m * SC, mount = m > 850 && m < 1550, h = mount ? 70 + ((m * 7) % 50) : 22 + ((m * 5) % 18), w = mount ? 90 : 120;
    farHills.push(mount
      ? `<path d="M${x - w / 2} 150 L${x} ${150 - h} L${x + w / 2} 150Z" fill="#6f7b8c"/><path d="M${x - 11} ${150 - h + 17} L${x} ${150 - h} L${x + 11} ${150 - h + 17} L${x + 4} ${150 - h + 14} L${x} ${150 - h + 19} L${x - 5} ${150 - h + 13}Z" fill="#f4f6fa"/>`
      : `<ellipse cx="${x}" cy="150" rx="${w / 2}" ry="${h}" fill="${biome(Math.max(m, 0))[2]}" opacity=".7"/>`);
  }
  const marks = LANDMARKS.map(([m, name, kind]) => {
    const x = 170 + m * SC;
    if (kind === "river") return `<rect x="${x}" y="150" width="90" height="80" fill="#4a90c8"/><path d="M${x} 168 q15 -6 30 0 t30 0 t30 0" stroke="#bfe3fb" stroke-width="2" fill="none"/><path d="M${x} 190 q15 -6 30 0 t30 0 t30 0" stroke="#bfe3fb" stroke-width="2" fill="none"/>`;
    if (kind === "fort") return `<g transform="translate(${x + 8},108)"><rect width="70" height="52" fill="#7a5230"/>${[...Array(7)].map((_, k) => `<path d="M${k * 10} 0 l5 -8 l5 8z" fill="#5d3d22"/>`).join("")}<rect x="26" y="26" width="18" height="26" fill="#2b1b0e"/><path d="M35 -8 v-22" stroke="#444"/><path d="M35 -30 h18 l-4 5 l4 5 h-18z" fill="#c8442f"/></g>`;
    if (name === "Chimney Rock") return `<path d="M${x - 24} 150 L${x - 8} 118 L${x - 5} 68 L${x + 5} 68 L${x + 8} 118 L${x + 24} 150Z" fill="#c2a878"/>`;
    if (name === "Independence Rock") return `<path d="M${x - 50} 150 Q${x} 78 ${x + 50} 150Z" fill="#8c8478"/>`;
    if (name === "South Pass") return `<path d="M${x - 90} 150 L${x - 45} 96 L${x - 10} 128 L${x + 10} 128 L${x + 45} 94 L${x + 90} 150Z" fill="#7b8794"/>`;
    if (name === "The Dalles") return `<path d="M${x - 40} 150 v-60 h25 v-15 h30 v75Z" fill="#6a665e"/>`;
    return `<g transform="translate(${x - 40},112)"><path d="M0 38 L40 0 L80 38Z" fill="#b24a32"/><rect x="10" y="38" width="60" height="0" fill="#000"/></g><rect x="${x - 30}" y="140" width="60" height="10" fill="#e8d9b0"/><circle cx="${x + 60}" cy="140" r="9" fill="#3a5f34"/>`;
  }).join("");
  const trees = []; for (let m = 1380; m < GOAL + 250; m += 26) { const x = 170 + m * SC + ((m * 13) % 17), h = 28 + ((m * 7) % 22); trees.push(`<path d="M${x - 11} 152 L${x} ${152 - h} L${x + 11} 152Z" fill="#2f5230"/><rect x="${x - 2}" y="150" width="4" height="8" fill="#4a3320"/>`); }
  const sun = `<circle cx="520" cy="46" r="20" fill="#ffe28a"/>`;
  scene.innerHTML = `
    <svg viewBox="0 0 640 230" role="img" aria-label="The wagon on the trail" style="display:block;width:100%;height:auto;border-radius:12px;overflow:hidden;background:#0b1110">
      <style>
        .roll{transition:transform 1.5s cubic-bezier(.4,0,.2,1)} .snap .roll{transition:none}
        .wheel{transform-box:fill-box;transform-origin:center} .moving .wheel{animation:spin .55s linear infinite}
        @keyframes spin{to{transform:rotate(360deg)}}
        .moving .wagon{animation:bump .3s ease-in-out infinite alternate} @keyframes bump{to{transform:translateY(-1.5px)}}
        .dust{opacity:0} .moving .dust{animation:dust 1s ease-out infinite} @keyframes dust{from{opacity:.7;transform:translateX(0)}to{opacity:0;transform:translateX(-34px) translateY(-6px)}}
        .rain{opacity:0;transition:opacity .6s} .storm .rain{opacity:.8} .gloom{opacity:0;transition:opacity .6s} .storm .gloom{opacity:.62}
        .rap{opacity:0} .raptor .rap{animation:rap 1.7s ease-in forwards} @keyframes rap{0%{opacity:1;transform:translateX(0)}85%{opacity:1}100%{opacity:0;transform:translateX(-560px)}}
        .deer{opacity:0} .hunt .deer{animation:deer 1.4s ease-in-out} @keyframes deer{0%{opacity:0;transform:translateX(0)}15%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translateX(-300px)}}
        .flash{opacity:0} .hunt .flash{animation:flash 1.4s} @keyframes flash{0%,40%{opacity:0}46%{opacity:1}56%,100%{opacity:0}}
        .snowfall{opacity:0} .snowy .snowfall{opacity:1} @media (prefers-reduced-motion:reduce){.roll{transition:none}.moving .wheel,.moving .wagon,.moving .dust,.hunt .deer,.hunt .flash,.raptor .rap{animation:none}}
      </style>
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fb8ee"/><stop offset="1" stop-color="#f6e7c6"/></linearGradient></defs>
      <rect width="640" height="230" fill="url(#sky)"/>${sun}
      <g class="roll" id="sc-far">${farHills.join("")}</g>
      <g class="roll" id="sc-near">${ground}${marks}${trees.join("")}<g id="sc-graves"></g><path d="M-400 176 H${W}" stroke="#00000033" stroke-width="3" stroke-dasharray="14 12"/></g>
      <g class="wagon" id="sc-wagon" transform="translate(170,0)">
        <g class="dust"><circle cx="-34" cy="170" r="5" fill="#d8c9a0"/><circle cx="-20" cy="172" r="4" fill="#d8c9a0"/></g>
        <path d="M-34 162 v-34 q34 -34 68 0 v34Z" fill="#f2ead8" stroke="#7a5a30" stroke-width="2"/><rect x="-36" y="158" width="72" height="9" fill="#8a5a2b"/>
        <g class="wheel" id="sc-w1"><circle cx="-20" cy="172" r="12" fill="none" stroke="#3b2a18" stroke-width="3"/><path d="M-20 160v24M-32 172h24M-28.5 163.5l17 17M-11.5 163.5l-17 17" stroke="#3b2a18" stroke-width="1.5"/></g>
        <g class="wheel" id="sc-w2"><circle cx="22" cy="172" r="12" fill="none" stroke="#3b2a18" stroke-width="3"/><path d="M22 160v24M10 172h24M13.5 163.5l17 17M30.5 163.5l-17 17" stroke="#3b2a18" stroke-width="1.5"/></g>
        <g id="sc-oxen"></g>
      </g>
      <g transform="translate(640,146)"><g class="rap"><g transform="scale(-1,1)"><path d="M22 -3 Q58 -8 74 6 Q50 5 22 7Z" fill="#35602f"/><ellipse cx="0" cy="0" rx="24" ry="11" fill="#3f7a38"/><path d="M-16 -6 L-28 -26 L-52 -26 L-54 -17 L-34 -9Z" fill="#3f7a38"/><path d="M-52 -26 L-54 -17 L-44 -19Z" fill="#fff"/><circle cx="-38" cy="-21" r="2.6" fill="#ffd34d"/><path d="M-6 8 L-12 26 L-20 28 M8 8 L14 26 L22 28" stroke="#2c5428" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-14 0 l-9 8 M-12 1 l-8 9" stroke="#2c5428" stroke-width="3"/></g></g></g>
      <g class="deer"><g transform="translate(560,150)"><ellipse cx="0" cy="0" rx="17" ry="8" fill="#7a5230"/><rect x="-14" y="2" width="3" height="14" fill="#5d3d22"/><rect x="10" y="2" width="3" height="14" fill="#5d3d22"/><path d="M15 -4 l8 -10 l3 3 l-6 9z" fill="#7a5230"/><path d="M22 -14 l-3 -9 M24 -13 l3 -8" stroke="#5d3d22" stroke-width="2"/></g></g>
      <circle class="flash" cx="200" cy="146" r="14" fill="#fff6b0"/>
      <rect class="gloom" width="640" height="230" fill="#26304a"/>
      <g class="rain" stroke="#bcd4f0" stroke-width="1.5">${[...Array(46)].map((_, k) => `<path d="M${(k * 61) % 640} ${(k * 37) % 150} l-6 16"/>`).join("")}</g>
      <g class="snowfall" fill="#fff">${[...Array(60)].map((_, k) => `<circle cx="${(k * 53) % 640}" cy="${(k * 29) % 220}" r="2"/>`).join("")}</g>
    </svg>`;
})();
const sceneEl = (id) => scene.querySelector(`#${id}`);
let sceneMiles = 0;
function drawOxen(n) {
  sceneEl("sc-oxen").innerHTML = [...Array(Math.min(n, 6))].map((_, k) => {
    const x = 56 + (k >> 1) * 42, y = k % 2 ? 160 : 168;
    return `<g transform="translate(${x},${y})"><rect x="-17" y="-20" width="4" height="22" fill="#4a3320" transform="translate(0,2)"/><ellipse cx="0" cy="-8" rx="19" ry="10" fill="${k % 2 ? "#6b4a2b" : "#8a5d36"}"/><rect x="-14" y="-2" width="4" height="12" fill="#4a3320"/><rect x="9" y="-2" width="4" height="12" fill="#4a3320"/><ellipse cx="20" cy="-10" rx="8" ry="6" fill="${k % 2 ? "#6b4a2b" : "#8a5d36"}"/><path d="M24 -15 l5 -6 M17 -15 l-2 -7" stroke="#e8dcc0" stroke-width="2"/></g>`;
  }).join("") + (n ? `<path d="M36 162 H${40 + ((Math.min(n, 6) + 1) >> 1) * 42}" stroke="#4a3320" stroke-width="3"/>` : "");
}
function placeScene(st, o = {}) {
  const far = sceneEl("sc-far"), near = sceneEl("sc-near");
  if (o.snap) scene.classList.add("snap");
  far.style.transform = `translateX(${-st.miles * SC * 0.3}px)`;
  near.style.transform = `translateX(${-st.miles * SC}px)`;
  if (o.snap) { void near.getBoundingClientRect(); scene.classList.remove("snap"); }
  drawOxen(st.oxen);
  scene.classList.toggle("snowy", (st.status === "open" && st.day >= SNOW - 14) || (G && G.snowed));
  if (st.miles !== sceneMiles) {
    scene.classList.add("moving"); clearTimeout(placeScene.t);
    placeScene.t = setTimeout(() => scene.classList.remove("moving"), o.snap ? 0 : 1600);
  }
  sceneMiles = st.miles;
}
function drawGraves() { // a stone beside the road where each of the dead fell
  const at = {};
  sceneEl("sc-graves").innerHTML = G.graves.map((g) => { const k = (at[g.miles] = (at[g.miles] || 0) + 1) - 1, x = 170 + g.miles * SC + 54 + k * 9;
    return `<g transform="translate(${x},176)"><title>${esc(epitaph(g))}</title><path d="M-5 0 v-13 a5 5 0 0 1 10 0 v13z" fill="#b9b4a6" stroke="#6c675b"/><path d="M0 -12 v8 M-3 -9 h6" stroke="#6c675b" stroke-width="1.5"/></g>`; }).join("");
}
function flashClass(cls, ms) { scene.classList.remove(cls); void scene.offsetWidth; scene.classList.add(cls); setTimeout(() => scene.classList.remove(cls), ms); }

/* ---- the trip ---- */
function newTrip(text) {
  seed = text;
  const [st, rng] = start(seed);
  G = { st, rng, moves: [], last: null, graves: [], lore: "", snowed: false };
  drawGraves();
  want = { ...KIT };
  scene.classList.remove("storm", "hunt");
  placeScene(st, { snap: true });
  frame.log(`A trip west, seed “${esc(seed)}”. In the party: ${st.people.map((p) => esc(p.name)).join(", ")} (the leader first).`);
  render();
}
function cards(lines) {
  return lines.map((l) => { const [, icon, sev] = ICONS.find(([re]) => re.test(l)) || [0, "•", "good"]; return { icon, sev, text: l }; });
}
function move(text) {
  if (G.st.status !== "open") return;
  const before = G.st.day;
  let told;
  try { told = act(G.st, G.rng, text); } catch (e) { return frame.refuse(e.message); }
  G.moves.push(text);
  raptorNow = false;
  const shown = (G.st.status === "open" ? told.slice(0, -2) : told).map(egg);
  G.last = [text, cards(shown), G.st.day - before];
  for (const l of shown) {
    const m = /^(\w+) (dies of the fever|dies of dysentery and a velociraptor attack|starves|is swept away and drowns)\./.exec(l);
    if (m) G.graves.push({ name: m[1], how: m[2].replace("is swept away and drowns", "drowned").replace("dies of the fever", "fever").replace("dies of dysentery and a velociraptor attack", "dysentery and a velociraptor attack").replace("starves", "hunger"), when: dateOf(G.st.day - 1), miles: G.st.miles });
  }
  G.snowed = shown.some((l) => /^Snow closes the trail/.test(l));
  drawGraves();
  const landmark = shown.map((l) => /^You (?:reach|pass) (.+?)\./.exec(l)).filter(Boolean).map((m) => m[1]).pop();
  G.lore = landmark && LORE[landmark] ? `${landmark}: ${LORE[landmark]}` : "";
  scene.classList.toggle("storm", shown.some((l) => /storm/i.test(l)));
  if (text === "hunt") flashClass("hunt", 1500);
  if (raptorNow) flashClass("raptor", 1900);
  placeScene(G.st);
  frame.log(`<b>${esc(text)}</b><br>${shown.map(esc).join("<br>") || "…"}`);
  if (G.st.status !== "open") {
    const left = alive(G.st).length;
    sheet.unshift({ label: String(sheet.length + 1), cells: [esc(seed), dateOf(G.st.day), G.st.status === "won" ? `won · ${left} of ${PARTY}` : "lost"] });
    frame.log(`<b>${G.st.status === "won" ? "The Willamette Valley." : "The trip is over."}</b> Moves: ${esc(G.moves.join(","))}`);
  }
  render();
}

function render() {
  const st = G.st, done = st.status !== "open", river = st.river !== null;
  const nextMark = done ? null : LANDMARKS[Math.min(st.next, LANDMARKS.length - 1)];
  const inp = "font:inherit;padding:7px;border-radius:9px;border:2px solid var(--edge);background:#0004;color:var(--chalk)";
  const sel = (id, table, cur) => `<select id="${id}" style="${inp}">${Object.keys(table).map((k) => `<option ${k === cur ? "selected" : ""}>${k}</option>`).join("")}</select>`;
  const price = (k) => (st.miles === 0 ? PRICES[k] : Math.floor(PRICES[k] * 5 / 4));
  const total = Object.entries(want).reduce((s, [k, n]) => s + n * price(k), 0);
  /* what happened: a card for each thing */
  const happened = G.last ? `<div aria-live="polite" style="border:2px solid var(--go);border-radius:12px;padding:10px 12px;background:#0006;display:grid;gap:6px">
    <div class="count">${esc(G.last[0])}${G.last[2] ? ` · ${G.last[2]} day${G.last[2] === 1 ? "" : "s"} on` : ""}</div>
    ${G.last[1].length ? G.last[1].map((c) => `<div style="display:flex;gap:10px;align-items:center;font-family:var(--prose)"><span style="font-size:1.4rem;line-height:1" aria-hidden="true">${c.icon}</span><span style="color:${SEV[c.sev]}">${esc(c.text)}</span></div>`).join("") : `<div style="font-family:var(--prose);color:var(--chalk-dim)">An uneventful stretch.</div>`}
    ${G.lore ? `<div style="font-family:var(--prose);font-style:italic;color:var(--chalk-dim);border-top:1px solid var(--edge);padding-top:6px">${esc(G.lore)}</div>` : ""}</div>` : "";
  /* the party: a face each */
  const faces = st.people.map((p, i) => {
    const grave = G.graves.find((g) => g.name === p.name);
    const col = !p.alive ? "#6b6b66" : p.ill ? "#ffb347" : "#9ff0b4";
    return `<div style="display:grid;justify-items:center;gap:3px;min-width:58px" title="${esc(p.name)}, who ${esc(QUIRK[p.name] || "did their best")}${p.alive ? (p.ill ? ", ill" : ", well") : grave ? `, died of ${grave.how}, ${grave.when}` : ", gone"}">
      <div style="width:44px;height:44px;border-radius:50%;border:3px solid ${col};display:grid;place-items:center;font-weight:800;font-size:1.1rem;background:#0005;${p.alive ? "" : "opacity:.6"}">${p.alive ? esc(p.name[0]) : "✝"}</div>
      <div style="font-size:.78rem;${p.alive ? "" : "text-decoration:line-through;color:var(--chalk-faint)"}">${esc(p.name)}${i === 0 ? " ★" : ""}</div>
      <div style="font-size:.7rem;color:${col}">${p.alive ? (p.ill ? "ill" : "well") : grave ? esc(grave.how) : "gone"}</div></div>`;
  }).join("");
  /* supplies as meters: how many days each lasts, where that means anything */
  const n = Math.max(1, alive(st).length), foodDays = Math.floor(st.food / (n * RATIONS[ration]));
  const meter = (label, value, text, frac, bad) => `<div style="display:grid;gap:2px;min-width:150px;flex:1"><div style="display:flex;justify-content:space-between;font-size:.78rem"><span style="white-space:nowrap">${label}</span><span style="font-family:var(--mono);white-space:nowrap">${text}</span></div><div style="height:7px;border-radius:9px;background:#0007"><div style="height:100%;width:${Math.max(2, Math.min(100, frac * 100))}%;border-radius:9px;background:${bad ? "#ff9b85" : "#9ff0b4"}"></div></div></div>`;
  const supplies = `<div style="display:flex;flex-wrap:wrap;gap:8px 16px">
    ${meter("🍞 Food · "+st.food+" lb", st.food, `${foodDays} days`, st.food / 1500, foodDays < 5)}
    ${meter("🎯 Ammo", st.ammo, String(st.ammo), st.ammo / 150, st.ammo < 10)}
    ${meter("🐂 Oxen", st.oxen, String(st.oxen), st.oxen / 6, st.oxen < 3)}
    ${meter("🛞 Parts", st.parts, String(st.parts), st.parts / 4, st.parts < 1)}
    ${meter("💊 Medicine", st.medicine, String(st.medicine), st.medicine / 6, st.medicine < 1)}
    ${meter("💰 Cash", st.cash, money(st.cash), st.cash / CASH, st.cash < 3000)}</div>`;
  const shop = !done && !river && atStore(st) ? `
    <form id="shop" style="display:grid;gap:8px;border:2px dashed var(--edge);border-radius:12px;padding:10px 12px" autocomplete="off">
      <div class="count">${st.miles === 0 ? "Independence store" : "The fort's store, a quarter dearer"}</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:end">${Object.keys(PRICES).map((k) => `<label class="count" style="display:grid;gap:2px">${k} · ${money(price(k))}
        <input data-want="${k}" type="number" min="0" value="${want[k] || 0}" style="${inp};width:8ch"></label>`).join("")}
      <button class="btn" type="submit" ${total && total <= st.cash ? "" : "disabled"}>Buy for ${money(total)}</button></div></form>` : "";
  const controls = done ? "" : river ? `
    <div class="actions" style="gap:8px;justify-content:center"><span class="count">The river is ${st.river} feet deep${st.river > 4 ? " and running hard" : ""}.</span>
      <button class="btn" data-move="ford">Ford it</button><button class="btn" data-move="ferry" ${st.cash >= FERRY ? "" : "disabled"}>Ferry · ${money(FERRY)}</button><button class="btn ghost" data-move="wait">Wait a day</button></div>` : `
    <div class="actions" style="gap:8px;justify-content:center;align-items:center">
      <label class="count" for="pace">Pace</label>${sel("pace", PACES, pace)}
      <label class="count" for="ration">Rations</label>${sel("ration", RATIONS, ration)}
      <button class="btn" data-do="go" ${st.oxen ? "" : "disabled"}>Travel</button>
      <button class="btn ghost" data-do="rest">Rest three days</button>
      <button class="btn ghost" data-do="hunt" ${st.ammo ? "" : "disabled"}>Hunt</button></div>`;
  const tally = done ? (() => {
    const left = alive(st).length, score = left * 400 + Math.floor(st.cash / 100) + Math.floor(st.food / 10) + st.oxen * 20 + (st.status === "won" ? 500 : 0);
    const stones = G.graves.map((g) => `<div style="font-family:var(--prose)">✝ ${esc(epitaph(g))} <span class="count">${esc(g.when)}</span></div>`).join("");
    return `<div style="border:2px solid ${st.status === "won" ? "#9ff0b4" : "#ff9b85"};border-radius:12px;padding:12px 14px;display:grid;gap:6px;background:#0006">
      <div style="font-family:var(--lid-font);font-size:1.4rem">${st.status === "won" ? "You made it." : G.snowed ? "Snowed in." : "The trail ends here."}</div>
      <div style="font-family:var(--prose)">${st.status === "won" ? `${left} of ${PARTY} reached the valley on ${esc(dateOf(st.day))}, after ${st.day} days.` : `${esc(dateOf(st.day))}, mile ${st.miles}. ${left} of ${PARTY} still alive.`}</div>
      ${G.snowed ? `<div style="font-family:var(--prose);font-style:italic">Snow has closed the trail, and you winter at mile ${st.miles}. Next time, leave in March.</div>` : ""}${stones}<div class="count">A tally for fun, not kept: ${score} points.</div></div>`;
  })() : "";
  frame.stage(`
    <form id="seedform" class="actions" style="gap:8px" autocomplete="off">
      <label class="count" for="seed">Seed</label>
      <input id="seed" value="${esc(seed)}" spellcheck="false" style="${inp};font-family:var(--mono);width:14ch">
      <button class="btn" type="submit">Set out on this road</button>
      <button class="btn ghost" type="button" data-do="fresh">A new seed</button>
    </form>
    <div style="position:relative;width:100%;align-self:stretch"><div id="scene-slot" style="width:100%"></div>
      <div style="position:absolute;left:8px;right:8px;top:6px;display:flex;justify-content:space-between;gap:6px;font-family:var(--mono);font-size:.74rem;pointer-events:none">
        <span style="background:#000a;border-radius:9px;padding:3px 8px;white-space:nowrap;flex:none">${esc(dateOf(st.day))} · day ${st.day}</span>
        <span style="background:#000a;border-radius:9px;padding:3px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0">mile ${st.miles}${nextMark ? ` · ${esc(nextMark[1])} in ${nextMark[0] - st.miles}` : ""}</span></div></div>
    ${happened}${tally}
    <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${faces}</div>
    ${supplies}${shop}${controls}`);
  $("scene-slot").replaceWith(scene);
  frame.status(done ? `<b>${st.status === "won" ? "You reached the Willamette Valley." : "The trip ends here."}</b>`
    : river ? `<b>A river lies ahead.</b> Ford it, pay for the ferry, or wait.`
    : G.moves.length ? `<b>${esc(dateOf(st.day))}.</b> ${foodDays < 5 ? "Food is running low." : "The wagon waits."}` : `<b>Independence, ${esc(dateOf(st.day))}.</b> The store is open and you have no supplies: buy first.`);
  frame.actions(done ? `<button class="btn" data-do="fresh">Another trip</button>` : "");
  frame.score({ you: -1, head: "Trip", cols: ["Seed", "Ended", "How it went"], rows: sheet.slice(0, 20), note: "Kept only while this page is open.", empty: "Your trips go here." });
  frame.deck([["Day", `${st.day} of ${SNOW}`], ["Miles", `${st.miles} of ${GOAL}`], ["Alive", `${alive(st).length} of ${PARTY}`], ["Moves", String(G.moves.length)]],
    `The same seed and moves make this trip on the record too: play.py play-trail --table DIR play --seed "${seed}" --moves ${G.moves.join(",") || "buy/oxen=4+food=900"}`);
}

const phone = document.createElement("style"); // on a phone the log sits right under the table, not below the side panels
phone.textContent = "@media (max-width:900px){.side{display:contents}.felt{order:-2}#p-log{order:-1}#p-log .log{max-height:34vh;overflow:auto}}";
document.head.append(phone);

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  if (b.dataset.move) return move(b.dataset.move);
  const d = b.dataset.do;
  if (d === "fresh") newTrip(seedWords());
  else if (d === "go") move(`go/${pace}/${ration}`);
  else if (d === "rest") move(`rest/${ration}`);
  else if (d === "hunt") move("hunt");
});
document.addEventListener("change", (e) => {
  if (e.target.id === "pace") pace = e.target.value;
  else if (e.target.id === "ration") { ration = e.target.value; render(); }
  else if (e.target.dataset && e.target.dataset.want) { want[e.target.dataset.want] = Math.max(0, Math.floor(Number(e.target.value) || 0)); render(); }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "seedform") return newTrip($("seed").value.trim() || seedWords());
  if (e.target.id === "shop") {
    const spec = Object.entries(want).filter(([, n]) => n > 0).map(([k, n]) => `${k}=${n}`).join("+");
    if (spec) { move(`buy/${spec}`); want = Object.fromEntries(Object.keys(PRICES).map((k) => [k, 0])); render(); }
  }
});

frame.setup({ seats: false, score: true, deck: true, hints: false, scoreTitle: "Trips", deckTitle: "This trip", redraw: render });
frame.clearLog();
$("deck").style.overflowWrap = "anywhere"; // a long list of moves wraps
newTrip(seed);
