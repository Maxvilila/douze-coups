const $ = s => document.querySelector(s);
const show = id => ["setup", "game", "end"].forEach(x => $("#" + x).hidden = x !== id);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = ms => { if (ms < 10000) return (Math.max(ms, 0) / 1000).toFixed(1); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const levels = () => [...document.querySelectorAll(".lv:checked")].map(e => +e.value);

let pool = [], S = null;

/* ---------- Réglages ---------- */
function updateCount() {
  const lv = levels(), k = pool.filter(q => lv.includes(q.d)).length;
  $("#count").textContent = pool.length ? k.toLocaleString("fr-FR") + " questions disponibles" : "";
  $("#go").disabled = !k;
}
Promise.all([
  fetch("data/questions_faciles.json").then(r => { if (!r.ok) throw new Error("questions_faciles.json"); return r.json(); }),
  fetch("data/questions.json").then(r => { if (!r.ok) throw new Error("questions.json"); return r.json(); })
]).then(([easy, regular]) => {
  pool = [...easy, ...regular];
  updateCount();
}).catch(() => { $("#err").hidden = false; $("#count").hidden = true; });
document.querySelectorAll(".lv").forEach(e => e.onchange = updateCount);
const setN = v => $("#n").value = Math.min(12, Math.max(2, v));
$("#minus").onclick = () => setN(+$("#n").value - 1);
$("#plus").onclick = () => setN(+$("#n").value + 1);

$("#go").onclick = () => {
  const n = Math.min(12, Math.max(2, +$("#n").value || 2));
  const ms = Math.max(5, +$("#secs").value || 60) * 1000;
  S = { players: Array.from({ length: n }, (_, i) => ({ name: "Joueur " + (i + 1), ms })),
        cur: 0, paused: true, over: false, last: 0, levels: levels(), deck: [], q: null };
  nextQ(); show("game"); render();
  overlay("Prêt ?", "Appuyez sur P pour lancer le chrono de " + S.players[0].name + ".");
  document.activeElement.blur();
};
$("#again").onclick = () => show("setup");

/* ---------- Partie ---------- */
const alive = () => S.players.filter(p => p.ms > 0);

function nextQ() {
  if (!S.deck.length) S.deck = shuffle(pool.filter(q => S.levels.includes(q.d)));
  S.q = S.deck.pop();
  $("#theme").textContent = S.q.t.replace(/\s*\(.*\)\s*$/, "");
  $("#q").textContent = S.q.q;
  $("#a").textContent = S.q.a;
  $("#n-an").textContent = S.q.n || "";
}

function nextPlayer() {
  do { S.cur = (S.cur + 1) % S.players.length; } while (S.players[S.cur].ms <= 0);
}

function overlay(title, sub) {
  $("#ov").hidden = !title;
  if (title) { $("#ov-t").textContent = title; $("#ov-s").textContent = sub; }
}

function render() {
  const L = $("#players");
  if (L.children.length !== S.players.length)
    L.replaceChildren(...S.players.map(() => { const li = document.createElement("li"); li.innerHTML = '<span class="nm"></span><b class="t"></b>'; return li; }));
  S.players.forEach((p, i) => {
    const li = L.children[i];
    li.className = [i === S.cur && !S.over ? "on" : "", p.ms <= 0 ? "out" : "", p.ms > 0 && p.ms < 10000 ? "low" : ""].join(" ").trim();
    li.children[0].textContent = p.name;
    li.children[1].textContent = fmt(p.ms);
  });
}

function tick() {
  if (!S || S.paused || S.over) return;
  const now = performance.now(), p = S.players[S.cur];
  p.ms -= now - S.last; S.last = now;
  if (p.ms <= 0) { p.ms = 0; expire(); }
  render();
}

function expire() {
  const out = S.players[S.cur];
  S.paused = true;
  if (alive().length <= 1) return end();
  nextPlayer(); nextQ();
  overlay("Temps écoulé : " + out.name, out.name + " est éliminé. P pour reprendre avec " + S.players[S.cur].name + ".");
}

function end() {
  S.over = true;
  const w = alive()[0];
  $("#win").textContent = w.name + " remporte le coup fatal";
  $("#win-s").textContent = "Il lui reste " + fmt(w.ms) + ".";
  show("end");
}

function correct() {
  if (!S || S.paused || S.over) return;
  tick(); if (S.paused || S.over) return;
  nextPlayer(); nextQ(); S.last = performance.now(); render();
}
function wrong() {
  if (!S || S.paused || S.over) return;
  nextQ();
}
function pause() {
  if (!S || S.over) return;
  if (S.paused) { S.paused = false; S.last = performance.now(); overlay(); }
  else { tick(); if (S.paused || S.over) return; S.paused = true; overlay("Pause", "P pour reprendre"); }
  render();
}

setInterval(tick, 50);

addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if ($("#game").hidden) { if (!$("#end").hidden && k === "n") show("setup"); return; }
  if (k === "enter" || k === " " || k === "p") e.preventDefault();
  if (k === "enter") correct(); else if (k === " ") wrong(); else if (k === "p") pause();
});
[["#b-ok", correct], ["#b-ko", wrong], ["#b-p", pause]].forEach(([id, fn]) => $(id).onclick = e => { fn(); e.currentTarget.blur(); });
