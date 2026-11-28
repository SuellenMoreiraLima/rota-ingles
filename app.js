{
const D = window.ROTA;
const LV = D.levels;
const KEY = "rota-ingles-v2";
const XP_STEP = 300;
let S = {xp: 0, done: {}, days: [], free: false, voice: "", notes: {}, speak: {}, hideEn: false, detail: false, tab: "A1", today: "", todayCount: 0};
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const dayStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const today = () => dayStr(new Date());
const SPK = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';

/* ---------- índices ---------- */
const LESSONS = {}; const LV_OF = {}; const ORDER = {};
LV.forEach(l => { ORDER[l.id] = []; l.modules.forEach(m => m.items.forEach(it => { LESSONS[it.id] = it; LV_OF[it.id] = l.id; ORDER[l.id].push(it.id); })); });
const lvIndex = id => LV.findIndex(l => l.id === id);
const levelOpen = i => S.free || i === 0 || !!S.done[LV[i - 1].id + "-boss"];
function isOpen(id) {
  const lv = LV_OF[id], i = lvIndex(lv);
  if (!levelOpen(i)) return false;
  if (S.free || S.done[id]) return true;
  const k = ORDER[lv].indexOf(id);
  return k === 0 || !!S.done[ORDER[lv][k - 1]];
}
const curLevel = () => { let c = 0; LV.forEach((l, i) => { if (levelOpen(i)) c = i; }); return c; };
const streak = () => { const set = new Set(S.days); let n = 0; const d = new Date(); if (!set.has(today())) d.setDate(d.getDate() - 1); while (set.has(dayStr(d))) { n++; d.setDate(d.getDate() - 1); } return n; };
const toast = t => { const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), 1800); };

/* ---------- voz ---------- */
let voices = [];
function loadVoices() {
  if (!("speechSynthesis" in window)) return;
  voices = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
  const pref = v => (/en-CA/i.test(v.lang) ? 0 : /en-US/i.test(v.lang) ? 1 : 2);
  voices.sort((a, b) => pref(a) - pref(b));
  $("voice").innerHTML = voices.length ? voices.map(v => `<option value="${esc(v.name)}"${v.name === S.voice ? " selected" : ""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("") : "<option>Seu navegador não tem vozes em inglês</option>";
}
if ("speechSynthesis" in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function speak(text, rate = 0.92, onend) {
  if (!("speechSynthesis" in window)) { toast("Seu navegador não tem leitura em voz alta"); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[_*]/g, " "));
  const v = voices.find(x => x.name === S.voice) || voices[0];
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
  u.rate = rate; if (onend) u.onend = onend; speechSynthesis.speak(u);
}

/* ---------- mapa ---------- */
const fig = $("fig"), map = $("map");
function draw() {
  const W = fig.clientWidth, H = fig.clientHeight;
  if (W < 100 || H < 100) return;
  const pad = Math.max(36, W * 0.06), y = H * 0.52, narrow = W < 560;
  const xs = LV.map((_, i) => pad + i * (W - 2 * pad) / (LV.length - 1));
  const hill = (base, amp, seed, op) => { let d = `M0 ${H}`; for (let x = 0; x <= W; x += W / 28) { const k = x / W; const peak = k > 0.62 ? amp * (1.4 + Math.sin(x * 0.05 + seed) * 0.6) : amp * (0.45 + Math.sin(x * 0.02 + seed) * 0.25); d += ` L${x.toFixed(1)} ${(base - peak).toFixed(1)}`; } return `<path d="${d} L${W} ${H}Z" fill="color-mix(in srgb,var(--blue) ${op}%,transparent)"/>`; };
  let s = hill(y + 10, 38, 1, 14) + hill(y + 26, 26, 4, 24);
  s += `<rect x="0" y="${y + 30}" width="${W}" height="${H - y - 30}" fill="color-mix(in srgb,var(--blue) 10%,var(--bg))"/>`;
  for (let x = pad; x < W - pad; x += 14) s += `<rect x="${x}" y="${y - 7}" width="4" height="14" rx="1" fill="var(--soft)" opacity=".45"/>`;
  s += `<line x1="${pad}" y1="${y - 4}" x2="${W - pad}" y2="${y - 4}" stroke="var(--ink)" stroke-width="2.5"/><line x1="${pad}" y1="${y + 4}" x2="${W - pad}" y2="${y + 4}" stroke="var(--ink)" stroke-width="2.5"/>`;
  const cur = curLevel();
  s += `<line x1="${pad}" y1="${y}" x2="${xs[cur]}" y2="${y}" stroke="var(--red)" stroke-width="6" stroke-linecap="round"/>`;
  LV.forEach((l, i) => {
    const reached = i <= cur, sel = l.id === S.tab;
    s += `<g class="stn" data-lv="${l.id}" style="cursor:pointer"><circle cx="${xs[i]}" cy="${y}" r="${narrow ? 17 : 21}" fill="${reached ? "var(--red)" : "var(--bg)"}" stroke="${sel ? "var(--goldf)" : reached ? "var(--red)" : "var(--soft)"}" stroke-width="${sel ? 5 : 3}"/><text x="${xs[i]}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="800" fill="${reached ? "#fff" : "var(--ink)"}" style="stroke:none">${l.id}</text>`;
    if (!narrow) s += `<text x="${xs[i]}" y="${y + 46}" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">${l.city}</text>`;
    s += `</g>`;
  });
  const tx = xs[cur], ty = y - 48;
  s += `<g class="train"><rect x="${tx - 26}" y="${ty}" width="52" height="24" rx="7" fill="var(--red)"/><rect x="${tx - 26}" y="${ty + 18}" width="52" height="6" fill="#8f1b12"/>${[-19, -5, 9].map(o => `<rect x="${tx + o}" y="${ty + 5}" width="10" height="8" rx="2" fill="#fff"/>`).join("")}<circle cx="${tx - 14}" cy="${ty + 27}" r="4" fill="var(--ink)"/><circle cx="${tx + 14}" cy="${ty + 27}" r="4" fill="var(--ink)"/></g>`;
  s += `<text x="${Math.min(Math.max(tx, 60), W - 60)}" y="${ty - 8}" text-anchor="middle" font-size="14" font-weight="800" fill="var(--red)">Você está aqui</text>`;
  map.innerHTML = s;
}
const ro = new ResizeObserver(draw); ro.observe(fig);
map.addEventListener("click", e => { const g = e.target.closest(".stn"); if (g) { S.tab = g.dataset.lv; save(); home(); } });

/* ---------- home ---------- */
function stats() {
  $("sxp").textContent = S.xp; $("slvl").textContent = Math.floor(S.xp / XP_STEP) + 1;
  $("sbar").style.width = (S.xp % XP_STEP) / XP_STEP * 100 + "%";
  $("sstreak").textContent = streak();
  $("sgoal").textContent = (S.today === today() ? S.todayCount : 0) + "/1";
  $("sstars").textContent = Object.values(S.done).reduce((a, b) => a + (b.stars || 0), 0);
}
function home() {
  stats(); draw();
  $("tabs").innerHTML = LV.map((l, i) => `<button class="tab${levelOpen(i) ? "" : " lock"}" role="tab" aria-selected="${l.id === S.tab}" data-lv="${l.id}">${l.id} · ${l.city}</button>`).join("");
  const l = LV[lvIndex(S.tab)] || LV[0];
  const doneN = ORDER[l.id].filter(id => S.done[id]).length;
  $("lvltitle").textContent = `${l.title} · ${doneN}/${ORDER[l.id].length} fases`;
  $("lvlintro").innerHTML = l.intro;
  $("mods").innerHTML = l.modules.map(m => `<div class="mod"><div class="modh"><h3>${esc(m.title)}</h3><small>${m.items.filter(it => S.done[it.id]).length}/${m.items.length} concluídas</small></div><div class="stops">${m.items.map((it, k) => {
    const d = S.done[it.id], o = isOpen(it.id);
    const cls = (d ? "done" : o ? "open" : "locked") + " " + it.kind;
    const num = d ? "✓" : it.kind === "boss" ? "★" : it.kind === "conv" ? "?" : (it.title.match(/^(?:Tema|Revisão) (\d+)/) || [, k + 1])[1];
    const t = it.title.replace(/^(?:Tema|Revisão) \d+ · /, "");
    return `<button class="stop ${cls}" data-id="${it.id}"${!o ? ' aria-disabled="true"' : ""}><span class="n">${num}</span><span class="t">${esc(t)}</span><span class="st">${d ? "★".repeat(d.stars) + "☆".repeat(3 - d.stars) : o ? "Jogar" : "Bloqueada"}</span></button>`;
  }).join("")}</div></div>`).join("");
  $("stamps").innerHTML = LV.map(l => `<div class="stamp${S.done[l.id + "-boss"] ? " got" : ""}"><span><b>${l.id}</b>${l.city}</span></div>`).join("");
}
$("tabs").addEventListener("click", e => { const b = e.target.closest(".tab"); if (b) { S.tab = b.dataset.lv; save(); home(); } });
$("mods").addEventListener("click", e => { const b = e.target.closest(".stop"); if (!b) return; const id = b.dataset.id; if (isOpen(id)) location.hash = "l-" + id; else toast(levelOpen(lvIndex(LV_OF[id])) ? "Termine a fase anterior primeiro" : "Passe na prova do nível anterior para embarcar"); });

/* ---------- correção ---------- */
function canon(s) {
  return s.toLowerCase().replace(/[’`]/g, "'").replace(/<[^>]+>/g, "").replace(/[.!?,;:]+/g, " ")
    .replace(/\bwon't\b/g, "will not").replace(/\bcan't\b/g, "can not").replace(/\bcannot\b/g, "can not").replace(/n't\b/g, " not")
    .replace(/'m\b/g, " am").replace(/'re\b/g, " are").replace(/'ve\b/g, " have").replace(/'ll\b/g, " will")
    .replace(/\bthat\b/g, " ").replace(/\s+/g, " ").trim();
}
function variants(s) {
  const c = canon(s); const out = new Set([c]);
  if (c.includes("'s")) { out.add(c.replace(/'s\b/g, " is")); out.add(c.replace(/'s\b/g, " has")); }
  if (c.includes("'d")) { out.add(c.replace(/'d\b/g, " would")); out.add(c.replace(/'d\b/g, " had")); }
  return [...out].map(x => x.replace(/\s+/g, " ").trim());
}
const matches = (v, alts) => { const uv = variants(v); return alts.some(a => variants(a).some(x => uv.includes(x))); };

/* ---------- lição ---------- */
let L = null, step = 0, gained = 0, right = 0, total = 0, ans = {}, bossQs = [];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function poolFor(lv) { const p = []; ORDER[lv].forEach(id => LESSONS[id].steps.forEach(st => { if (st.t === "quiz") st.qs.forEach(q => { if (q.auto) p.push(q); }); })); return p; }
function openLesson(id) {
  L = LESSONS[id]; if (!L || !isOpen(id)) { location.hash = ""; return; }
  step = 0; gained = 0; right = 0; total = 0; ans = {};
  const lv = LV_OF[id]; const pool = poolFor(lv);
  bossQs = shuffle(pool.slice()).slice(0, 15);
  document.body.className = "v-lesson";
  $("lcrumb").textContent = `${lv} · ${LV[lvIndex(lv)].city}`;
  $("ltitle").textContent = L.title;
  render(); scrollTo(0, 0);
}
const qBlock = (q, key) => {
  const inputs = q.auto ? Array.from({length: q.n}, (_, i) => `<input id="${key}-${i}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Resposta ${i + 1}">`).join("") : "";
  return `<div class="q" data-k="${key}"><div class="qt">${q.q}</div>${q.auto ? `<div class="row">${inputs}<button class="btn ghost" data-act="check">Conferir</button></div>` : `<div class="row"><button class="btn ghost" data-act="reveal">Ver resposta</button></div>`}<div class="fb" id="${key}-fb"></div></div>`;
};
function render() {
  const steps = L.steps, last = step >= steps.length;
  $("lsteps").innerHTML = steps.map((_, i) => `<i class="${i <= step ? "on" : ""}"></i>`).join("");
  $("lxp").textContent = gained; $("prev").disabled = step === 0 || last;
  if (last) { finish(); return; }
  const st = steps[step];
  let h = `<div class="card"><span class="tag">${esc(st.tag)}</span>`;
  if (st.t === "read") h += st.html + (st.speak ? `<p class="later">Toque nas palavras em itálico para ouvir.</p><div class="row"><input id="say" placeholder="Digite uma palavra ou frase em inglês" style="flex:1 1 220px;font:inherit;font-size:16px;padding:10px;border:2px solid var(--line);border-radius:10px;background:var(--bg);color:var(--ink);min-height:46px"><button class="btn ghost" data-act="say">${SPK} Ouvir</button></div>` : "");
  if (st.t === "examples") {
    if (st.ex.length) h += `<p class="later">Toque na frase para ver a tradução. 🔊 ouvir · 🐢 devagar · 🎤 falar e conferir sua pronúncia.</p>` + st.ex.map(e => phraseCard("x:" + e.en.replace(/<[^>]+>/g, "").slice(0, 80), e.en, e.pt)).join("");
    h += st.html || "";
    if (st.err) h += `<h3>Erros comuns de brasileiros</h3>` + st.err;
  }
  if (st.t === "video") {
    const search = "https://www.youtube.com/results?search_query=" + encodeURIComponent(st.q.trim() + " English grammar lesson");
    h += st.v.length ? `<div class="vids">${st.v.map(([id, t, ch]) => `<div><div class="vbox"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${esc(t)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div><div class="vmeta"><b>${esc(t)}</b>${ch ? " · " + esc(ch) : ""} · <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">abrir no YouTube</a></div></div>`).join("")}</div><p class="later" style="margin-top:12px">Dica: assista duas vezes hoje com legenda em inglês e uma amanhã sem legenda. <a href="${search}" target="_blank" rel="noopener">Mais vídeos sobre o tema</a></p>`
      : `<p>Ainda não escolhi um vídeo confiável específico para este tema.</p><a class="btn ghost" href="${search}" target="_blank" rel="noopener">Procurar vídeos no YouTube</a><p class="later" style="margin-top:10px">Prefira canais norte-americanos ou canadenses: Ellii, Bob the Canadian, engVid (Adam), Rachel's English, VOA Learning English.</p>`;
  }
  if (st.t === "quiz") h += (st.html || "") + st.qs.map((q, i) => qBlock(q, `s${step}q${i}`)).join("");
  if (st.t === "boss") {
    if (bossQs.length >= 5) h += `<p>${bossQs.length} perguntas sorteadas de todas as fases do nível. Acerte pelo menos 60% para passar e 80% para 3 estrelas.</p>` + bossQs.map((q, i) => qBlock(q, `s${step}q${i}`)).join("");
    else h += `<p>Marque os temas que você já consegue usar sem consultar. Para passar, marque pelo menos 80%.</p>` + ORDER[LV_OF[L.id]].filter(id => LESSONS[id].kind === "tema").map(id => `<label class="check"><input type="checkbox" class="self" data-id="${id}"> ${esc(LESSONS[id].title)}</label>`).join("");
  }
  if (st.t === "task") {
    const nk = L.id + ":" + step;
    h += st.html + (st.write ? `<textarea id="note" placeholder="Escreva aqui (fica salvo neste navegador)">${esc(S.notes[nk] || "")}</textarea>` : "") + `<label class="check"><input type="checkbox" id="taskok"> ${esc(st.box)}</label>`;
  }
  $("lbody").innerHTML = h + "</div>";
  $("lbody").querySelectorAll("table").forEach(t => { const w = document.createElement("div"); w.className = "tw"; t.replaceWith(w); w.appendChild(t); });
  $("next").textContent = step === steps.length - 1 ? "Concluir fase" : "Continuar";
  gate();
}
function curQs() { const st = L.steps[step]; return st.t === "quiz" ? st.qs : st.t === "boss" && bossQs.length >= 5 ? bossQs : null; }
function gate() {
  const st = L.steps[step]; if (!st) return;
  let ok = true; const qs = curQs();
  if (qs) ok = qs.every((_, i) => ans[`s${step}q${i}`]);
  else if (st.t === "task") ok = $("taskok").checked;
  else if (st.t === "boss") { const b = [...document.querySelectorAll(".self")]; ok = b.length > 0 && b.filter(x => x.checked).length / b.length >= 0.8; }
  $("next").disabled = !ok;
}
function mark(key, ok) { ans[key] = ok ? 1 : -1; total++; if (ok) { right++; gained += 10; } $("lxp").textContent = gained; gate(); }
function check(key) {
  if (ans[key]) return;
  const q = curQs()[+key.split("q")[1]]; const fb = $(key + "-fb");
  const ins = [...document.querySelectorAll(`[data-k="${key}"] input`)];
  if (ins.some(x => !x.value.trim())) { fb.textContent = "Preencha todas as lacunas"; fb.className = "fb bad"; return; }
  const ok = ins.every((x, i) => matches(x.value, q.b[i]));
  ins.forEach(x => { x.readOnly = true; x.className = ok ? "ok" : "bad"; });
  if (ok) { mark(key, true); fb.textContent = "Certo! +10 XP"; fb.className = "fb ok"; }
  else { fb.innerHTML = `Resposta esperada: <b>${q.show}</b> <button class="btn ghost small" data-act="accept">Eu estava certa</button> <button class="btn ghost small" data-act="wrong">Errei</button>`; fb.className = "fb bad"; }
}
$("lbody").addEventListener("click", e => {
  const tx = e.target.closest(".tx"); if (tx) { const em = tx.querySelector("em"); if (em) em.hidden = !em.hidden; return; }
  const sp = e.target.closest("[data-say]"); if (sp) { speak(sp.dataset.say); return; }
  const it = e.target.closest(".card em, .card i"); if (it && L.steps[step]?.speak) { speak(it.textContent); return; }
  const b = e.target.closest("[data-act]"); if (!b) return;
  const act = b.dataset.act, qd = b.closest(".q"), key = qd?.dataset.k;
  if (act === "say") { const v = $("say").value.trim(); if (v) speak(v); }
  if (act === "check") check(key);
  if (act === "accept" || act === "wrong") { if (ans[key]) return; mark(key, act === "accept"); $(key + "-fb").innerHTML = act === "accept" ? "Aceito! +10 XP" : "Anotado. Revise este ponto."; $(key + "-fb").className = "fb " + (act === "accept" ? "ok" : "bad"); }
  if (act === "reveal") { const q = curQs()[+key.split("q")[1]]; $(key + "-fb").innerHTML = (q.show ? `Resposta: <b>${q.show}</b><br>` : "") + `<button class="btn ghost small" data-act="accept">${q.show ? "Acertei" : "Fiz"}</button> <button class="btn ghost small" data-act="wrong">${q.show ? "Errei" : "Pular"}</button>`; b.remove(); }
});
$("lbody").addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches(".q input")) check(e.target.closest(".q").dataset.k); if (e.key === "Enter" && e.target.id === "say") speak(e.target.value); });
$("lbody").addEventListener("change", e => { if (e.target.id === "taskok" || e.target.classList.contains("self")) gate(); });
$("lbody").addEventListener("input", e => { if (e.target.id === "note") { S.notes[L.id + ":" + step] = e.target.value; save(); } });
function finish() {
  const isBoss = L.kind === "boss"; const pct = total ? right / total : 1;
  if (isBoss && total && pct < 0.6) {
    $("lbody").innerHTML = `<div class="card win"><div class="big">${Math.round(pct * 100)}%</div><h2 style="margin-top:12px">Faltou pouco!</h2><p>Você precisa de 60% para passar. Revise as fases em que errou mais e tente de novo.</p></div>`;
    $("next").textContent = "Voltar ao mapa"; $("next").disabled = false; $("prev").disabled = true; return;
  }
  const stars = pct >= 0.8 ? 3 : pct >= 0.6 ? 2 : 1;
  gained += isBoss ? 150 : L.kind === "conv" ? 40 : 50;
  const prev = S.done[L.id]; S.xp += prev ? Math.round(gained / 2) : gained;
  S.done[L.id] = {stars: Math.max(stars, prev?.stars || 0)};
  if (!S.days.includes(today())) S.days.push(today());
  if (S.today !== today()) { S.today = today(); S.todayCount = 0; } S.todayCount++;
  save();
  const lv = LV_OF[L.id]; const nextLv = LV[lvIndex(lv) + 1];
  const msg = isBoss ? (nextLv ? `Carimbo de ${LV[lvIndex(lv)].city} no passaporte! Próxima parada: ${nextLv.city}.` : "Você chegou a Vancouver. Rota completa!") : "";
  if (isBoss && nextLv) S.tab = nextLv.id;
  $("lbody").innerHTML = `<div class="card win"><div class="big">${"★".repeat(stars)}${"☆".repeat(3 - stars)}</div><h2 style="margin-top:12px">${isBoss ? "Nível concluído!" : "Fase concluída!"}</h2><p>${total ? `Você acertou ${right} de ${total}. ` : ""}+${prev ? Math.round(gained / 2) : gained} XP · sequência de ${streak()} dia(s).</p><p>${msg}</p></div>`;
  $("lsteps").innerHTML = L.steps.map(() => '<i class="on"></i>').join("");
  $("lxp").textContent = gained; $("next").textContent = "Voltar ao mapa"; $("next").disabled = false; $("prev").disabled = true;
}
$("next").addEventListener("click", () => { if (step >= L.steps.length) { location.hash = ""; return; } step++; render(); scrollTo(0, 0); });
$("prev").addEventListener("click", () => { if (step > 0) { step--; render(); } });
$("back").addEventListener("click", () => { location.hash = ""; });
$("gback").addEventListener("click", () => { location.hash = ""; });

/* ---------- ajustes ---------- */
$("openset").addEventListener("click", () => { $("free").checked = S.free; $("detail").checked = !!S.detail; $("bkp").value = ""; $("resetq").hidden = true; $("settings").hidden = false; });
$("closeset").addEventListener("click", () => { $("settings").hidden = true; home(); });
$("settings").addEventListener("click", e => { if (e.target.id === "settings") { $("settings").hidden = true; home(); } });
$("free").addEventListener("change", e => { S.free = e.target.checked; save(); });
$("detail").addEventListener("change", e => { S.detail = e.target.checked; save(); if (S.detail) loadASR().catch(() => {}); else setDStat(ASR ? "pronto (desligado)" : "desligado"); });
$("voice").addEventListener("change", e => { S.voice = e.target.value; save(); speak("Hi! Welcome to Canada."); });
$("bcopy").addEventListener("click", async () => { const code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $("bkp").value = code; try { await navigator.clipboard.writeText(code); toast("Código copiado"); } catch (e) { $("bkp").select(); toast("Selecione e copie o código"); } });
$("bimport").addEventListener("click", () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($("bkp").value.trim())))); if (typeof o.xp !== "number" || typeof o.done !== "object") throw 0; S = Object.assign(S, o); save(); toast("Progresso importado"); home(); } catch (e) { toast("Código inválido"); } });
$("reset").addEventListener("click", () => { $("resetq").hidden = false; });
$("reset2").addEventListener("click", () => { S = {xp: 0, done: {}, days: [], free: false, voice: S.voice, notes: {}, speak: {}, hideEn: false, detail: false, tab: "A1", today: "", todayCount: 0}; save(); $("settings").hidden = true; toast("Progresso apagado"); home(); });


/* ---------- treino de fala ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const MIC = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const SLOW = '<span aria-hidden="true" style="font-size:17px">🐢</span>';
const NUMW = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const numWord = n => n < 20 ? NUMW[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? " " + NUMW[n % 10] : "") : String(n);
const SAME = {gonna: "going to", gotta: "got to", wanna: "want to", ok: "okay", "o k": "okay", alright: "all right", cannot: "can not", "e mail": "email", lgtm: ""};
function swords(s) {
  s = s.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[’`]/g, "'").replace(/\ba\.m\./g, " am ").replace(/\bp\.m\./g, " pm ")
    .replace(/\bwon't\b/g, "will not").replace(/\bcan't\b/g, "can not").replace(/n't\b/g, " not")
    .replace(/'m\b/g, " am").replace(/'re\b/g, " are").replace(/'ve\b/g, " have").replace(/'ll\b/g, " will").replace(/'/g, "")
    .replace(/\d+/g, d => " " + numWord(+d) + " ").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
  s = " " + s + " ";
  for (const k in SAME) s = s.split(" " + k + " ").join(" " + SAME[k] + " ");
  return s.split(" ").filter(Boolean);
}
const targets = en => en.replace(/<[^>]+>/g, "").split(/\s+\/\s+/).map(x => x.trim()).filter(Boolean);
function scoreOne(target, heard) {
  const T = swords(target), H = swords(heard), m = T.length, n = H.length;
  const dp = Array.from({length: m + 1}, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i][j] = T[i] === H[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ok = new Array(m).fill(false); let i = 0, j = 0;
  while (i < m && j < n) { if (T[i] === H[j]) { ok[i] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
  const hit = ok.filter(Boolean).length; const extra = Math.max(0, n - hit - 1);
  return {pct: m ? Math.max(0, (hit - extra * 0.5) / m) : 0, T, ok};
}
function bestScore(en, heardList) {
  let best = null;
  targets(en).forEach(t => heardList.forEach(h => { const r = scoreOne(t, h); r.heard = h; if (!best || r.pct > best.pct) best = r; }));
  return best;
}
let rec = null;
function listen(onInterim) {
  return new Promise((res, rej) => {
    if (!SR) return rej("nosr");
    if (rec) try { rec.abort(); } catch (e) {}
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    const r = new SR(); rec = r;
    r.lang = "en-US"; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
    const finals = []; let interim = "";
    r.onresult = e => { for (let i = e.resultIndex; i < e.results.length; i++) { const R = e.results[i]; if (R.isFinal) finals[i] = [...R].map(a => a.transcript); else { interim = R[0].transcript; onInterim && onInterim(interim); } } };
    r.onerror = e => { rec = null; rej(e.error); };
    r.onend = () => { rec = null; const f = finals.filter(Boolean); res(f.length === 1 ? f[0] : f.length ? [f.map(a => a[0]).join(" ")] : interim ? [interim] : []); };
    r.start();
  });
}
const MICERR = {"not-allowed": "Libere o microfone: toque no cadeado ao lado do endereço do site e permita o microfone.", "service-not-allowed": "Libere o microfone nas permissões do navegador.", "no-speech": "Não ouvi nada. Toque no microfone e fale logo em seguida.", "audio-capture": "Não encontrei um microfone neste aparelho.", network: "O reconhecimento de fala precisa de internet.", nosr: "Seu navegador não reconhece fala. Use o Chrome (computador ou Android) ou o Safari no iPhone."};
function phraseCard(key, en, extra, opts = {}) {
  const plain = en.replace(/<[^>]+>/g, "");
  const best = S.speak[key];
  return `<div class="ph${opts.big ? " big" : ""}" data-key="${esc(key)}" data-en="${esc(plain)}"><div class="phtop"><div class="tx">${best >= 0.9 ? '<span class="mast" title="Dominada">★</span>' : ""}<b class="pen${opts.hide ? " blur" : ""}">${en}</b>${extra ? `<em hidden>${extra}</em>` : ""}</div><div class="phb"><button class="spk" data-ph="play" aria-label="Ouvir">${SPK}</button><button class="spk" data-ph="slow" aria-label="Ouvir devagar">${SLOW}</button><button class="spk mic" data-ph="mic" aria-label="Falar e conferir">${MIC}</button></div></div><div class="res" aria-live="polite"></div></div>`;
}
/* ---------- pronúncia detalhada (modelo de fonemas no navegador) ---------- */
const MODEL_ID = "robg/speako-phoneme-recognizer";
const TJS = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.2/dist/transformers.min.js";
const PH_INV = new Set(["aɪ", "aʊ", "eɪ", "oʊ", "ɔɪ", "b", "d", "f", "g", "h", "i", "j", "k", "l", "m", "n", "p", "s", "t", "u", "v", "w", "z", "æ", "ð", "ŋ", "ɑ", "ə", "ɛ", "ɝ", "ɪ", "ɹ", "ɾ", "ʃ", "ʊ", "ʤ", "ʧ", "θ"]);
const PRON = window.PRON || {};
const TIP = {
  "θ": ["TH de think", "língua entre os dentes soprando o ar (não é t nem f)"], "ð": ["TH de this", "língua entre os dentes, vibrando (não é d)"],
  "æ": ["A de cat", "boca bem aberta, entre á e é"], "ɪ": ["I curto de ship", "mais relaxado e curto que o i do português"], "i": ["I longo de sheep", "i esticado, sorrindo"],
  "ʊ": ["U curto de book", "relaxado, lábios quase sem bico"], "u": ["U longo de food", "u esticado com bico"], "ɝ": ["ER de bird", "vogal com r americano, língua curvada"],
  "ɹ": ["R americano", "língua curvada para trás sem tocar o céu da boca (não é o r de 'rato')"], "h": ["H de house", "só um sopro (não é o 'rr' de carro)"],
  "ŋ": ["NG de sing", "termina no fundo da boca, sem 'gui' no fim"], "ə": ["vogal neutra (schwa)", "som fraquinho, boca relaxada"], "ɛ": ["É de bed", "é aberto"],
  "eɪ": ["EI de day", "termine fechando em i"], "oʊ": ["OU de go", "termine fazendo bico"], "aɪ": ["AI de my", ""], "aʊ": ["AU de now", ""], "ɔɪ": ["ÓI de boy", ""],
  "ʃ": ["SH de she", ""], "ʧ": ["TCH de church", ""], "ʤ": ["DJ de job", ""], "j": ["Y de yes", ""], "w": ["W de we", "lábios em bico"], "ɑ": ["A de hot", "á bem aberto, no fundo da boca"],
  "l": ["L", "no fim da palavra a língua encosta atrás dos dentes (não vire 'u')"], "t": ["T", "não vire 'tch' antes de i"], "d": ["D", "não vire 'dj' antes de i"],
  "z": ["Z", "vibrando, como em is e does"], "v": ["V", "dentes de cima no lábio de baixo"], "s": ["S", ""], "m": ["M", "feche os lábios no final"], "n": ["N", ""],
  "f": ["F", ""], "p": ["P", ""], "b": ["B", ""], "k": ["K", ""], "g": ["G", ""], "ɾ": ["T/D rápido", ""]
};
const tipTxt = s => { const t = TIP[s]; return t ? `${t[0]}${t[1] ? ": " + t[1] : ""}` : ""; };
let ASR = null, asrLoading = null, DSTAT = "desligado";
function setDStat(t) { DSTAT = t; document.querySelectorAll(".dstat").forEach(e => { e.textContent = t; }); }
function loadASR() {
  if (ASR) return Promise.resolve(ASR);
  if (asrLoading) return asrLoading;
  setDStat("carregando…");
  const prog = {};
  asrLoading = (async () => {
    const T = await import(TJS);
    T.env.allowLocalModels = false;
    ASR = await T.pipeline("automatic-speech-recognition", MODEL_ID, {
      dtype: "q8", device: "wasm",
      progress_callback: p => {
        if (p.status === "progress" && p.total) { prog[p.file] = [p.loaded, p.total]; const v = Object.values(prog); const l = v.reduce((a, x) => a + x[0], 0), t = v.reduce((a, x) => a + x[1], 0); if (t > 5e6) setDStat(`baixando ${Math.round(l / t * 100)}% (${Math.round(t / 1e6)} MB, só na 1ª vez)`); }
        if (p.status === "ready") setDStat("preparando…");
      }
    });
    setDStat("pronto ✓"); return ASR;
  })().catch(e => { asrLoading = null; ASR = null; setDStat("erro ao carregar: " + (e.message || e)); throw e; });
  return asrLoading;
}
function ptoks(s) {
  s = s.replace(/<[^>]+>/g, " ").toLowerCase().replace(/[’`]/g, "'").replace(/\([^)]*\)/g, " ").replace(/\d+/g, d => " " + numWord(+d) + " ");
  return s.match(/[a-z]+(?:'[a-z]+)*/g) || [];
}
function phSplit(str) {
  const out = [];
  for (const w of str.trim().split(/\s+/)) {
    const cs = [...w]; let i = 0;
    while (i < cs.length) { const two = cs[i] + (cs[i + 1] || ""); if (cs[i + 1] && PH_INV.has(two)) { out.push(two); i += 2; } else { if (PH_INV.has(cs[i])) out.push(cs[i]); i++; } }
  }
  return out;
}
const RED = new Set(["ə", "ɪ", "ɛ", "ʊ", "i", "u"]);
function phCost(tg, got) {
  const un = tg.endsWith("_"), b = un ? tg.slice(0, -1) : tg;
  if (b === got) return 0;
  if (got === "ɾ" && (b === "t" || b === "d")) return 0;
  if (un && (RED.has(b) || ["aɪ", "æ", "ɑ"].includes(b)) && RED.has(got)) return 0;
  if (b === "ɝ" && got === "ə" && un) return 0.3;
  return 1;
}
function align(T, G) {
  const n = T.length, m = G.length, INS = 0.6;
  const D = Array.from({length: n + 1}, () => new Float64Array(m + 1));
  for (let i = 1; i <= n; i++) D[i][0] = i;
  for (let j = 1; j <= m; j++) D[0][j] = j * INS;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j - 1] + phCost(T[i - 1].p, G[j - 1]), D[i - 1][j] + 1, D[i][j - 1] + INS);
  const ops = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && Math.abs(D[i][j] - (D[i - 1][j - 1] + phCost(T[i - 1].p, G[j - 1]))) < 1e-9) { const c = phCost(T[i - 1].p, G[j - 1]); ops.push({k: c === 0 ? "ok" : "sub", t: i - 1, g: G[j - 1], j: j - 1, c}); i--; j--; }
    else if (i > 0 && Math.abs(D[i][j] - (D[i - 1][j] + 1)) < 1e-9) { ops.push({k: "del", t: i - 1, c: 1}); i--; }
    else { ops.push({k: "ins", g: G[j - 1], j: j - 1, c: INS}); j--; }
  }
  return ops.reverse();
}
const FUNC = new Set("a an the to of for and or but at in on you your my me he him she her we us they them it is are was were am be been can could would should will do does did have has had that than as from with".split(" "));
// em palavras curtas de função, a vogal reduzida (ex.: "you" → "yə", "to" → "tə") é o normal na fala nativa
function buildT(words, pick) { const T = []; words.forEach((w, wi) => { if (w.v) w.v[pick[wi]].split(" ").forEach(p => T.push({p: FUNC.has(w.w) && RED.has(p.replace("_", "")) || FUNC.has(w.w) && ["aɪ", "æ", "ɑ"].includes(p.replace("_", "")) ? p.replace("_", "") + "_" : p, w: wi})); }); return T; }
function phScoreOne(text, G) {
  const words = ptoks(text).map(w => ({w, v: PRON[w] || null}));
  if (!words.some(w => w.v)) return null;
  const pick = words.map(() => 0);
  let T = buildT(words, pick), ops = align(T, G);
  // escolhe a variante de pronúncia (ex.: the = ðə / ði) que combina melhor com o trecho ouvido
  const range = words.map(() => [Infinity, -1]);
  ops.forEach(o => { if (o.j != null && o.t != null) { const r = range[T[o.t].w]; r[0] = Math.min(r[0], o.j); r[1] = Math.max(r[1], o.j); } });
  let changed = false;
  words.forEach((w, wi) => {
    if (!w.v || w.v.length < 2 || range[wi][1] < 0) return;
    const seg = G.slice(range[wi][0], range[wi][1] + 1); let best = 0, bc = Infinity;
    w.v.forEach((v, vi) => { const tt = v.split(" ").map(p => ({p, w: 0})); const c = align(tt, seg).reduce((a, o) => a + o.c, 0); if (c < bc) { bc = c; best = vi; } });
    if (best !== pick[wi]) { pick[wi] = best; changed = true; }
  });
  if (changed) { T = buildT(words, pick); ops = align(T, G); }
  const per = words.map(w => ({w: w.w, has: !!w.v, n: 0, cost: 0, errs: []}));
  let lastW = 0, cost = 0;
  ops.forEach(o => {
    if (o.t != null) { const wi = T[o.t].w; lastW = wi; per[wi].n++; per[wi].cost += o.c; cost += o.c; const exp = T[o.t].p.replace("_", ""); if (o.k === "sub" && o.c >= 1) per[wi].errs.push({k: "sub", exp, got: o.g}); if (o.k === "del") per[wi].errs.push({k: "del", exp}); }
    else { per[lastW].cost += o.c * 0.5; cost += o.c * 0.5; per[lastW].errs.push({k: "ins", got: o.g}); }
  });
  per.forEach(p => { p.sc = p.n ? Math.max(0, 1 - p.cost / p.n) : null; });
  return {pct: Math.max(0, 1 - cost / Math.max(1, T.length)), per};
}
function phScore(en, G) { let best = null; targets(en).forEach(t => { const r = phScoreOne(t, G); if (r && (!best || r.pct > best.pct)) best = r; }); return best; }

let AC = null, recStop = null;
function getAC() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); return AC; }
function to16k(buf, rate) {
  if (rate === 16000) return buf;
  const ratio = rate / 16000, n = Math.floor(buf.length / ratio), out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * ratio, a = Math.floor(x), f = x - a; out[i] = buf[a] * (1 - f) + (buf[a + 1] || 0) * f; }
  return out;
}
async function record() {
  const stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true, channelCount: 1}});
  const ac = getAC(); if (ac.state === "suspended") await ac.resume();
  const src = ac.createMediaStreamSource(stream), proc = ac.createScriptProcessor(4096, 1, 1);
  const chunks = []; let started = false, quiet = 0, total = 0, done = false, firstVoice = 0;
  return new Promise(res => {
    const finish = () => {
      if (done) return; done = true; recStop = null;
      try { proc.disconnect(); src.disconnect(); } catch (e) {} stream.getTracks().forEach(t => t.stop());
      let len = 0; chunks.forEach(c => len += c.length); const all = new Float32Array(len); let o = 0; chunks.forEach(c => { all.set(c, o); o += c.length; });
      const startAt = Math.max(0, firstVoice - Math.round(ac.sampleRate * 0.25));
      res({audio: to16k(all.subarray(startAt), ac.sampleRate), voiced: started});
    };
    recStop = finish;
    proc.onaudioprocess = e => {
      if (done) return;
      const d = new Float32Array(e.inputBuffer.getChannelData(0)); chunks.push(d);
      let s = 0; for (let k = 0; k < d.length; k++) s += d[k] * d[k]; const rms = Math.sqrt(s / d.length), dt = d.length / ac.sampleRate; total += dt;
      if (rms > 0.015) { if (!started) firstVoice = (chunks.length - 1) * d.length; started = true; quiet = 0; } else if (started) quiet += dt;
      if ((started && quiet > 1.3) || total > 12 || (!started && total > 7)) finish();
    };
    src.connect(proc); proc.connect(ac.destination);
  });
}
function playAudio(a) { const ac = getAC(); const b = ac.createBuffer(1, a.length, 16000); b.copyToChannel(a, 0); const s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(); }

async function tryPhrase(card) {
  const key = card.dataset.key, en = card.dataset.en, out = card.querySelector(".res"), btn = card.querySelector(".mic");
  if (btn.classList.contains("on")) { try { rec && rec.stop(); } catch (e) {} if (recStop) recStop(); return null; }
  const detail = S.detail && ASR;
  if (!SR && !detail) { out.innerHTML = `<p class="fb bad">${MICERR.nosr}</p>`; return null; }
  document.querySelectorAll(".mic.on").forEach(b => b.classList.remove("on"));
  btn.classList.add("on");
  const note = S.detail && !ASR ? `<p class="later">O modelo de pronúncia ainda está ${esc(DSTAT)}. Desta vez confiro só as palavras.</p>` : "";
  out.innerHTML = `<p class="later">Ouvindo… fale a frase em inglês.</p>`;
  let heard = [], recd = null;
  try {
    if (detail) {
      const srP = SR ? listen(t => { out.innerHTML = `<p class="later">Ouvindo… “${esc(t)}”</p>`; }).catch(() => []) : Promise.resolve([]);
      const recP = record();
      srP.then(() => { if (recStop) setTimeout(() => recStop && recStop(), 400); });
      recd = await recP; try { rec && rec.stop(); } catch (e) {}
      heard = await srP;
    } else heard = await listen(t => { out.innerHTML = `<p class="later">Ouvindo… “${esc(t)}”</p>`; });
  } catch (e) {
    btn.classList.remove("on"); const k = e && e.name === "NotAllowedError" ? "not-allowed" : e;
    out.innerHTML = `<p class="fb bad">${MICERR[k] || "Não consegui ouvir (" + esc(e.message || e) + "). Tente de novo."}</p>`; return null;
  }
  btn.classList.remove("on");
  if (!heard.length && !(recd && recd.voiced)) { out.innerHTML = `<p class="fb bad">${MICERR["no-speech"]}</p>`; return null; }

  const r = heard.length ? bestScore(en, heard) : null;
  let pr = null;
  if (recd && recd.voiced) {
    out.innerHTML = `<p class="later">Analisando os sons…</p>`;
    try { const t0 = performance.now(); const {text} = await ASR(recd.audio); pr = phScore(en, phSplit(text)); if (pr) pr.ms = Math.round(performance.now() - t0); }
    catch (e) { pr = null; }
  }
  // nota oficial: com o modo detalhado, vale a pronúncia som por som
  const score = pr ? pr.pct : r ? r.pct : 0, goal = pr ? 0.8 : 0.9;
  const cls = score >= goal ? "ok" : score >= goal - 0.2 ? "mid" : "bad";
  const msg = pr ? (score >= goal ? "Pronúncia muito boa!" : score >= goal - 0.2 ? "Boa! Ajuste os sons marcados." : "Vamos de novo: ouça devagar (🐢) e repare nos sons marcados.")
    : (score >= 0.9 ? "Perfeito! Deu para entender tudo." : score >= 0.7 ? "Quase lá! Repita as palavras em vermelho." : "Vamos de novo: ouça devagar (🐢) e repita.");
  const mastered = score >= goal && (!pr || !r || r.pct >= 0.7);
  const first = mastered && !(S.speak[key] >= 0.9);
  if (mastered) S.speak[key] = Math.max(S.speak[key] || 0, 0.9);
  else S.speak[key] = Math.max(S.speak[key] || 0, Math.min(score, 0.89));
  if (first) { S.xp += 5; toast("Frase dominada! +5 XP"); }
  if (!S.days.includes(today())) S.days.push(today());
  save();
  if (first && !card.querySelector(".mast")) card.querySelector(".tx").insertAdjacentHTML("afterbegin", '<span class="mast" title="Dominada">★</span>');
  card.querySelector(".pen")?.classList.remove("blur");

  let h = `<div class="score ${cls}"><b>${Math.round(score * 100)}%</b><span>${msg}</span></div>`;
  if (pr) {
    h += `<p class="words">${pr.per.map(p => `<span class="${p.sc == null ? "wna" : p.sc >= 0.85 ? "wok" : p.sc >= 0.6 ? "wmid" : "wbad"}" title="${p.sc == null ? "sem dado de pronúncia" : Math.round(p.sc * 100) + "%"}">${esc(p.w)}</span>`).join(" ")}</p>`;
    const tips = []; const seen = new Set();
    pr.per.forEach(p => p.errs.forEach(e => {
      const id = e.k + (e.exp || "") + (e.got || ""); if (seen.has(id) || tips.length >= 4) return; seen.add(id);
      if (e.k === "sub") tips.push(`<b>${esc(p.w)}</b>: saiu /${e.got}/ no lugar de /${e.exp}/. ${tipTxt(e.exp)}`);
      if (e.k === "del") tips.push(`<b>${esc(p.w)}</b>: faltou o som /${e.exp}/. ${tipTxt(e.exp)}`);
      if (e.k === "ins" && RED.has(e.got)) tips.push(`<b>${esc(p.w)}</b>: apareceu uma vogal a mais (/${e.got}/). Cuidado com o "i" no fim das palavras (big, not "bigui").`);
    }));
    if (tips.length) h += `<ul class="tips">${tips.map(t => `<li>${t}</li>`).join("")}</ul>`;
    if (r) h += `<p class="later">Palavras entendidas: ${Math.round(r.pct * 100)}% · “${esc(r.heard)}”</p>`;
    h += `<div class="row"><button class="btn ghost small" data-ph="me">▶ Ouvir minha voz</button><span class="later">análise em ${(pr.ms / 1000).toFixed(1)} s</span></div>`;
    card._audio = recd.audio;
  } else if (r) {
    h += `<p class="words">${r.T.map((w, i) => `<span class="${r.ok[i] ? "wok" : "wbad"}">${w}</span>`).join(" ")}</p><p class="later">Entendi: “${esc(r.heard)}”</p>` + note;
  }
  out.innerHTML = h;
  if ($("fcount")) $("fcount").textContent = falaCount();
  return pr ? (mastered ? 1 : score * 0.9) : score;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-ph]"); if (!b) return;
  const card = b.closest(".ph"), en = card.dataset.en.replace(/([.!?])?\s+\/\s+/g, (m, p) => (p || ".") + " ").replace(/\([^)]*\)/g, "");
  if (b.dataset.ph === "play") speak(en);
  if (b.dataset.ph === "slow") speak(en, 0.6);
  if (b.dataset.ph === "mic") tryPhrase(card);
  if (b.dataset.ph === "me" && card._audio) playAudio(card._audio);
});
document.addEventListener("click", e => { const tx = e.target.closest(".ph .tx"); if (!tx || tx.closest("#lbody")) return; const em = tx.querySelector("em"); if (em) em.hidden = !em.hidden; tx.querySelector(".pen")?.classList.remove("blur"); });

const F = window.FRASES || [];
const fkey = (m, i) => `f${m}-${i}`;
const falaCount = () => F.reduce((a, m, mi) => a + m.items.filter((_, i) => S.speak[fkey(mi, i)] >= 0.9).length, 0);
const fextra = it => `${it.pt}<br><span class="pr">Pronúncia: ${esc(it.pr)}</span>${it.pv ? `<br><span class="pr">${esc(it.pv)}</span>` : ""}`;
let FM = 0, FMODE = "list", DI = 0, autoT = null;
function fala() {
  clearTimeout(autoT);
  $("ftotal").textContent = F.reduce((a, m) => a + m.items.length, 0);
  $("fcount").textContent = falaCount();
  $("fwarn").innerHTML = SR ? "" : `<p class="card warn">${MICERR.nosr} Você ainda pode ouvir e repetir em voz alta.</p>`;
  $("ftabs").innerHTML = F.map((m, i) => `<button class="tab" role="tab" aria-selected="${i === FM}" data-m="${i}">${i + 1}. ${esc(m.title)} <small>${m.items.filter((_, k) => S.speak[fkey(i, k)] >= 0.9).length}/${m.items.length}</small></button>`).join("");
  $("mlist").setAttribute("aria-pressed", FMODE === "list"); $("mdrill").setAttribute("aria-pressed", FMODE === "drill");
  $("hideopt").hidden = FMODE !== "drill";
  const m = F[FM];
  if (FMODE === "list") {
    $("fbody").innerHTML = `<p class="later">Toque na frase para ver tradução e pronúncia. 🔊 ouvir · 🐢 devagar · 🎤 falar e conferir. Acertando 90% a frase ganha ★.</p>` + m.items.map((it, i) => phraseCard(fkey(FM, i), it.en, fextra(it))).join("");
  } else drill(false);
}
function drill(autoplay) {
  clearTimeout(autoT);
  const m = F[FM]; DI = Math.min(DI, m.items.length - 1); const it = m.items[DI];
  $("fbody").innerHTML = `<p class="later">Frase ${DI + 1} de ${m.items.length}. A frase toca sozinha e o microfone abre em seguida: é só repetir.</p>` + phraseCard(fkey(FM, DI), it.en, fextra(it), {big: true, hide: S.hideEn}) +
    `<div class="nav"><button class="btn ghost" id="dprev"${DI === 0 ? " disabled" : ""}>Anterior</button>${autoplay ? "" : `<button class="btn" id="dstart">▶ Começar</button>`}<button class="btn ghost" id="dnext">${DI === m.items.length - 1 ? "Fim do módulo" : "Próxima"}</button></div>`;
  if (autoplay) runDrill();
}
function runDrill() {
  const card = $("fbody").querySelector(".ph"); if (!card) return;
  const en = card.dataset.en.replace(/([.!?])?\s+\/\s+/g, (m, p) => (p || ".") + " ").replace(/\([^)]*\)/g, "");
  speak(en, 0.92, () => { if (!SR || document.body.className !== "v-fala") return; autoT = setTimeout(async () => {
    const p = await tryPhrase(card);
    if (p >= 0.9 && DI < F[FM].items.length - 1) autoT = setTimeout(() => { DI++; drill(true); }, 1800);
  }, 250); });
}
$("fbody").addEventListener("click", e => {
  if (e.target.id === "dstart") { e.target.remove(); runDrill(); }
  if (e.target.id === "dprev") { DI--; drill(true); }
  if (e.target.id === "dnext") { if (DI < F[FM].items.length - 1) { DI++; drill(true); } else { FM = (FM + 1) % F.length; DI = 0; fala(); } }
});
$("ftabs").addEventListener("click", e => { const b = e.target.closest(".tab"); if (b) { FM = +b.dataset.m; DI = 0; fala(); } });
$("mlist").addEventListener("click", () => { FMODE = "list"; fala(); });
$("mdrill").addEventListener("click", () => { FMODE = "drill"; DI = 0; fala(); });
$("hideen").addEventListener("change", e => { S.hideEn = e.target.checked; save(); if (FMODE === "drill") drill(false); });
$("fback").addEventListener("click", () => { location.hash = ""; });
$("fset").addEventListener("click", e => { e.preventDefault(); $("openset").click(); });


/* ---------- Bíblia em inglês: hábito diário ---------- */
const BKEY = () => (S.bible = S.bible || {});
let BSEL = today();
const parseDay = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const fmtDay = s => parseDay(s).toLocaleDateString("pt-BR", {weekday: "long", day: "numeric", month: "long"});
function nextChapter(before) {
  const B = BKEY(); const ds = Object.keys(B).filter(d => d < before && B[d].ch).sort();
  if (!ds.length) return "";
  const m = B[ds[ds.length - 1]].ch.trim().match(/^(.*?)\s*(\d+)$/);
  return m ? `${m[1]} ${+m[2] + 1}` : "";
}
function bStreak(k) { const B = BKEY(); let n = 0; const d = new Date(); if (!(B[today()] || {})[k]) d.setDate(d.getDate() - 1); while ((B[dayStr(d)] || {})[k]) { n++; d.setDate(d.getDate() - 1); } return n; }
function bCount(k, days) { const B = BKEY(); let n = 0; const d = new Date(); for (let i = 0; i < days; i++) { if ((B[dayStr(d)] || {})[k]) n++; d.setDate(d.getDate() - 1); } return n; }
function bBest(k) { const B = BKEY(); const ds = Object.keys(B).filter(d => B[d][k]).sort(); let best = 0, cur = 0, prev = null; ds.forEach(s => { const d = parseDay(s); cur = prev && (d - prev) / 864e5 === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = d; }); return best; }
function biblia() {
  const B = BKEY(); const e = B[BSEL] || {};
  $("bdate").textContent = BSEL === today() ? "Hoje, " + fmtDay(BSEL) : fmtDay(BSEL);
  $("btoday").hidden = BSEL === today();
  $("bch").value = e.ch || ""; $("bch").placeholder = nextChapter(BSEL) || "ex.: John 3";
  $("bread").checked = !!e.r; $("bvid").checked = !!e.v;
  const ch = (e.ch || $("bch").placeholder).replace(/^ex\.: /, "").trim();
  const q = encodeURIComponent(ch);
  $("blinks").innerHTML = ch ? `<a class="btn ghost small" href="https://www.biblegateway.com/passage/?search=${q}&version=NIV" target="_blank" rel="noopener">Ler ${esc(ch)} (NIV)</a><a class="btn ghost small" href="https://www.youtube.com/results?search_query=${encodeURIComponent(ch + " bible explained")}" target="_blank" rel="noopener">Vídeos sobre ${esc(ch)}</a>` : "";
  $("bstats").innerHTML = [["r", "leitura"], ["v", "vídeo"]].map(([k, n]) => `<div class="stat"><b>${bStreak(k)}</b><span>dias seguidos de ${n}</span></div><div class="stat"><b>${bCount(k, 30)}/30</b><span>${n} nos últimos 30 dias</span></div><div class="stat"><b>${bBest(k)}</b><span>recorde de ${n}</span></div>`).join("");
  // calendário das últimas 13 semanas
  const end = new Date(); end.setDate(end.getDate() + (6 - end.getDay()));
  const start = new Date(end); start.setDate(start.getDate() - 7 * 13 + 1);
  let h = "", d = new Date(start);
  for (let w = 0; w < 13; w++) { h += '<div class="wk">'; for (let i = 0; i < 7; i++) { const s = dayStr(d), x = B[s] || {}, fut = s > today(); const lv = (x.r ? 1 : 0) + (x.v ? 1 : 0); h += `<button class="dc l${lv}${s === BSEL ? " sel" : ""}${s === today() ? " hoje" : ""}" data-d="${s}"${fut ? " disabled" : ""} title="${esc(fmtDay(s))}${x.ch ? " · " + esc(x.ch) : ""}${x.r ? " · leu" : ""}${x.v ? " · vídeo" : ""}" aria-label="${esc(fmtDay(s))}"></button>`; d.setDate(d.getDate() + 1); } h += "</div>"; }
  $("bcal").innerHTML = h;
  const hist = Object.keys(B).filter(s => B[s].r || B[s].v).sort().reverse().slice(0, 8);
  $("bhist").innerHTML = hist.length ? hist.map(s => `<li><b>${esc(parseDay(s).toLocaleDateString("pt-BR"))}</b> ${esc(B[s].ch || "")} ${B[s].r ? "📖" : ""}${B[s].v ? " 🎬" : ""}</li>`).join("") : '<li class="later">Nenhum dia marcado ainda.</li>';
}
function bSave() {
  const B = BKEY(); const ch = $("bch").value.trim(), r = $("bread").checked, v = $("bvid").checked;
  if (!ch && !r && !v) delete B[BSEL]; else B[BSEL] = {ch, r: r ? 1 : 0, v: v ? 1 : 0};
  save(); biblia();
}
$("bread").addEventListener("change", () => { if ($("bread").checked && !$("bch").value.trim() && nextChapter(BSEL)) $("bch").value = nextChapter(BSEL); bSave(); if ($("bread").checked) toast("Leitura marcada 📖"); });
$("bvid").addEventListener("change", () => { bSave(); if ($("bvid").checked) toast("Vídeo marcado 🎬"); });
$("bch").addEventListener("change", bSave);
$("bcal").addEventListener("click", e => { const b = e.target.closest(".dc"); if (b && !b.disabled) { BSEL = b.dataset.d; biblia(); } });
$("btoday").addEventListener("click", () => { BSEL = today(); biblia(); });
$("bback").addEventListener("click", () => { location.hash = ""; });

/* ---------- rotas ---------- */
$("gbody").innerHTML = `<h3>Como usar</h3>${D.guide.como}<h3>Visão geral</h3>${D.guide.visao}<h3>Pronúncia e hábitos</h3>${D.guide.pron}`;
$("gbody").querySelectorAll("table").forEach(t => { const w = document.createElement("div"); w.className = "tw"; t.replaceWith(w); w.appendChild(t); });
function route() {
  if (S.detail && /^(fala|l-)/.test(location.hash.slice(1))) loadASR().catch(() => {});
  clearTimeout(autoT); try { rec && rec.abort(); } catch (e) {} if ("speechSynthesis" in window) speechSynthesis.cancel();
  const h = location.hash.slice(1);
  if (h.startsWith("l-") && LESSONS[h.slice(2)]) openLesson(h.slice(2));
  else if (h === "biblia") { document.body.className = "v-biblia"; BSEL = today(); biblia(); scrollTo(0, 0); }
  else if (h === "fala") { document.body.className = "v-fala"; fala(); scrollTo(0, 0); }
  else if (h === "guia") { document.body.className = "v-guide"; scrollTo(0, 0); }
  else { document.body.className = ""; home(); }
}
addEventListener("hashchange", route);
if (!LV.some(l => l.id === S.tab)) S.tab = LV[curLevel()].id;
route();
}
