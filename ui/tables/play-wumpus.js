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
/* The page shows the cave from inside: the room you are in, three tunnel mouths,
   a torch, and what you smell, feel and hear drawn as mist, wind and bats. The
   map beside it fills in only as you explore. None of it is a rule; the rules
   above say what happens, and the same seed and moves make the same cave. */
const AT = [[50, 4], [93.7, 35.8], [77, 87.2], [23, 87.2], [6.3, 35.8], [15.9, 38.9], [35.9, 30.6], [50, 14.1], [64.1, 30.6], [84.1, 38.9],
  [72.7, 57.4], [71.1, 79], [50, 73.9], [28.9, 79], [27.3, 57.4], [37.8, 54], [42.4, 39.6], [57.6, 39.6], [62.2, 54], [50, 62.9]];
let seed = seedWords(), G = null, sheet = [], mode = "walk";
const MOUTHS = [{ cx: 130, w: 118, h: 140, y: 270 }, { cx: 320, w: 84, h: 100, y: 240 }, { cx: 510, w: 118, h: 140, y: 270 }];
const ICON = [[/smell/i, "👃"], [/draught/i, "💨"], [/bats? carry|Giant bats/i, "🦇"], [/hear bats/i, "🦇"], [/pit/i, "🕳️"], [/eats you|comes in and eats/i, "💀"],
  [/finds the wumpus/i, "🏆"], [/comes back/i, "💀"], [/strays/i, "🏹"], [/clatters/i, "🏹"], [/something big|hurries off/i, "👣"], [/out of arrows|worn out|lost in/i, "🕯️"]];
const icon = (l) => (ICON.find(([re]) => re.test(l)) || [0, "•"])[1];
const hash = (n) => Math.imul(n + 7, 2654435761) >>> 0;
const phone = document.createElement("style");
phone.textContent = "@media (max-width:900px){.side{display:contents}.felt{order:-2}#p-log{order:-1}#p-log .log{max-height:34vh;overflow:auto}}";
document.head.append(phone);

function caveScene(st, fx, done) {
  const near = [...CAVE[st.you]].sort((p, q) => AT[p - 1][0] - AT[q - 1][0]), h = hash(st.you), hue = 20 + (h % 50), seen = G.seen;
  const stal = [...Array(11)].map((_, k) => { const x = 20 + k * 58 + ((h >> k) & 15), len = 18 + ((h >> (k + 2)) & 31); return `<path d="M${x - 9} 0 L${x} ${len} L${x + 9} 0Z" fill="hsl(${hue},14%,${24 + (k % 3) * 4}%)"/>`; }).join("");
  const sense_ = sense(st).join(" "), smell = /smell/.test(sense_), draft = /draught/.test(sense_), bats = /hear bats/.test(sense_);
  const mouths = near.map((room, k) => {
    const m = MOUTHS[k], live = !done, tag = G.path.includes(room) ? `, arrow stop ${G.path.indexOf(room) + 1}` : seen.has(room) ? ", visited" : "";
    const arch = `M${m.cx - m.w / 2} ${m.y} V${m.y - m.h * 0.55} Q${m.cx} ${m.y - m.h * 1.15} ${m.cx + m.w / 2} ${m.y - m.h * 0.55} V${m.y}Z`;
    const aim = mode === "shoot" && !done;
    return `<g data-room="${room}" role="button" tabindex="${live ? 0 : -1}" aria-label="Tunnel to room ${room}${tag}" style="cursor:${live ? "pointer" : "default"}" class="mouth ${aim ? "aim" : ""}">
      <path d="${arch}" fill="#030505" stroke="hsl(${hue},14%,44%)" stroke-width="7"/>
      <path d="${arch}" fill="url(#deep)" opacity=".9"/>
      <g transform="translate(${m.cx},${m.y - m.h - 12})"><rect x="-22" y="-13" width="44" height="26" rx="6" fill="${G.path.includes(room) ? "#9ff0b4" : "#5a3d1e"}" stroke="${seen.has(room) ? "#ffd34d" : "#7a5a30"}" stroke-width="2.5"/>
      <text y="6" text-anchor="middle" font-size="17" font-weight="800" fill="${G.path.includes(room) ? "#0b1110" : "#ffe9a8"}" font-family="var(--ui)">${room}</text></g>
      ${aim ? `<g transform="translate(${m.cx},${m.y - m.h * 0.45})" stroke="#ff9b85" stroke-width="2.5" fill="none"><circle r="13"/><path d="M-19 0H-7M7 0H19M0 -19V-7M0 7V19"/></g>` : ""}</g>`;
  }).join("");
  const batFly = [...Array(bats || fx === "carried" ? (fx === "carried" ? 9 : 4) : 0)].map((_, k) => `<g transform="translate(0,${30 + ((k * 47) % 130)})"><g class="bat" style="animation-delay:${-(k * 0.9)}s;animation-duration:${fx === "carried" ? 1.3 + (k % 3) * 0.3 : 3.2 + (k % 3)}s"><path class="wing" d="M-15 0 Q-8 -10 0 0 Q8 -10 15 0 Q8 -2 0 5 Q-8 -2 -15 0Z" fill="#150f1c" stroke="#3a2f4a"/></g></g>`).join("");
  const wind = draft ? [...Array(9)].map((_, k) => `<path class="wind" d="M0 ${50 + k * 26} q22 -9 44 0 t44 0" style="animation-delay:${-(k * 0.37)}s"/>`).join("") : "";
  const mist = smell ? `<g filter="url(#blur)" class="mist"><ellipse cx="200" cy="270" rx="150" ry="36" fill="#74f08a"/><ellipse cx="450" cy="250" rx="170" ry="40" fill="#74f08a"/><ellipse cx="330" cy="300" rx="190" ry="30" fill="#5bd176"/></g>` : "";
  const flame = `<g transform="translate(46,258)"><rect x="-3" y="0" width="6" height="40" fill="#5a3b1c"/><g class="flame"><path d="M0 0 C-13 -14 -5 -26 0 -42 C5 -26 13 -14 0 0Z" fill="#ff8a1f"/><path d="M0 -2 C-6 -10 -2 -18 0 -28 C2 -18 6 -10 0 -2Z" fill="#ffe27a"/></g></g>`;
  const eyes = fx === "eaten" ? `<g class="eyes" transform="translate(320,170)"><ellipse cx="-34" rx="22" ry="14" fill="#ffe14d"/><ellipse cx="34" rx="22" ry="14" fill="#ffe14d"/><ellipse cx="-34" rx="5" ry="12" fill="#220"/><ellipse cx="34" rx="5" ry="12" fill="#220"/></g>` : "";
  const arrow = fx === "arrow" || fx === "won" ? `<g class="arrowfx"><path d="M0 0 H54 M46 -5 L54 0 L46 5" stroke="#f4ecdc" stroke-width="3" fill="none" transform="rotate(-90)"/></g>` : "";
  let title = "";
  if (done) {
    const won = st.status === "won", last = (G.last && G.last[2]) || "";
    const t = won ? "THE WUMPUS IS DEAD" : /pit/.test(last) ? "LOST IN A PIT" : /own|comes back/.test(last) ? "YOUR OWN ARROW" : /eats/.test(last) ? "EATEN" : "THE HUNT IS OVER";
    title = `<g class="title"><rect x="0" y="120" width="640" height="76" fill="#000a"/><text x="320" y="170" text-anchor="middle" font-size="34" font-weight="900" fill="${won ? "#ffd34d" : "#ff9b85"}" font-family="var(--lid-font,var(--ui))" letter-spacing="2">${t}</text></g>`;
  }
  return `<svg class="cave ${fx ? "fx-" + fx : ""} ${draft ? "draft" : ""}" viewBox="0 0 640 340" role="img" aria-label="Room ${st.you}. ${esc(sense_)}" style="display:block;width:100%;height:auto;border-radius:12px;background:#050807">
    <style>
      .room{animation:enter .5s ease-out} @keyframes enter{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}
      .mouth:hover path:first-child,.mouth:focus path:first-child{stroke:#ffd34d} .mouth.aim:hover path:first-child{stroke:#ff9b85}
      .flame{transform-origin:0 0;animation:flick .22s ease-in-out infinite alternate} @keyframes flick{from{transform:scale(1,1) skewX(-2deg)}to{transform:scale(.93,1.1) skewX(3deg)}}
      .draft .flame{animation:lean .5s ease-in-out infinite alternate} @keyframes lean{from{transform:skewX(-22deg) scale(.9,1)}to{transform:skewX(-32deg) scale(.8,1.1)}}
      .glow{animation:glow .3s ease-in-out infinite alternate} @keyframes glow{from{opacity:.93}to{opacity:1}}
      .wind{fill:none;stroke:#cfe8ff;stroke-width:1.6;opacity:0;animation:wind 1.9s linear infinite} @keyframes wind{0%{opacity:0;transform:translateX(-90px)}20%{opacity:.45}80%{opacity:.45}100%{opacity:0;transform:translateX(700px)}}
      .bat{animation:bat 3.6s linear infinite} @keyframes bat{from{transform:translate(-40px,0)}50%{transform:translate(320px,-26px)}to{transform:translate(700px,10px)}}
      .wing{transform-box:fill-box;transform-origin:center;animation:flap .16s ease-in-out infinite alternate} @keyframes flap{from{transform:scaleY(1)}to{transform:scaleY(-.6)}}
      .mist{animation:mist 4s ease-in-out infinite alternate;opacity:.34} @keyframes mist{from{transform:translateX(-14px)}to{transform:translateX(14px)}}
      .arrowfx{animation:arrow .8s ease-in forwards;transform:translate(320px,320px)} @keyframes arrow{to{transform:translate(320px,130px) scale(.4);opacity:0}}
      .fx-arrow .room,.fx-won .room,.fx-eaten .room,.fx-fall .room{animation:none}
      .fx-fall .room{animation:fall 1.3s ease-in forwards} @keyframes fall{to{transform:translateY(120px) scale(.9);opacity:0}}
      .fx-carried .room{animation:swirl 1.3s ease-in-out} @keyframes swirl{0%{opacity:0;transform:rotate(-6deg) scale(1.15);filter:blur(6px)}60%{filter:blur(2px)}100%{opacity:1;transform:none;filter:none}}
      .eyes{animation:eyes .7s ease-out both} @keyframes eyes{from{opacity:0;transform:translate(320px,170px) scale(.2)}to{opacity:1;transform:translate(320px,170px) scale(1.5)}}
      .fx-eaten .flash{animation:red 1s ease-out both} .fx-won .flash{animation:gold 1.2s ease-out both} .fx-fall .flash{animation:none}
      @keyframes red{0%{opacity:.85}100%{opacity:.25}} @keyframes gold{0%{opacity:.8}100%{opacity:0}}
      .title{animation:enter .8s .6s ease-out both}
      @media (prefers-reduced-motion:reduce){.room,.flame,.glow,.wind,.bat,.wing,.mist,.arrowfx,.eyes,.title,.fx-fall .room,.fx-carried .room{animation:none}.wind{opacity:.3}.title{opacity:1}}
    </style>
    <defs>
      <radialGradient id="deep" cx=".5" cy=".6" r=".7"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#0c1210"/></radialGradient>
      <radialGradient id="torch" cx="46" cy="258" r="560" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".35" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".72"/></radialGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="18"/></filter>
    </defs>
    <g class="room">
      <rect width="640" height="340" fill="hsl(${hue},18%,19%)"/>
      <path d="M0 270 Q320 232 640 270 V340 H0Z" fill="hsl(${hue},16%,27%)"/>
      ${stal}${mouths}${[...Array(7)].map((_, k) => `<ellipse cx="${60 + ((h >> k) & 7) * 80 + k * 5}" cy="${290 + (k % 3) * 16}" rx="${8 + (k % 4) * 4}" ry="3" fill="hsl(${hue},12%,20%)"/>`).join("")}
      ${flame}${mist}${wind}${batFly}
    </g>
    <rect class="glow" width="640" height="340" fill="url(#torch)" pointer-events="none"/>
    <rect class="flash" width="640" height="340" fill="${fx === "won" ? "#ffd34d" : "#a01010"}" opacity="0" pointer-events="none"/>
    ${arrow}${eyes}${title}</svg>`;
}

function mapSvg(st, done) {
  const seen = G.seen, near = CAVE[st.you], known = new Set([...seen, ...[...seen].flatMap((r) => CAVE[r])]);
  const edges = ROOMS.flatMap((r) => CAVE[r].filter((n) => n > r && (done || seen.has(r) || seen.has(n))).map((n) => `<line x1="${AT[r - 1][0]}" y1="${AT[r - 1][1]}" x2="${AT[n - 1][0]}" y2="${AT[n - 1][1]}" stroke="#ffffff44" stroke-width="0.8"/>`)).join("");
  const fill = (r) => (r === st.you ? "#ffd34d" : G.path.includes(r) ? "#9ff0b4" : near.includes(r) && !done ? "#f4ecdc" : seen.has(r) ? "#c6c0b2" : "#4a5450");
  const mark = (r) => (!done ? "" : r === st.wumpus ? "W" : st.pits.includes(r) ? "P" : st.bats.includes(r) ? "B" : "");
  const nodes = ROOMS.map((r) => {
    const [x, y] = AT[r - 1], live = !done && mode === "shoot", dim = !known.has(r) && !done, tag = r === st.you ? ", you are here" : seen.has(r) ? ", visited" : "";
    return `<g ${live ? `data-room="${r}" role="button" tabindex="0"` : ""} aria-label="Room ${r}${tag}" style="cursor:${live ? "pointer" : "default"}" opacity="${dim ? (live ? 0.5 : 0.28) : 1}">
      <circle cx="${x}" cy="${y}" r="${dim ? 3.6 : 4.8}" fill="${fill(r)}" stroke="#0b1110" stroke-width="0.8"/>
      ${dim && !live ? "" : `<text x="${x}" y="${y + 1.4}" text-anchor="middle" font-size="${dim ? 3.2 : 4}" font-weight="800" fill="#0b1110" font-family="var(--ui)">${r}</text>`}
      ${mark(r) ? `<text x="${x}" y="${y - 6}" text-anchor="middle" font-size="4.4" font-weight="800" fill="${mark(r) === "W" ? "#ff9b85" : "#ffd34d"}" font-family="var(--ui)">${mark(r)}</text>` : ""}</g>`;
  }).join("");
  return `<svg viewBox="0 0 100 100" role="group" aria-label="Your map of the cave, filling in as you explore" style="width:100%;display:block">${edges}${nodes}</svg>`;
}

const latestBox = (move, lines) => (lines.length ? `<div aria-live="polite" style="border:2px solid var(--go);border-radius:12px;padding:10px 14px;background:#0006;display:grid;gap:5px"><div class="count">${esc(move)}</div>${lines.map((l) => `<div style="display:flex;gap:10px;align-items:center;font-family:var(--prose)"><span style="font-size:1.3rem" aria-hidden="true">${icon(l)}</span><span>${esc(l)}</span></div>`).join("")}</div>` : "");

function newGame(text) {
  seed = text;
  const [st, rng] = cave(seed);
  G = { st, rng, moves: [], seen: new Set([st.you]), path: [], last: null, fx: "" };
  mode = "walk";
  frame.log(`A cave, seed “${esc(seed)}”.<br>${sense(st).map(esc).join("<br>")}`);
  render();
}
function move(text) {
  if (G.st.status !== "open") return;
  let told;
  try { told = act(G.st, G.rng, text); } catch (e) { return frame.refuse(e.message); }
  G.moves.push(text); G.path = []; G.seen.add(G.st.you);
  const shown = G.st.status === "open" ? told.slice(0, told.length - sense(G.st).length) : told;
  G.last = [text, shown, shown[shown.length - 1] || ""];
  const all = told.join(" ");
  G.fx = /bottomless pit/.test(all) ? "fall" : /eats you|comes in and eats/.test(all) ? "eaten" : /You win/.test(all) ? "won" : text[0] === "s" ? "arrow" : /Giant bats/.test(all) ? "carried" : "";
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
  const st = G.st, done = st.status !== "open", fx = G.fx;
  G.fx = ""; // an animation plays once, with the move that caused it
  frame.stage(`
    <form id="seedform" class="actions" style="gap:8px" autocomplete="off">
      <label class="count" for="seed">Seed</label>
      <input id="seed" value="${esc(seed)}" spellcheck="false" style="font:inherit;font-family:var(--mono);width:14ch;padding:7px 10px;border-radius:9px;border:2px solid var(--edge);background:#0004;color:var(--chalk)">
      <button class="btn" type="submit">Enter this cave</button>
      <button class="btn ghost" type="button" data-do="fresh">A new seed</button>
    </form>
    <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;width:100%;align-self:stretch">
      <div style="flex:2 1 340px;min-width:0;display:grid;gap:8px">${caveScene(st, fx, done)}
        <div class="actions" style="gap:8px;justify-content:center" role="group" aria-label="What to do">
          <button class="toggle" data-mode="walk" aria-pressed="${mode === "walk"}" ${done ? "disabled" : ""}>🔦 Walk</button>
          <button class="toggle" data-mode="shoot" aria-pressed="${mode === "shoot"}" ${done ? "disabled" : ""}>🏹 Shoot · ${st.arrows} left</button>
        </div>
        ${mode === "shoot" && !done ? `<div class="actions" style="gap:8px;justify-content:center"><span class="count">Arrow through: ${G.path.length ? G.path.join(" → ") : "pick a tunnel, then on the map for more"}</span>
          <button class="btn" data-do="fire" ${G.path.length ? "" : "disabled"}>Fire</button><button class="btn ghost" data-do="clear" ${G.path.length ? "" : "disabled"}>Clear</button></div>` : ""}</div>
      <div style="flex:1 1 220px;max-width:320px;margin:0 auto;display:grid;gap:4px"><div class="count" style="text-align:center">Your map</div>${mapSvg(st, done)}</div>
    </div>
    ${G.last ? latestBox(...G.last) : ""}`);
  frame.status(done
    ? `<b>${st.status === "won" ? "You win." : "You lose."}</b> W is the wumpus, P a pit, B bats.`
    : sense(st).map((l, i) => (i ? `<br>${icon(l)} ${esc(l)}` : `<b>${esc(l)}</b>`)).join(""));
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
