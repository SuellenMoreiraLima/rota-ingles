{
const D = window.ROTA;
const LV = D.levels;
const KEY = "rota-ingles-v2";
const XP_STEP = 300;
let S = {xp: 0, done: {}, days: [], free: false, voice: "", notes: {}, tab: "A1", today: "", todayCount: 0};
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
const dayStr = d => d.toISOString().slice(0, 10);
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
function speak(text) {
  if (!("speechSynthesis" in window)) { toast("Seu navegador não tem leitura em voz alta"); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[_*]/g, " "));
  const v = voices.find(x => x.name === S.voice) || voices[0];
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-US";
  u.rate = 0.92; speechSynthesis.speak(u);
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
    if (st.ex.length) h += `<p class="later">Toque na frase para ver a tradução e no alto-falante para ouvir.</p>` + st.ex.map(e => `<div class="ex"><button class="spk" data-say="${esc(e.en.replace(/<[^>]+>/g, ""))}" aria-label="Ouvir">${SPK}</button><div class="tx"><b>${e.en}</b>${e.pt ? `<em hidden>${e.pt}</em>` : ""}</div></div>`).join("");
    h += st.html || "";
    if (st.err) h += `<h3>Erros comuns de brasileiros</h3>` + st.err;
  }
  if (st.t === "video") {
    const search = "https://www.youtube.com/results?search_query=" + encodeURIComponent(st.q.trim() + " English grammar lesson");
    h += st.v.length ? `<div class="vids">${st.v.map(([id, t, ch]) => `<div><div class="vbox"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${esc(t)}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div><div class="vmeta"><b>${esc(t)}</b> · ${esc(ch)} · <a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">abrir no YouTube</a></div></div>`).join("")}</div><p class="later" style="margin-top:12px">Dica: assista duas vezes hoje com legenda em inglês e uma amanhã sem legenda. <a href="${search}" target="_blank" rel="noopener">Mais vídeos sobre o tema</a></p>`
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
$("openset").addEventListener("click", () => { $("free").checked = S.free; $("bkp").value = ""; $("resetq").hidden = true; $("settings").hidden = false; });
$("closeset").addEventListener("click", () => { $("settings").hidden = true; home(); });
$("settings").addEventListener("click", e => { if (e.target.id === "settings") { $("settings").hidden = true; home(); } });
$("free").addEventListener("change", e => { S.free = e.target.checked; save(); });
$("voice").addEventListener("change", e => { S.voice = e.target.value; save(); speak("Hi! Welcome to Canada."); });
$("bcopy").addEventListener("click", async () => { const code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); $("bkp").value = code; try { await navigator.clipboard.writeText(code); toast("Código copiado"); } catch (e) { $("bkp").select(); toast("Selecione e copie o código"); } });
$("bimport").addEventListener("click", () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($("bkp").value.trim())))); if (typeof o.xp !== "number" || typeof o.done !== "object") throw 0; S = Object.assign(S, o); save(); toast("Progresso importado"); home(); } catch (e) { toast("Código inválido"); } });
$("reset").addEventListener("click", () => { $("resetq").hidden = false; });
$("reset2").addEventListener("click", () => { S = {xp: 0, done: {}, days: [], free: false, voice: S.voice, notes: {}, tab: "A1", today: "", todayCount: 0}; save(); $("settings").hidden = true; toast("Progresso apagado"); home(); });

/* ---------- rotas ---------- */
$("gbody").innerHTML = `<h3>Como usar</h3>${D.guide.como}<h3>Visão geral</h3>${D.guide.visao}<h3>Pronúncia e hábitos</h3>${D.guide.pron}`;
$("gbody").querySelectorAll("table").forEach(t => { const w = document.createElement("div"); w.className = "tw"; t.replaceWith(w); w.appendChild(t); });
function route() {
  const h = location.hash.slice(1);
  if (h.startsWith("l-") && LESSONS[h.slice(2)]) openLesson(h.slice(2));
  else if (h === "guia") { document.body.className = "v-guide"; scrollTo(0, 0); }
  else { document.body.className = ""; home(); }
}
addEventListener("hashchange", route);
if (!LV.some(l => l.id === S.tab)) S.tab = LV[curLevel()].id;
route();
}
