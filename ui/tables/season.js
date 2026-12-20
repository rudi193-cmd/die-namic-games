/* A season on the page, for fun and nothing else: Halloween week, solstice week and any Friday the 13th dress
   every page a little. ?season=halloween, solstice, friday13 shows one on any day; ?season=off turns it off. */
(function () {
  const q = new URLSearchParams(location.search).get("season"), d = new Date(), m = d.getMonth() + 1, day = d.getDate();
  const s = q || (m === 10 && day >= 24 ? "halloween" : m === 12 && day >= 18 && day <= 24 ? "solstice" : d.getDay() === 5 && day === 13 ? "friday13" : "");
  if (!["halloween", "solstice", "friday13"].includes(s)) return;
  const css = document.createElement("style");
  css.textContent = `#season{position:fixed;inset:0;pointer-events:none;z-index:40;overflow:hidden}
  #season .flake{position:absolute;top:-12px;color:#fff;opacity:.85;animation:fall linear infinite}@keyframes fall{to{transform:translateY(105vh) translateX(30px)}}
  #season .corner{position:absolute;font-size:1.8rem}#season .cat{position:absolute;bottom:4px;font-size:1.8rem;left:-60px;animation:cat 18s linear infinite}
  @keyframes cat{0%,60%{transform:translateX(0)}100%{transform:translateX(calc(100vw + 120px))}}
  #season .glow{position:absolute;inset:0;animation:glow 2.6s ease-in-out infinite alternate}@keyframes glow{from{opacity:.55}to{opacity:1}}
  #season .tag{position:absolute;left:10px;bottom:8px;font:600 .72rem system-ui,sans-serif;background:#000a;color:#fff;border-radius:9px;padding:3px 9px;opacity:0;animation:tag 8s 1s ease-out both}@keyframes tag{0%,90%{opacity:1}100%{opacity:0}}
  @media (prefers-reduced-motion:reduce){#season .flake,#season .cat,#season .glow,#season .tag{animation:none}#season .tag{opacity:0}}`;
  const el = document.createElement("div");
  el.id = "season"; el.setAttribute("aria-hidden", "true");
  if (s === "solstice") el.innerHTML = [...Array(36)].map((_, k) => `<span class="flake" style="left:${(k * 29) % 100}%;font-size:${8 + (k % 5) * 3}px;animation-duration:${7 + (k % 7)}s;animation-delay:${-(k * 0.7)}s">❄</span>`).join("") + `<span class="tag">❄ Solstice week: the longest night is the 21st.</span>`;
  else if (s === "halloween") el.innerHTML = `<div class="glow" style="box-shadow:inset 0 0 140px #ff7a1a66"></div><svg class="corner" style="left:0;top:0;width:110px;height:110px" viewBox="0 0 100 100" stroke="#ffffffaa" fill="none"><path d="M0 0 Q40 40 0 100M0 0 Q40 40 100 0M0 0 L70 70M0 0 L45 85M0 0 L85 45"/><path d="M22 0 Q22 22 0 22M45 0 Q45 45 0 45M70 0 Q70 70 0 70"/></svg><span class="corner" style="right:10px;bottom:6px;font-size:2.2rem">🎃</span><span class="tag">🎃 Halloween week.</span>`;
  else el.innerHTML = `<span class="cat">🐈‍⬛</span><span class="tag">Friday the 13th. Mind the black cat.</span>`;
  document.head.append(css);
  document.body.append(el);
})();
