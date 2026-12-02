const $ = s => document.querySelector(s);
const show = id => ["setup", "game", "end"].forEach(x => $("#" + x).hidden = x !== id);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmt = ms => { if (ms < 10000) return (Math.max(ms, 0) / 1000).toFixed(1); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const levels = () => [...document.querySelectorAll(".lv:checked")].map(e => +e.value);

let pool = [], S = null;

/* ---------- Chargement indépendant des banques ---------- */
async function loadBank(path, defaultDifficulty = null) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(path + " : HTTP " + response.status);
  const data = await response.json();
  if (!Array.isArray(data)) throw new Error(path + " : format JSON invalide");
  return data.filter(q => q && typeof q.q === "string" && typeof q.a === "string")
    .map(q => ({
      ...q,
      n: typeof q.n === "string" ? q.n : "",
      d: q.d == null ? Number(defaultDifficulty ?? 0) : Number(q.d),
      t: typeof q.t === "string" ? q.t : "Culture générale"
    }));
}

function updateCount() {
  const lv = levels(), k = pool.filter(q => lv.includes(q.d)).length;
  $("#count").textContent = k.toLocaleString("fr-FR") + " questions disponibles";
  $("#go").disabled = !k;
}

async function loadQuestions() {
  $("#count").textContent = "Chargement des questions…";
  const banks = [
    {path:"data/questions_faciles.json?v=20261202-1"},
    {path:"data/questions_faciles_2.json?v=20261202-1"},
    {path:"data/questions_quizzapi_facile.json?v=20261202-1", difficulty:1},
    {path:"data/questions_quizzapi_normal.json?v=20261202-1", difficulty:2}
  ];
  const errors = [];
  for (const bank of banks) {
    try {
      const loaded = await loadBank(bank.path, bank.difficulty);
      pool.push(...loaded);
      updateCount();
    } catch (error) {
      console.warn("Banque de questions non chargée :", error);
      errors.push(bank.path);
    }
  }
  // Les banques originales sont prioritaires ; les questions identiques ne sont conservées qu'une fois.
  const seen = new Set();
  pool = pool.filter(q => {
    const key = String(q.q || "")
      .normalize("NFD")
      .replace(/[\\u0300-\\u036f]/g, "")
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\\s+/g, " ");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  updateCount();
  if (!pool.length) {
    $("#count").textContent = "Aucune question n'a pu être chargée.";
    $("#err").hidden = false;
    $("#err").textContent = "Vérifiez que les fichiers JSON sont bien publiés sur GitHub Pages, puis rechargez la page.";
  } else if (errors.length) {
    $("#err").hidden = false;
    $("#err").textContent = "Certaines banques n'ont pas pu être chargées ; les questions disponibles restent jouables.";
  }
}
document.querySelectorAll(".lv").forEach(e => e.onchange = updateCount);
loadQuestions();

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
