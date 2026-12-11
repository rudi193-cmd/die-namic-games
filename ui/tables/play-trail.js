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
const KIT = { oxen: 4, food: 900, ammo: 100, parts: 3, medicine: 3 };

const phone = document.createElement("style"); // on a phone the log sits right under the table, not below the side panels
phone.textContent = "@media (max-width:900px){.side{display:contents}.felt{order:-2}#p-log{order:-1}#p-log .log{max-height:34vh;overflow:auto}}";
document.head.append(phone);
const latestBox = (move, lines) => (lines.length ? `<div aria-live="polite" style="border:2px solid var(--go);border-radius:12px;padding:10px 14px;background:#0005"><div class="count">${esc(move)}</div>${lines.map((l) => `<div style="font-family:var(--prose)">${esc(l)}</div>`).join("")}</div>` : "");
let seed = seedWords(), G = null, sheet = [], pace = "steady", ration = "filling", want = { ...KIT };

function newTrip(text) {
  seed = text;
  const [st, rng] = start(seed);
  G = { st, rng, moves: [], last: null };
  want = { ...KIT };
  frame.log(`A trip west, seed “${esc(seed)}”. In the party: ${st.people.map((p) => esc(p.name)).join(", ")} (the leader first).`);
  render();
}
function move(text) {
  if (G.st.status !== "open") return;
  let told;
  try { told = act(G.st, G.rng, text); } catch (e) { return frame.refuse(e.message); }
  G.moves.push(text);
  G.last = [text, G.st.status === "open" ? told.slice(0, -2) : told];
  frame.log(`<b>${esc(text)}</b><br>${told.slice(0, told.length && G.st.status === "open" ? -2 : told.length).map(esc).join("<br>") || "…"}`);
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
  const pct = Math.min(100, (st.miles / GOAL) * 100);
  const ticks = LANDMARKS.slice(0, -1).map(([m, name, kind]) => `<span title="${esc(name)}" style="position:absolute;left:${(m / GOAL) * 100}%;top:-3px;width:2px;height:16px;background:${kind === "river" ? "#7fc8ff" : kind === "fort" ? "#ffd34d" : "#ffffff55"}"></span>`).join("");
  const party = st.people.map((p) => `<span style="padding:4px 10px;border-radius:999px;border:2px solid var(--edge);${p.alive ? "" : "opacity:.45;text-decoration:line-through;"}${p.ill ? "border-color:#ff9b85;" : ""}">${esc(p.name)}${p.alive ? (p.ill ? " · ill" : "") : " · gone"}</span>`).join(" ");
  const inp = "font:inherit;padding:7px;border-radius:9px;border:2px solid var(--edge);background:#0004;color:var(--chalk)";
  const sel = (id, table, cur) => `<select id="${id}" style="${inp}">${Object.keys(table).map((k) => `<option ${k === cur ? "selected" : ""}>${k}</option>`).join("")}</select>`;
  const price = (k) => (st.miles === 0 ? PRICES[k] : Math.floor(PRICES[k] * 5 / 4));
  const total = Object.entries(want).reduce((s, [k, n]) => s + n * price(k), 0);
  const shop = !done && !river && atStore(st) ? `
    <form id="shop" class="actions" style="gap:8px;align-items:end" autocomplete="off">
      ${Object.keys(PRICES).map((k) => `<label class="count" style="display:grid;gap:2px">${k} · ${money(price(k))}
        <input data-want="${k}" type="number" min="0" value="${want[k] || 0}" style="${inp};width:8ch"></label>`).join("")}
      <button class="btn" type="submit" ${total && total <= st.cash ? "" : "disabled"}>Buy for ${money(total)}</button>
    </form>` : "";
  const controls = done ? "" : river ? `
    <div class="actions" style="gap:8px;justify-content:center"><span class="count">The river is ${st.river} feet deep.</span>
      <button class="btn" data-move="ford">Ford it</button><button class="btn" data-move="ferry" ${st.cash >= FERRY ? "" : "disabled"}>Ferry · ${money(FERRY)}</button><button class="btn ghost" data-move="wait">Wait a day</button></div>` : `
    <div class="actions" style="gap:8px;justify-content:center;align-items:center">
      <label class="count" for="pace">Pace</label>${sel("pace", PACES, pace)}
      <label class="count" for="ration">Rations</label>${sel("ration", RATIONS, ration)}
      <button class="btn" data-do="go" ${st.oxen ? "" : "disabled"}>Travel</button>
      <button class="btn ghost" data-do="rest">Rest three days</button>
      <button class="btn ghost" data-do="hunt" ${st.ammo ? "" : "disabled"}>Hunt</button></div>`;
  frame.stage(`
    ${G.last ? latestBox(...G.last) : ""}
    <form id="seedform" class="actions" style="gap:8px" autocomplete="off">
      <label class="count" for="seed">Seed</label>
      <input id="seed" value="${esc(seed)}" spellcheck="false" style="${inp};font-family:var(--mono);width:14ch">
      <button class="btn" type="submit">Set out on this road</button>
      <button class="btn ghost" type="button" data-do="fresh">A new seed</button>
    </form>
    <div style="display:grid;gap:6px"><div class="count">${esc(dateOf(st.day))} · mile ${st.miles} of ${GOAL}${nextMark ? ` · next, ${esc(nextMark[1])}, ${nextMark[0] - st.miles} miles` : ""}</div>
      <div role="img" aria-label="${st.miles} of ${GOAL} miles" style="position:relative;height:10px;border-radius:99px;background:#0006;margin:4px 0 8px">${ticks}<span style="display:block;height:100%;width:${pct}%;border-radius:99px;background:var(--go)"></span></div></div>
    <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">${party}</div>
    <div style="display:flex;flex-wrap:wrap;gap:10px 18px;justify-content:center;font-family:var(--mono);font-size:.9rem">
      <span>food ${st.food} lb</span><span>ammo ${st.ammo}</span><span>oxen ${st.oxen}</span><span>parts ${st.parts}</span><span>medicine ${st.medicine}</span><span>cash ${money(st.cash)}</span></div>
    ${shop}${controls}`);
  const last = G.moves.length ? "" : "You're at Independence with the store open and no supplies: buy first.";
  frame.status(done ? `<b>${st.status === "won" ? "You reached the Willamette Valley." : "The trip ends here."}</b> ${esc(st.status === "won" ? `${alive(st).length} of ${PARTY} alive, ${dateOf(st.day)}.` : "")}`
    : river ? `<b>A river lies ahead.</b> Ford it, pay for the ferry, or wait.` : `<b>${esc(dateOf(st.day))}.</b> ${esc(last)}`);
  frame.actions(done ? `<button class="btn" data-do="fresh">Another trip</button>` : "");
  frame.score({ you: -1, head: "Trip", cols: ["Seed", "Ended", "How it went"], rows: sheet.slice(0, 20), note: "Kept only while this page is open.", empty: "Your trips go here." });
  frame.deck([["Day", `${st.day} of ${SNOW}`], ["Miles", `${st.miles} of ${GOAL}`], ["Alive", `${alive(st).length} of ${PARTY}`], ["Moves", String(G.moves.length)]],
    `The same seed and moves make this trip on the record too: play.py play-trail --table DIR play --seed "${seed}" --moves ${G.moves.join(",") || "buy/oxen=4+food=900"}`);
}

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
  else if (e.target.id === "ration") ration = e.target.value;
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
