/* Hunt the Wumpus, as play-wumpus plays it (adapters/stdlib/play-wumpus): a
   dodecahedron of twenty rooms, three tunnels out of each. A wumpus sleeps in
   one, two rooms hold pits, two hold bats, and you start in a sixth; you can
   only smell, feel and hear them from the next room over. m5 walks to room 5;
   s4-8 shoots one of five arrows through up to five rooms. The cave and every
   chance after it are drawn from the seeded stream, in the add-on's order, so
   the same seed and moves make the same game here and on the record. */
/* ---- the rules ---- */
const ARROWS = 5, MAX_MOVES = 200;
const WALK = /^m([0-9]+)$/, SHOOT = /^s([0-9]+(?:-[0-9]+){0,4})$/;
const CAVE = {
  1: [2, 5, 8], 2: [1, 3, 10], 3: [2, 4, 12], 4: [3, 5, 14], 5: [1, 4, 6],
  6: [5, 7, 15], 7: [6, 8, 17], 8: [1, 7, 9], 9: [8, 10, 18], 10: [2, 9, 11],
  11: [10, 12, 19], 12: [3, 11, 13], 13: [12, 14, 20], 14: [4, 13, 15],
  15: [6, 14, 16], 16: [15, 17, 20], 17: [7, 16, 18], 18: [9, 17, 19],
  19: [11, 18, 20], 20: [13, 16, 19],
};
const ROOMS = Object.keys(CAVE).map(Number);

function cave(seedText) {
  const rng = Stream.fromText(seedText);
  const [you, wumpus, p1, p2, b1, b2] = rng.shuffled(ROOMS).slice(0, 6);
  return [{ you, wumpus, pits: [p1, p2], bats: [b1, b2], arrows: ARROWS, status: "open" }, rng];
}
function sense(st) {
  const near = CAVE[st.you];
  const told = [`You are in room ${st.you}. Tunnels lead to ${near.slice(0, -1).join(", ")} and ${near[near.length - 1]}.`];
  if (near.includes(st.wumpus)) told.push("You smell a wumpus.");
  if (st.pits.some((p) => near.includes(p))) told.push("You feel a draught.");
  if (st.bats.some((b) => near.includes(b))) told.push("You hear bats.");
  return told;
}
function over(st, status, told, line) { st.status = status; told.push(line); }
function enter(st, rng, told) {
  for (;;) {
    const room = st.you;
    if (room === st.wumpus) {
      if (rng.below(4) < 3) { st.wumpus = rng.pick(CAVE[room]); told.push("You bump the wumpus. It hurries off down a tunnel."); }
      else return over(st, "lost", told, "You bump the wumpus and it eats you.");
    }
    if (st.pits.includes(room)) return over(st, "lost", told, "You fall into a bottomless pit.");
    if (st.bats.includes(room)) { st.you = rng.below(ROOMS.length) + 1; told.push(`Giant bats carry you off to room ${st.you}.`); continue; }
    return;
  }
}
function shoot(st, rng, rooms, told) {
  st.arrows--;
  let at = st.you;
  for (const room of rooms) {
    if (CAVE[at].includes(room)) at = room;
    else { at = rng.pick(CAVE[at]); told.push("The arrow strays down a tunnel of its own."); }
    if (at === st.wumpus) return over(st, "won", told, "The arrow finds the wumpus. You win!");
    if (at === st.you) return over(st, "lost", told, "The arrow comes back and finds you.");
  }
  told.push("The arrow clatters against rock and finds nothing.");
  if (rng.below(4) < 3) {
    st.wumpus = rng.pick(CAVE[st.wumpus]);
    told.push("Far off, something big moves.");
    if (st.wumpus === st.you) return over(st, "lost", told, "The wumpus comes in and eats you.");
  }
  if (st.arrows === 0) over(st, "lost", told, "You have no arrows left.");
}
function act(st, rng, move) {
  const told = [], walk = WALK.exec(move), shot = SHOOT.exec(move);
  if (walk) {
    const room = Number(walk[1]);
    if (!CAVE[st.you].includes(room)) throw new Error(`${move}: room ${room} isn't down a tunnel from room ${st.you}`);
    st.you = room; told.push(`You walk to room ${room}.`); enter(st, rng, told);
  } else if (shot) {
    const rooms = shot[1].split("-").map(Number);
    if (!rooms.every((r) => r >= 1 && r <= ROOMS.length)) throw new Error(`${move}: there are rooms 1 to ${ROOMS.length}`);
    if (rooms.some((r, i) => i >= 2 && r === rooms[i - 2])) throw new Error(`${move}: an arrow can't turn straight back`);
    shoot(st, rng, rooms, told);
  } else throw new Error(`${JSON.stringify(move)} isn't a move: m5 walks to room 5, s4-8 shoots through rooms 4 and 8`);
  if (st.status === "open") told.push(...sense(st));
  return told;
}
/* the whole game as the add-on's `game` gives it, for checking against it */
function playWumpus(seedText, moves) {
  if (moves.length > MAX_MOVES) throw new Error(`at most ${MAX_MOVES} moves a game`);
  const [st, rng] = cave(seedText), opening = sense(st), told = [];
  for (const m of moves) {
    if (st.status !== "open") throw new Error(`${m}: the game is already over; no more moves`);
    told.push(act(st, rng, m));
  }
  return { opening, moves, told, arrows: st.arrows, room: st.you, status: st.status };
}
window.__wumpus = playWumpus; // for checking against the add-on

/* ---- the page ---- */
/* the rooms laid flat, a dodecahedron seen through one of its faces */
const AT = [[50, 4], [93.7, 35.8], [77, 87.2], [23, 87.2], [6.3, 35.8], [15.9, 38.9], [35.9, 30.6], [50, 14.1], [64.1, 30.6], [84.1, 38.9],
  [72.7, 57.4], [71.1, 79], [50, 73.9], [28.9, 79], [27.3, 57.4], [37.8, 54], [42.4, 39.6], [57.6, 39.6], [62.2, 54], [50, 62.9]];
let seed = seedWords(), G = null, sheet = [], mode = "walk";
const phone = document.createElement("style"); // on a phone the log sits right under the table, not below the side panels
phone.textContent = "@media (max-width:900px){.side{display:contents}.felt{order:-2}#p-log{order:-1}#p-log .log{max-height:34vh;overflow:auto}}";
document.head.append(phone);
const latestBox = (move, lines) => (lines.length ? `<div aria-live="polite" style="border:2px solid var(--go);border-radius:12px;padding:10px 14px;background:#0005"><div class="count">${esc(move)}</div>${lines.map((l) => `<div style="font-family:var(--prose)">${esc(l)}</div>`).join("")}</div>` : "");


function newGame(text) {
  seed = text;
  const [st, rng] = cave(seed);
  G = { st, rng, moves: [], seen: new Set([st.you]), path: [], last: null };
  mode = "walk";
  frame.log(`A cave, seed “${esc(seed)}”.<br>${sense(st).map(esc).join("<br>")}`);
  render();
}
function move(text) {
  if (G.st.status !== "open") return;
  let told;
  try { told = act(G.st, G.rng, text); } catch (e) { return frame.refuse(e.message); }
  G.moves.push(text); G.path = []; G.seen.add(G.st.you);
  G.last = [text, G.st.status === "open" ? told.slice(0, told.length - sense(G.st).length) : told];
  frame.log(`<b>${esc(text)}</b><br>${told.map(esc).join("<br>")}`);
  if (G.st.status !== "open") {
    sheet.unshift({ label: String(sheet.length + 1), cells: [esc(seed), String(G.moves.length), G.st.status === "won" ? "won" : "lost"] });
    frame.log(`<b>${G.st.status === "won" ? "The wumpus is dead." : "The hunt is over."}</b> Moves: ${esc(G.moves.join(","))}`);
  }
  render();
}
function pick(room) {
  if (G.st.status !== "open") return;
  if (mode === "walk") return move(`m${room}`);
  if (G.path.length >= 5) return frame.refuse("an arrow goes through at most five rooms");
  if (G.path.length >= 2 && G.path[G.path.length - 2] === room) return frame.refuse("an arrow can't turn straight back");
  G.path.push(room); render();
}

function render() {
  const st = G.st, done = st.status !== "open", near = CAVE[st.you];
  const edges = ROOMS.flatMap((r) => CAVE[r].filter((n) => n > r).map((n) => `<line x1="${AT[r - 1][0]}" y1="${AT[r - 1][1]}" x2="${AT[n - 1][0]}" y2="${AT[n - 1][1]}" stroke="#ffffff33" stroke-width="0.7"/>`)).join("");
  const here = (r) => (r === st.you ? "#ffd34d" : G.path.includes(r) ? "#9ff0b4" : near.includes(r) && !done ? "#f4ecdc" : G.seen.has(r) ? "#c6c0b2" : "#4a5450");
  const mark = (r) => (!done ? "" : r === st.wumpus ? "W" : st.pits.includes(r) ? "P" : st.bats.includes(r) ? "B" : "");
  const nodes = ROOMS.map((r) => {
    const [x, y] = AT[r - 1], live = !done && (mode === "shoot" || near.includes(r));
    const tag = r === st.you ? ", you are here" : G.path.includes(r) ? `, arrow stop ${G.path.indexOf(r) + 1}` : near.includes(r) ? ", a tunnel from here" : G.seen.has(r) ? ", visited" : "";
    return `<g data-room="${r}" role="button" tabindex="${live ? 0 : -1}" aria-label="Room ${r}${tag}" aria-disabled="${!live}" style="cursor:${live ? "pointer" : "default"}">
      <circle cx="${x}" cy="${y}" r="4.6" fill="${here(r)}" stroke="#0b1110" stroke-width="0.8"/>
      <text x="${x}" y="${y + 1.4}" text-anchor="middle" font-size="4" font-weight="800" fill="#0b1110" font-family="var(--ui)">${r}</text>
      ${mark(r) ? `<text x="${x}" y="${y - 6}" text-anchor="middle" font-size="4.4" font-weight="800" fill="${mark(r) === "W" ? "#ff9b85" : "#ffd34d"}" font-family="var(--ui)">${mark(r)}</text>` : ""}</g>`;
  }).join("");
  frame.stage(`
    ${G.last ? latestBox(...G.last) : ""}
    <form id="seedform" class="actions" style="gap:8px" autocomplete="off">
      <label class="count" for="seed">Seed</label>
      <input id="seed" value="${esc(seed)}" spellcheck="false" style="font:inherit;font-family:var(--mono);width:14ch;padding:7px 10px;border-radius:9px;border:2px solid var(--edge);background:#0004;color:var(--chalk)">
      <button class="btn" type="submit">Enter this cave</button>
      <button class="btn ghost" type="button" data-do="fresh">A new seed</button>
    </form>
    <div class="actions" style="gap:8px;justify-content:center" role="group" aria-label="What to do">
      <button class="toggle" data-mode="walk" aria-pressed="${mode === "walk"}" ${done ? "disabled" : ""}>Walk</button>
      <button class="toggle" data-mode="shoot" aria-pressed="${mode === "shoot"}" ${done ? "disabled" : ""}>Shoot an arrow</button>
    </div>
    <svg viewBox="0 0 100 100" role="group" aria-label="The cave, twenty rooms" style="width:min(100%,520px);display:block;margin:0 auto">${edges}${nodes}</svg>
    ${mode === "shoot" && !done ? `<div class="actions" style="gap:8px;justify-content:center"><span class="count">Arrow through: ${G.path.length ? G.path.join(" → ") : "pick up to five rooms"}</span>
      <button class="btn" data-do="fire" ${G.path.length ? "" : "disabled"}>Fire</button><button class="btn ghost" data-do="clear" ${G.path.length ? "" : "disabled"}>Clear</button></div>` : ""}`);
  frame.status(done
    ? `<b>${st.status === "won" ? "You win." : "You lose."}</b> W is the wumpus, P a pit, B bats.`
    : sense(st).map((l, i) => (i ? `<br>${esc(l)}` : `<b>${esc(l)}</b>`)).join(""));
  frame.actions(done ? `<button class="btn" data-do="fresh">Another cave</button>` : "");
  frame.score({ you: -1, head: "Cave", cols: ["Seed", "Moves", "How it went"], rows: sheet.slice(0, 20), note: "Kept only while this page is open.", empty: "Your hunts go here." });
  frame.deck([["Room", String(st.you)], ["Arrows", `${st.arrows} of ${ARROWS}`], ["Rooms seen", `${G.seen.size} of 20`], ["Moves", String(G.moves.length)]],
    `The same seed and moves play this cave on the record too: play.py play-wumpus --table DIR play --seed "${seed}" --moves ${G.moves.join(",") || "m5"}`);
}

document.addEventListener("click", (e) => {
  const room = e.target.closest("[data-room]");
  if (room) return pick(Number(room.dataset.room));
  const b = e.target.closest("button"); if (!b || b.disabled) return;
  if (b.dataset.mode) { mode = b.dataset.mode; G.path = []; return render(); }
  if (b.dataset.do === "fresh") newGame(seedWords());
  else if (b.dataset.do === "clear") { G.path = []; render(); }
  else if (b.dataset.do === "fire" && G.path.length) move(`s${G.path.join("-")}`);
});
document.addEventListener("keydown", (e) => {
  const room = e.target.closest && e.target.closest("[data-room]");
  if (room && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(Number(room.dataset.room)); }
});
document.addEventListener("submit", (e) => {
  if (e.target.id !== "seedform") return;
  e.preventDefault();
  newGame($("seed").value.trim() || seedWords());
});

frame.setup({ seats: false, score: true, deck: true, hints: false, scoreTitle: "Hunts", deckTitle: "This cave", redraw: render });
frame.clearLog();
$("deck").style.overflowWrap = "anywhere"; // a long list of moves wraps
newGame(seed);
