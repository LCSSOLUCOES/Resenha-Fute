{
const DATA = { DATA_SEASON, DATA_SOURCES, CLUBS_A, CLUBS_B, CLUBS_C, CLUBS_D_RAW, NUMBERS, WORLD_CLUBS, BR_FILL };
const SAVE_KEY = "fm2027_save_v1";
// configurações do jogador (ficam salvas neste navegador)
const SPEEDS = { lento: 700, normal: 320, rapido: 190 };
const CFG = Object.assign({ speed: "normal", pauseHT: true, pauseRed: true, pauseInj: true, g3d: true, spin: true }, (() => { try { return JSON.parse(localStorage.getItem("fm_cfg") || "{}"); } catch (e) { return {}; } })());
const saveCfg = () => { try { localStorage.setItem("fm_cfg", JSON.stringify(CFG)); } catch (e) {} };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
let st = null, tab = "inicio", ON = null; // ON: sessão online (sala)
const ui = { sel: null, tDiv: null, tGroup: 0, rDiv: null, aDiv: null, mPos: "", mDiv: "A", mQ: "", mMax: "", impClub: null, setupDiv: "A", setupCountry: "BRA", pick: null };

// ---------- Escudos ----------
let crestN = 0;
function badge(c, size = 34) {
  if (c.logo) return `<img class="badge img" src="${c.logo}" alt="" width="${size}" height="${size}" style="width:${size}px;height:${size}px">`;
  const id = "k" + (crestN++), c1 = c.c1, c2 = c.c2 && c.c2.toLowerCase() !== c1.toLowerCase() ? c.c2 : "#ffffff";
  const pat = c.pat != null ? c.pat % 5 : hash(c.id) % 5;
  const deco = [
    "",
    `<rect x="8" y="0" width="5" height="46" fill="${c2}"/><rect x="18" y="0" width="5" height="46" fill="${c2}"/><rect x="28" y="0" width="5" height="46" fill="${c2}"/>`,
    `<rect x="0" y="16" width="40" height="11" fill="${c2}"/>`,
    `<polygon points="0,4 8,0 40,32 40,42" fill="${c2}"/>`,
    `<rect x="20" y="0" width="20" height="46" fill="${c2}"/>`,
  ][pat];
  const shield = "M3 3h34v18c0 12-8 19-17 23C11 40 3 33 3 21z";
  return `<svg class="badge" width="${size}" height="${Math.round(size * 1.15)}" viewBox="0 0 40 46" aria-hidden="true"><defs><clipPath id="${id}"><path d="${shield}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="40" height="46" fill="${c1}"/>${deco}</g><path d="${shield}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="1.6"/><text x="20" y="${pat === 2 ? 25 : 26}" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="11" fill="#fff" stroke="rgba(0,0,0,.65)" stroke-width="2.4" paint-order="stroke">${esc(c.short)}</text></svg>`;
}
function toast(msg) { const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3400); }
const money = k => "R$ " + fmtMoney(k);
const club = id => st.clubs[id];
function modal(html, wide) { $("modalbody").innerHTML = html; $("modalbody").classList.toggle("wide", !!wide); $("modal").style.display = "grid"; }
function closeModal() { $("modal").style.display = "none"; }
function confirmBox(text, ok) {
  modal(`<p style="font-size:18px">${esc(text)}</p><div class="row"><button class="gold" id="cy">Confirmar</button><button class="ghost" id="cn">Cancelar</button></div>`);
  $("cy").onclick = () => { closeModal(); ok(); }; $("cn").onclick = closeModal;
}

// ---------- Salvar / carregar ----------
// o save é comprimido (gzip nativo do navegador): o mundo inteiro tem mais de 20 mil jogadores
async function packSave(obj) {
  const json = JSON.stringify(obj);
  if (!window.CompressionStream) return json;
  const buf = new Uint8Array(await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  let bin = ""; for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
  return "GZ1:" + btoa(bin);
}
async function unpackSave(txt) {
  txt = String(txt).trim(); if (!txt.startsWith("GZ1:")) return JSON.parse(txt);
  const bin = atob(txt.slice(4)), buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return JSON.parse(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
}
// ---------- Jogos salvos: vários jogos, cada um com nome (IndexedDB; se não houver, localStorage) ----------
const Store = (() => {
  let dbp = null;
  const idb = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open("fm_saves", 1); r.onupgradeneeded = () => { r.result.createObjectStore("games"); r.result.createObjectStore("meta", { keyPath: "id" }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const run = async (store, mode, fn) => { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  const LS = { meta: () => { try { return JSON.parse(localStorage.getItem("fm_meta") || "[]"); } catch (e) { return []; } }, setMeta: a => localStorage.setItem("fm_meta", JSON.stringify(a)) };
  let useLS = false;
  const tryIdb = async (f, g) => { if (!useLS) try { return await f(); } catch (e) { useLS = true; } return g(); };
  return {
    putGame: (id, data) => tryIdb(() => run("games", "readwrite", s => s.put(data, id)), () => localStorage.setItem("fm_g_" + id, data)),
    getGame: id => tryIdb(() => run("games", "readonly", s => s.get(id)), () => localStorage.getItem("fm_g_" + id)),
    putMeta: m => tryIdb(() => run("meta", "readwrite", s => s.put(m)), () => { const a = LS.meta().filter(x => x.id !== m.id); a.push(m); LS.setMeta(a); }),
    getMeta: id => tryIdb(() => run("meta", "readonly", s => s.get(id)), () => LS.meta().find(x => x.id === id)),
    list: () => tryIdb(() => run("meta", "readonly", s => s.getAll()), () => LS.meta()).then(a => (a || []).sort((x, y) => y.updated - x.updated)),
    del: id => tryIdb(async () => { await run("meta", "readwrite", s => s.delete(id)); await run("games", "readwrite", s => s.delete(id)); }, () => { LS.setMeta(LS.meta().filter(x => x.id !== id)); localStorage.removeItem("fm_g_" + id); }),
  };
})();
function newSaveId() { return "g" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function titlesOf(s) { const me = s.userClub; let n = 0; (s.history || []).forEach(h => { [h.A, h.B, h.C, h.D, h.cup, h.sup].concat(Object.values(h.w || {}), Object.values(h.ct || {}), Object.entries(h.rg || {}).filter(([k]) => !k.startsWith("E_")).map(x => x[1])).forEach(id => { if (id && id === me) n++; }); }); return n; }
function saveMeta(s, extra) { const c = s.clubs && s.clubs[s.userClub]; return Object.assign({ id: s.saveId, name: s.saveName || (c ? `${c.name} ${s.season}` : "Jogo"), mode: s.gameMode || "solo", ck: s.mode, club: s.userClub, clubName: c ? c.name : "", short: c ? c.short : "", c1: c ? c.c1 : "#fff", c2: c ? c.c2 : "#000", season: s.season, round: (s.round || 0) + 1, coach: s.coach, titles: titlesOf(s), seasons: (s.history || []).length, updated: Date.now() }, extra || {}); }
let saving = null, saveAgain = false;
function save(silent) {
  if (!st) return; if (ON) return onlineSaveLocal(); if (saving) { saveAgain = true; return; }
  if (!st.saveId) st.saveId = newSaveId();
  saving = (async () => {
    try { await Store.putGame(st.saveId, await packSave(st)); await Store.putMeta(saveMeta(st)); if (!silent) toast(`Jogo "${st.saveName || "sem nome"}" salvo.`); }
    catch (e) { if (!silent) toast("Não foi possível salvar aqui. Use 'Baixar arquivo do save'."); }
    saving = null; if (saveAgain) { saveAgain = false; save(true); }
  })();
}
// saves da versão antiga (um só, no localStorage) entram na lista uma vez
async function importLegacy() {
  const old = localStorage.getItem(SAVE_KEY); if (!old) return;
  try { const s = migrate(await unpackSave(old)); s.saveId = s.saveId || newSaveId(); s.saveName = s.saveName || `${s.clubs[s.userClub].name} (jogo salvo)`; await Store.putGame(s.saveId, await packSave(s)); await Store.putMeta(saveMeta(s, { updated: Date.now() - 1000 })); localStorage.removeItem(SAVE_KEY); } catch (e) {}
}
async function openSaved(id) { const data = await Store.getGame(id); if (!data) return toast("Este jogo não foi encontrado."); st = migrate(await unpackSave(data)); st.saveId = id; ui.saves = null; startGame(); }
async function loadSaved() { await importLegacy(); const L = await Store.list(); const g = L.find(x => x.mode !== "amigos"); if (!g) return null; return g; }
window.claude?.hot?.snapshot?.(() => st ? { st } : {});

// ---------- Tela inicial ----------
// países em ordem alfabética dentro de cada região
const REG_AZ = REGIONS.map(([r, ccs]) => [r, [...ccs].sort((a, b) => COUNTRY[a].localeCompare(COUNTRY[b], "pt-BR"))]);
function countrySelect(id, val, cont) {
  return `<select id="${id}" aria-label="País">${cont ? `<option value="CONT" ${val === "CONT" ? "selected" : ""}>🏆 Continentais e mundiais</option>` : ""}${REG_AZ.map(([r, ccs]) => `<optgroup label="${r}">${ccs.map(cc => `<option value="${cc}" ${cc === val ? "selected" : ""}>${COUNTRY[cc]}</option>`).join("")}</optgroup>`).join("")}</select>`;
}
function renderSetup() {
  const proto = ui.proto || (ui.proto = newState(DATA)); st = proto;
  const lgs = leaguesOf(ui.setupCountry).filter(k => proto.divisions[k].length);
  if (!lgs.includes(ui.setupDiv)) ui.setupDiv = lgs[0];
  $("divtabs").innerHTML = countrySelect("setcc", ui.setupCountry) + lgs.map(d => `<button data-d="${d}" class="${d === ui.setupDiv ? "on" : ""}">${DIV_NAME[d]}</button>`).join("");
  $("setcc").onchange = e => { ui.setupCountry = e.target.value; ui.setupDiv = null; renderSetup(); };
  const ids = [...proto.divisions[ui.setupDiv]].sort((a, b) => proto.clubs[a].name.localeCompare(proto.clubs[b].name));
  $("clubgrid").innerHTML = ids.map(id => { const c = proto.clubs[id]; return `<button data-c="${id}" class="${ui.pick === id ? "on" : ""}">${badge(c, 30)}<span>${esc(c.name)}<br><small>${esc(c.uf)}</small></span></button>`; }).join("");
  $("loadwrap").innerHTML = "";
  netSetupHook(); careerSetupHook();
}
$("divtabs").onclick = e => { const b = e.target.closest("button"); if (b && b.dataset.d) { ui.setupDiv = b.dataset.d; renderSetup(); } };
$("clubgrid").onclick = e => {
  const b = e.target.closest("button"); if (!b) return; ui.pick = b.dataset.c; const c = ui.proto.clubs[ui.pick];
  const real = c.pids.filter(id => !ui.proto.players[id].v).length;
  $("pickinfo").textContent = `${c.name} · ${divFull(c.div)} · ${real ? real + " jogadores reais" : "elenco a definir"} · caixa ${money(c.money)}`;
  updateStart(); renderSetup();
};
// só começa com clube escolhido e nome do técnico preenchido
function updateStart() {
  const name = $("coach").value.trim();
  $("startbtn").disabled = (!ui.pick && !(typeof netNoPick === "function" && netNoPick())) || name.length < 2;
  $("coach").classList.toggle("need", !name);
  if (!name && ui.pick) $("pickinfo").textContent = "Digite o seu nome para começar a carreira.";
}
$("coach").addEventListener("input", () => { updateStart(); if (ui.career === "meuclube") return ownInfo(); if (ui.pick && $("coach").value.trim()) { const c = ui.proto.clubs[ui.pick], real = c.pids.filter(id => !ui.proto.players[id].v).length; $("pickinfo").textContent = `${c.name} · ${divFull(c.div)} · ${real ? real + " jogadores reais" : "elenco a definir"} · caixa ${money(c.money)}`; } });
$("startbtn").onclick = () => {
  const name = $("coach").value.trim();
  if (!ui.pick || name.length < 2) { updateStart(); $("coach").focus(); return toast("Digite o seu nome de técnico para começar."); }
  st = ui.proto; ui.proto = null; st.userClub = ui.pick; st.coach = name;
  st.saveId = newSaveId(); st.gameMode = "solo"; st.saveName = ($("gname").value.trim() || `${club(st.userClub).name} ${st.season}`).slice(0, 40);
  initUserClub(st); st.expected = expectedPos(st, st.userClub);
  st.news.unshift(`${st.coach} é o novo ${ui.career === "presidente" ? "presidente" : "técnico"} do ${club(st.userClub).name}.`);
  careerStart();
  save(true); startGame();
};
// ---------- Menu inicial ----------
const MODE_LBL = { solo: "Partida", amigos: "Com amigos", carreira: "Carreira" };
const ago = t => { const d = (Date.now() - t) / 60000; return d < 2 ? "agora" : d < 60 ? `há ${d | 0} min` : d < 1440 ? `há ${(d / 60) | 0} h` : new Date(t).toLocaleDateString("pt-BR"); };
function saveCard(g) { return `<div class="sgame" data-sid="${esc(g.id)}"><span class="sbadge">${badge({ id: g.club || "x", name: g.clubName, short: g.short || "?", c1: g.c1, c2: g.c2 }, 40)}</span>
  <div class="sinfo"><b>${esc(g.name)}</b><small><span class="smode m-${g.mode}">${MODE_LBL[g.mode] || g.mode}${g.mode === "carreira" && g.ck ? " · " + (CAREER[g.ck] || "") : ""}</span> ${esc(g.clubName || "")}${g.mode === "amigos" ? ` · sala ${esc(g.code)}` : ""} · ${g.season}${g.round ? `, rodada ${g.round}` : ""}${g.titles ? ` · 🏆 ${g.titles}` : ""} · ${ago(g.updated)}</small></div>
  <div class="sact"><button class="gold sm" data-sopen="${esc(g.id)}">${g.mode === "amigos" ? "Entrar" : "Jogar"}</button><button class="ghost sm" data-sren="${esc(g.id)}" title="Renomear">✎</button><button class="ghost sm" data-sdel="${esc(g.id)}" title="Apagar">🗑</button></div></div>`; }
function showHome(list) {
  $("setup").style.display = "none"; $("game").style.display = "none"; $("home").style.display = ""; setTimeout(homeScene, 30);
  const draw = () => {
    const L = ui.saves || [], last = L[0];
    if (ui.homeCareer) { $("hmenu").innerHTML = careerMenuHTML(); return bindCareerMenu(draw); }
    if (ui.homeList) {
      $("hmenu").innerHTML = `<div class="slist"><div class="row" style="justify-content:space-between"><b style="font:700 24px 'Barlow Condensed',sans-serif">Meus jogos salvos</b><button class="ghost sm" id="hback">← Voltar</button></div>
        ${L.length ? L.map(saveCard).join("") : '<p class="mute" style="color:#b9d3c2">Nenhum jogo salvo ainda.</p>'}
        <div class="row"><label class="ghost sm upl" style="cursor:pointer">Abrir arquivo de save<input type="file" id="hfile" accept=".json,.txt" hidden></label></div>
        <p class="mute" style="color:#9dbba8;margin:0;font-size:13px">Os jogos ficam guardados neste aparelho e navegador. Para levar a outro aparelho, use "Baixar arquivo do save" dentro do jogo.</p></div>`;
      $("hback").onclick = () => { ui.homeList = false; draw(); };
      $("hfile").onchange = e => { const f = e.target.files[0]; if (f) f.text().then(async txt => { try { const s = await unpackSave(txt); if (!s.clubs || !s.userClub) throw 0; st = migrate(s); st.saveId = newSaveId(); st.saveName = st.saveName || `${club(st.userClub).name} (arquivo)`; save(true); startGame(); } catch (e) { toast("Arquivo inválido."); } }); };
      $("hmenu").querySelectorAll("[data-sopen]").forEach(b => b.onclick = () => { const g = L.find(x => x.id === b.dataset.sopen); if (g.mode === "amigos") resumeOnline({ code: g.code, slot: g.slot, cid: g.cid, hk: g.hk }); else openSaved(g.id); });
      $("hmenu").querySelectorAll("[data-sren]").forEach(b => b.onclick = () => { const g = L.find(x => x.id === b.dataset.sren), n = prompt("Novo nome do jogo:", g.name); if (n && n.trim()) { g.name = n.trim().slice(0, 40); Store.putMeta(g).then(refresh); } });
      $("hmenu").querySelectorAll("[data-sdel]").forEach(b => b.onclick = () => { const g = L.find(x => x.id === b.dataset.sdel); confirmBox(g.mode === "amigos" ? `Tirar a sala ${g.code} da sua lista? A sala continua existindo para os amigos; para voltar depois, use o código ou o link de convite.` : `Apagar o jogo "${g.name}" para sempre? Não dá para desfazer.`, () => { Store.del(g.id).then(() => { const m = onlineMeta(); if (g.mode === "amigos" && m && m.code === g.code) { localStorage.removeItem("fm_online"); sessionStorage.removeItem("fm_online"); } refresh(); }); }); });
      return;
    }
    $("hmenu").innerHTML = (last ? `<button class="mbtn main" id="contbtn"><span class="ic">▶</span><span>Continuar<small>${esc(last.name)} · ${esc(last.clubName || "")} · ${last.season}${last.mode === "amigos" ? ` · sala ${esc(last.code)}` : ""}</small></span></button>` : "")
      + `<button class="mbtn ${last ? "" : "main"}" id="hsolo"><span class="ic">⚽</span><span>Jogar partida<small>Escolha um clube e comece um jogo novo</small></span></button>
      <button class="mbtn" id="hfriends"><span class="ic">👥</span><span>Jogue com amigos<small>Crie uma sala ou entre com o código (até 10 técnicos)</small></span></button>
      <button class="mbtn" id="hsaves"><span class="ic">💾</span><span>Meus jogos salvos<small>${L.length ? `${L.length} jogo(s): partidas, salas com amigos e carreiras` : "Seus jogos aparecem aqui"}</small></span></button>
      <button class="mbtn" id="hcareer"><span class="ic">🏆</span><span>Modo carreira<small>Escolha o modo de jogo</small><span class="modes"><span>Técnico</span><span>Presidente</span><span>Meu clube</span></span></span></button>`
      + (ui.saves === undefined ? `<p class="mute" style="color:#a9c4b3;margin:0">Procurando jogos salvos...</p>` : "");
    $("contbtn") && ($("contbtn").onclick = () => last.mode === "amigos" ? resumeOnline({ code: last.code, slot: last.slot, cid: last.cid, hk: last.hk }) : openSaved(last.id));
    $("hsolo").onclick = () => { ui.career = null; openSetup("solo"); };
    $("hfriends").onclick = () => { ui.career = null; openSetup("host"); };
    $("hcareer").onclick = () => { ui.homeCareer = true; draw(); };
    $("hsaves").onclick = () => { ui.homeList = true; draw(); };
  };
  const refresh = () => importLegacy().then(() => Store.list()).then(L => { ui.saves = L; if ($("home").style.display !== "none") draw(); }).catch(() => { ui.saves = []; draw(); });
  ui.homeList = !!list; ui.homeCareer = false; draw();
  const inv = inviteCode(), meta0 = onlineMeta();
  if (inv && !(meta0 && meta0.code === inv) && !ui.invUsed) { ui.invUsed = true; setTimeout(() => { openSetup("join"); if ($("jcode")) { $("jcode").value = inv; joinFind(); } }, 0); return; }
  if (inv && meta0 && meta0.code === inv && !ui.invUsed) { ui.invUsed = true; setTimeout(() => resumeOnline(meta0), 0); return; }
  refresh();
}
function openSetup(mode) {
  homeSceneStop(); $("home").style.display = "none"; $("setup").style.display = "block"; window.scrollTo(0, 0);
  ui.nm = mode; ui.joinRoom = null; ui.pick = null; $("setup").classList.toggle("friends", mode !== "solo");
  $("loadwrap").innerHTML = ""; renderSetup();
}
$("setback").onclick = () => showHome();
function startGame() {
  homeSceneStop(); $("home").style.display = "none"; $("setup").style.display = "none"; $("game").style.display = "block";
  const d = club(st.userClub).div; ui.tDiv = ui.rDiv = ui.aDiv = ui.mDiv = ui.comp = d; ui.country = club(st.userClub).cc || "BRA"; ui.rRound = null; tab = "inicio"; render();
}

// ---------- Estrutura ----------
const TABS = [["inicio", "Início"], ["carreira", "Minha carreira"], ["elenco", "Elenco"], ["depto", "Depto. técnico"], ["time", "Meu time"], ["tabela", "Classificação"], ["mercado", "Mercado"], ["clubes", "Ligas/Clubes"], ["selecoes", "Seleções"], ["historico", "Histórico"], ["salvar", "Salvar e config."]];
$("hgear").onclick = () => { tab = "salvar"; render(); setTimeout(() => $("cfgcard") && $("cfgcard").scrollIntoView({ block: "start" }), 0); };
$("tabs").onclick = e => { const b = e.target.closest("button"); if (b) { tab = b.dataset.t; ui.sel = null; render(); window.scrollTo(0, 0); } };
const setHH = () => { const h = document.querySelector("header.top"); if (h && h.offsetHeight) document.documentElement.style.setProperty("--hh", h.offsetHeight + "px"); };
addEventListener("resize", setHH);
function nextComp() { const pf = pendingUserFixtures(st)[0]; return pf ? compOf(pf.key) : compOf(club(st.userClub).div); }
function enhancePickers() {
  if (!matchMedia("(max-width:900px)").matches) return;
  document.querySelectorAll("#view [data-pick]").forEach(box => {
    if (box.querySelector(":scope > .pickl")) return;
    const btns = [...box.querySelectorAll(":scope > button")]; if (btns.length < 2) return;
    const lab = document.createElement("label"); lab.className = "pickl"; lab.innerHTML = `<small>${box.dataset.pick}</small>`;
    const sel = document.createElement("select");
    btns.forEach((b, i) => { const o = document.createElement("option"); o.value = i; o.textContent = b.textContent.trim(); if (b.classList.contains("on") || b.classList.contains("gold")) o.selected = true; sel.appendChild(o); });
    sel.onchange = () => btns[+sel.value].click();
    lab.appendChild(sel); box.insertBefore(lab, btns[0]); box.classList.add("picked");
    const cs = box.querySelector(":scope > select:not(.pk)"); if (cs && !cs.closest(".pickl")) { const l2 = document.createElement("label"); l2.className = "pickl"; l2.innerHTML = "<small>País</small>"; box.insertBefore(l2, cs); l2.appendChild(cs); }
  });
}
new MutationObserver(() => requestAnimationFrame(enhancePickers)).observe($("view"), { childList: true, subtree: true });
function render() {
  const c = club(st.userClub); $("view").onclick = null;
  if (!live) loadCards(st, [st.userClub], nextComp());
  $("hbadge").innerHTML = badge(c, 42); $("hname").textContent = c.name;
  $("hmeta").textContent = `${divFull(c.div)} ${st.season} · Rodada ${st.round + 1} · ${st.coach}`;
  $("hmoney").textContent = money(c.money);
  $("tabs").innerHTML = TABS.filter(([k]) => k !== "depto" || isTecnico(st)).map(([k, l]) => `<button data-t="${k}" class="${k === tab ? "on" : ""}">${l}</button>`).join("");
  { const on = $("tabs").querySelector(".on"), T = $("tabs"); if (on && T.scrollWidth > T.clientWidth) T.scrollLeft = Math.max(0, on.offsetLeft - (T.clientWidth - on.offsetWidth) / 2); }
  setHH();
  ({ inicio: vInicio, elenco: vElenco, tabela: vCamp, copa: vCopa, rodada: vRodada, artilharia: vArt, mercado: vMercado, time: vClubes, clubes: vClubesList, historico: vHist, salvar: vSalvar, selecoes: vSel, carreira: vCarreira, depto: vDepto })[tab]();
  if (ON) { updateNetHeader(); if (tab === "inicio") onlineHome(); }
  if (ON && ON.busy) return; // online: avisos só depois de assistir à rodada
  if (st.pendingJobs && !isPresidente(st)) showJobs(true);
  else if (!ON && careerPrompt()) { }
  else if (!live && st.discipline && st.discipline.length && $("modal").style.display !== "grid") showDiscipline();
  else if (!live && st.retireReq && st.retireReq.length && $("modal").style.display !== "grid") showRetire();
  else if (!live && st.ntRenew && $("modal").style.display !== "grid") showNTRenew();
  else if (!live && st.ntOffers && st.ntOffers.length && $("modal").style.display !== "grid") showNTOffers();
}
function divSelect(id, val, extra = "") {
  return `<select id="${id}">${REG_AZ.map(([r, ccs]) => `<optgroup label="${r}">${ccs.flatMap(cc => leaguesOf(cc).filter(k => st.divisions[k] && st.divisions[k].length).map(d => `<option value="${d}" ${d === val ? "selected" : ""}>${cc === "BRA" ? "" : COUNTRY[cc] + " · "}${DIV_NAME[d]}</option>`)).join("")}</optgroup>`).join("")}${extra}</select>`;
}
// posição do clube na sua divisão (ou grupo) e o nome da divisão, embaixo do nome no confronto
function clubPosTag(id) {
  const c = club(id); if (!c || !c.div || !st.divisions[c.div]) return "";
  const t = table(st, c.div, grpOf(st, id)), i = t.findIndex(x => x.id === id), g = grpOf(st, id), gi = g ? (st.groups[c.div] || []).indexOf(g) : -1;
  let extra = ""; const fx = ui._fx;
  if (fx && fx.kind === "L" && fx.key !== c.div && st.results[fx.key]) {
    const gs = (st.groups[fx.key] || []), gg = gs.length > 1 ? gs.find(x => x.includes(id)) : null, tt = table(st, fx.key, gg), j = tt.findIndex(x => x.id === id);
    if (j >= 0) extra = `<small class="ptag"><b>${j + 1}º</b> · ${esc(compShort(fx))}</small>`;
  }
  return `<small class="ptag">${i >= 0 ? `<b>${i + 1}º</b> · ` : ""}${esc(divFull(c.div))}${gi >= 0 && (st.groups[c.div] || []).length > 1 ? ` · grupo ${String.fromCharCode(65 + gi)}` : ""}</small>${extra}`;
}
function compShort(fx) { return String(fxLabel(st, fx)).split(" · ")[0]; }
function confLabel(v) { return v >= 70 ? "Ótima" : v >= 40 ? "Estável" : v >= 20 ? "Sob pressão" : "Ultimato"; }

// ---------- Início ----------
function vInicio() {
  const c = club(st.userClub), over = seasonOver(st), pend = over ? [] : pendingUserFixtures(st), fx = pend[0];
  const pos = userPos(st), t = table(st, c.div, grpOf(st, c.id)), me = t.find(x => x.id === c.id) || { P: 0, V: 0, E: 0, D: 0, SG: 0 };
  const tieCard = (h, a, label) => `<div class="mute">${label}</div>
      <div class="fx"><div class="tm clk" data-club="${h}">${badge(club(h), 60)}${esc(club(h).name)}${clubPosTag(h)}</div><div class="vs">×</div><div class="tm clk" data-club="${a}">${badge(club(a), 60)}${esc(club(a).name)}${clubPosTag(a)}</div></div>`;
  let next;
  const ntb = !over && !(typeof ON !== "undefined" && ON && ON.code) && ntBreakDue(st);
  if (st.preseason) next = `<div class="h">🗓️ Período de transferências · semana ${st.preseason.week} de ${st.preseason.of}</div>
    <p style="margin-top:0">Sem jogos agora: é hora de negociar. Compre, venda e empreste no <b>Mercado</b> e em <b>Ligas/Clubes</b>${isTecnico(st) ? ", ou faça pedidos no <b>Depto. técnico</b>" : ""}. Cada toque avança 7 dias.</p>
    <div class="psweeks">${Array.from({ length: st.preseason.of }, (_, i) => `<span class="${i + 1 < st.preseason.week ? "done" : i + 1 === st.preseason.week ? "now" : ""}">Sem. ${i + 1}</span>`).join("")}<span class="go">⚽ Temporada ${st.season}</span></div>
    <div class="row" style="justify-content:center;margin-top:10px"><button class="gold" id="pswk">${st.preseason.week >= st.preseason.of ? `⚽ Começar a temporada ${st.season}` : "Avançar 1 semana ▶"}</button></div>`;
  else if (ntb) next = ntBreakCard();
  else if (over) next = `<div class="h">Temporada encerrada</div><p>Veja o resumo e comece a próxima temporada.</p><button class="gold" id="endbtn">Encerrar temporada ${st.season}</button>`;
  else if (fx) {
    let extra = "";
    if (fx.kind === "K") extra = fx.legs === 2 ? (fx.leg === 1 ? ` · ida: ${fx.agg[1]}×${fx.agg[0]} para o mandante da ida` : " · jogo de ida") : " · jogo único";
    if (fx.kind === "K" && fx.decisive) extra += fx.tb === "better" ? " · empate no agregado classifica o mais bem colocado" : " · pênaltis se empatar";
    ui._fx = fx; next = tieCard(fx.h, fx.a, `Rodada ${st.round + 1} · ${esc(fxLabel(st, fx))}${esc(extra)}`) + venueInfo(fx) + `<div class="row" style="justify-content:center"><button class="gold" id="playbtn">Jogar partida</button><button class="ghost" id="simbtn">Simular rápido</button><button class="ghost" id="lineupbtn">📋 Escalação, capitão e cobradores</button></div>${pend.length > 1 ? `<p class="mute" style="text-align:center">Depois: ${esc(fxLabel(st, pend[1]))}</p>` : ""}`;
  }
  else next = `<div class="h">Sem jogo seu nesta rodada</div><p class="mute">As outras competições seguem. Rodada ${st.round + 1}.</p><button class="gold" id="advbtn">Avançar rodada</button>`;
  const unavailable = c.pids.map(id => st.players[id]).filter(p => p.inj || p.sus);
  const cupLine = !st.ko.CDB ? "começa na próxima temporada" : st.ko.CDB.champion ? (st.ko.CDB.champion === c.id ? "CAMPEÃO!" : `campeão: ${club(st.ko.CDB.champion).name}`) : userKOStatus(st, "CDB");
  const o = st.offer;
  const myGames = (st.results[c.div] || []).flat().filter(m => m.h === c.id || m.a === c.id).slice(-5).reverse();
  $("view").innerHTML = `<div class="grid2">
    <div class="card">${next}</div>
    <div class="card"><div class="h">${esc(c.name)}</div>
      <p style="margin:0 0 8px"><span class="pill">${pos}º lugar</span> &nbsp;${me.P} pts · ${me.V}V ${me.E}E ${me.D}D · saldo ${me.SG}</p>
      <div class="row" style="flex-wrap:nowrap;gap:12px;margin:4px 0">${ring(st.board.conf, 72)}<div><b>Diretoria:</b> ${confLabel(st.board.conf)}<br><span class="mute">Expectativa: terminar por volta do ${st.expected || "?"}º</span></div></div>${careerLine()}
      ${c.cc === "BRA" ? `<p class="mute" style="margin:8px 0 4px">Copa do Brasil: ${esc(cupLine)}</p>` : ""}
      <p class="mute" style="margin:0 0 4px">Folha por rodada: ${money(weeklyWages(st, c))} · Elenco: ${c.pids.length} (${c.pids.filter(id => st.players[id].v).length} a definir)</p>
      ${unavailable.length ? `<p style="margin:0 0 6px;color:var(--down)">Desfalques: ${unavailable.map(p => esc(p.n) + (p.inj ? ` (lesão, ${p.inj} rod.)` : " (suspenso)")).join(", ")}</p>` : ""}
      <p class="mute" style="margin:0">Ingresso R$ ${c.tk || refTicket(c)} · ${(c.socios || 0).toLocaleString("pt-BR")} sócios-torcedores · <a href="#" id="gotime">estádio e preços em Meu time</a></p>
    </div>
    ${o ? (isTecnico(st) ? `<div class="card" style="border:2px solid var(--gold)"><div class="h">💼 A diretoria quer sua opinião</div><p style="margin-top:0">${badge(club(o.club), 26)} O <b>${esc(club(o.club).name)}</b> ofereceu <b>${money(o.amount)}</b> por <b>${esc(st.players[o.pid].n)}</b> (valor de mercado ${money(st.players[o.pid].val)}). A diretoria decide até a rodada ${o.until + 1}. Qual a importância dele para você?</p><div class="opgrid"><button class="gold" data-oop="key">⭐ Peça indispensável</button><button class="ghost" data-oop="count">👍 Conto com ele no elenco</button><button class="ghost" data-oop="free">🤝 A decisão é com vocês</button></div><p class="mute" style="margin:8px 0 0">Sua opinião pesa, mas quem decide é a diretoria: valor da proposta, contas do clube e a confiança em você contam.</p></div>` : `<div class="card" style="border:2px solid var(--gold)"><div class="h">Proposta recebida</div><p style="margin-top:0">${badge(club(o.club), 26)} O <b>${esc(club(o.club).name)}</b> oferece <b>${money(o.amount)}</b> por <b>${esc(st.players[o.pid].n)}</b> (valor de mercado ${money(st.players[o.pid].val)}). Vale até a rodada ${o.until + 1}.</p><div class="row"><button class="gold" id="oyes">Aceitar</button><button class="ghost" id="ono">Recusar</button></div></div>`) : ""}
    <div class="card"><div class="h">Últimos jogos</div>${myGames.length ? myGames.map(resRow).join("") : '<p class="mute">Nenhum jogo ainda.</p>'}</div>
    <div class="card"><div class="h">Notícias</div>${st.news.slice(0, 8).map(n => `<p style="margin:0 0 8px">${esc(n)}</p>`).join("")}</div>
  </div>`;
  $("gotime") && ($("gotime").onclick = e => { e.preventDefault(); tab = "time"; render(); window.scrollTo(0, 0); });
  if (ntb) ntBreakBind();
  careerBind();
  $("pswk") && ($("pswk").onclick = () => { const r = preseasonWeek(st); save(true); render(); if (r === "start") toast(`Começou a temporada ${st.season}!`); });
  $("playbtn") && ($("playbtn").onclick = () => lineupCheck(() => liveMatch(fx)));
  $("lineupbtn") && ($("lineupbtn").onclick = () => { tab = "elenco"; render(); });
  $("simbtn") && ($("simbtn").onclick = () => { playFixture(st, fx); afterUserGame(); });
  $("advbtn") && ($("advbtn").onclick = () => { finishRound(st); afterRound(); });
  $("endbtn") && ($("endbtn").onclick = doEndSeason);
  $("view").querySelectorAll("[data-oop]").forEach(b => b.onclick = () => { const r = boardDecideOffer(st, b.dataset.oop); save(true); render(); modal(`<p style="font-size:16px">${esc(r)}</p><div class="row"><button class="gold" id="okop">OK</button></div>`); $("okop").onclick = closeModal; });
  $("oyes") && ($("oyes").onclick = () => { const p = st.players[o.pid]; confirmBox(`Vender ${p.n} ao ${club(o.club).name} por ${money(o.amount)}?`, () => { toast(answerOffer(st, true)); save(true); render(); }); });
  $("ono") && ($("ono").onclick = () => { toast(answerOffer(st, false)); save(true); render(); });
}
function resRow(m) {
  const H = club(m.h), A = club(m.a), me = st.userClub;
  return `<div class="res"><div class="t clk" data-club="${m.h}" ${m.h === me ? 'style="font-weight:700"' : ""}>${esc(H.name)} ${badge(H, 22)}</div><div class="r">${m.hg}-${m.ag}${m.pen ? `<small style="display:block;font-size:11px">pên ${m.pen[0]}-${m.pen[1]}</small>` : ""}</div><div class="t clk" data-club="${m.a}" ${m.a === me ? 'style="font-weight:700"' : ""}>${badge(A, 22)} ${esc(A.name)}</div></div>`;
}
function evLine(m) { return m.ev && m.ev.length ? `<div class="mute" style="font-size:13px;text-align:center;padding:2px 0 6px">${m.ev.map(e => `${e.m}' ${e.t === "red" ? "vermelho: " : ""}${esc(e.n)} (${esc(club(e.c).short)})`).join(" · ")}</div>` : ""; }
// depois de um jogo do usuário: se não houver mais jogos dele nesta rodada, fecha a rodada
function afterUserGame() { if (!pendingUserFixtures(st).length) finishRound(st); afterRound(); }
function afterRound() {
  const c = club(st.userClub);
  st.roundNews.forEach(n => st.news.unshift(n)); st.roundNews = [];
  if (st.offer && st.offer.until === st.round + 1 && !st.offer.told) { st.offer.told = true; st.news.unshift(`Proposta do ${club(st.offer.club).name} por ${st.players[st.offer.pid].n}.`); }
  if (st.round === 32) {
    const exp = c.pids.map(id => st.players[id]).filter(p => !p.v && p.ct <= st.season);
    if (exp.length) { const msg = `${exp.length} contrato(s) acabam no fim da temporada: ${exp.slice(0, 5).map(p => p.n).join(", ")}${exp.length > 5 ? "..." : ""}. Renove na aba Elenco.`; st.news.unshift(msg); toast(msg); }
  }
  if (st.news.length > 40) st.news.length = 40;
  save(true); render();
}

// ---------- Partida ao vivo ----------
let live = null;
const TXT = {
  goal: (p, c, e) => e.og ? `Gol contra de ${p}! Ponto para o ${c}.` : e.pen ? `Pênalti para o ${c}! ${p} cobra e marca.` : e.fk ? `Falta perigosa para o ${c}... ${p} cobra direto e é GOOOL!` : `GOOOL do ${c}! ${p} marca.`,
  et: () => "Fim do tempo normal. Vai ter prorrogação!",
  chance: { penmiss: [p => `Pênalti! ${p} cobra e o goleiro defende!`, p => `Pênalti! ${p} bate e manda para fora!`], save: [p => `Grande defesa após chute de ${p}!`, p => `${p} finaliza e o goleiro segura.`], off: [p => `${p} arrisca de fora da área, a bola passa perto.`, p => `${p} chuta cruzado, para fora.`], head: [p => `${p} cabeceia por cima do gol.`], post: [p => `${p} acerta a trave!`], fksave: [p => `Falta na entrada da área: ${p} cobra e o goleiro espalma!`], fkoff: [p => `${p} cobra a falta por cima do travessão.`], fkwall: [p => `${p} cobra a falta e a bola bate na barreira.`] },
  corner: (p, c) => `Escanteio para o ${c}.`,
  yellow: p => `Cartão amarelo para ${p}.`, red: (p, c, e) => e.second ? `Segundo amarelo: ${p} é expulso!` : `Cartão vermelho direto para ${p}${e.why ? ` (${e.why})` : ""}!${e.sev >= 2 ? ` Deve pegar ${e.sev} jogos de suspensão.` : ""}`,
  inj: (p, c, e) => { const by = e.by && st.players[e.by] ? st.players[e.by].n : null, g = ` Suspeita de ${injName(e)}.` + (e.sev >= 8 ? " Parece grave." : e.sev >= 4 ? " Vai desfalcar por algumas rodadas." : "");
    return e.kind === "muscular" ? `${p} sente a coxa e pede para sair.${g}` : by ? `Entrada forte de ${by}! ${p} se machuca e sai de campo.${g}` : `${p} se machuca e precisa sair.${g}`; },
  knock: (p, c, e) => `Entrada dura${e.by && st.players[e.by] ? ` de ${st.players[e.by].n}` : ""} em ${p}, que sente a pancada mas segue em campo.`, sub: (p, c, e) => `Substituição no ${c}: entra ${p}, sai ${st.players[e.p2]?.n || "?"}.`,
};
// ---------- Sons da partida (gerados no navegador, sem arquivos) ----------
const SFX = (() => {
  let ctx = null, master = null, amb = null, noiseBuf = null;
  const cfg = (() => { try { return JSON.parse(localStorage.getItem("fm_sfx") || "{}"); } catch (e) { return {}; } })();
  let on = cfg.on !== false, vol = cfg.vol == null ? 0.7 : cfg.vol;
  const keep = () => { try { localStorage.setItem("fm_sfx", JSON.stringify({ on, vol })); } catch (e) {} };
  function init() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = on ? vol : 0; const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -4; comp.knee.value = 6; comp.ratio.value = 12; master.connect(comp); comp.connect(ctx.destination);
    const len = ctx.sampleRate * 3; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate); const d = noiseBuf.getChannelData(0); let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = (b * 3.5 + w * 0.35) * 0.5; } // ruído "marrom" misturado (som de multidão)
    return true;
  }
  const now = () => ctx.currentTime;
  function noise(t0, dur, f, q, peak, att, rel, sweepTo) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.setValueAtTime(f, t0); bp.Q.value = q; if (sweepTo) bp.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + att); g.gain.setValueAtTime(peak, t0 + Math.max(att, dur - rel)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(bp); bp.connect(g); g.connect(master); s.start(t0, Math.random() * 2); s.stop(t0 + dur + 0.05); return g;
  }
  // apito de juiz: tom agudo com trinado (a "bolinha" do apito) e sopro
  function whistle(t0, dur, level = 0.22) {
    const o = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = 2900; lfo.frequency.value = 28; lg.gain.value = 110; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(level, t0 + 0.03); g.gain.setValueAtTime(level, t0 + dur - 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); lfo.start(t0); o.stop(t0 + dur + 0.02); lfo.stop(t0 + dur + 0.02);
    noise(t0, dur, 3100, 4, level * 0.35, 0.02, 0.05);
  }
  // grito de dor ("aaaai!"): voz sintetizada com formantes da vogal "a"
  function scream(t0) {
    const f0 = 260 + Math.random() * 90, o = ctx.createOscillator(), vib = ctx.createOscillator(), vg = ctx.createGain(), src = ctx.createGain();
    o.type = "sawtooth"; o.frequency.setValueAtTime(f0 * 1.25, t0); o.frequency.linearRampToValueAtTime(f0 * 1.45, t0 + 0.12); o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t0 + 0.9);
    vib.frequency.value = 7; vg.gain.value = 9; vib.connect(vg); vg.connect(o.frequency);
    src.gain.setValueAtTime(0.0001, t0); src.gain.exponentialRampToValueAtTime(0.5, t0 + 0.05); src.gain.setValueAtTime(0.5, t0 + 0.55); src.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);
    o.connect(src);
    [[850, 6, 1], [1250, 8, 0.6], [2600, 10, 0.25]].forEach(([f, q, a]) => { const bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = "bandpass"; bp.frequency.value = f; bp.Q.value = q; g.gain.value = a * 0.9; src.connect(bp); bp.connect(g); g.connect(master); });
    o.start(t0); vib.start(t0); o.stop(t0 + 1); vib.stop(t0 + 1);
    noise(t0, 0.9, 1800, 1.5, 0.05, 0.05, 0.4); // fôlego
  }
  function drums(t0, n, level) { for (let i = 0; i < n; i++) { const t = t0 + i * 0.36, o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18); g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.3); } }
  // abaixa o murmúrio de fundo enquanto a torcida comemora
  function duck(t0, dur) { if (!amb) return; const g = amb.g.gain; g.cancelScheduledValues(t0); g.setValueAtTime(Math.max(0.0001, g.value), t0); g.exponentialRampToValueAtTime(0.02, t0 + 0.2); g.setValueAtTime(0.02, t0 + dur); g.exponentialRampToValueAtTime(0.08, t0 + dur + 1.5); }
  function boom(t0, level) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(90, t0); o.frequency.exponentialRampToValueAtTime(35, t0 + 0.6); g.gain.setValueAtTime(level, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.8); o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + 0.85); }
  const play = {
    kickoff() { whistle(now(), 0.9, 0.2); },
    second() { whistle(now(), 0.8, 0.2); },
    ht() { const t = now(); whistle(t, 0.6, 0.2); whistle(t + 0.8, 0.9, 0.2); },
    end() { const t = now(); whistle(t, 0.5, 0.2); whistle(t + 0.7, 0.5, 0.2); whistle(t + 1.4, 1.4, 0.22); noise(t + 1.5, 3.5, 700, 0.6, 0.6, 0.4, 2); },
    // GOL: explosão da torcida, bem mais alta, com batucada
    goal(home) { const t = now(); duck(t, 5);
      if (home) { boom(t, 0.9); noise(t, 6.5, 600, 0.45, 1.6, 0.18, 3); noise(t, 6, 1200, 0.6, 0.9, 0.22, 3); noise(t + 0.05, 5, 2600, 0.9, 0.35, 0.3, 2.5); drums(t + 0.5, 14, 0.75); }
      else { boom(t, 0.5); noise(t, 2.2, 650, 0.5, 0.7, 0.15, 1.2); noise(t + 0.5, 3, 480, 0.7, 0.5, 0.25, 1.8, 240); } },
    chance() { noise(now(), 1.4, 1000, 1.3, 0.5, 0.15, 0.9, 380); },
    post() { const t = now(), o = ctx.createOscillator(), g = ctx.createGain(); o.type = "triangle"; o.frequency.value = 920; g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.55); noise(t + 0.05, 1.8, 900, 1.2, 0.6, 0.12, 1, 350); },
    corner() { noise(now(), 1.6, 800, 0.8, 0.25, 0.5, 0.8); },
    // falta: "pi-pi-pi" curtinho e mais baixo
    foul() { const t = now(); [0, 0.13, 0.26].forEach(d => whistle(t + d, 0.09, 0.09)); },
    // amarelo: sem apito, só a torcida reagindo de leve
    yellow() { noise(now(), 1.8, 520, 0.9, 0.22, 0.25, 1); },
    // vermelho: apito forte e torcida em polvorosa
    red() { const t = now(); whistle(t, 0.25, 0.22); whistle(t + 0.3, 1.1, 0.24); boom(t + 0.2, 0.4); const g = noise(t + 0.4, 3.2, 330, 0.6, 0.7, 0.3, 1.3);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 4.5; lg.gain.value = 0.3; l.connect(lg); lg.connect(g.gain); l.start(t + 0.4); l.stop(t + 3.7); noise(t + 0.4, 2.6, 1400, 1, 0.25, 0.2, 1.2); },
    // lesão: falta (pi-pi-pi), grito de dor do jogador e murmúrio da torcida
    inj() { const t = now(); [0, 0.13, 0.26].forEach(d => whistle(t + d, 0.09, 0.1)); scream(t + 0.45); noise(t + 1.2, 2.2, 380, 0.8, 0.22, 0.4, 1); },
    sub() {},
  };
  return {
    get on() { return on; }, get vol() { return vol; },
    setOn(v) { on = v; keep(); if (ctx) master.gain.value = on ? vol : 0; if (!on) this.stopAmb(); },
    setVol(v) { vol = v; keep(); if (ctx && on) master.gain.value = vol; },
    fx(name, arg) { if (!on || !init()) return; try { play[name] && play[name](arg); } catch (e) {} },
    startAmb() { if (!on || !init() || amb) return; const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 0.45; const g = ctx.createGain(); g.gain.value = 0.0001; g.gain.exponentialRampToValueAtTime(0.08, now() + 1.5);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 0.13; lg.gain.value = 0.035; l.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(master); s.start(); l.start(); amb = { s, g, l }; },
    stopAmb() { if (!amb || !ctx) return; const a = amb; amb = null; a.g.gain.cancelScheduledValues(now()); a.g.gain.setValueAtTime(Math.max(0.0001, a.g.gain.value), now()); a.g.gain.exponentialRampToValueAtTime(0.0001, now() + 1.2); a.s.stop(now() + 1.3); a.l.stop(now() + 1.3); },
  };
})();
function sfxBtn() {
  let w = $("msfx"); if (!w) { w = document.createElement("span"); w.id = "msfx"; w.className = "sfxctl"; document.querySelector("#match .ctl").appendChild(w); }
  w.innerHTML = `<button id="msnd" class="${SFX.on ? "" : "ghost"}" title="Sons da partida">${SFX.on ? "Som: ligado" : "Som: desligado"}</button><input id="mvol" type="range" min="0" max="1" step="0.05" value="${SFX.vol}" aria-label="Volume" ${SFX.on ? "" : "disabled"}>`;
  $("msnd").onclick = () => { SFX.setOn(!SFX.on); if (SFX.on && live && !live.m.done) { SFX.startAmb(); SFX.fx("foul"); } sfxBtn(); };
  $("mvol").oninput = e => SFX.setVol(+e.target.value);
}
// presidente assiste: quem mexe no time durante o jogo é o técnico contratado
function coachCtl() { return !(isPresidente(st) && !NT_USER[st.userClub]); }
// antes do jogo: desfalques (lesão/suspensão) ou vagas na escalação viram aviso com a troca sugerida
function absWhy(p) { return p.inj ? `lesionado, ${p.inj} rod.` : p.sus ? "suspenso" : p.ntAway ? "na seleção" : "fora"; }
function lineupCheck(go) {
  const me = st.userClub; if (!st.lineup || !coachCtl()) return go();
  const { changes } = fillLineup(st, me); if (!changes.length) return go();
  const P = id => st.players[id];
  modal(`<h3>⚠️ Desfalques na escalação</h3><p class="mute" style="margin-top:0">Estes jogadores não podem jogar. Sugestão de troca, na mesma posição do campo:</p>
    <div class="abslist">${changes.map(c => { const o = c.out != null && P(c.out), i = P(c.in); return `<div class="absrow"><span class="ao">${o ? `${posTag(o.p)} <b>${esc(o.n)}</b><small>${absWhy(o)}</small>` : "<b>Posição vaga</b>"}</span><span class="aa">→</span><span class="ai">${posTag(i.p)} <b>${esc(i.n)}</b><small>força ${i.f} · ${cond(i)}%</small></span></div>`; }).join("")}</div>
    <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap"><button class="gold" id="absok">✅ Fazer as trocas e jogar</button><button class="ghost" id="absgo">📋 Escolher na escalação</button></div>`);
  $("absok").onclick = () => { applyFill(); closeModal(); go(); };
  $("absgo").onclick = () => { closeModal(); tab = "elenco"; render(); window.scrollTo(0, 0); };
}
// leva as trocas sugeridas para a escalação padrão (quem estava fora vai para o banco)
function applyFill(onlyMark) {
  const me = st.userClub, { on, tac, changes } = fillLineup(st, me);
  if (onlyMark) return;
  const outs = changes.map(c => c.out).filter(x => x != null);
  st.lineup = on; st.tactic = st.tactic || {}; Object.assign(st.tactic, tac); outs.forEach(id => delete st.tactic[id]);
  st.vac = []; st.bench = (st.bench || []).filter(id => !on.includes(id)); save(true);
}
function liveMatch(fx) {
  const h = fx.h, a = fx.a; $("mpause").style.display = coachCtl() ? "" : "none";
  const m = createMatch(st, h, a, koOpts(fx), compOf(fx.key)); m.holdPens = fx.kind === "K" && coachCtl();
  live = { m, fx, shown: 0, speed: SPEEDS[CFG.speed] || SPEEDS.normal, timer: null, paused: false, htDone: false, fouls: 0 };
  SFX.startAmb(); SFX.fx("kickoff"); sfxBtn(); speedBtns(); ["mslow2"].forEach(id => $(id) && ($(id).style.display = ""));
  $("mlabel").textContent = fxLabel(st, fx) + (fx.kind === "K" && fx.leg === 1 ? ` · ida ${fx.agg[1]}×${fx.agg[0]}` : "");
  $("mh").innerHTML = badge(club(h), 54) + esc(club(h).name); $("ma").innerHTML = badge(club(a), 54) + esc(club(a).name);
  // tocar no escudo para o jogo e abre substituições/táticas (o que mudar vale só para esta partida)
  ["mh", "ma"].forEach(id => { const el = $(id); el.style.cursor = coachCtl() ? "pointer" : ""; el.title = coachCtl() ? "Toque no escudo para parar o jogo e mexer no time" : ""; el.onclick = () => { if (live && !live.replay && live.m && !live.m.done && coachCtl() && $("mtac").style.display === "none") openTactics("Jogo parado. O que você mudar agora vale só para esta partida; no próximo jogo volta a sua escalação padrão."); }; });
  $("msc").textContent = "0 × 0"; $("mclock").textContent = "0'"; $("feed").innerHTML = ""; $("mprog").style.width = "0";
  $("mdone").style.display = "none"; $("mtac").style.display = "none"; ["mslow", "mfast", "mpause", "mskip"].forEach(id => $(id).style.display = ""); if (!coachCtl()) $("mpause").style.display = "none";
  { let v = $("mvenue"); if (!v) { $("mlabel").insertAdjacentHTML("afterend", '<div id="mvenue"></div>'); v = $("mvenue"); } v.innerHTML = live && live.ntf ? "" : venueInfo(fx); }
  addFeed(0, `Bola rolando: ${club(h).name} × ${club(a).name}.`);
  $("match").style.display = "block"; tick();
}
// narração em dois lados: lances do mandante à esquerda, do visitante à direita (com o escudo)
// ícones dos lances: bola (gol), trave com a bola, luvas (defesa), cartões, cruz (lesão)...
const POST_SVG = `<svg class="fei svgi" viewBox="0 0 34 26" aria-hidden="true"><path d="M3 25V3h28v22" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M6 6h22v19M6 11h22M6 16h22M6 21h22M11 6v19M16 6v19M21 6v19M26 6v19" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width=".8"/><circle cx="9.5" cy="10" r="5" fill="#fff" stroke="#111" stroke-width="1"/><path d="M9.5 6.8l2.1 1.5-.8 2.5H8.2l-.8-2.5z" fill="#111"/><path d="M15.5 6.5l4-2M16 10h4.5M15.5 13.5l4 2" stroke="#ffd21f" stroke-width="1.8" stroke-linecap="round"/><path d="M4.6 6.5l-1.2-2M4.6 13.5l-1.4 1.6" stroke="#ffd21f" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const FEI = {
  goal: `<span class="fei emo">⚽</span>`, save: `<span class="fei emo">🧤</span>`, off: `<span class="fei emo">💨</span>`, head: `<span class="fei emo">💨</span>`, post: POST_SVG,
  corner: `<span class="fei emo">🚩</span>`, knock: `<span class="fei emo">🤕</span>`, yellow: `<span class="fei cardi y"></span>`, red: `<span class="fei cardi r"></span>`,
  red2: `<span class="fei cards2"><i class="cardi y"></i><i class="cardi r"></i></span>`, inj: `<i class="fei evinj"></i>`, sub: `<span class="fei emo">🔄</span>`,
  penmiss: `<span class="fei emo">❌</span>`, fksave: `<span class="fei emo">🧤</span>`, fkoff: `<span class="fei emo">💨</span>`, fkwall: `<span class="fei emo">🧱</span>`, et: `<span class="fei emo">⏱️</span>`,
  start: `<span class="fei emo">▶️</span>`, ht: `<span class="fei emo">⏸️</span>`, end: `<span class="fei emo">🏁</span>`,
};
const FEED_LBL = { goalfk: "GOL DE FALTA!", fksave: "Falta", fkoff: "Falta", fkwall: "Falta", goalpen: "GOL DE PÊNALTI!", goalog: "GOL CONTRA!", penmiss: "Pênalti perdido", goal: "GOL!", save: "Defesa", off: "Para fora", head: "Cabeçada", post: "Na trave!", corner: "Escanteio", yellow: "Amarelo", red: "Expulsão", red2: "2º amarelo", inj: "Lesão", knock: "Pancada", sub: "Substituição" };
function evKey(e) { return e.t === "chance" ? e.sub : e.t === "red" && e.second ? "red2" : e.t; }
function lblKey(e) { return e.t === "goal" ? (e.pen ? "goalpen" : e.og ? "goalog" : e.fk ? "goalfk" : "goal") : evKey(e); }
function addFeed(min, text, cls, cid, key) {
  const li = document.createElement("li"), m = live && live.m, side = cid && m ? (cid === m.h ? "fh" : "fa") : "fc";
  if (!key && side === "fc") key = /Fim de jogo/.test(text) ? "end" : /Fim do primeiro/.test(text) ? "ht" : /Bola rolando|Começa o segundo/.test(text) ? "start" : "";
  li.className = [cls, side, key ? "k-" + key : ""].filter(Boolean).join(" ");
  const lk = arguments[5] || key, ic = key && FEI[key] ? FEI[key] : "", lbl = lk && FEED_LBL[lk] ? `<em class="flbl">${FEED_LBL[lk]}</em>` : "";
  if (typeof min === "number" && m) min = dispMin(m, min);
  const body = `<span class="ftx">${cid ? badge(club(cid), 20) : ""}${ic}<span>${lbl}${esc(text)}</span></span>`;
  li.innerHTML = side === "fc" ? `<b>${min}'</b><span class="ftx c">${ic}<span>${esc(text)}</span></span>` : side === "fh" ? `${body}<b>${min}'</b><span></span>` : `<span></span><b>${min}'</b>${body}`;
  $("feed").prepend(li);
}
function flushEvents() {
  const m = live.m;
  while (live.shown < m.ev.length) {
    const e = m.ev[live.shown++], p = st.players[e.p]?.n || "?", c = e.c && club(e.c) ? club(e.c).name : "";
    if (e.t === "red" && !live.skip) live.red = { p, c, mine: e.c === st.userClub };
    if (!live.skip) { if (e.t === "goal") SFX.fx("goal", e.c === m.h); else if (e.t === "chance") SFX.fx(e.sub === "post" ? "post" : e.sub === "off" && Math.random() < 0.5 ? "corner" : "chance"); else if (e.t === "yellow" || e.t === "red" || e.t === "inj" || e.t === "corner") SFX.fx(e.t); else if (e.t === "knock") SFX.fx("foul"); }
    const f = e.t === "chance" ? pick(TXT.chance[e.sub] || TXT.chance.off) : TXT[e.t] || (() => "");
    if (e.t === "et" && !live.skip) SFX.fx("ht");
    addFeed(e.m, f(p, c, e), e.t === "goal" ? "goal" : e.t === "red" ? "red" : e.c === st.userClub && e.t === "inj" ? "red" : "", e.t === "et" ? null : e.c, e.t === "et" ? "et" : evKey(e), lblKey(e));
  }
  $("msc").textContent = `${m.hg} × ${m.ag}`; $("mclock").textContent = dispMin(m, m.min) + "'" + (m.etStart ? " (prorrogação)" : ""); $("mprog").style.width = Math.min(100, m.min / 90 * 100) + "%";
}
function tick() {
  if (live.replay) return rtick();
  clearTimeout(live.timer); if (live.paused) return;
  const m = live.m; stepMinute(st, m, true); flushEvents();
  const fouls = m.stats[m.h].falta + m.stats[m.a].falta; if (fouls > live.fouls && Math.random() < 0.22 && !m.ev.some(e => e.m === m.min && (e.t === "yellow" || e.t === "red"))) SFX.fx("foul"); live.fouls = fouls;
  if (m.needSub) { const p = st.players[m.needSub]; if (CFG.pauseInj && coachCtl()) { openTactics(`${p.n} se machucou. Escolha quem entra.`); return; } autoSub(st, m, st.userClub, m.needSub); m.needSub = null; flushEvents(); addFeed(m.min, `${p.n} se machucou e foi substituído automaticamente.`); }
  if (live.red && !m.done && !CFG.pauseRed) live.red = null;
  if (live.red && !m.done && !coachCtl()) live.red = null;
  if (live.red && !m.done) { const r = live.red; live.red = null; openTactics(r.mine ? `Cartão vermelho para ${r.p}! Seu time está com um a menos: reorganize, troque ou mude a postura.` : `Cartão vermelho para ${r.p} (${r.c})! O adversário está com um a menos: aproveite para ajustar o time.`); return; }
  if (m.awaitPens) return pensScreen();
  if (m.done) return finishLive();
  if (m.min === 45 && !live.htDone && !CFG.pauseHT) { live.htDone = true; live.htGo = true; SFX.fx("ht"); addFeed(45, "Fim do primeiro tempo. Começa o segundo tempo!"); setTimeout(() => SFX.fx("second"), 1800); }
  if (m.min === 45 && !live.htDone) { live.htDone = true; SFX.fx("ht"); addFeed(45, "Fim do primeiro tempo."); $("mclock").textContent = "Intervalo"; if (coachCtl()) { openTactics("Faça substituições, mude a posição dos jogadores, a postura ou a marcação."); return; } }
  live.timer = setTimeout(tick, live.speed);
}
// disputa de pênaltis: o técnico arrasta para ordenar os batedores e toca em "Começar pênaltis"
function pensScreen() {
  const m = live.m, me = st.userClub, s = m.S[me], P = id => st.players[id];
  clearTimeout(live.timer); live.paused = true; ["mslow", "mslow2", "mfast", "mpause", "mskip"].forEach(id => $(id) && ($(id).style.display = "none"));
  $("mclock").textContent = "Pênaltis"; addFeed(m.min, "Empate! A decisão vai para os pênaltis.", "goal");
  let ord = penOrder(st, m, me);
  const rowH = p => `${posTag(p.p)}<b>${esc(p.n)}</b><small>força ${p.f}${(p.tr || []).includes("Pênalti") ? " · ⭐ pênalti" : ""}</small>`;
  const draw = () => {
    modal(`<h3>⚽ Disputa de pênaltis</h3><p class="mute" style="margin-top:0">Arraste para cima quem bate primeiro. Os 5 primeiros cobram; se empatar, segue a ordem.</p>
      <ol class="psolist" id="psolist">${ord.map((id, i) => `<li data-id="${id}" class="${i < 5 ? "top5" : ""}"><span class="pn">${i + 1}º</span><span class="pinfo">${rowH(P(id))}</span><span class="pmv"><button class="ghost sm" data-up="${i}" ${i ? "" : "disabled"}>▲</button><button class="ghost sm" data-dn="${i}" ${i < ord.length - 1 ? "" : "disabled"}>▼</button></span><span class="grip" title="Arrastar">⠿</span></li>`).join("")}</ol>
      <div class="row" style="margin-top:12px;justify-content:center"><button class="gold" id="psogo">⚽ Começar pênaltis</button></div>`);
    $("modalbody").querySelectorAll("[data-up]").forEach(b => b.onclick = () => { const i = +b.dataset.up; [ord[i - 1], ord[i]] = [ord[i], ord[i - 1]]; draw(); });
    $("modalbody").querySelectorAll("[data-dn]").forEach(b => b.onclick = () => { const i = +b.dataset.dn; [ord[i + 1], ord[i]] = [ord[i], ord[i + 1]]; draw(); });
    psoDrag($("psolist"), o => { ord = o; draw(); });
    $("psogo").onclick = () => { closeModal(); s.pso = ord.slice(); m.awaitPens = false; m.psoGo = true; finishMatch(st, m); playShootout(); };
  };
  draw();
}
// arrastar com dedo ou mouse (segurando a alça ⠿ ou a linha)
function psoDrag(list, done) {
  let drag = null;
  list.querySelectorAll("li").forEach(li => {
    li.onpointerdown = e => { if (e.target.closest("button")) return; e.preventDefault(); drag = { li, y0: e.clientY }; li.classList.add("dragging"); li.setPointerCapture(e.pointerId); };
    li.onpointermove = e => { if (!drag || drag.li !== li) return; li.style.transform = `translateY(${e.clientY - drag.y0}px)`; };
    li.onpointerup = li.onpointercancel = e => {
      if (!drag || drag.li !== li) return; const dy = e.clientY - drag.y0; drag = null; li.classList.remove("dragging"); li.style.transform = "";
      const items = [...list.children], from = items.indexOf(li), hgt = li.getBoundingClientRect().height || 44;
      const to = Math.max(0, Math.min(items.length - 1, from + Math.round(dy / hgt)));
      if (to === from) return; const ids = items.map(x => +x.dataset.id); const [x] = ids.splice(from, 1); ids.splice(to, 0, x); done(ids);
    };
  });
}
function psoHTML(m) {
  if (!m.pso || !m.pso.length) return "";
  const side = c => m.pso.filter(k => k.c === c).map(k => `<li class="${k.ok ? "ok" : "no"}">${k.ok ? "⚽" : "❌"} ${esc(st.players[k.p]?.n || "?")}</li>`).join("");
  return `<div class="psobox"><div class="h">Pênaltis ${m.pen[0]} × ${m.pen[1]}</div><div class="psocols"><ol>${side(m.h)}</ol><ol>${side(m.a)}</ol></div></div>`;
}
function playShootout() {
  const m = live.m, list = m.pso || []; let i = 0;
  const step = () => {
    if (i >= list.length) { live.paused = false; return finishLive(); }
    const k = list[i++], p = st.players[k.p], c = club(k.c);
    addFeed(m.min, `${k.ok ? "⚽" : "❌"} ${esc(p.n)} (${esc(c.name)}) ${k.ok ? "converte!" : "perde a cobrança!"}  ${k.s[0]} × ${k.s[1]}`, k.ok ? "goal" : "red", k.c);
    $("mclock").textContent = `Pênaltis ${k.s[0]}-${k.s[1]}`; if (!live.skip) SFX.fx(k.ok ? "goal" : "foul");
    live.timer = setTimeout(step, live.skip ? 0 : 1300);
  };
  step();
}
function finishLive() {
  const m = live.m, fx = live.fx;
  let txt = "Fim de jogo!";
  if (fx.kind === "K" && fx.decisive) txt = m.pen ? `Fim de jogo! Empate${fx.legs === 2 ? " no agregado" : ""}. Nos pênaltis: ${m.pen[0]} × ${m.pen[1]} — ${club(m.winner).name} avança.` : `Fim de jogo! ${club(m.winner).name} ${fx.key === "SUP" || (fx.phase === "Final") ? "é campeão!" : "avança."}${fx.legs === 2 ? ` (agregado ${m.hg + fx.agg[0]} × ${m.ag + fx.agg[1]})` : ""}`;
  addFeed(90, txt, m.pen || (fx.kind === "K" && fx.decisive) ? "goal" : "");
  if (!live.skip) SFX.fx("end"); SFX.stopAmb();
  ["mslow", "mslow2", "mfast", "mpause", "mskip"].forEach(id => $(id) && ($(id).style.display = "none")); $("mtac").innerHTML = psoHTML(m) + statsHTML(m) + duelHTML(m); $("mtac").style.display = "block"; $("mdone").style.display = "";
  $("mclock").textContent = m.pen ? `Pênaltis ${m.pen[0]}-${m.pen[1]}` : "Encerrado";
}
const EV_ICON = { goal: FEI.goal, red: FEI.red, red2: FEI.red2, yellow: FEI.yellow, inj: FEI.inj, sub: FEI.sub, post: FEI.post };
function duelHTML(m) {
  if (!m.S || !m.th) return ""; const R = matchReport(m), H = club(m.h), A = club(m.a);
  const bar = (lbl, a, b) => { const t = a + b || 1, pa = Math.round(a / t * 100); return `<div class="duel"><span>${a.toFixed(0)}</span><div><small>${lbl}</small><i><b style="width:${pa}%"></b></i></div><span>${b.toFixed(0)}</span></div>`; };
  const vt = R.vs[0] > R.vs[1] + 0.02 ? `${esc(H.short)} levou vantagem no confronto de estilos` : R.vs[1] > R.vs[0] + 0.02 ? `${esc(A.short)} levou vantagem no confronto de estilos` : "Estilos equilibrados";
  return `<div class="duels"><div class="dh"><b>Duelos por setor</b><small>${esc(STYLES[R.sty[0]] || "")} × ${esc(STYLES[R.sty[1]] || "")} · ${vt}</small></div>
    ${bar(`Ataque ${esc(H.short)} × defesa ${esc(A.short)}`, R.duel.hAtt[0], R.duel.hAtt[1])}${bar("Meio-campo", R.duel.mid[0], R.duel.mid[1])}${bar(`Defesa ${esc(H.short)} × ataque ${esc(A.short)}`, R.duel.aAtt[1], R.duel.aAtt[0])}</div>`;
}
function statsHTML(m) {
  const H = m.stats[m.h], A = m.stats[m.a], tot = H.posse + A.posse || 1, ch = club(m.h), ca = club(m.a);
  const rows = [["Posse de bola", Math.round(H.posse / tot * 100), Math.round(A.posse / tot * 100), "%"], ["Finalizações", H.fin, A.fin], ["Chutes no gol", H.alvo, A.alvo], ["Escanteios", H.esc, A.esc], ["Faltas", H.falta, A.falta], ["Cartões amarelos", H.amar, A.amar], ["Cartões vermelhos", H.verm, A.verm]];
  const evs = m.ev.filter(e => ["goal", "red", "yellow", "inj", "sub"].includes(e.t) || (e.t === "chance" && e.sub === "post"));
  const txt = e => { const p = esc(st.players[e.p]?.n || "?"); return e.t === "goal" ? `<b>GOL!</b> ${p}${e.pen ? " (pên.)" : e.og ? " (contra)" : e.fk ? " (falta)" : ""}` : e.t === "sub" ? `entra ${p}<small>sai ${esc(st.players[e.p2]?.n || "?")}</small>` : e.t === "chance" ? `na trave: ${p}` : e.t === "inj" ? `lesão: ${p}` : p; };
  const line = e => { const k = e.t === "chance" ? "post" : e.t === "red" && e.second ? "red2" : e.t, cell = `<span class="evc ${e.t === "goal" ? "g" : ""}">${EV_ICON[k]}<span>${txt(e)}</span></span>`;
    return `<li>${e.c === m.h ? cell : "<span></span>"}<b>${dispMin(m, e.m)}'</b>${e.c === m.a ? cell : "<span></span>"}</li>`; };
  return `<div class="mstats2">
    <div class="mstats"><div class="mshead"><span>${badge(ch, 20)} ${esc(ch.short)}</span><span>Estatísticas</span><span>${esc(ca.short)} ${badge(ca, 20)}</span></div>
    ${rows.map(([l, x, y, u]) => { const s = (x + y) || 1; return `<div class="msrow"><b>${x}${u || ""}</b><div><small>${l}</small><div class="msbar"><i style="width:${x / s * 100}%"></i><i style="width:${y / s * 100}%"></i></div></div><b>${y}${u || ""}</b></div>`; }).join("")}</div>
    <div class="mevs"><div class="mshead"><span>${badge(ch, 20)} ${esc(ch.short)}</span><span>Lances</span><span>${esc(ca.short)} ${badge(ca, 20)}</span></div>
    <ul class="evlist">${evs.map(line).join("") || '<li class="none">Nenhum lance decisivo até agora.</li>'}</ul></div>${ratingsHTML(m)}</div>`;
}
// notas da partida (aparecem no fim do jogo)
function rcls(r) { return r >= 7.5 ? "rgood" : r >= 6 ? "rmid" : "rbad"; }
function ratingsHTML(m) {
  if (!m.ratings || !m.done) return "";
  const side = cid => Object.entries(m.ratings).filter(([id]) => st.players[id] && (m.S && m.S[cid] ? (m.played || []).includes(+id) && st.players[id].club === cid : st.players[id].club === cid)).sort((a, b) => b[1] - a[1])
    .map(([id, r]) => `<li><span>${esc(st.players[id].n)}${+id === m.mvp ? " ⭐" : ""}</span><b class="${rcls(r)}">${r.toFixed(1)}</b></li>`).join("");
  const mv = m.mvp && st.players[m.mvp];
  return `<div class="mrates"><div class="mshead"><span>${badge(club(m.h), 20)} ${esc(club(m.h).short)}</span><span>Notas${mv ? ` · ⭐ melhor em campo: ${esc(mv.n)} (${m.ratings[m.mvp].toFixed(1)})` : ""}</span><span>${esc(club(m.a).short)} ${badge(club(m.a), 20)}</span></div>
    <div class="rcols"><ul>${side(m.h)}</ul><ul>${side(m.a)}</ul></div></div>`;
}
// veterano pede para se aposentar
function showRetire() {
  const pid = st.retireReq[0], p = st.players[pid]; if (!p || p.club !== st.userClub) { st.retireReq.shift(); return; }
  const left = remainingWages(st, p);
  modal(`<div class="row" style="gap:12px">${shirtSVG(club(st.userClub), p, 44)}<div><h2 style="font-size:24px">${esc(p.n)} quer se aposentar</h2><span class="mute">${p.a} anos · força ${p.f} · contrato até ${p.ct} · salário ${money(p.sal)}/mês</span></div></div>
    <p>${esc(p.n)} procurou você para anunciar que quer pendurar as chuteiras. Se aceitar, o contrato se encerra sem custo e o clube deixa de pagar <b>${money(left)}</b> em salários até o fim do contrato.</p>
    <p class="mute">Se pedir para ele ficar, há chance de ele aceitar adiar (mas fica um pouco chateado). Se não aceitar, ele se aposenta do mesmo jeito.</p>
    <div class="row"><button class="gold" id="ryes">Aceitar a aposentadoria</button><button class="ghost" id="rno">Pedir para ele ficar</button></div>`);
  const go = acc => { const r = answerRetire(st, pid, acc); closeModal(); if (r.msg) toast(r.msg); save(true); render(); };
  $("ryes").onclick = () => go(true); $("rno").onclick = () => go(false);
}
// depois de uma expulsão: o técnico decide a punição
function showDiscipline() {
  const d = (st.discipline || [])[0]; if (!d) return; const p = st.players[d.pid]; if (!p || p.club !== st.userClub) { st.discipline.shift(); return showDiscipline(); }
  const f = k => money(Math.round(p.sal * k));
  modal(`<div class="row" style="gap:12px">${shirtSVG(club(st.userClub), p, 44)}<div><h2 style="font-size:24px">${esc(p.n)} foi expulso</h2><span class="mute">${esc(d.why)} · contra o ${esc(d.opp)} · salário ${money(p.sal)}/mês</span></div></div>
    <p>O que você faz com o jogador? A multa vai para o caixa do clube, mas o jogador fica chateado (cai a moral dele). Advertir agrada o elenco; punir pesado agrada a diretoria.</p>
    <div class="disc">
      <button class="ghost" data-pun="adv"><b>Advertir</b><small>só uma conversa</small></button>
      <button class="ghost" data-pun="m10"><b>Multar 10%</b><small>${f(0.1)}</small></button>
      <button class="ghost" data-pun="m20"><b>Multar 20%</b><small>${f(0.2)}</small></button>
      <button class="ghost" data-pun="m40"><b>Multar 40%</b><small>${f(0.4)}</small></button>
      <button class="ghost" data-pun="afast"><b>Afastar</b><small>fora da próxima rodada</small></button>
    </div>`);
  $("modalbody").querySelectorAll("[data-pun]").forEach(b => b.onclick = () => { const r = punishPlayer(st, d.pid, b.dataset.pun); closeModal(); if (r.ok) toast(r.msg); save(true); render(); });
}
function openTactics(msg) {
  const again = $("match").classList.contains("mfull") && $("mtac").style.display === "block", keepY = again ? $("match").scrollTop : 0, keepW = again ? window.scrollY : 0;
  live.paused = true; clearTimeout(live.timer);
  const m = live.m, s = m.S[st.userClub], P = id => st.players[id], c = club(st.userClub);
  if (live.out == null || !s.on.includes(live.out)) live.out = m.needSub && s.on.includes(m.needSub) ? m.needSub : null;
  const roles = rolesFromPos(s.pos, s.on), out = live.out;
  const ht = m.min === 45 && !live.htGo;
  const score = `${esc(club(m.h).short)} ${m.hg} × ${m.ag} ${esc(club(m.a).short)}`;
  $("mtac").innerHTML = `<div class="tacgrid">
    <div class="ttop"><div class="htbanner">${ht ? "INTERVALO · " : `${m.min}' · `}${score}</div></div>
    <div class="tgobar"><button class="gold tgo" data-go="1">${ht ? "Começar o 2º tempo" : "Voltar ao jogo"}</button>${out ? '<button class="ghost tcx" data-cx="1" style="color:#fff">Cancelar</button>' : ""}</div>
    <div class="tctl">
      ${(() => { const cur = { capSet: s.cap, penSet: (penTaker(st, m, st.userClub) || {}).id, fkSet: (fkTaker(st, m, st.userClub) || {}).id }, o = k => s.on.map(id => `<option value="${id}" ${cur[k] === id ? "selected" : ""}>${esc(st.players[id].n)}</option>`).join("");
        return `<label>© Capitão <select data-mrole="capSet">${o("capSet")}</select></label><label>⚽ Pênaltis <select data-mrole="penSet">${o("penSet")}</select></label><label>🎯 Faltas <select data-mrole="fkSet">${o("fkSet")}</select></label>`; })()}
      <span class="subsleft">Substituições: <b>${s.subs}</b></span></div>
    <div class="tcol tmid"><div class="tbar dk">
      <label class="tsel"><small>Formação</small><b>${formationName(roles)}</b><select id="tform"><option value="">Escolher…</option>${Object.keys(FORMATIONS).map(k => `<option>${k}</option>`).join("")}</select></label>
      <label class="tsel"><small>Estilo</small><b>${esc(STYLES[s.sty || "eq"])}</b><select id="tsty">${Object.entries(STYLES).map(([k, v]) => `<option value="${k}" ${k === s.sty ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="tsel"><small>Postura</small><b>${esc(POSTURES[s.post || "eq"])}</b><select id="tpost">${Object.entries(POSTURES).map(([k, v]) => `<option value="${k}" ${k === s.post ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="tsel"><small>Marcação</small><b>${esc(MARKINGS[s.mark || "mod"])}</b><select id="tmark">${Object.entries(MARKINGS).map(([k, v]) => `<option value="${k}" ${k === s.mark ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="tsel"><small>Jogadas</small><b>${esc(SIDES[s.side || "todos"])}</b><select id="tside">${Object.entries(SIDES).map(([k, v]) => `<option value="${k}" ${k === (s.side || "todos") ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>${tacticPitch(s.on, s.pos, c, out, "dark")}
      <p class="hint">${out ? `${playerInfoLine(P(out))}Sai <b>${esc(P(out).n)}</b>: toque em quem entra, no banco.` : esc(msg) + " Clique em quem sai; arraste para mudar posições."}</p></div>
    <div class="tcol tbench">${(() => { const outs = m.ev.filter(e => e.c === st.userClub && e.t === "red").map(e => P(e.p)).filter(Boolean); return outs.length ? `<div class="subh">Expulso${outs.length > 1 ? "s" : ""}</div><div class="sentoff">${outs.map(p => `<span>${shirtSVG(c, p, 34)}<b>${esc(p.n)}</b></span>`).join("")}</div>` : ""; })()}<div class="subh">Banco de reservas (${s.bench.length})</div><div class="benchlist">${s.bench.map(id => { const p = P(id);
        return `<button class="bp" data-in="${id}" ${!out || s.subs <= 0 ? "disabled" : ""}>${shirtSVG(c, p, 36)}${posTag(p.p)}<span><b>${esc(p.n)}</b><small>força ${p.f} · <span class="${condCls(p)}">${cond(p)}%</span> · ${p.a} anos · pé ${footShort(p)}${p.tr && p.tr.length ? " · " + esc(p.tr.join(", ")) : ""}</small></span></button>`; }).join("") || '<p class="hint">Banco vazio.</p>'}</div>
      <div class="row tbtns"><button class="gold" id="tgo">${ht ? "Começar o 2º tempo" : "Voltar ao jogo"}</button>${out ? '<button class="ghost" id="tcancel" style="color:#fff">Cancelar</button>' : ""}</div></div>
    <div class="tcol tstats">${statsHTML(m)}</div>
  </div>`;
  $("match").classList.add("mfull");
  $("mtac").style.display = "block"; $("match").scrollTop = keepY; if (again) window.scrollTo(0, keepW);
  $("tform").onchange = e => { if (!e.target.value) return; s.form = e.target.value; s.pos = defaultPositions(st, s.on, s.form); recalc(st, m); openTactics("Formação aplicada."); };
  $("tpost").onchange = e => { s.post = e.target.value; recalc(st, m); openTactics(`Postura: ${POSTURES[s.post]}.`); };
  $("tside").onchange = e => { s.side = e.target.value; recalc(st, m); openTactics(`Jogadas: ${SIDES[s.side]}.`); };
  $("tsty").onchange = e => { s.sty = e.target.value; recalc(st, m); openTactics(`Estilo: ${STYLES[s.sty]}. ${STYLE_INFO[s.sty]}`); };
  $("tmark").onchange = e => { s.mark = e.target.value; recalc(st, m); openTactics(`Marcação: ${MARKINGS[s.mark]}.`); };
  $("mtac").querySelectorAll("[data-mrole]").forEach(x => x.onchange = () => { s[x.dataset.mrole] = x.value ? +x.value : null; recalc(st, m); });
  bindPitch($("mtac"), (id, x, y) => { s.pos[id] = { x, y }; recalc(st, m); openTactics("Posição alterada."); }, id => { live.out = live.out === id ? null : id; openTactics(live.out ? "Escolha quem entra." : "Seleção cancelada."); },
    (a, b) => { const t = s.pos[a]; s.pos[a] = s.pos[b]; s.pos[b] = t; recalc(st, m); openTactics(`${P(a).n} e ${P(b).n} trocaram de posição.`); });
  $("mtac").querySelectorAll("[data-in]").forEach(b => b.onclick = () => {
    const inn = +b.dataset.in, o = live.out;
    if (doSub(st, m, st.userClub, o, inn)) { if (m.needSub === o) m.needSub = null; live.out = null; flushEvents(); openTactics(`Entrou ${P(inn).n}, saiu ${P(o).n}.`); }
  });
  $("tcancel") && ($("tcancel").onclick = () => { live.out = null; openTactics("Seleção cancelada."); });
  $("mtac").querySelectorAll("[data-cx]").forEach(b => b.onclick = () => $("tcancel").click());
  $("mtac").querySelectorAll("[data-go]").forEach(b => b.onclick = () => $("tgo").click());
  $("tgo").onclick = () => { if (ht) { live.htGo = true; addFeed(45, "Começa o segundo tempo!"); SFX.fx("second"); } if (m.needSub) { autoSub(st, m, st.userClub, m.needSub); m.needSub = null; flushEvents(); } live.out = null; $("mtac").style.display = "none"; $("match").classList.remove("mfull"); live.paused = false; tick(); };
}
$("mslow").onclick = () => { live.speed = SPEEDS.normal; speedBtns(); if (!live.paused) tick(); };
$("mfast").onclick = () => { live.speed = SPEEDS.rapido; speedBtns(); if (!live.paused) tick(); };
function speedBtns() {
  let b = $("mslow2"); if (!b) { b = document.createElement("button"); b.id = "mslow2"; b.textContent = "Lento"; $("mslow").before(b); b.onclick = () => { live.speed = SPEEDS.lento; speedBtns(); if (!live.paused) tick(); }; }
  const sp = live ? live.speed : SPEEDS[CFG.speed]; [["mslow2", SPEEDS.lento], ["mslow", SPEEDS.normal], ["mfast", SPEEDS.rapido]].forEach(([id, v]) => $(id).classList.toggle("gold", sp === v));
}
$("mpause").onclick = () => live.replay ? rpause() : openTactics("Jogo parado. Clique em quem sai e depois em quem entra. As mudanças valem só para esta partida.");
$("mskip").onclick = () => {
  if (live.replay) return rskip();
  const m = live.m; clearTimeout(live.timer); $("mtac").style.display = "none"; $("match").classList.remove("mfull"); live.paused = false;
  live.skip = true;
  while (!m.done && !m.awaitPens) { stepMinute(st, m, true); if (m.needSub) { autoSub(st, m, st.userClub, m.needSub); m.needSub = null; } }
  flushEvents(); if (m.awaitPens) return pensScreen(); finishLive();
};
$("mdone").onclick = () => {
  if (live && live.replay) { SFX.stopAmb(); $("match").style.display = "none"; const r = live.resolve; live = null; return r && r(); }
  SFX.stopAmb(); $("match").style.display = "none"; $("match").classList.remove("mfull"); const m = live.m, fx = live.fx, ntf = live.ntf; live = null;
  if (ntf) return ntLiveDone(ntf, m);
  playFixture(st, fx, m); afterUserGame();
};

// ---------- Demissão / propostas de emprego ----------
function showJobs(fired, offers) {
  const ids = (fired ? st.pendingJobs : offers) || [];
  if (fired && !ids.length) st.pendingJobs = ids.concat(DIVS.flatMap(d => st.divisions[d]).filter(x => x !== st.userClub).slice(-3));
  const list = fired ? st.pendingJobs : ids;
  modal(`<h2 style="font-size:32px;margin-bottom:8px">${fired ? (st.resigned ? "Você pediu demissão" : "Você foi demitido") : "Propostas de emprego"}</h2>
    <p>${fired ? (st.resigned ? `Você deixou o ${esc(club(st.userClub).name)}. Estes clubes querem você:` : `A diretoria do ${esc(club(st.userClub).name)} perdeu a confiança no seu trabalho. Escolha seu próximo clube:`) : "Seu trabalho chamou atenção. Estes clubes querem você:"}</p>
    ${list.map(id => `<button class="ghost jobbtn" data-j="${id}" style="display:flex;gap:10px;align-items:center;width:100%;margin-bottom:8px;text-align:left">${badge(club(id), 30)}<span>${esc(club(id).name)} · ${divFull(club(id).div)}</span></button>`).join("")}
    ${fired ? "" : '<button class="gold" id="stay">Ficar no meu clube</button>'}`);
  $("modalbody").querySelectorAll(".jobbtn").forEach(b => b.onclick = () => { takeJob(st, b.dataset.j); closeModal(); ui.tDiv = ui.rDiv = ui.aDiv = ui.mDiv = club(st.userClub).div; save(true); render(); });
  $("stay") && ($("stay").onclick = () => { closeModal(); render(); });
}

// ---------- Fim de temporada ----------
function doEndSeason() {
  const c = club(st.userClub), oldDiv = c.div, s = endSeason(st);
  showSeasonEnd(s, oldDiv);
}
function showSeasonEnd(s, oldDiv) {
  const c = club(st.userClub);
  const names = ids => ids.map(id => esc(club(id).name)).join(", ");
  let me = `${c.name} terminou em ${s.userPos}º na ${divFull(oldDiv)}.`;
  if (c.div !== oldDiv) me += divRank(c.div) < divRank(oldDiv) ? ` ACESSO para a ${divFull(c.div)}!` : ` Rebaixado para a ${divFull(c.div)}.`;
  const wl = Object.entries(s.world || {}).filter(([k]) => LG[k].t === 1).map(([k, id]) => `${COUNTRY[LG[k].c]}: ${esc(club(id).name)}`);
  st.news.unshift(me);
  modal(`<h2 style="font-size:34px;margin-bottom:8px">Temporada ${s.season} encerrada</h2>
    <p style="font-weight:700">${esc(me)}</p>
    ${c.cc !== "BRA" ? `<p><b>Campeões em ${esc(COUNTRY[c.cc])}:</b> ${leaguesOf(c.cc).filter(k => s.world && s.world[k]).map(k => `${esc(DIV_NAME[k])} — ${esc(club(s.world[k]).name)}`).join(" · ")}</p>` : ""}
    <p><b>Campeões${c.cc !== "BRA" ? " no Brasil" : ""}:</b> Série A — ${esc(club(s.champions.A).name)} · Série B — ${esc(club(s.champions.B).name)} · Série C — ${esc(club(s.champions.C).name)} · Série D — ${esc(club(s.champions.D).name)}${s.cup ? ` · Copa do Brasil — ${esc(club(s.cup).name)}` : ""}${s.sup ? ` · Supercopa — ${esc(club(s.sup).name)}` : ""}</p>
    <p><b>Caem da A:</b> ${names(s.down.A)}<br><b>Sobem da B:</b> ${names(s.up.B)}<br><b>Caem da B:</b> ${names(s.down.B)}<br><b>Sobem da C:</b> ${names(s.up.C)}<br><b>Caem da C:</b> ${names(s.down.C)}<br><b>Sobem da D:</b> ${names(s.up.D)}</p>
    ${s.election ? `<p><b>🗳️ Eleição no conselho:</b> ${s.election.ok ? `reeleito com ${s.election.conf}% de aprovação. Novo mandato até ${s.election.until}.` : `derrota, com ${s.election.conf}% de aprovação.`}</p>` : ""}
    ${(() => { const R = Object.entries(s.reg || {}).filter(([k, id]) => club(id) && (k === "CWC" || k === "RG_NE" || k === "RG_VD" || id === st.userClub || (k.startsWith("E_") && club(id).uf === c.uf) || (k.startsWith("NC_") && k.slice(3) === c.cc))); return R.length ? `<p><b>Estaduais e copas:</b> ${R.map(([k, id]) => `${esc(COMP_NAME[k] || k)} — ${esc(club(id).name)}${id === st.userClub ? " 🏆" : ""}`).join(" · ")}</p>` : ""; })()}
    ${Object.keys(s.cont || {}).length ? `<p><b>Continentais:</b> ${CONT_LIST.filter(([k]) => s.cont[k]).map(([k, l]) => `${esc(l)} — ${esc(club(s.cont[k]).name)}`).join(" · ")}</p>` : ""}
    ${wl.length ? `<details><summary><b>Campeões pelo mundo</b></summary><p>${wl.join(" · ")}</p></details>` : ""}
    ${s.leaving.length ? `<p style="color:var(--down)"><b>Saíram com contrato encerrado:</b> ${s.leaving.map(esc).join(", ")}</p>` : ""}
    <p class="mute">Jogadores envelheceram um ano, veteranos podem ter se aposentado e os clubes contrataram jogadores livres.</p>
    <button class="gold" id="nextseason">Começar ${st.season}</button>`);
  $("nextseason").onclick = () => {
    closeModal(); ui.tDiv = ui.rDiv = ui.aDiv = ui.mDiv = c.div; ui.rRound = null; save(true); render();
    if (s.jobOffers.length) showJobs(false, s.jobOffers);
  };
}

// ---------- Elenco (escalação estilo Brasfoot) ----------
const POS_COL = { G: "#e0a100", L: "#2d6cdf", Z: "#1d4fa8", M: "#1f9d55", F: "#d64545" };
const posTag = p => `<span class="pos" style="background:${POS_COL[p]}">${POS_NAME[p]}</span>`;
let shirtN = 0;
// ---------- Uniformes (camisa 1) o mais perto possível dos reais ----------
// t: tipo de desenho; c: cores; s: mangas; k: gola/punhos; n: cor do número
// tipos: solid, vstripes, hoops, sash (faixa diagonal), band (faixa no peito), bands (várias faixas finas no peito),
//        halves (metade/metade), diag (dividida na diagonal), vband (faixa vertical central), sleeves (corpo e mangas diferentes)
const KITS = {
  // Brasil — por id
  fla: { t: "hoops", c: ["#c4161c", "#111111"], w: [1, 1], k: "#111111" },
  pal: { t: "solid", c: ["#0b6b3a"], k: "#ffffff" },
  cru: { t: "solid", c: ["#123f99"], k: "#ffffff" },
  flu: { t: "vstripes", c: ["#7a1631", "#ffffff", "#00613c", "#ffffff"], w: [3, 0.6, 3, 0.6], k: "#ffffff" },
  cor: { t: "solid", c: ["#ffffff"], k: "#111111", n: "#111111" },
  sao: { t: "bands", c: ["#ffffff", "#d5121b", "#111111"], k: "#d5121b", n: "#111111" },
  san: { t: "solid", c: ["#ffffff"], k: "#111111", n: "#111111" },
  vas: { t: "sash", c: ["#ffffff", "#111111"], k: "#111111", n: "#111111" },
  cam: { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  gre: { t: "vstripes", c: ["#0d80bf", "#111111", "#0d80bf", "#ffffff"], w: [2, 1.4, 2, 0.5], k: "#111111" },
  cap: { t: "hoops", c: ["#c8102e", "#111111"], w: [1, 1], k: "#111111" },
  bah: { t: "solid", c: ["#ffffff"], k: "#1f4fa3", n: "#1f4fa3", trim: "#d5121b" },
  for: { t: "hoops", c: ["#d71f26", "#ffffff", "#003f8a", "#ffffff"], w: [2, 0.5, 2, 0.5], k: "#003f8a" },
  vit: { t: "hoops", c: ["#cc0000", "#111111"], w: [1, 1], k: "#111111" },
  rbb: { t: "solid", c: ["#ffffff"], k: "#d5121b", n: "#d5121b" },
  juv: { t: "vstripes", c: ["#00843d", "#ffffff"], w: [1.4, 1], k: "#00843d" },
  cfc: { t: "hoops", c: ["#ffffff", "#00674b"], w: [2.2, 0.8], k: "#00674b", n: "#00674b" },
  mir: { t: "solid", c: ["#ffd400"], k: "#00843d", n: "#00843d" },
  nov: { t: "solid", c: ["#ffd400"], k: "#111111", n: "#111111" },
  vil: { t: "solid", c: ["#d5121b"], k: "#ffffff" },
  bot: { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  int: { t: "solid", c: ["#e2001a"], k: "#ffffff" },
  cea: { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  cha: { t: "solid", c: ["#00843d"], k: "#ffffff" },
  goi: { t: "solid", c: ["#00843d"], k: "#ffffff" },
  cui: { t: "sleeves", c: ["#ffd400", "#00843d"], k: "#00843d", n: "#00843d" },
  spt: { t: "hoops", c: ["#d5121b", "#111111"], w: [1, 1], k: "#111111" },
  acg: { t: "hoops", c: ["#d5121b", "#111111"], w: [1, 1], k: "#111111" },
  cri: { t: "vstripes", c: ["#ffd400", "#111111", "#ffd400", "#ffffff"], w: [2, 1.4, 2, 0.5], k: "#111111", n: "#111111" },
  ava: { t: "vstripes", c: ["#0b4ea2", "#ffffff"], w: [1, 1], k: "#0b4ea2" },
  pay: { t: "vstripes", c: ["#4fa9e0", "#ffffff"], w: [1, 1], k: "#1f4fa3" },
  rem: { t: "solid", c: ["#0b2a5b"], k: "#ffffff" },
  nau: { t: "vstripes", c: ["#d5121b", "#ffffff"], w: [1, 1], k: "#d5121b" },
  crb: { t: "hoops", c: ["#d5121b", "#ffffff"], w: [1, 1], k: "#d5121b" },
  ope: { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  pon: { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  fig: { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  amg: { t: "solid", c: ["#00843d"], k: "#111111" },
  gua: { t: "solid", c: ["#007a3d"], k: "#ffffff" },
  cax: { t: "solid", c: ["#7a1631"], k: "#ffffff" },
  abc: { t: "solid", c: ["#ffffff"], k: "#111111", n: "#111111" },
  sbe: { t: "solid", c: ["#ffd400"], k: "#111111", n: "#111111" },
  bfs: { t: "solid", c: ["#d5121b"], k: "#ffffff" },
  lon: { t: "solid", c: ["#4fa9e0"], k: "#ffffff" },
  ama: { t: "solid", c: ["#ffd400"], k: "#111111", n: "#111111" },
  ypi: { t: "vstripes", c: ["#ffd400", "#00843d"], w: [1, 1], k: "#00843d", n: "#111111" },
  bru: { t: "solid", c: ["#ffd400"], k: "#0b4ea2", n: "#0b4ea2" },
  itu: { t: "hoops", c: ["#d5121b", "#111111"], w: [1, 1], k: "#111111" },
  vrd: { t: "solid", c: ["#ffd400"], k: "#111111", n: "#111111" },
  flo: { t: "solid", c: ["#00843d"], k: "#ffffff" },
  // Mundo — por nome
  "Real Madrid": { t: "solid", c: ["#ffffff"], k: "#1b2a4a", n: "#1b2a4a", trim: "#d4af37" },
  "Barcelona": { t: "vstripes", c: ["#a50044", "#004d98"], w: [1, 1], k: "#ffd23f" },
  "Atlético Madrid": { t: "vstripes", c: ["#cb3524", "#ffffff"], w: [1, 1], k: "#1b2a4a", n: "#1b2a4a" },
  "Athletic Club": { t: "vstripes", c: ["#ee2523", "#ffffff"], w: [1, 1], k: "#111111", n: "#111111" },
  "Sevilla": { t: "solid", c: ["#ffffff"], k: "#d5121b", n: "#d5121b" },
  "Real Betis": { t: "vstripes", c: ["#0bb363", "#ffffff"], w: [1, 1], k: "#0bb363", n: "#111111" },
  "Valencia": { t: "solid", c: ["#ffffff"], k: "#111111", n: "#111111", trim: "#ff7a00" },
  "Villarreal": { t: "solid", c: ["#ffe667"], k: "#005187", n: "#005187" },
  "Real Sociedad": { t: "vstripes", c: ["#0067b1", "#ffffff"], w: [1, 1], k: "#0067b1" },
  "Manchester City": { t: "solid", c: ["#6cabdd"], k: "#ffffff" },
  "Liverpool": { t: "solid", c: ["#c8102e"], k: "#ffffff" },
  "Arsenal": { t: "sleeves", c: ["#ef0107", "#ffffff"], k: "#ffffff" },
  "Chelsea": { t: "solid", c: ["#034694"], k: "#ffffff" },
  "Manchester United": { t: "solid", c: ["#da291c"], k: "#ffffff" },
  "Tottenham Hotspur": { t: "solid", c: ["#ffffff"], k: "#132257", n: "#132257" },
  "Newcastle United": { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  "Aston Villa": { t: "sleeves", c: ["#670e36", "#95bfe5"], k: "#95bfe5" },
  "West Ham United": { t: "sleeves", c: ["#7a263a", "#1bb1e7"], k: "#1bb1e7" },
  "Everton": { t: "solid", c: ["#003399"], k: "#ffffff" },
  "Brighton & Hove Albion": { t: "vstripes", c: ["#0057b8", "#ffffff"], w: [1, 1], k: "#0057b8" },
  "Crystal Palace": { t: "vstripes", c: ["#1b458f", "#c4122e"], w: [1, 1], k: "#ffffff" },
  "Brentford": { t: "vstripes", c: ["#e30613", "#ffffff"], w: [1, 1], k: "#111111" },
  "AFC Bournemouth": { t: "vstripes", c: ["#da291c", "#111111"], w: [1, 1], k: "#111111" },
  "Sunderland": { t: "vstripes", c: ["#eb172b", "#ffffff"], w: [1, 1], k: "#111111" },
  "Southampton": { t: "vstripes", c: ["#d71920", "#ffffff"], w: [1, 1], k: "#111111" },
  "Nottingham Forest": { t: "solid", c: ["#dd0000"], k: "#ffffff" },
  "Fulham": { t: "solid", c: ["#ffffff"], k: "#111111", n: "#111111" },
  "Leeds United": { t: "solid", c: ["#ffffff"], k: "#1d428a", n: "#1d428a", trim: "#ffcd00" },
  "Wolverhampton Wanderers": { t: "solid", c: ["#fdb913"], k: "#231f20", n: "#231f20" },
  "Bayern Munich": { t: "solid", c: ["#dc052d"], k: "#ffffff" },
  "Borussia Dortmund": { t: "solid", c: ["#fde100"], k: "#111111", n: "#111111" },
  "Bayer Leverkusen": { t: "solid", c: ["#e32221"], k: "#111111" },
  "RB Leipzig": { t: "solid", c: ["#ffffff"], k: "#dd0741", n: "#dd0741" },
  "Eintracht Frankfurt": { t: "solid", c: ["#e1000f"], k: "#111111" },
  "Schalke 04": { t: "solid", c: ["#004d9d"], k: "#ffffff" },
  "Werder Bremen": { t: "solid", c: ["#1d9053"], k: "#ffffff" },
  "VfB Stuttgart": { t: "band", c: ["#ffffff", "#e32219"], k: "#e32219", n: "#e32219" },
  "Borussia Mönchengladbach": { t: "solid", c: ["#ffffff"], k: "#111111", n: "#111111", trim: "#00a650" },
  "St. Pauli": { t: "solid", c: ["#624839"], k: "#ffffff" },
  "Hamburg SV": { t: "solid", c: ["#ffffff"], k: "#0a3f86", n: "#0a3f86", trim: "#d5121b" },
  "Internazionale": { t: "vstripes", c: ["#0068a8", "#111111"], w: [1, 1], k: "#111111" },
  "Juventus": { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  "AC Milan": { t: "vstripes", c: ["#fb090b", "#111111"], w: [1, 1], k: "#111111" },
  "Napoli": { t: "solid", c: ["#12a0d7"], k: "#ffffff" },
  "AS Roma": { t: "solid", c: ["#8e1f2f"], k: "#f0bc42", n: "#f0bc42" },
  "Lazio": { t: "solid", c: ["#87d8f7"], k: "#ffffff", n: "#0b2a5b" },
  "Atalanta": { t: "vstripes", c: ["#1e71b8", "#111111"], w: [1, 1], k: "#111111" },
  "Fiorentina": { t: "solid", c: ["#482e92"], k: "#ffffff" },
  "Torino": { t: "solid", c: ["#8a1e03"], k: "#ffffff" },
  "Bologna": { t: "vstripes", c: ["#1a2f48", "#a21c26"], w: [1, 1], k: "#ffffff" },
  "Genoa": { t: "halves", c: ["#a21c26", "#002855"], k: "#ffffff" },
  "Paris Saint-Germain": { t: "vband", c: ["#004170", "#da291c", "#ffffff"], k: "#ffffff" },
  "Marseille": { t: "solid", c: ["#ffffff"], k: "#2faee0", n: "#2faee0" },
  "Lyon": { t: "bands", c: ["#ffffff", "#da291c", "#1b3f8f"], k: "#1b3f8f", n: "#1b3f8f" },
  "AS Monaco": { t: "diag", c: ["#e51b22", "#ffffff"], k: "#111111" },
  "Lille": { t: "solid", c: ["#e01e13"], k: "#20325f" },
  "Lens": { t: "vstripes", c: ["#ffe500", "#e30613"], w: [1, 1], k: "#111111", n: "#111111" },
  "Benfica": { t: "solid", c: ["#e20e17"], k: "#ffffff" },
  "FC Porto": { t: "vstripes", c: ["#00428c", "#ffffff"], w: [1, 1], k: "#00428c" },
  "Sporting CP": { t: "hoops", c: ["#008057", "#ffffff"], w: [1, 1], k: "#008057", n: "#111111" },
  "Braga": { t: "sleeves", c: ["#dc0000", "#ffffff"], k: "#ffffff" },
  "Boca Juniors": { t: "band", c: ["#103f79", "#f3b229"], k: "#f3b229" },
  "River Plate": { t: "sash", c: ["#ffffff", "#e30613"], k: "#111111", n: "#111111" },
  "Racing Club": { t: "vstripes", c: ["#6cb4e4", "#ffffff"], w: [1, 1], k: "#1b2a4a", n: "#1b2a4a" },
  "Independiente": { t: "solid", c: ["#d5121b"], k: "#ffffff" },
  "San Lorenzo": { t: "vstripes", c: ["#1b2a8a", "#d5121b"], w: [1, 1], k: "#1b2a8a" },
  "Estudiantes de La Plata": { t: "vstripes", c: ["#d5121b", "#ffffff"], w: [1, 1], k: "#d5121b" },
  "Vélez Sarsfield": { t: "band", c: ["#ffffff", "#1b3f8f"], k: "#1b3f8f", n: "#1b3f8f" },
  "Rosario Central": { t: "vstripes", c: ["#0b3f8c", "#ffd400"], w: [1, 1], k: "#0b3f8c" },
  "Newell's Old Boys": { t: "halves", c: ["#d5121b", "#111111"], k: "#111111" },
  "Talleres (Córdoba)": { t: "vstripes", c: ["#0b2a5b", "#ffffff"], w: [1, 1], k: "#0b2a5b" },
  "Peñarol": { t: "vstripes", c: ["#fcd116", "#111111"], w: [1, 1], k: "#111111" },
  "Nacional": { t: "solid", c: ["#ffffff"], k: "#0b2a8a", n: "#0b2a8a", trim: "#d5121b" },
  "Club Olimpia": { t: "band", c: ["#ffffff", "#111111"], k: "#111111", n: "#111111" },
  "Cerro Porteño": { t: "vstripes", c: ["#d5121b", "#0b2a8a"], w: [1, 1], k: "#ffffff" },
  "Libertad": { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  "Colo Colo": { t: "solid", c: ["#ffffff"], k: "#111111", n: "#111111" },
  "Universidad de Chile": { t: "solid", c: ["#0b3f8c"], k: "#d5121b" },
  "Universidad Católica": { t: "band", c: ["#ffffff", "#0b3f8c"], k: "#0b3f8c", n: "#0b3f8c" },
  "Atlético Nacional": { t: "vstripes", c: ["#00843d", "#ffffff"], w: [1, 1], k: "#00843d" },
  "Millonarios": { t: "solid", c: ["#0b3f8c"], k: "#ffffff" },
  "América de Cali": { t: "solid", c: ["#d5121b"], k: "#ffffff" },
  "Atlético Junior": { t: "vstripes", c: ["#d5121b", "#ffffff"], w: [1, 1], k: "#0b2a8a" },
  "Liga de Quito": { t: "solid", c: ["#ffffff"], k: "#0b2a5b", n: "#0b2a5b", trim: "#d5121b" },
  "Barcelona SC": { t: "solid", c: ["#ffd400"], k: "#111111", n: "#111111" },
  "Emelec": { t: "solid", c: ["#0b3f8c"], k: "#c0c0c0" },
  "Independiente del Valle": { t: "vstripes", c: ["#0b1f4b", "#111111"], w: [1, 1], k: "#ffffff" },
  "Alianza Lima": { t: "vstripes", c: ["#0b2a5b", "#ffffff"], w: [1, 1], k: "#0b2a5b" },
  "Universitario": { t: "solid", c: ["#f3ecd2"], k: "#8a1e1e", n: "#8a1e1e" },
  "Sporting Cristal": { t: "solid", c: ["#3fb3e6"], k: "#ffffff" },
  "Bolívar": { t: "solid", c: ["#5fb2e3"], k: "#ffffff" },
  "The Strongest": { t: "vstripes", c: ["#ffd400", "#111111"], w: [1, 1], k: "#111111" },
  "Ajax Amsterdam": { t: "vband", c: ["#ffffff", "#d2122e", "#d2122e"], k: "#d2122e", n: "#111111" },
  "PSV Eindhoven": { t: "vstripes", c: ["#ed1c24", "#ffffff"], w: [1, 1], k: "#111111" },
  "Feyenoord Rotterdam": { t: "halves", c: ["#ffffff", "#ed1c24"], k: "#111111" },
  "Galatasaray": { t: "halves", c: ["#a90432", "#fdb912"], k: "#a90432" },
  "Fenerbahce": { t: "vstripes", c: ["#163962", "#ffed00"], w: [1, 1], k: "#163962" },
  "Besiktas": { t: "vstripes", c: ["#111111", "#ffffff"], w: [1, 1], k: "#111111" },
  "Celtic": { t: "hoops", c: ["#018749", "#ffffff"], w: [1, 1], k: "#018749", n: "#111111" },
  "Rangers": { t: "solid", c: ["#1b458f"], k: "#ffffff" },
  "Club Brugge": { t: "vstripes", c: ["#0067b1", "#111111"], w: [1, 1], k: "#111111" },
  "Inter Miami CF": { t: "solid", c: ["#f7b5cd"], k: "#231f20", n: "#231f20" },
  "Al Hilal": { t: "solid", c: ["#005ab5"], k: "#ffffff" },
  "Al Nassr": { t: "solid", c: ["#fcd116"], k: "#003da5", n: "#003da5" },
  "America": { t: "solid", c: ["#ffe000"], k: "#002f6c", n: "#002f6c" },
  "Guadalajara": { t: "vstripes", c: ["#d2122e", "#ffffff"], w: [1, 1], k: "#0b2a5b" },
  "Cruz Azul": { t: "solid", c: ["#0b3f8c"], k: "#ffffff" },
  "Tigres UANL": { t: "solid", c: ["#fdb913"], k: "#0b2a5b", n: "#0b2a5b" },
  "Monterrey": { t: "vstripes", c: ["#0b2a5b", "#ffffff"], w: [1, 1], k: "#0b2a5b" },
  "Pumas UNAM": { t: "solid", c: ["#ffffff"], k: "#0b2a5b", n: "#0b2a5b", trim: "#c5a14e" },
};
function kitOf(c, gk) {
  if (gk) { const pal = ["#f2c200", "#1fae5a", "#1f2937", "#ff7a1a", "#7b3fe4", "#00b5d8"], lum = h => { const n = parseInt(String(h).slice(1), 16) || 0; return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000; };
    const k = KITS[c.id] || KITS[c.name], main = k ? k.c[0] : c.c1;
    const cand = pal.filter(x => Math.abs(lum(x) - lum(main)) > 40 || x.toLowerCase() !== String(main).toLowerCase());
    const col = cand[hash(c.id + "gk") % cand.length]; return { t: "solid", c: [col], k: "#111111", n: lum(col) > 150 ? "#111111" : "#ffffff", gk: true }; }
  const k = KITS[c.id] || KITS[c.name];
  if (k) return k;
  const c1 = c.c1 || "#cc0000", c2 = c.c2 && c.c2.toLowerCase() !== (c.c1 || "").toLowerCase() ? c.c2 : "#ffffff";
  const lum = h => { const n = parseInt(String(h).slice(1), 16) || 0; return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000; };
  return { t: "solid", c: [c1], k: c2, n: lum(c1) > 170 ? (lum(c2) < 150 ? c2 : "#111111") : "#ffffff" };
}
// desenha a estampa da camisa (frente) num canvas 256x256, usado como textura 3D ou como imagem plana
const SHIRT_PATH = "M84 20 L58 30 L14 72 L40 104 L62 86 L62 236 L194 236 L194 86 L216 104 L242 72 L198 30 L172 20 Q128 52 84 20 Z";
function kitCanvas(k) {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const g = cv.getContext("2d");
  const body = new Path2D(SHIRT_PATH);
  g.save(); g.clip(body);
  const C = k.c, W = 256;
  g.fillStyle = C[0]; g.fillRect(0, 0, W, W);
  const seq = (cols, ws) => { const w = ws || cols.map(() => 1), tot = w.reduce((a, b) => a + b, 0); return { cols, w, tot }; };
  if (k.t === "vstripes") { const s = seq(C, k.w), unit = 132 / ((s.cols.length <= 2 ? 3.5 : 2) * s.tot); let x = 128 - s.w[0] * unit / 2 - 4 * s.tot * unit, i = 0; while (x < W) { const j = i % s.cols.length, ww = s.w[j] * unit; g.fillStyle = s.cols[j]; g.fillRect(x, 0, ww + 0.6, W); x += ww; i++; } }
  if (k.t === "hoops") { const s = seq(C, k.w), unit = 218 / ((s.cols.length <= 2 ? 4.5 : 2.2) * s.tot); let y = 18, i = 0; while (y < W) { const j = i % s.cols.length; g.fillStyle = s.cols[j]; g.fillRect(0, y, W, s.w[j] * unit + 0.6); y += s.w[j] * unit; i++; } }
  if (k.t === "sash") { g.fillStyle = C[1]; g.beginPath(); g.moveTo(160, 18); g.lineTo(206, 34); g.lineTo(100, 240); g.lineTo(52, 240); g.closePath(); g.fill(); }
  if (k.t === "band") { g.fillStyle = C[1]; g.fillRect(0, 100, W, 34); }
  if (k.t === "bands") { g.fillStyle = C[1]; g.fillRect(0, 96, W, 12); g.fillStyle = C[2] || C[1]; g.fillRect(0, 112, W, 12); }
  if (k.t === "halves") { g.fillStyle = C[1]; g.fillRect(128, 0, 128, W); }
  if (k.t === "diag") { g.fillStyle = C[1]; g.beginPath(); g.moveTo(0, 256); g.lineTo(256, 0); g.lineTo(256, 256); g.closePath(); g.fill(); }
  if (k.t === "vband") { g.fillStyle = C[2] || "#ffffff"; g.fillRect(104, 0, 48, W); g.fillStyle = C[1]; g.fillRect(110, 0, 36, W); }
  if (k.t === "sleeves") { g.fillStyle = C[1]; g.fillRect(0, 0, 64, W); g.fillRect(192, 0, 64, W); }
  // detalhes: punhos, gola, barra lateral
  const trim = k.trim || k.k;
  g.strokeStyle = k.k; g.lineWidth = 9; g.beginPath(); g.moveTo(14, 72); g.lineTo(40, 104); g.moveTo(242, 72); g.lineTo(216, 104); g.stroke();
  if (trim !== k.k) { g.strokeStyle = trim; g.lineWidth = 3; g.beginPath(); g.moveTo(20, 66); g.lineTo(46, 98); g.moveTo(236, 66); g.lineTo(210, 98); g.stroke(); }
  g.fillStyle = "rgba(0,0,0,.08)"; g.fillRect(62, 86, 6, 150); g.fillRect(188, 86, 6, 150);
  // tecido (textura fina)
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},${Math.random() * 0.05})`; g.fillRect(Math.random() * W, Math.random() * W, 1.5, 1.5); }
  g.restore();
  // gola
  g.strokeStyle = k.k; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(86, 22); g.quadraticCurveTo(128, 56, 170, 22); g.stroke();
  if (trim !== k.k) { g.strokeStyle = trim; g.lineWidth = 2.5; g.beginPath(); g.moveTo(90, 28); g.quadraticCurveTo(128, 62, 166, 28); g.stroke(); }
  // interior da gola (parte de trás)
  g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.moveTo(92, 22); g.quadraticCurveTo(128, 48, 164, 22); g.quadraticCurveTo(128, 34, 92, 22); g.fill();
  return cv;
}
// mapa de altura (tecido "estufado") a partir da silhueta borrada
let _shirtH = null;
function shirtHeight() {
  if (_shirtH) return _shirtH;
  const N = 96, cv = document.createElement("canvas"); cv.width = cv.height = N; const g = cv.getContext("2d");
  g.filter = "blur(5px)"; g.scale(N / 256, N / 256); g.fillStyle = "#fff"; g.fill(new Path2D(SHIRT_PATH)); g.filter = "none";
  const d = g.getImageData(0, 0, N, N).data, H = new Float32Array(N * N); for (let i = 0; i < N * N; i++) H[i] = d[i * 4 + 3] / 255;
  return (_shirtH = { N, H });
}
const shirtCache = {};
let shirtR = null;
function shirtImg(k) {
  const key = JSON.stringify(k); if (shirtCache[key]) return shirtCache[key];
  const flat = kitCanvas(k);
  let url = null;
  if (typeof THREE !== "undefined") try {
    if (!shirtR) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(160, 160); r.setPixelRatio(1); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
      const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1.05, 1.05, 1.05, -1.05, 0.1, 10); cam.position.set(0, 0, 4);
      scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 0.75)); const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(-1.2, 1.6, 2.2); scene.add(key); const rim = new THREE.DirectionalLight(0xbfd8ff, 0.35); rim.position.set(1.8, -0.4, 1); scene.add(rim);
      const { N, H } = shirtHeight(), seg = 80, geo = new THREE.PlaneGeometry(2, 2, seg, seg), pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), u = (x + 1) / 2, v = 1 - (y + 1) / 2;
        const hx = Math.min(N - 1, Math.max(0, Math.round(u * (N - 1)))), hy = Math.min(N - 1, Math.max(0, Math.round(v * (N - 1)))), h = H[hy * N + hx];
        const fold = (Math.sin(x * 9 + y * 3) * 0.025 + Math.sin(y * 13 - x * 4) * 0.015) * h + Math.max(0, 0.06 - Math.abs(y + 0.15 - x * 0.35)) * 0.4 * h;
        pos.setZ(i, h * 0.32 + fold - Math.pow(x, 2) * 0.12); }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({ transparent: true, alphaTest: 0.5, roughness: 0.62, metalness: 0.02, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat); mesh.rotation.set(0.06, -0.16, 0); scene.add(mesh);
      shirtR = { r, scene, cam, mat }; }
    const tex = new THREE.CanvasTexture(flat); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4;
    shirtR.mat.map = tex; shirtR.mat.needsUpdate = true; shirtR.r.render(shirtR.scene, shirtR.cam);
    url = shirtR.r.domElement.toDataURL("image/png"); tex.dispose();
  } catch (e) { url = null; }
  return (shirtCache[key] = url || flat.toDataURL("image/png"));
}
// sinais em cima da camisa: cartão, lesão, suspensão
const MK = {
  red: t => `<i class="mk mkred" title="${t || "Expulso"}"></i>`, yel: t => `<i class="mk mkyel" title="${t || "Cartão amarelo"}"></i>`,
  inj: n => `<i class="mk mkinj" title="Lesionado${n ? ` (${n} rodada${n > 1 ? "s" : ""})` : ""}">${n ? `<em>${n}</em>` : ""}</i>`,
  sus: (n, why) => { const t = `Suspenso${n ? ` (${n} jogo${n > 1 ? "s" : ""})` : ""}`;
    if (why === "3y") return `<span class="mkrow" title="${t}: 3 cartões amarelos"><i class="mk mkyel sm"></i><i class="mk mkyel sm"></i><i class="mk mkyel sm"></i></span>`;
    if (why === "2y") return `<span class="mkrow" title="${t}: 2 amarelos no mesmo jogo"><i class="mk mkyel sm"></i><i class="mk mkred sm"></i></span>`;
    return `<i class="mk mkred" title="${t}: cartão vermelho"></i>`; }, pend: () => `<i class="mk mkyel mkpend" title="Pendurado: 2 amarelos (o próximo suspende)"><em>2</em></i>`,
};
function markHTML(p) {
  let h = "";
  const m = live && live.m && !live.m.done ? live.m : null, s = m && m.S[p.club];
  if (s && (s.on.includes(p.id) || s.bench.includes(p.id) || m.ev.some(e => e.p === p.id))) {
    if (m.ev.some(e => e.t === "red" && e.p === p.id)) h += MK.red();
    else if (s.yel && s.yel[p.id]) h += MK.yel();
    if (m.needSub === p.id || m.ev.some(e => e.t === "inj" && e.p === p.id)) h += MK.inj();
  } else {
    if (p.inj) h += MK.inj(p.inj);
    if (p.sus) h += MK.sus(p.sus, p.susWhy); else if (p.yc === 2) h += MK.pend();
  }
  return h ? `<span class="mks">${h}</span>` : "";
}
function shirtSVG(c, p, size = 46) {
  const k = kitOf(c, p.p === "G"), num = p.num || POS_NAME[p.p], nc = k.n || "#ffffff", dark = parseInt(nc.slice(1), 16) < 0x777777;
  return `<span class="shirt3d" style="width:${size}px;height:${size}px"><img src="${shirtImg(k)}" alt="" draggable="false"><b class="${dark ? "dk" : ""}" style="color:${nc};font-size:${Math.round(size * 0.3)}px">${num}</b>${p.id ? markHTML(p) : ""}</span>`;
}
// ---------- Campinho com posicionamento livre ----------
const ROLE_NAME = { G: "Goleiro", L: "Lateral", Z: "Zagueiro", M: "Meio-campo", F: "Atacante" };
// nome de jogo no campinho: nomes curtos ficam como estão; nome de registro longo vira o primeiro nome
// ("Fulano de Tal" vira "Tal"); se dois ficarem iguais, acrescenta o último sobrenome
const NM_LOW = /^(de|da|do|dos|das|e|di|del|van|von|y)$/i;
function gameName(n) {
  const w = String(n || "").trim().split(/\s+/);
  if (w.length <= 2) return n;
  if (w.length === 3 && NM_LOW.test(w[1])) return w[2];
  return w[0];
}
function gameNames(ids) {
  const m = {}, cnt = {};
  ids.forEach(id => { const p = st.players[id]; if (p) { m[id] = gameName(p.n); cnt[m[id]] = (cnt[m[id]] || 0) + 1; } });
  ids.forEach(id => { const p = st.players[id]; if (p && cnt[m[id]] > 1 && m[id] !== p.n) { const w = p.n.split(/\s+/).filter(x => !NM_LOW.test(x)); m[id] = w[0] + " " + w[w.length - 1]; } });
  return m;
}
// marcas do jogo em andamento: ✚ lesionado, 🟨 amarelo
function liveMarks() {
  const mk = {}; if (!live || !live.m || live.m.done) return mk;
  live.m.ev.forEach(e => { if (e.t === "inj") mk[e.p] = "inj"; else if (e.t === "knock" && mk[e.p] !== "inj") mk[e.p] = "knock"; else if (e.t === "yellow" && !mk[e.p]) mk[e.p] = "yel"; });
  return mk;
}
function tacticPitch(ids, pos, c, sel, extraCls = "", vac) {
  const P = id => st.players[id], GN = gameNames(ids), LM = liveMarks();
  return `<div class="tpitch ${extraCls}"><div class="zone za">Ataque</div><div class="zone zm">Meio</div><div class="zone zd">Defesa</div><i class="box b1"></i><i class="box b2"></i>
    ${(vac || []).map((v, i) => { const r = roleAt(v.x, v.y), p = P(v.p); return `<div class="tok vacslot" data-vac="${i}" style="left:${v.x}%;top:${v.y}%" title="Posição vaga${p ? `: ${esc(p.n)} está fora` : ""}. Toque para escolher quem entra."><span class="vacshirt">${POS_NAME[r]}</span><span>Vago</span><small>${p ? esc(p.n.split(" ").slice(-1)[0]) + " fora" : ROLE_NAME[r]}</small></div>`; }).join("")}
    ${ids.map(id => { const p = P(id), q = pos[id] || { x: 50, y: 50 }, r = roleAt(q.x, q.y), off = r !== p.p;
      return `<div class="tok ${q.y > 82 ? "up" : ""} ${id === sel ? "sel" : ""} ${off ? "off" : ""} ${available(p) ? "" : "unav"}" data-tok="${id}" style="left:${q.x}%;top:${q.y}%" title="${esc(p.n)} · joga como ${ROLE_NAME[r]}">${LM[id] === "inj" ? '<span class="lmk inj" title="Lesionado no jogo">✚</span>' : LM[id] === "knock" ? '<span class="lmk knock" title="Sentiu uma pancada">🩹</span>' : LM[id] === "yel" ? '<span class="lmk yel" title="Amarelo neste jogo"></span>' : ""}${shirtSVG(c, p, 46)}<span class="tn">${esc(GN[id])}</span><small><b class="tp tp${r}">${POS_NAME[r]}${off ? "*" : ""}</b>${p.f}</small><i class="cbar" title="Condição ${cond(p)}%"><i class="${condCls(p)}" style="width:${cond(p)}%"></i></i></div>`; }).join("")}</div>`;
}
// arrastar no campinho: move o jogador; um toque sem arrastar conta como clique
function bindPitch(root, onMove, onClick, onSwap) {
  const pitch = root.querySelector(".tpitch"); if (!pitch) return;
  let d = null;
  // no dedo: segure ~0,3 s para arrastar; deslizar sem segurar rola a página e não mexe no jogador
  pitch.addEventListener("touchmove", e => { if (d && d.armed) e.preventDefault(); }, { passive: false });
  pitch.addEventListener("pointerdown", e => {
    const t = e.target.closest(".tok"); if (!t || t.classList.contains("vacslot")) return;
    const touch = e.pointerType === "touch";
    if (!touch) e.preventDefault();
    d = { t, id: +t.dataset.tok, sx: e.clientX, sy: e.clientY, moved: false, armed: !touch, pid: e.pointerId };
    if (touch) { const dd = d; dd.timer = setTimeout(() => { if (d === dd) { dd.armed = true; t.classList.add("armed"); try { t.setPointerCapture(dd.pid); } catch (_) {} if (navigator.vibrate) navigator.vibrate(15); } }, 280); }
    else t.setPointerCapture(e.pointerId);
  });
  pitch.addEventListener("pointercancel", () => { if (d) { clearTimeout(d.timer); d.t.classList.remove("armed"); } d = null; });
  pitch.addEventListener("pointermove", e => {
    if (!d) return;
    if (!d.armed) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8) { clearTimeout(d.timer); d = null; } return; }
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 6) return;
    d.moved = true; d.t.classList.add("drag");
    const r = pitch.getBoundingClientRect();
    d.x = Math.round(Math.min(96, Math.max(4, (e.clientX - r.left) / r.width * 100)));
    d.y = Math.round(Math.min(97, Math.max(4, (e.clientY - r.top) / r.height * 100)));
    d.t.style.left = d.x + "%"; d.t.style.top = d.y + "%";
    const role = roleAt(d.x, d.y); d.t.querySelector("small").textContent = POS_NAME[role] + " · arrastando";
    pitch.querySelectorAll(".tok.target").forEach(t => t.classList.remove("target"));
    const o = document.elementsFromPoint(e.clientX, e.clientY).map(el => el.closest && el.closest(".tok")).find(t => t && t !== d.t); if (o) o.classList.add("target");
  });
  const end = e => {
    if (!d) return; const x = d; d = null; clearTimeout(x.timer); x.t.classList.remove("armed");
    if (!x.moved) return onClick(x.id);
    const other = document.elementsFromPoint(e.clientX, e.clientY).map(el => el.closest && el.closest(".tok")).find(t => t && t !== x.t);
    if (other && onSwap) onSwap(x.id, +other.dataset.tok); else onMove(x.id, x.x, x.y);
  };
  pitch.addEventListener("pointerup", end);
}
function fieldSlots(st, xi, form) {
  // distribui os titulares nas vagas do esquema; quem sobrar ocupa vagas vazias (fora de posição)
  const f = FORMATIONS[form], P = id => st.players[id], rows = [];
  const left = [...xi]; const takeAll = pos => { const out = []; for (let i = 0; i < left.length; i++) if (P(left[i]).p === pos) out.push(left.splice(i--, 1)[0]); return out; };
  const G = takeAll("G"), L = takeAll("L"), Z = takeAll("Z"), M = takeAll("M"), A = takeAll("F");
  const slot = (arr, n, pos) => Array.from({ length: n }, (_, i) => ({ pos, id: arr[i] ?? null }));
  const g = slot(G, f.G, "G"), l = slot(L, f.L, "L"), z = slot(Z, f.Z, "Z"), m = slot(M, f.M, "M"), a = slot(A, f.F, "F");
  [...G.slice(f.G), ...L.slice(f.L), ...Z.slice(f.Z), ...M.slice(f.M), ...A.slice(f.F), ...left].forEach(id => {
    const order = { G: [l, z, m, a], L: [z, m, a, g], Z: [l, m, a, g], M: [a, l, z, g], F: [m, l, z, g] }[P(id).p];
    for (const arr of order) { const s = arr.find(s => !s.id); if (s) { s.id = id; s.off = true; break; } }
  });
  const def = [l[0], ...z, ...l.slice(1)].filter(Boolean);
  return [a, m, def, g];
}
function vElenco() {
  const c = club(st.userClub), P = id => st.players[id];
  if (!st.lineup) st.lineup = bestLineup(st, c.id, st.formation);
  st.lineup = st.lineup.filter(id => P(id) && P(id).club === c.id && !P(id).base).slice(0, 11);
  // lesionados e suspensos saem da escalação: a posição fica vaga no campo
  st.vac = (st.vac || []).filter(v => st.lineup.length + 0 < 11);
  st.lineup.filter(id => !available(P(id))).forEach(id => { const q = (st.tactic || {})[id]; if (q) st.vac.push({ x: q.x, y: q.y, p: id }); });
  st.lineup = st.lineup.filter(id => available(P(id)));
  st.vac = st.vac.slice(0, 11 - st.lineup.length);
  if (st.bench) st.bench = st.bench.filter(id => P(id) && available(P(id)));
  if (!st.bench) st.bench = autoBench(st, c.id, st.lineup);
  st.bench = st.bench.filter(id => P(id) && P(id).club === c.id && !st.lineup.includes(id)).slice(0, BENCH_SIZE);
  const xi = st.lineup, bench = st.bench, ord = id => POS_ORDER.indexOf(P(id).p);
  if (!st.tactic) st.tactic = {};
  const defPos = defaultPositions(st, xi, st.formation);
  Object.keys(st.tactic).forEach(k => { if (!xi.includes(+k)) delete st.tactic[k]; });
  xi.forEach(id => { if (!st.tactic[id]) st.tactic[id] = defPos[id]; });
  const roles = rolesFromPos(st.tactic, xi);
  const rest = c.pids.filter(id => !P(id).base && !xi.includes(id) && !bench.includes(id) && available(P(id))).sort((a, b) => ord(a) - ord(b) || P(b).f - P(a).f);
  const outs = c.pids.filter(id => !P(id).base && !available(P(id))).sort((a, b) => ord(a) - ord(b) || P(b).f - P(a).f);
  const xiS = [...xi].sort((a, b) => ord(a) - ord(b) || P(b).f - P(a).f), benchS = [...bench].sort((a, b) => ord(a) - ord(b) || P(b).f - P(a).f);
  const s = teamStrengthRoles(st, xi, roles, st.posture), sel = ui.sel;
  const outXi = xi.filter(id => !available(P(id)));
  const COMPN = k => (CONT_NAME[k] || ({ CDB: "Copa do Brasil", SUP: "Supercopa" })[k] || COMP_NAME[k] || divFull(k) || k);
  const otherSus = p => susList(p).filter(x => x.comp !== nextComp()).map(x => `<span class="pill" title="Suspenso nesta competição">${MK.sus(x.n, x.why)} ${esc(COMPN(x.comp))}: ${x.n}</span>`).join(" ");
  const status = p => (p.inj ? `<span class="pill bad">${MK.inj()} ${p.injName ? esc(p.injName[0].toUpperCase() + p.injName.slice(1)) : "Lesão"}: ${p.inj} rodada${p.inj > 1 ? "s" : ""}</span>` : p.sus ? `<span class="pill bad">${MK.sus(p.sus, p.susWhy)} Suspenso: ${p.sus} jogo${p.sus > 1 ? "s" : ""} (${{ red: "vermelho", "2y": "2 amarelos no jogo", "3y": "3 amarelos" }[p.susWhy] || "cartões"})</span>` : p.yc === 2 ? `<span class="pill warn">${MK.pend()} Pendurado</span>` : "") + " " + otherSus(p) + (p.afast ? ` <span class="pill bad">Afastado</span>` : "") + (p.ntAway ? ` <span class="pill warn">🌎 Na seleção (${esc(NT_NAME[p.nat] || "")})</span>` : "") + (p.unhappy ? ` <span class="pill warn" title="Moral ${mor(p)}: quer jogar mais">😠 Insatisfeito</span>` : mor(p) >= 90 ? ` <span class="pill" title="Moral ${mor(p)}">😄</span>` : "");
  const risk = budgetRisk(st, st.userClub);
  const row = id => { const p = P(id); return `<tr class="pl ${id === sel ? "sel" : ""} ${available(p) ? "" : "unav"}" data-pid="${id}">
    <td class="n num hm">${p.num || ""}</td><td>${posTag(p.p)}</td><td class="${p.v ? "vac" : ""} nmcell"><b>${esc(p.n)}</b>${p.sale ? ` <span class="pill" style="background:#ffe9a8;color:#6b4200">🏷️ à venda</span>${p.saleNote ? `<small class="mute" style="display:block">${esc(p.saleNote)}</small>` : ""}` : ""}${p.reb ? ' <span title="Nova geração: voltou à base depois de se aposentar" style="cursor:help">🌱</span>' : ""}${st.captain === id ? ' <span class="pill cap" title="Capitão">C</span>' : ""}${st.penTaker === id ? ' <span class="pill cap" title="Cobrador de pênalti">P</span>' : ""}${st.fkTaker === id ? ' <span class="pill cap" title="Cobrador de falta">F</span>' : ""} ${status(p)}${(p.tr || []).length && !p.v ? `<small class="trm mute">${esc(p.tr.join(", "))}</small>` : ""}</td>${ageTd(p)}
    <td><span class="fbar"><b style="width:${(p.f - 30) / 65 * 100}%"></b></span>${p.f}</td>${condTd(p)}<td class="mute">${p.v ? "" : footShort(p)}</td><td class="mute tr hm">${(p.tr || []).join(", ")}</td>
    <td class="n hm">${p.j}</td><td class="n hm">${p.g + p.gc}</td><td class="n">${p.rn ? `<b class="${rcls(p.rs / p.rn)}" title="Média de notas em ${p.rn} jogo(s)${p.mvp ? ` · ${p.mvp}x melhor em campo` : ""}">${(p.rs / p.rn).toFixed(1)}</b>` : "—"}</td>${salTd(p, risk, "hm")}
    <td class="hm">${p.v ? "" : p.ct <= st.season ? `<button class="ghost sm" data-renew="${id}" style="border-color:var(--down)">Renovar</button>` : `<span class="mute">até ${p.ct}</span>`}</td>
    <td class="${isTecnico(st) ? "" : "hm"}">${p.v ? "" : `<div class="row" style="gap:4px;flex-wrap:nowrap">${isTecnico(st) ? `<button class="${p.sale ? "gold" : "ghost"} sm" data-list="${id}" title="Pedir à diretoria para vender">${p.sale ? "🏷️ À venda ✓" : "🏷️ Pôr à venda"}</button>` : `<button class="ghost sm" data-sell="${id}">Vender</button>`}<button class="ghost sm" data-resc="${id}" title="Rescindir o contrato pagando multa">Rescindir</button></div>`}</td></tr>`; };
  const head = (title, n, max) => `<tr class="grp" data-grp="${{ Titulares: "xi", Reservas: "bench" }[title] || "rest"}"><td colspan="13"><span>${title} <span class="mute">(${n}${max ? "/" + max : ""})</span></span></td></tr>`;
  const where = id => xi.includes(id) ? "xi" : bench.includes(id) ? "bench" : "rest";
  const sp = sel && P(sel), sw = sel && where(sel);
  const selBar = sp ? `<div class="selbar">${playerInfoLine(sp)}<div class="sbhint">Toque em outro jogador (no campo, no banco ou na lista) para trocar os dois, ou:</div>
    <div class="row" style="margin-top:8px">${sw !== "xi" ? `<button class="sm" data-moveto="xi" ${xi.length >= 11 ? 'disabled title="Já há 11 titulares: clique num titular para trocar"' : ""}>↑ Titular</button>` : ""}
    ${sw !== "bench" ? `<button class="sm" data-moveto="bench" ${bench.length >= BENCH_SIZE ? 'disabled title="Reserva cheia: clique num reserva para trocar"' : ""}>Reserva</button>` : ""}
    ${sw !== "rest" ? `<button class="sm ghost" data-moveto="rest">Tirar</button>` : ""}<button class="sm ghost" data-moveto="cancel">✕</button>
    <button class="sm ghost" data-role="captain">${st.captain === sp.id ? "Tirar braçadeira" : "© Capitão"}</button><button class="sm ghost" data-role="penTaker">${st.penTaker === sp.id ? "Tirar pênalti" : "⚽ Pênalti"}</button></div></div>`
    : `<div class="selbar idle">Clique num jogador (na lista ou no campinho) e depois em outro para trocar os dois de lugar: titular, reserva ou não relacionado.</div>`;
  const pitch = tacticPitch(xi, st.tactic, c, sel, "", st.vac);
  $("view").innerHTML = `<div class="esc">
    <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="h" style="margin:0">Escalação</div>
      <div class="row"><button id="auto" class="ghost">Escalar automaticamente</button></div></div>
      ${(() => { const opt = (k, auto) => `<option value="">Automático${auto ? ` (${esc(auto.n)})` : ""}</option>` + xi.map(id => `<option value="${id}" ${st[k] === id ? "selected" : ""}>${esc(P(id).n)} · ${POS_LONG[P(id).p]}</option>`).join("");
        const best = (sc) => xi.map(P).filter(p => p && p.p !== "G").sort((a, b) => sc(b) - sc(a))[0];
        const cap = xi.map(P).filter(Boolean).sort((a, b) => b.a * 0.6 + b.f * 0.4 - (a.a * 0.6 + a.f * 0.4))[0], pen = best(p => ((p.tr || []).includes("Pênalti") ? 8 : 0) + p.f + (p.p === "F" ? 2 : 0)), fk = best(p => ((p.tr || []).includes("Chute de longe") ? 8 : 0) + ((p.tr || []).includes("Armação") ? 3 : 0) + p.f + (p.p === "M" ? 2 : 0));
        return `<div class="roles row"><label>© Capitão <select data-rolesel="captain">${opt("captain", cap)}</select></label><label>⚽ Pênaltis <select data-rolesel="penTaker">${opt("penTaker", pen)}</select></label><label>🎯 Faltas <select data-rolesel="fkTaker">${opt("fkTaker", fk)}</select></label></div>`; })()}
      <p class="mute" style="margin:0 0 8px">Ataque ${s.att.toFixed(0)} · Meio ${s.mid.toFixed(0)} · Defesa ${s.def.toFixed(0)}
      ${xi.length < 11 ? ` · <span style="color:var(--down)">${11 - xi.length} posição(ões) vaga(s): selecione um jogador e clique em "Vago" no campo (ou "Pôr como titular")</span>` : ""}</p>
      ${selBar}
      <div class="scroll"><table class="elenco"><thead><tr>${(() => { const th = (k, l, cls = "", t = "") => `<th class="${cls} srt ${ui.eSort === k ? "on" : ""}" data-esort="${k}" ${t ? `title="${t}"` : ""}>${l}${ui.eSort === k ? " ▾" : ""}</th>`; return `<th class="n hm">Nº</th>${th("pos", "Pos")}<th>Nome</th>${th("age", "Idade", "n")}${th("f", "Força")}${th("cond", "Cond.", "", "Condição física (fadiga): cai ao jogar e recupera a cada rodada")}<th>Pé</th><th class="hm">Características</th><th class="n hm">J</th><th class="n hm">G</th>${th("nota", "Nota", "n", "Média de notas na temporada")}<th class="n hm">Salário</th><th class="hm">Contrato</th><th class="hm"></th>`; })()}</tr></thead><tbody>
      ${head("Titulares", xi.length, 11)}${eSorted(xiS).map(row).join("")}
      ${head("Reservas", bench.length, BENCH_SIZE)}${eSorted(benchS).map(row).join("")}
      ${head("Não relacionados", rest.length, 0)}${eSorted(rest).map(row).join("")}
      ${outs.length ? `<tr class="grp"><td colspan="13"><span>Indisponíveis <span class="mute">(${outs.length}) · lesão ou suspensão</span></span></td></tr>${outs.map(row).join("")}` : ""}
      </tbody></table></div>${legendAS(risk)}
      <p class="mute">Posições: G goleiro, L lateral, Z zagueiro, M meio-campo, A atacante. Laterais e zagueiros foram classificados por nós (alguns por estimativa), e as características são estimadas pelo jogo; dá para corrigir na aba Clubes.</p></div>
    <div class="card pitchcard">${st.vac && st.vac.length ? `<div class="vacwarn"><span>⚠️ Fora do jogo: ${st.vac.map(v => { const p = st.players[v.p]; return p ? `<b>${esc(gameName(p.n))}</b> (${absWhy(p)})` : "vaga"; }).join(", ")}. Toque no lugar vazio e escolha quem entra, ou:</span><button class="gold sm" id="fillvac">Completar com os melhores</button></div>` : ""}<div class="tbar">
      <label class="tsel"><small>Formação</small><b>${formationName(roles)}</b><select id="form"><option value="">Escolher…</option>${Object.keys(FORMATIONS).map(k => `<option>${k}</option>`).join("")}</select></label>
      <label class="tsel"><small>Estilo</small><b>${esc(STYLES[st.style || "eq"])}</b><select id="sty">${Object.entries(STYLES).map(([k, v]) => `<option value="${k}" ${k === (st.style || "eq") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="tsel"><small>Postura</small><b>${esc(POSTURES[st.posture])}</b><select id="post">${Object.entries(POSTURES).map(([k, v]) => `<option value="${k}" ${k === st.posture ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="tsel"><small>Marcação</small><b>${esc(MARKINGS[st.marking || "mod"])}</b><select id="mark">${Object.entries(MARKINGS).map(([k, v]) => `<option value="${k}" ${k === (st.marking || "mod") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="tsel"><small>Jogadas</small><b>${esc(SIDES[st.side || "todos"])}</b><select id="side">${Object.entries(SIDES).map(([k, v]) => `<option value="${k}" ${k === (st.side || "todos") ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <button class="ghost sm onlym" id="gotable">📋 Lista ↓</button></div><div class="h hidem">${formationName(roles)} · ${esc(STYLES[st.style || "eq"])} · ${esc(POSTURES[st.posture])} · marcação ${esc(MARKINGS[st.marking || "mod"].toLowerCase())}</div>${pitch}
      <div class="subh" style="margin-top:12px">Banco (${bench.length}/${BENCH_SIZE})</div>
      <div class="benchstrip">${benchS.map(id => { const p = P(id); return `<button class="bs ${id === sel ? "sel" : ""} ${available(p) ? "" : "unav"}" data-pid="${id}" title="${esc(p.n)}">${shirtSVG(c, p, 34)}${posTag(p.p)}<span><b>${esc(p.n)}</b><small><em class="bf">${p.f}</em>${p.v ? "" : ` · ${p.a}a · ${footShort(p)}`}<i class="cbar"><i class="${condCls(p)}" style="width:${cond(p)}%"></i></i></small>${!p.v && (p.tr || []).length ? `<small class="btr">${esc(p.tr.join(", "))}</small>` : ""}</span></button>`; }).join("") || '<p class="mute">Banco vazio.</p>'}</div>
      <details class="howto"><summary>Como mexer na escalação</summary><p class="mute">Arraste um jogador para posicioná-lo no campo, ou solte em cima de outro para os dois trocarem de posição. A altura define a função (defesa, meio, ataque; nas pontas da defesa, lateral). * = fora da posição de origem. Clique num jogador e depois em outro (campo, banco ou lista) para trocar quem joga. Marcação mais forte defende melhor, mas gera mais cartões.</p></details></div></div>`;
  const swap = (a, b) => {
    if (!available(P(a)) || !available(P(b))) { toast("Jogador lesionado ou suspenso não pode ser relacionado para este jogo."); ui.sel = null; return; }
    const wa = where(a), wb = where(b);
    if (wa === wb && wa === "xi") { const ta = st.tactic[a], tb = st.tactic[b]; if (ta && tb) { st.tactic[a] = tb; st.tactic[b] = ta; } ui.sel = null; save(true); toast(`${P(a).n} e ${P(b).n} trocaram de posição.`); return; }
    if (wa === wb && wa === "bench") { st.bench = st.bench.map(x => x === a ? b : x === b ? a : x); ui.sel = null; save(true); return; }
    if (wa === wb) { ui.sel = b; return; }
    const put = (grp, out, inn) => { if (grp === "xi") { st.lineup = st.lineup.map(x => x === out ? inn : x); if (st.tactic[out]) { st.tactic[inn] = st.tactic[out]; delete st.tactic[out]; } } if (grp === "bench") st.bench = st.bench.map(x => x === out ? inn : x); };
    put(wa, a, b); put(wb, b, a); ui.sel = null; save(true);
  };
  const moveTo = grp => {
    if (grp === "cancel") { ui.sel = null; return; }
    const id = ui.sel; if (grp !== "rest" && !available(P(id))) { toast("Jogador lesionado ou suspenso não pode ser relacionado para este jogo."); ui.sel = null; return; }
    st.lineup = st.lineup.filter(x => x !== id); st.bench = st.bench.filter(x => x !== id);
    if (grp === "xi") { st.lineup.push(id); const vi = (st.vac || []).findIndex(v => roleAt(v.x, v.y) === P(id).p), v = st.vac && st.vac.length ? st.vac.splice(vi >= 0 ? vi : 0, 1)[0] : null; if (v) st.tactic[id] = { x: v.x, y: v.y }; }
    if (grp === "bench") st.bench.push(id); ui.sel = null; save(true);
  };
  $("form").onchange = e => { if (!e.target.value) return; st.formation = e.target.value; st.vac = []; st.tactic = defaultPositions(st, st.lineup, st.formation); save(true); vElenco(); };
  bindPitch($("view"), (id, x, y) => { st.tactic[id] = { x, y }; save(true); vElenco(); }, id => { if (!ui.sel) ui.sel = id; else if (ui.sel === id) ui.sel = null; else swap(ui.sel, id); vElenco(); },
    (a, b) => { const t = st.tactic[a]; st.tactic[a] = st.tactic[b]; st.tactic[b] = t; save(true); vElenco(); });
  $("mark").onchange = e => { st.marking = e.target.value; save(true); vElenco(); };
  $("post").onchange = e => { st.posture = e.target.value; save(true); vElenco(); };
  $("side").onchange = e => { st.side = e.target.value; save(true); vElenco(); };
  $("sty").onchange = e => { st.style = e.target.value; save(true); vElenco(); };
  $("fillvac") && ($("fillvac").onclick = () => { applyFill(); vElenco(); });
  $("gotable") && ($("gotable").onclick = () => { const t = $("view").querySelector("table.elenco"); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); });
  $("view").querySelectorAll("[data-rolesel]").forEach(s => s.onchange = () => { st[s.dataset.rolesel] = s.value ? +s.value : null; save(true); toast(s.value ? `${st.players[+s.value].n}: ${({ captain: "capitão", penTaker: "cobrador de pênaltis", fkTaker: "cobrador de faltas" })[s.dataset.rolesel]}.` : "Escolha automática."); vElenco(); });
  $("auto").onclick = () => { st.vac = []; st.lineup = bestLineup(st, c.id, st.formation); st.bench = autoBench(st, c.id, st.lineup); st.tactic = defaultPositions(st, st.lineup, st.formation); ui.sel = null; save(true); vElenco(); };
  if (isPresidente(st)) { $("view").classList.add("preslock"); $("view").querySelectorAll("#form,#mark,#post,#sty,#auto,[data-rolesel]").forEach(x => x.disabled = true); $("view").insertAdjacentHTML("afterbegin", `<div class="card" style="border-left:4px solid var(--gold)"><b>💼 Quem escala é o técnico.</b> <span class="mute">Como presidente, você cuida de contratos (renovar, vender, rescindir) e pode trocar o técnico no Início.</span></div>`); } else $("view").classList.remove("preslock");
  $("view").onclick = e => {
    const so = e.target.closest("[data-esort]"); if (so) { ui.eSort = ui.eSort === so.dataset.esort ? null : so.dataset.esort; return vElenco(); }
    if (isPresidente(st) && !e.target.closest("[data-sell],[data-renew],[data-resc],[data-pinfo],.clk")) return;
    const rl = e.target.closest("[data-role]"); if (rl && ui.sel) { const k = rl.dataset.role; st[k] = st[k] === ui.sel ? null : ui.sel; toast(st[k] ? (k === "captain" ? `${st.players[ui.sel].n} é o novo capitão.` : `${st.players[ui.sel].n} vai bater os pênaltis.`) : "Escolha removida: o jogo decide automaticamente."); ui.sel = null; save(true); return vElenco(); }
    const lb = e.target.closest("[data-list]");
    if (lb) { const p = P(+lb.dataset.list); const r = listForSale(st, p.id, !p.sale); toast(r.msg); if (r.ok) { st.news.unshift(r.msg); save(true); } return render(); }
    const sb = e.target.closest("[data-sell]"), rb = e.target.closest("[data-renew]"), mv = e.target.closest("[data-moveto]");
    if (mv) { moveTo(mv.dataset.moveto); return vElenco(); }
    const rs = e.target.closest("[data-resc]"); if (rs) { const p = P(+rs.dataset.resc), fee = rescindCost(st, p); return confirmBox(`Rescindir o contrato de ${p.n}? Faltam ${money(remainingWages(st, p))} em salários (contrato até ${p.ct}). A multa é de 50%: ${money(fee)}. Ele sai do clube e vira jogador livre.`, () => { const r = rescindPlayer(st, p.id); toast(r.msg); if (r.ok) save(true); render(); }); }
    if (sb) { const p = P(+sb.dataset.sell); return confirmBox(`Vender ${p.n} por cerca de ${money(Math.round(p.val * 0.85))}?`, () => { const r = sellPlayer(st, p.id); toast(r.msg); if (r.ok) { st.news.unshift(r.msg); save(true); } render(); }); }
    if (rb) {
      const p = P(+rb.dataset.renew), { sal, fee } = renewCost(p);
      modal(`<p style="font-size:18px">Renovar com <b>${esc(p.n)}</b>?</p><p>Novo salário: ${money(sal)}/mês · Luvas: ${money(fee)}</p>
        <div class="row">${[1, 2, 3].map(y => `<button class="${y === 2 ? "gold" : "ghost"}" data-y="${y}">${y} temporada${y > 1 ? "s" : ""}</button>`).join("")}<button class="ghost" id="cn">Cancelar</button></div>`);
      $("cn").onclick = closeModal;
      return $("modalbody").querySelectorAll("[data-y]").forEach(b => b.onclick = () => { closeModal(); const r = renewPlayer(st, p.id, +b.dataset.y); toast(r.msg); if (r.ok) save(true); render(); });
    }
    const vs = e.target.closest("[data-vac]");
    if (vs) { const v = st.vac[+vs.dataset.vac]; if (!ui.sel) return vacPicker(+vs.dataset.vac); const id = ui.sel;
      if (!available(P(id))) { ui.sel = null; toast("Jogador lesionado ou suspenso não pode ser relacionado."); return vElenco(); }
      if (st.lineup.includes(id)) { st.tactic[id] = { x: v.x, y: v.y }; st.vac.splice(+vs.dataset.vac, 1); st.vac.push({ x: (st.tactic[id] || v).x, y: v.y }); }
      else { st.bench = st.bench.filter(x => x !== id); st.lineup.push(id); st.tactic[id] = { x: v.x, y: v.y }; st.vac.splice(+vs.dataset.vac, 1); }
      ui.sel = null; save(true); return vElenco(); }
    // toque fora de um jogador (no gramado ou em área vazia) fecha a ficha e desfaz a seleção
    if (ui.sel && !e.target.closest(".tok[data-tok], .selbar, [data-pid], button, select, input, label, a, summary")) { ui.sel = null; return vElenco(); }
    if (e.target.closest(".tpitch")) return;
    const pr = e.target.closest("[data-pid]"); if (!pr) return;
    const id = +pr.dataset.pid;
    if (!ui.sel) ui.sel = id; else if (ui.sel === id) ui.sel = null; else swap(ui.sel, id);
    vElenco();
  };
}

// toque na posição vaga: lista de quem pode entrar (mesma função primeiro)
function vacPicker(i) {
  const v = st.vac[i]; if (!v) return; const r = roleAt(v.x, v.y), c = club(st.userClub), P = id => st.players[id];
  const cand = c.pids.map(P).filter(p => !p.v && !p.base && available(p) && !st.lineup.includes(p.id))
    .sort((a, b) => (b.p === r) - (a.p === r) || effF(b) - effF(a));
  modal(`<h3>Quem entra como ${esc(POS_LONG[r] || r)}?</h3><div class="vplist">${cand.map(p => `<button class="vpi${p.p === r ? " same" : ""}" data-vp="${p.id}">${posTag(p.p)}<span><b>${esc(p.n)}</b><small>força ${p.f} · ${cond(p)}% · ${p.a} anos${st.bench.includes(p.id) ? " · banco" : ""}</small></span></button>`).join("") || '<p class="mute">Nenhum jogador disponível.</p>'}</div>
    <div class="row" style="margin-top:10px"><button class="ghost" id="vpx">Cancelar</button></div>`);
  $("vpx").onclick = closeModal;
  $("modalbody").querySelectorAll("[data-vp]").forEach(b => b.onclick = () => {
    const id = +b.dataset.vp; st.bench = st.bench.filter(x => x !== id); st.lineup.push(id); st.tactic[id] = { x: v.x, y: v.y }; st.vac.splice(i, 1);
    closeModal(); save(true); toast(`${P(id).n} entrou na escalação.`); vElenco();
  });
}
// ---------- Central de campeonatos (Classificação) ----------
const HUB = () => $("hub") || $("view");
function compList() {
  const cc = ui.country || "BRA";
  const R = st.regs || [];
  if (cc === "CONT") return CONT_LIST.filter(([k]) => contHas(k)).concat(R.some(d => d.type === "CWC") ? [["CWC", "Mundial de Clubes"]] : []);
  if (cc !== "BRA") return leaguesOf(cc).filter(k => st.divisions[k] && st.divisions[k].length).map(k => [k, LG[k].name]).concat(R.filter(d => d.cc === cc).map(d => [d.key, d.name]));
  const L = [["A", "Série A"], ["B", "Série B"], ["C", "Série C"], ["D", "Série D"]];
  if (st.ko.CDB) L.push(["CDB", "Copa do Brasil"]); if (st.ko.SUP) L.push(["SUP", "Supercopa Rei"]);
  if (R.some(d => d.type === "E")) L.push(["EST", "Estaduais"]); if (R.some(d => d.type === "R")) L.push(["REG", "Regionais"]);
  return L;
}
const WKO = ["_KO", "_F", "_PO", "_RPO"];
// ---------- Competições continentais ----------
const CONT_LIST = [["LIB", "Libertadores"], ["SUL", "Sul-Americana"], ["UCL", "Champions League"], ["UEL", "Europa League"], ["UECL", "Conference League"], ["REC", "Recopa"], ["USC", "Supercopa da UEFA"], ["INT", "Intercontinental"]];
const CONT_LK = { LIB: "LIB_G", SUL: "SUL_G", UCL: "UCL_L", UEL: "UEL_L", UECL: "UECL_L" };
const CONT_KOS = { LIB: ["LIB_Q", "LIB"], SUL: ["SUL_Q", "SUL_PO", "SUL"], UCL: ["UCL_PO", "UCL"], UEL: ["UEL_PO", "UEL"], UECL: ["UECL_PO", "UECL"], REC: ["REC"], USC: ["USC"], INT: ["INT"] };
const CONT_INFO = {
  LIB_Q: "Pré-Libertadores: três fases eliminatórias de ida e volta. Os 4 vencedores da 3ª fase vão à fase de grupos; os 4 eliminados na 3ª fase vão para a Sul-Americana.",
  LIB: "32 clubes em 8 grupos de 4 (ida e volta). Os 2 primeiros de cada grupo vão às oitavas; o 3º colocado cai para os playoffs da Sul-Americana. Mata-mata de ida e volta e final em jogo único. O campeão disputa a Copa Intercontinental e a Recopa.",
  SUL_Q: "Primeira fase: clubes do mesmo país (exceto Brasil e Argentina) se enfrentam em ida e volta. Os 16 vencedores vão à fase de grupos.",
  SUL_PO: "Playoffs: os 2º colocados dos grupos enfrentam os 3º colocados da Libertadores, em ida e volta. Os vencedores vão às oitavas.",
  SUL: "8 grupos de 4. Os líderes vão direto às oitavas; os 2º colocados jogam os playoffs contra clubes vindos da Libertadores. Final em jogo único. O campeão vai à Libertadores do ano seguinte.",
  UCL: "Fase de liga com 36 clubes: cada um faz 8 jogos (4 em casa, 4 fora) contra adversários diferentes, sem enfrentar clubes do mesmo país. Do 1º ao 8º: oitavas. Do 9º ao 24º: playoffs de ida e volta. Do 25º ao 36º: eliminados. Final em jogo único.",
  UEL: "Mesmo formato da Champions: fase de liga com 36 clubes e 8 jogos; 1º a 8º nas oitavas, 9º a 24º nos playoffs. Final em jogo único.",
  UECL: "Fase de liga com 36 clubes e 6 jogos cada; 1º a 8º nas oitavas, 9º a 24º nos playoffs. Final em jogo único.",
  REC: "Recopa Sul-Americana: campeão da Libertadores contra o campeão da Sul-Americana, em ida e volta.",
  USC: "Supercopa da UEFA: campeão da Champions contra o campeão da Europa League, em jogo único.",
  INT: "Copa Intercontinental: campeão da Libertadores contra o campeão da Champions League, em jogo único em campo neutro.",
};
["UCL_PO", "UEL_PO", "UECL_PO"].forEach(k => { CONT_INFO[k] = "Playoffs: do 9º ao 16º da fase de liga contra os clubes do 17º ao 24º, em ida e volta. O mais bem colocado decide em casa."; });
function contHas(k) { return !!(st.fixtures[CONT_LK[k]] || (CONT_KOS[k] || []).some(x => st.ko[x])); }
function contNote(k) { return { LIB_G: "Os 2 primeiros de cada grupo (verde) vão às oitavas; o 3º (azul) vai aos playoffs da Sul-Americana.", SUL_G: "O líder de cada grupo (verde) vai às oitavas; o 2º (azul) joga os playoffs contra um 3º colocado da Libertadores.", UCL_L: CONT_INFO.UCL, UEL_L: CONT_INFO.UEL, UECL_L: CONT_INFO.UECL }[k] || ""; }
function contZone(k) { return { LIB_G: i => i < 2 ? "zone-up" : i === 2 ? "zone-po" : "", SUL_G: i => i === 0 ? "zone-up" : i === 1 ? "zone-po" : "" }[k] || (i => i < 8 ? "zone-up" : i < 24 ? "zone-po" : ""); }
function vCont() {
  const b = ui.comp, LK = CONT_LK[b], kos = CONT_KOS[b].filter(k => st.ko[k]);
  if (ui.sub === "meus") return vMeusJogos();
  if (ui.sub === "jogos") { ui.rDiv = LK; ui.tView = "1"; return st.fixtures[LK] ? vRodada() : (HUB().innerHTML = `<div class="card"><p class="mute">A ${b === "LIB" || b === "SUL" ? "fase de grupos" : "fase de liga"} ainda não começou.</p></div>`); }
  if (ui.sub === "tabela" && LK) { if (!st.fixtures[LK]) return (HUB().innerHTML = `<div class="card"><div class="h">${esc(CONT_NAME[b])}</div><p class="mute">A fase de grupos começa na rodada 8, depois das fases preliminares. Veja os confrontos em "Mata-mata".</p></div>`); ui.tDiv = LK; return vTabela(); }
  if (!kos.length) return (HUB().innerHTML = `<div class="card"><p class="mute">O mata-mata começa quando terminar a ${b === "LIB" || b === "SUL" ? "fase de grupos" : "fase de liga"}.</p></div>`);
  ui.koKeys = kos; if (!kos.includes(ui.koKey)) ui.koKey = kos[kos.length - 1];
  return vCopa(true);
}
function worldPlayoffLabel(K) { const L = LG[K]; return L.fmt === "zonas" ? "Mata-mata" : L.fmt === "liguilla" ? "Liguilla" : L.fmt === "cuadr" ? "Final" : L.fmt === "zonasFinal" ? "Final" : L.po ? "Playoff de acesso" : L.rpo ? "Playoff de permanência" : null; }
function worldNote(K) {
  const L = LG[K], t1 = leaguesOf(L.c).find(k => LG[k].t === 1), t2 = leaguesOf(L.c).find(k => LG[k].t === 2 && st.divisions[k] && st.divisions[k].length);
  const fit = st.fixtures[K] && st.groups[K] ? "" : "";
  if (L.fmt === "zonas") return "Duas zonas, turno e returno dentro da zona. Os 8 melhores de cada zona vão ao mata-mata em jogo único (oitavas, quartas, semifinal e final). Os 2 piores na soma geral caem para a Primera Nacional.";
  if (L.fmt === "zonasFinal") return "Duas zonas, turno e returno. Os líderes das zonas sobem para a Liga Profesional e decidem o título na final.";
  if (L.fmt === "liguilla") return "Turno único. Os 8 primeiros vão à liguilla, em ida e volta; nas quartas e semifinais o mais bem colocado avança com empate no agregado.";
  if (L.fmt === "cuadr") return "Turno único. Os 8 primeiros vão a dois quadrangulares (ida e volta); os líderes fazem a final.";
  if (L.t === 2) return `Turno e returno. Os ${L.up} primeiros sobem para a ${DIV_NAME[t1]}${L.po ? "; do 3º ao 6º, playoff (semifinais de ida e volta e final) por mais uma vaga" : ""}${LG[t1].rpo ? "; o 3º disputa playoff contra o antepenúltimo da elite" : ""}.`;
  const base = `Turno e returno. Campeão em amarelo.`;
  if (!t2) return base + " (A segunda divisão deste país ainda não está no jogo, então não há rebaixamento.)";
  return base + ` Os ${L.down} últimos caem para a ${DIV_NAME[t2]}${L.rpo ? `; o ${st.divisions[K].length - L.down}º disputa playoff de permanência contra o 3º da ${DIV_NAME[t2]}` : ""}.`;
}
function worldKOKeys(K) { return WKO.map(s => K + s).filter(k => st.ko[k]); }
function vCamp() {
  ui.country = ui.country || club(st.userClub).cc || "BRA";
  const CT = ui.country === "CONT";
  let comps = compList(); if (!comps.length) { ui.country = "BRA"; comps = compList(); }
  if (!ui.comp || !comps.some(([k]) => k === ui.comp)) ui.comp = comps.some(([k]) => k === club(st.userClub).div) ? club(st.userClub).div : comps[0][0];
  const W = isWorldKey(ui.comp) && !String(ui.comp).startsWith("NC_");
  const cupNote = !st.ko.CDB ? `<p class="mute" style="margin:0">A Copa do Brasil e a Supercopa entram a partir da próxima temporada neste save (ele começou antes das copas existirem no jogo). Numa carreira nova, elas já aparecem desde a 1ª rodada.</p>` : "";
  const cup = ui.comp === "CDB" || ui.comp === "SUP";
  const subs = CT ? (CONT_LK[ui.comp] ? [["tabela", ui.comp === "LIB" || ui.comp === "SUL" ? "Fase de grupos" : "Fase de liga"], ["jogos", "Jogos e resultados"], ["playoff", "Mata-mata"], ["meus", "Meus jogos"]] : [["playoff", "Final"], ["meus", "Meus jogos"]]) : cup ? [["tabela", "Chaveamento"], ["artilharia", "Artilharia"], ["meus", "Meus jogos"]] : [["tabela", "Tabela"], ["jogos", "Jogos e resultados"], ["playoff", W ? worldPlayoffLabel(ui.comp) : ui.comp === "D" ? "Mata-mata" : ui.comp === "C" ? "Final" : ui.comp === "B" ? "Playoffs" : null], ["artilharia", "Artilharia"], ["meus", "Meus jogos"]].filter(x => x[1]);
  if (ui.comp === "SUP" && !CT) subs.splice(1, 1);
  const RGC = ui.comp === "EST" || ui.comp === "REG" || ui.comp === "CWC" || String(ui.comp).startsWith("NC_");
  if (!RGC && !subs.some(([k]) => k === ui.sub)) ui.sub = "tabela";
  $("view").innerHTML = `<div class="camphead"><div class="comps" data-pick="Campeonato">${countrySelect("campcc", ui.country, true)}${comps.map(([k, l]) => `<button class="${k === ui.comp ? "on" : ""}" data-comp="${k}">${l}</button>`).join("")}</div>
    <div class="subs">${subs.map(([k, l]) => `<button class="${k === ui.sub ? "on" : ""}" data-sub="${k}">${l}</button>`).join("")}</div>${cupNote}</div><div id="hub"></div>`;
  $("view").querySelectorAll("[data-comp]").forEach(b => b.onclick = () => { ui.comp = b.dataset.comp; ui.tGroup = null; ui.tView = "1"; ui.rRound = null; vCamp(); });
  $("campcc").onchange = e => { ui.country = e.target.value; ui.comp = null; ui.tGroup = null; ui.tView = "1"; ui.rRound = null; vCamp(); };
  if (ui.comp === "EST" || ui.comp === "REG" || ui.comp === "CWC" || String(ui.comp).startsWith("NC_")) return vReg();
  if (CT) { $("view").querySelectorAll("[data-sub]").forEach(b => b.onclick = () => { ui.sub = b.dataset.sub; vCamp(); }); return vCont(); }
  if (!st.fixtures[ui.comp] && !cup) { HUB().innerHTML = `<div class="card"><p class="mute">Esta liga começa na próxima temporada neste save.</p></div>`; return; }
  $("view").querySelectorAll("[data-sub]").forEach(b => b.onclick = () => { ui.sub = b.dataset.sub; vCamp(); });
  if (ui.sub === "meus") return vMeusJogos();
  if (cup) { ui.koKeys = null; ui.koKey = ui.comp; ui.aDiv = "CUP"; return ui.sub === "artilharia" ? vArt() : vCopa(true); }
  ui.tDiv = ui.rDiv = ui.aDiv = ui.comp;
  if (ui.sub === "jogos") return vRodada();
  if (ui.sub === "artilharia") return vArt();
  if (ui.sub === "playoff" && W) { const keys = worldKOKeys(ui.comp); if (!keys.length) return (HUB().innerHTML = `<div class="card"><p class="mute">${esc(worldPlayoffLabel(ui.comp))}: começa quando terminar a fase de liga.</p></div>`); ui.koKeys = keys; if (!keys.includes(ui.koKey)) ui.koKey = keys[keys.length - 1]; return vCopa(true); }
  if (ui.sub === "playoff") { ui.koKeys = null; ui.koKey = { B: "BPO", C: "CF", D: "DKO" }[ui.comp]; return st.ko[ui.koKey] ? vCopa(true) : (HUB().innerHTML = `<div class="card"><p class="mute">${ui.comp === "D" ? "O mata-mata começa depois da fase de grupos." : ui.comp === "C" ? "A final acontece depois da 2ª fase." : "Os playoffs acontecem depois da 38ª rodada."}</p></div>`); }
  return vTabela();
}
// ---------- Estaduais, regionais, copas nacionais de fora e Mundial ----------
function regListFor(comp) { const R = st.regs || []; return comp === "EST" ? R.filter(d => d.type === "E").sort((a, b) => a.name.localeCompare(b.name)) : comp === "REG" ? R.filter(d => d.type === "R") : R.filter(d => d.key === comp); }
function regHas(d, id) { if (d.lg && st.groups[d.lg] && st.groups[d.lg].flat().includes(id)) return true; const ko = st.ko[d.ko]; return !!ko && ko.phases.some(p => (p.entrants || []).includes(id) || (p.pairs || []).flat().includes(id) || (p.ties || []).some(t => t.h === id || t.a === id)); }
function vReg() {
  const L = regListFor(ui.comp), me = st.userClub; if (!L.length) { HUB().innerHTML = '<div class="card"><p class="mute">Sem esta competição nesta temporada.</p></div>'; return; }
  if (!ui.regKey || !L.some(d => d.key === ui.regKey)) ui.regKey = (L.find(d => regHas(d, me)) || L.find(d => d.uf && d.uf === club(me).uf) || L[0]).key;
  const d = L.find(x => x.key === ui.regKey), subs = d.lg ? [["tabela", d.type === "E" ? "Tabela" : "Fase de grupos"], ["playoff", "Mata-mata"], ["meus", "Meus jogos"]] : [["playoff", "Chaveamento"], ["meus", "Meus jogos"]];
  if (!subs.some(([k]) => k === ui.sub)) ui.sub = subs[0][0];
  const sel = L.length > 1 ? `<select id="regsel" aria-label="Competição">${L.map(x => `<option value="${x.key}" ${x.key === d.key ? "selected" : ""}>${esc(x.name)}${regHas(x, me) ? " · seu" : ""}</option>`).join("")}</select>` : "";
  const sub = $("view").querySelector(".subs"); sub.innerHTML = sel + subs.map(([k, l]) => `<button class="${k === ui.sub ? "on" : ""}" data-sub="${k}">${l}</button>`).join("");
  sub.querySelectorAll("[data-sub]").forEach(b => b.onclick = () => { ui.sub = b.dataset.sub; vCamp(); });
  $("regsel") && ($("regsel").onchange = e => { ui.regKey = e.target.value; ui.tGroup = null; vCamp(); });
  if (ui.sub === "meus") return vMeusJogos();
  if (ui.sub === "tabela") { ui.tDiv = d.lg; ui.tView = "1"; return vTabela(); }
  if (!st.ko[d.ko]) return (HUB().innerHTML = `<div class="card"><div class="h">${esc(d.name)}</div><p class="mute">O mata-mata começa quando terminar a ${d.type === "E" ? "fase de classificação" : "fase de grupos"}.</p><p class="mute">${esc(d.info || "")}</p></div>`);
  ui.koKeys = [d.ko]; ui.koKey = d.ko; vCopa(true);
  HUB().insertAdjacentHTML("beforeend", `<p class="mute" style="margin:8px 4px">${esc(d.info || "")}</p>`);
}
// todos os jogos do seu clube na temporada: já jogados e próximos
function vMeusJogos() {
  const me = st.userClub, rows = [];
  for (const key in st.fixtures) st.fixtures[key].forEach((games, i) => games.forEach(([h, a]) => {
    if (h !== me && a !== me) return; const r = st.lgOffset[key] + i, res = (st.results[key][i] || []).find(m => m.h === h && m.a === a);
    rows.push({ r, comp: `${COMP_NAME[key]} · rodada ${lgRoundNo(st, key, i)}`, h, a, res });
  }));
  for (const k in st.ko) { const ko = st.ko[k]; ko.phases.forEach(ph => (ph.ties || []).forEach(t => { if (t.h !== me && t.a !== me) return;
    ph.rounds.forEach((r, leg) => { const [h, a] = leg === 0 ? [t.h, t.a] : [t.a, t.h]; rows.push({ r, comp: `${COMP_NAME[k]} · ${ph.name}${ph.legs === 2 ? (leg ? " · volta" : " · ida") : ""}`, h, a, res: t.legs[leg] }); }); })); }
  rows.sort((x, y) => x.r - y.r);
  const opp = x => x.h === me ? x.a : x.h;
  HUB().innerHTML = `<div class="card"><div class="h">Meus jogos em ${st.season}</div>
    <div class="scroll"><table class="mj"><thead><tr><th class="n">Rod.</th><th>Competição</th><th>Adversário</th><th></th><th class="n">Placar</th></tr></thead><tbody>
    ${rows.map(x => { const gf = x.res ? (x.h === me ? x.res.hg : x.res.ag) : null, ga = x.res ? (x.h === me ? x.res.ag : x.res.hg) : null, o = club(opp(x)), cls = x.res ? (gf > ga ? "V" : gf < ga ? "D" : "E") : "";
      return `<tr class="${x.r === st.round && !x.res ? "me" : ""}"><td class="n">${x.r + 1}</td><td>${esc(x.comp)}</td><td><span class="row clk" data-club="${o.id}" style="gap:8px;flex-wrap:nowrap">${badge(o, 22)}${esc(o.name)}</span></td><td class="mute">${x.h === me ? "casa" : "fora"}</td>
        <td class="n">${x.res ? `<span class="frm"><i class="${cls}">${cls}</i></span> <b>${gf} × ${ga}</b>${x.res.pen ? ` <small class="mute">pên</small>` : ""}` : '<span class="mute">a jogar</span>'}</td></tr>`; }).join("") || '<tr><td colspan="5" class="mute">Nenhum jogo marcado ainda.</td></tr>'}
    </tbody></table></div><p class="mute">Jogos de mata-mata aparecem quando os confrontos são definidos.</p></div>`;
}
// ---------- Classificação ----------
function vTabela() {
  const d = ui.tDiv; ui.tView = ui.tView || "1";
  const me = st.userClub;
  let groups = null, key = d, note = "", zc = () => "";
  const CK = isContKey(d), W = !CK && isWorldKey(d), c2 = W ? d + "_C2" : "C2";
  if (CK && st.groups[d] && st.groups[d].length > 1) groups = st.groups[d];
  if (CK) { zc = contZone(d); note = contNote(d); }
  if (W && ui.tView === "2" && st.fixtures[c2]) { key = c2; groups = st.groups[c2]; }
  else if (CK) {}
  else if (W && st.groups[d] && st.groups[d].length > 1) groups = st.groups[d];
  else if (d === "C" && ui.tView === "2" && st.fixtures.C2) { key = "C2"; groups = st.groups.C2; }
  else if (d === "C" && st.groups.C.length > 1) groups = st.groups.C;
  else if (d === "D") groups = st.groups.D;
  else if (st.groups[d] && st.groups[d].length > 1) groups = st.groups[d];
  if (groups && (ui.tGroup == null || ui.tGroup >= groups.length || ui.tGroupKey !== key)) { const g = groups.findIndex(x => x.includes(me)); ui.tGroup = g >= 0 ? g : 0; ui.tGroupKey = key; }
  const ids = groups ? groups[ui.tGroup] : null, t = table(st, key, ids), n = t.length;
  if (W) { const L = LG[d], z = zones(st, d); note = worldNote(d);
    if (key === c2) zc = i => i === 0 ? "zone-up" : "";
    else if (L.fmt === "zonas" || L.fmt === "liguilla" || L.fmt === "cuadr") zc = i => i < 8 ? "zone-up" : !groups && i >= n - z.down ? "zone-down" : "";
    else if (L.fmt === "zonasFinal") zc = i => i === 0 ? "zone-up" : "";
    else zc = i => L.t === 1 && i === 0 ? "zone-title" : i < z.up ? "zone-up" : i < z.up + z.po ? "zone-po" : i >= n - z.down ? "zone-down" : ""; }
  const RG = (st.regs || []).find(x => x.lg === d); if (RG) { zc = i => i < RG.q ? "zone-up" : ""; note = RG.info + (RG.q ? " Classificados em verde." : ""); }
  if (d === "A") { zc = i => i === 0 ? "zone-title" : i >= n - 4 ? "zone-down" : ""; note = "Campeão em amarelo; os 4 últimos caem para a Série B."; }
  if (d === "B") { zc = i => i < 2 ? "zone-up" : i < 6 ? "zone-po" : i >= n - 4 ? "zone-down" : ""; note = "1º e 2º sobem direto. Do 3º ao 6º: playoffs de ida e volta (3º × 6º e 4º × 5º; o mais bem colocado passa com empate no agregado). Os 4 últimos caem."; }
  if (key === "C") { const two = st.groups.C.length > 1, dn = two ? 3 : 2; zc = i => (two ? i < 4 : i < 8) ? "zone-up" : i >= n - dn ? "zone-down" : ""; note = two ? "Os 4 primeiros de cada grupo vão à 2ª fase; os 3 últimos de cada grupo caem." : "Turno único. Os 8 primeiros vão à 2ª fase (dois grupos de 4); os 2 últimos caem para a Série D."; }
  if (key === "C2") { zc = i => i < 2 ? "zone-up" : ""; note = "Turno e returno. Os 2 primeiros de cada grupo sobem para a Série B; os líderes decidem o título."; }
  if (d === "D") { zc = i => i < 4 ? "zone-up" : ""; note = "Os melhores de cada grupo vão ao mata-mata (ida e volta). Os 4 semifinalistas sobem, e os eliminados nas quartas disputam 2 vagas nos playoffs. Veja em Copas e mata-matas."; }
  const views = W && st.fixtures[c2] ? `<select id="tview"><option value="1" ${ui.tView !== "2" ? "selected" : ""}>1ª fase</option><option value="2" ${ui.tView === "2" ? "selected" : ""}>Quadrangulares</option></select>` : d === "C" ? `<select id="tview"><option value="1" ${ui.tView === "1" ? "selected" : ""}>1ª fase</option>${st.fixtures.C2 ? `<option value="2" ${ui.tView === "2" ? "selected" : ""}>2ª fase</option>` : ""}</select>` : "";
  HUB().innerHTML = `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="h" style="margin:0">${CK ? esc(COMP_NAME[d]) : "Classificação · " + esc(divFull(d) || COMP_NAME[d] || d)}</div>
    <div class="row">${views}${groups ? `<select id="tgrp">${groups.map((g, i) => `<option value="${i}" ${i === ui.tGroup ? "selected" : ""}>${CK || RG ? "Grupo " + "ABCDEFGH"[i] : W && key === d ? "Zona " + "AB"[i] : "Grupo " + (i + 1)}${d === "D" ? ` (${esc(club(g[0]).uf)})` : ""}${g.includes(me) ? " · seu" : ""}</option>`).join("")}</select>` : ""}</div></div>
    <div class="scroll"><table><thead><tr><th class="n">#</th><th>Clube</th><th class="n">P</th><th class="n">J</th><th class="n">V</th><th class="n">E</th><th class="n">D</th><th class="n">GP</th><th class="n">GC</th><th class="n">SG</th><th>Últimos</th></tr></thead><tbody>
    ${t.map((x, i) => { const c = club(x.id); return `<tr class="${x.id === me ? "me" : ""}"><td class="n ${zc(i)}">${i + 1}</td><td><span class="row clk" data-club="${x.id}" style="gap:8px;flex-wrap:nowrap">${badge(c, 22)}${esc(c.name)}${CK ? ` <small class="mute">${esc(COUNTRY[c.cc] || "")}</small>` : ""}</span></td><td class="n"><b>${x.P}</b></td><td class="n">${x.J}</td><td class="n">${x.V}</td><td class="n">${x.E}</td><td class="n">${x.D}</td><td class="n">${x.GP}</td><td class="n">${x.GC}</td><td class="n">${x.SG}</td><td><span class="frm">${x.last.map(r => `<i class="${r}">${r}</i>`).join("")}</span></td></tr>`; }).join("")}
    </tbody></table></div><p class="mute" style="margin-top:10px">${note}</p>
    ${W ? ["_PO", "_RPO"].map(x => st.ko[d + x] ? `<div class="h" style="font-size:20px;margin-top:14px">${esc(COMP_NAME[d + x])}</div>${koBlock(st.ko[d + x])}` : "").join("") : ""}
    ${d === "B" && st.ko.BPO ? koBlock(st.ko.BPO) : ""}${d === "C" && st.ko.CF ? koBlock(st.ko.CF) : ""}</div>`;

  $("tview") && ($("tview").onchange = e => { ui.tView = e.target.value; ui.tGroup = null; vTabela(); });
  $("tgrp") && ($("tgrp").onchange = e => { ui.tGroup = +e.target.value; vTabela(); });
}
// ---------- Mata-matas ----------
function tieRow(t, legs) {
  const H = club(t.h), A = club(t.a), w = t.winner, me = st.userClub, l1 = t.legs[0], l2 = t.legs[1];
  let score = "×";
  if (legs === 1 && l1) score = `${l1.hg}-${l1.ag}`;
  if (legs === 2 && l1) score = `${l1.hg + (l2 ? l2.ag : 0)}-${l1.ag + (l2 ? l2.hg : 0)}`;
  const det = legs === 2 && l1 ? `<div class="mute tdet">ida ${l1.hg}-${l1.ag}${l2 ? ` · volta ${l2.ag}-${l2.hg}` : ""}${t.pen ? ` · pên ${t.pen[0]}-${t.pen[1]}` : ""}</div>` : t.pen ? `<div class="mute tdet">pênaltis ${t.pen[0]}-${t.pen[1]}</div>` : "";
  const sty = id => `${id === w ? "font-weight:800;" : w ? "opacity:.6;" : ""}${id === me ? "color:var(--blue);" : ""}`;
  return `<div class="res"><div class="t clk" data-club="${t.h}" style="${sty(t.h)}">${esc(H.name)} ${badge(H, 22)}</div><div class="r" ${!l1 ? 'style="background:var(--line);color:var(--ink)"' : ""}>${score}</div><div class="t clk" data-club="${t.a}" style="${sty(t.a)}">${badge(A, 22)} ${esc(A.name)}</div></div>${det}`;
}
// ---------- Chaveamento com a taça no meio ----------
const TROPHY = `<svg class="trophy" viewBox="0 0 120 150" aria-hidden="true"><defs><linearGradient id="tg" x1="0" x2="1"><stop offset="0" stop-color="#b8860b"/><stop offset=".45" stop-color="#ffe066"/><stop offset="1" stop-color="#c9971c"/></linearGradient></defs>
  <path d="M30 12h60v28c0 22-13 38-30 42-17-4-30-20-30-42z" fill="url(#tg)" stroke="#8a6508" stroke-width="2"/>
  <path d="M30 20H12c0 22 10 32 22 34M90 20h18c0 22-10 32-22 34" fill="none" stroke="url(#tg)" stroke-width="7" stroke-linecap="round"/>
  <rect x="53" y="82" width="14" height="22" fill="url(#tg)" stroke="#8a6508" stroke-width="2"/><path d="M38 104h44l6 16H32z" fill="url(#tg)" stroke="#8a6508" stroke-width="2"/>
  <rect x="26" y="120" width="68" height="18" rx="3" fill="#3a2a10"/><rect x="40" y="125" width="40" height="8" rx="2" fill="url(#tg)"/><path d="M42 22c2 14 6 24 14 30" fill="none" stroke="#fff6c2" stroke-width="3" opacity=".7" stroke-linecap="round"/></svg>`;
function bracketStart(ko) { // começa na última fase com clubes novos, com no máximo 16 duelos
  let lastEntr = 0; ko.phases.forEach((p, i) => { if (p.entrants.length) lastEntr = i; });
  return Math.max(lastEntr, ko.phases.length - 5, 0);
}
function bracketHTML(ko) {
  const s = bracketStart(ko), phases = ko.phases.slice(s), me = st.userClub;
  const nFirst = Math.pow(2, phases.length - 1);
  const tieBox = (ph, pi, ti) => {
    const t = ph.ties && ph.ties[ti];
    if (!t) return `<div class="bt empty"><span>A definir</span><span>A definir</span></div>`;
    const l1 = t.legs[0], l2 = t.legs[1];
    const ah = l1 ? l1.hg + (l2 ? l2.ag : 0) : "", aa = l1 ? l1.ag + (l2 ? l2.hg : 0) : "";
    const line = (id, g) => `<span class="${t.winner === id ? "w" : t.winner ? "l" : ""} ${id === me ? "me" : ""}">${badge(club(id), 18)}<em>${esc(club(id).short)}</em><b>${g}</b></span>`;
    return `<button class="bt" data-tie="${ko.key}|${s + pi}|${ti}" title="${esc(club(t.h).name)} × ${esc(club(t.a).name)}">${line(t.h, ah)}${line(t.a, aa)}${t.pen ? `<small>pên ${t.pen[0]}-${t.pen[1]}</small>` : ""}</button>`;
  };
  const col = (pi, side) => { const ph = phases[pi], n = nFirst / Math.pow(2, pi), half = n / 2, from = side === "L" ? 0 : half;
    return `<div class="bcol"><div class="bph">${esc(ph.name)}</div><div class="bbox">${Array.from({ length: half }, (_, i) => tieBox(ph, pi, from + i)).join("")}</div></div>`; };
  const last = phases.length - 1, fin = phases[last];
  const left = Array.from({ length: last }, (_, i) => col(i, "L")).join(""), right = Array.from({ length: last }, (_, i) => col(last - 1 - i, "R")).join("");
  const champ = ko.champion ? `<div class="bchamp">${badge(club(ko.champion), 40)}<b>${esc(club(ko.champion).name)}</b><small>campeão</small></div>` : `<div class="bchamp mute"><small>Campeão a definir</small></div>`;
  return `<div class="bracket scroll"><div class="bgrid">${left}<div class="bcol center">${TROPHY}${champ}<div class="bph">${esc(fin.name)}</div>${tieBox(fin, last, 0)}</div>${right}</div></div>
    <p class="mute">Clique num duelo para ver os jogos de ida e volta.</p>`;
}
function tieModal(key, pi, ti) {
  const ko = st.ko[key], ph = ko.phases[pi], t = ph.ties[ti];
  const leg = (r, i) => r ? `<div class="legbox"><div class="mute">${ph.legs === 2 ? (i === 0 ? "Ida" : "Volta") : "Jogo único"} · rodada ${ph.rounds[i] + 1}</div>${resRow(r)}${evLine(r)}</div>` : `<div class="legbox"><div class="mute">${ph.legs === 2 ? (i === 0 ? "Ida" : "Volta") : "Jogo único"} · rodada ${ph.rounds[i] + 1}</div><p>A jogar.</p></div>`;
  const l1 = t.legs[0], l2 = t.legs[1], ah = l1 ? l1.hg + (l2 ? l2.ag : 0) : 0, aa = l1 ? l1.ag + (l2 ? l2.hg : 0) : 0;
  modal(`<div class="row" style="justify-content:space-between"><h2 style="font-size:26px">${esc(ko.name)} · ${esc(ph.name)}</h2><button class="ghost" id="tmclose">Fechar</button></div>
    <div class="fx"><div class="tm clk" data-club="${t.h}">${badge(club(t.h), 50)}${esc(club(t.h).name)}</div><div class="vs">${l1 ? `${ah} × ${aa}` : "×"}</div><div class="tm clk" data-club="${t.a}">${badge(club(t.a), 50)}${esc(club(t.a).name)}</div></div>
    ${ph.legs === 2 && l1 ? `<p class="mute" style="text-align:center;margin-top:-6px">Placar agregado${t.pen ? ` · pênaltis ${t.pen[0]}-${t.pen[1]}` : ""}</p>` : t.pen ? `<p class="mute" style="text-align:center">Pênaltis ${t.pen[0]}-${t.pen[1]}</p>` : ""}
    ${ph.rounds.map((r, i) => leg(t.legs[i], i)).join("")}
    ${t.winner ? `<p style="font-weight:700;text-align:center">${esc(club(t.winner).name)} avançou.</p>` : ""}`);
  $("tmclose").onclick = closeModal;
}
document.addEventListener("click", e => { const b = e.target.closest("[data-tie]"); if (b) { const [k, pi, ti] = b.dataset.tie.split("|"); tieModal(k, +pi, +ti); } });
function koBlock(ko, filter) {
  return ko.phases.map((ph, i) => {
    if (!ph.ties) return `<details class="kph"><summary>${esc(ph.name)} · rodada ${ph.rounds.map(r => r + 1).join(" e ")}${ph.entrants.length ? ` · entram ${ph.entrants.length} clubes` : ""}</summary><p class="mute">Confrontos definidos quando a fase começar.</p></details>`;
    const ties = ph.ties, show = filter ? ties.filter(filter) : ties;
    const open = i === ko.cur || (ko.done && i === ko.phases.length - 1) || ties.some(t => t.h === st.userClub || t.a === st.userClub);
    return `<details class="kph" ${open ? "open" : ""}><summary>${esc(ph.name)} · rodada ${ph.rounds.map(r => r + 1).join(" e ")} · ${ph.legs === 2 ? "ida e volta" : "jogo único"} · ${ties.length} confronto${ties.length > 1 ? "s" : ""}</summary>
      ${show.map(t => tieRow(t, ph.legs)).join("")}${show.length < ties.length ? `<p class="mute">Mostrando ${show.length} de ${ties.length}: o seu jogo e os de clubes das Séries A e B.</p>` : ""}</details>`;
  }).join("") + (ko.champion ? `<p style="font-size:20px;margin:10px 0 0">${badge(club(ko.champion), 30)} <b>${esc(club(ko.champion).name)}</b> é o campeão!</p>` : "");
}
function vCopa(fromHub) {
  const keys = ui.koKeys || ["CDB", "SUP", "BPO", "CF", "DKO", "DPO"].filter(k => st.ko[k]);
  if (!keys.length) { HUB().innerHTML = `<div class="card"><div class="h">Copas e mata-matas</div><p>As copas começam na próxima temporada.</p></div>`; return; }
  if (!keys.includes(ui.koKey)) ui.koKey = keys[0];
  const ko = st.ko[ui.koKey], me = st.userClub;
  const big = isContKey(ui.koKey) ? null : t => t.h === me || t.a === me || ["A", "B"].includes(club(t.h).div) || ["A", "B"].includes(club(t.a).div);
  const info = { CDB: "128 clubes. As quatro primeiras fases são em jogo único (o clube de divisão inferior joga em casa); da 5ª fase às semifinais, ida e volta; final em jogo único. Os clubes da Série A entram na 5ª fase. Empate no agregado vai para os pênaltis.", SUP: "Campeão brasileiro contra o campeão da Copa do Brasil, em jogo único.", BPO: "3º × 6º e 4º × 5º da Série B, ida e volta. Os vencedores sobem; empate no agregado classifica o mais bem colocado.", CF: "Final da Série C entre os líderes dos grupos da 2ª fase.", DKO: "Mata-mata da Série D, ida e volta. Os 4 semifinalistas sobem para a Série C.", DPO: "Os eliminados nas quartas da Série D disputam 2 vagas na Série C." }[ui.koKey] || CONT_INFO[ui.koKey] || (isWorldKey(ui.koKey) ? worldNote(baseKey(ui.koKey)) : "");
  HUB().innerHTML = `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="h" style="margin:0">${esc(ko.name)} ${st.season}</div>${ui.koKeys && keys.length > 1 ? `<select id="kosel">${keys.map(k => `<option value="${k}" ${k === ui.koKey ? "selected" : ""}>${esc(COMP_NAME[k])}</option>`).join("")}</select>` : ""}</div>
    <p class="mute" style="margin-top:0">${info}${ui.koKey === "CDB" || isContKey(ui.koKey) ? ` Seu clube: ${esc(userKOStatus(st, ui.koKey) || "não disputa")}.` : ""}</p>
    ${ko.phases.length >= 2 && ko.phases[ko.phases.length - 1].name === "Final" ? (() => { const s = bracketStart(ko), early = { ...ko, phases: ko.phases.slice(0, s), champion: null };
        return (s > 0 ? `<div class="h" style="font-size:20px;margin-top:6px">Fases iniciais</div>${koBlock(early, ui.koKey === "CDB" ? big : null)}<div class="h" style="font-size:20px;margin-top:16px">Chaveamento</div>` : "") + bracketHTML(ko); })() : koBlock(ko)}</div>${ui.koKey === "DKO" && st.ko.DPO ? `<div class="card" style="margin-top:14px"><div class="h">${esc(COMP_NAME.DPO)}</div>${koBlock(st.ko.DPO)}</div>` : ""}`;
  $("kosel") && ($("kosel").onchange = e => { ui.koKey = e.target.value; vCopa(true); });

}

// ---------- Rodadas ----------
function vRodada() {
  const c2 = ui.rDiv === "C" ? "C2" : ui.rDiv + "_C2", d = ui.tView === "2" && st.fixtures[c2] ? c2 : ui.rDiv;
  if (!st.fixtures[d]) { HUB().innerHTML = '<div class="card"><p class="mute">Sem jogos nesta temporada.</p></div>'; return; }
  const nR = st.fixtures[d].length, off = st.lgOffset[d] || 0;
  if (ui.rRound == null || ui.rRoundDiv !== d) { ui.rRound = Math.max(0, Math.min(Math.max(0, (st.lastRound ?? 0) - off), nR - 1)); ui.rRoundDiv = d; }
  const r = ui.rRound, played = st.results[d][r] && st.results[d][r].length;
  const games = played ? st.results[d][r] : (st.fixtures[d][r] || []).map(([h, a]) => ({ h, a }));
  HUB().innerHTML = `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="h" style="margin:0">${esc(COMP_NAME[d])} · rodada ${r + 1} de ${nR}</div>
    <div class="row">${st.fixtures[c2] ? `<select id="rph"><option value="1" ${d !== c2 ? "selected" : ""}>1ª fase</option><option value="2" ${d === c2 ? "selected" : ""}>${c2 === "C2" ? "2ª fase" : "Quadrangulares"}</option></select>` : ""}<button class="ghost" id="rprev" ${r <= 0 ? "disabled" : ""}>Anterior</button><button class="ghost" id="rnext" ${r >= nR - 1 ? "disabled" : ""}>Próxima</button></div></div>
    ${games.map(m => played ? resRow(m) + evLine(m) : `<div class="res"><div class="t clk" data-club="${m.h}">${esc(club(m.h).name)} ${badge(club(m.h), 22)}</div><div class="r" style="background:var(--line);color:var(--ink)">×</div><div class="t clk" data-club="${m.a}">${badge(club(m.a), 22)} ${esc(club(m.a).name)}</div></div>`).join("") || '<p class="mute">Sem jogos.</p>'}
  </div>`;
  $("rph") && ($("rph").onchange = e => { ui.tView = e.target.value; ui.rRound = null; vRodada(); });
  $("rprev").onclick = () => { ui.rRound--; vRodada(); }; $("rnext").onclick = () => { ui.rRound++; vRodada(); };
}

// ---------- Artilharia ----------
function vArt() {
  const cup = ui.aDiv === "CUP", list = scorers(st, ui.aDiv, 25);
  HUB().innerHTML = `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="h" style="margin:0">Artilharia · ${cup ? "copas (Copa do Brasil e continentais)" : esc(divFull(ui.aDiv))}</div></div>
  ${list.length ? `<div class="scroll"><table><thead><tr><th class="n">#</th><th>Jogador</th><th>Clube</th><th class="n">Gols</th></tr></thead><tbody>${list.map((p, i) => `<tr class="${p.club === st.userClub ? "me" : ""}"><td class="n">${i + 1}</td><td class="${p.v ? "vac" : ""}">${esc(p.n)}</td><td><span class="row clk" data-club="${p.club}" style="gap:6px;flex-wrap:nowrap">${badge(club(p.club), 20)}${esc(club(p.club).name)}</span></td><td class="n"><b>${cup ? p.gc : p.g}</b></td></tr>`).join("")}</tbody></table></div>` : '<p class="mute">Ainda não houve gols.</p>'}</div>`;

}

// ---------- Mercado ----------
function vMercado() {
  const c = club(st.userClub), q = ui.mQ.toLowerCase(), max = parseFloat(ui.mMax) * 1000 || Infinity, freeMode = ui.mDiv === "L";
  const ids = freeMode ? null : new Set(st.divisions[ui.mDiv]);
  const AU = st.auctions || {}, W = windowInfo(st);
  const pool = freeMode ? st.free.map(id => st.players[id]).filter(p => p && !AU[p.id]) : Object.values(st.players).filter(p => p.club && !p.base && ids.has(p.club));
  const price = p => p.club ? Math.round(p.val * 1.1) : p.sal * 2;
  const list = pool.filter(p => !p.v && p.club !== c.id && (!ui.mPos || p.p === ui.mPos) && (!q || p.n.toLowerCase().includes(q)) && price(p) <= max).sort((a, b) => b.f - a.f).slice(0, 60);
  const auRows = Object.entries(AU).map(([id, A]) => { const p = st.players[id]; if (!p) return ""; const top = Object.entries(A.bids).sort((a, b) => b[1] - a[1])[0], mine = A.bids[st.userClub];
    return `<tr><td>${posTag(p.p)}</td><td><b>${esc(p.n)}</b><br><small class="mute">${p.a} anos · ${(p.tr || []).join(", ")}</small></td><td><span class="fbar"><b style="width:${(p.f - 30) / 65 * 100}%"></b></span>${p.f}</td>
      <td class="n">${top ? `${money(top[1])}<br><small class="mute">${top[0] === st.userClub ? "seu lance" : esc(club(top[0]).short)}</small>` : `mín. ${money(A.min)}`}</td><td class="n">até a rodada ${A.ends}</td>
      <td><div class="row" style="gap:4px;flex-wrap:nowrap"><input type="number" step="10" min="${A.min}" data-bidv="${id}" value="${Math.round(Math.max(A.min, top ? top[1] : 0) * 1.1 / 10) * 10}" style="width:100px"><button class="sm gold" data-bid="${id}">Dar lance</button></div>${mine ? `<small class="mute">seu lance: ${money(mine)}</small>` : ""}</td></tr>`; }).join("");
  $("view").innerHTML = `<div class="card"><div class="h">Mercado de transferências</div>${isTecnico(st) ? `<p class="winbar open">📋 Verba da diretoria para contratações: <b>${money(st.tBudget || 0)}</b> (metade do que você vender volta para a verba)</p>` : ""}
    <p class="winbar ${W.open ? "open" : "closed"}">${W.open ? "🟢" : "🔴"} ${esc(W.txt)}. ${W.open ? "Pode comprar e pegar emprestado de outros clubes." : "Fora da janela, só dá para contratar jogadores sem clube, dar lance em leilão e assinar pré-contrato com quem está no último ano."}</p>
    ${auRows ? `<div class="subh">🔨 Leilão de jogadores livres <span class="mute">(o maior lance de luvas leva; os clubes também dão lances a cada rodada)</span></div><div class="scroll"><table><thead><tr><th>Pos</th><th>Nome</th><th>Força</th><th class="n">Maior lance</th><th class="n">Termina</th><th></th></tr></thead><tbody>${auRows}</tbody></table></div>` : ""}
    <div class="row mfil" style="margin-bottom:10px">${divSelect("mdiv", ui.mDiv, `<option value="L" ${freeMode ? "selected" : ""}>Sem clube (${st.free.length})</option>`)}
      <select id="mpos"><option value="">Todas as posições</option>${POS_ORDER.map(k => `<option value="${k}" ${k === ui.mPos ? "selected" : ""}>${POS_LONG[k]}</option>`).join("")}</select>
      <input id="mq" placeholder="Buscar nome" value="${esc(ui.mQ)}" style="width:170px">
      <input id="mmax" inputmode="decimal" placeholder="Preço máx. (R$ mi)" value="${esc(ui.mMax)}" style="width:170px">
      <span class="mute">Seu caixa: <b>${money(c.money)}</b></span></div>
    <div class="scroll"><table class="mkt"><thead><tr><th>Pos</th><th>Nome</th><th>Clube</th><th class="n">Idade</th><th>Força</th><th class="n">${freeMode ? "Luvas" : "Preço"}</th><th class="n">Salário/mês</th><th></th></tr></thead><tbody>
    ${list.map(p => `<tr><td>${posTag(p.p)}</td><td>${esc(p.n)}<br><small class="mute">${(p.tr || []).join(", ")}</small></td><td>${p.club ? `<span class="row clk" data-club="${p.club}" style="gap:6px;flex-wrap:nowrap">${badge(club(p.club), 20)}${esc(club(p.club).short)}</span>` : '<span class="mute">Livre</span>'}</td><td class="n" data-l="anos">${p.a}</td><td class="mf"><span class="fbar"><b style="width:${(p.f - 30) / 65 * 100}%"></b></span>${p.f}</td><td class="n" data-l="${freeMode ? "luvas" : "preço"}">${money(price(p))}</td><td class="n" data-l="salário">${money(p.sal)}</td><td class="mb"><button data-buy="${p.id}" style="min-height:36px" ${p.club && !W.open ? `disabled title="${esc(W.txt)}"` : ""}>${p.club ? "Negociar" : "Contratar"}</button>${canPre(st, p) ? `<button class="sm ghost" data-pre="${p.id}" title="Último ano de contrato: chega de graça no fim da temporada" style="min-height:36px">Pré-contrato</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="8" class="mute">${freeMode ? "Nenhum jogador sem clube no momento. Eles aparecem no fim de cada temporada." : "Nenhum jogador com esses filtros."}</td></tr>`}
    </tbody></table></div><p class="mute">Mostrando até 60 jogadores, do mais forte ao mais fraco.</p></div>`;
  $("mdiv").onchange = e => { ui.mDiv = e.target.value; vMercado(); };
  $("mpos").onchange = e => { ui.mPos = e.target.value; vMercado(); };
  $("mq").onchange = e => { ui.mQ = e.target.value; vMercado(); };
  $("mmax").onchange = e => { ui.mMax = e.target.value.replace(",", "."); vMercado(); };
  $("view").onclick = e => {
    const bd = e.target.closest("[data-bid]"); if (bd) { const v = Math.round(+$("view").querySelector(`[data-bidv="${bd.dataset.bid}"]`).value); const r = placeBid(st, +bd.dataset.bid, v); toast(r.msg); if (r.ok) { save(true); vMercado(); } return; }
    const pc = e.target.closest("[data-pre]"); if (pc) return termsModal(+pc.dataset.pre, 0, false, "Pré-contrato: o jogador está no último ano de contrato. Ele chega de graça (sem pagar o clube) no fim da temporada.", true);
    const b = e.target.closest("[data-buy]"); if (!b) return; const p = st.players[+b.dataset.buy];
    if (p.club && !windowOpen(st)) return toast(W.txt + ".");
    if (p.club) offerModal(p.id); else termsModal(p.id, 0, false);
  };
}

// ---------- Clube: ambiente, elenco, estádio, investimentos e base ----------
function ring(v, size = 120) {
  const col = v >= 65 ? "var(--up)" : v >= 40 ? "#e0a100" : "var(--down)", r = 42, c = 2 * Math.PI * r, f = Math.max(0, Math.min(100, v)) / 100;
  return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${Math.round(v)}%"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--line)" stroke-width="10"/>
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/>
    <text x="50" y="57" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="${size < 80 ? 28 : 27}" fill="currentColor">${Math.round(v)}%</text></svg>`;
}
function meter(label, v, why) {
  const col = v >= 65 ? "var(--up)" : v >= 40 ? "#e0a100" : "var(--down)", txt = v >= 80 ? "Excelente" : v >= 65 ? "Boa" : v >= 40 ? "Regular" : v >= 20 ? "Ruim" : "Crítica";
  return `<div class="gauge">${ring(v)}<b>${label}</b><span style="color:${col};font-weight:700">${txt}</span><small class="mute">${why}</small></div>`;
}
// ---------- Cenas 3D: estádio e instalações do clube (three.js embutido) ----------
const V3 = (() => {
  const has = () => typeof THREE !== "undefined";
  const views = {}; // kind -> { renderer, scene, camera, ... }
  let night = false;
  // ---- texturas desenhadas em canvas ----
  const texCache = {};
  function canvasTex(key, w, h, draw, rep) {
    if (texCache[key]) return texCache[key];
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return (texCache[key] = t);
  }
  const pitchTex = lvl => canvasTex("pitch" + lvl, 1024, 664, (g, w, h) => {
    const base = lvl >= 2 ? "#2f9440" : lvl ? "#2e8a3c" : "#3b8136";
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const n = 14; for (let i = 0; i < n; i++) if (i % 2) { g.fillStyle = lvl >= 2 ? "rgba(255,255,255,.10)" : lvl ? "rgba(255,255,255,.07)" : "rgba(255,255,255,.03)"; g.fillRect(i * w / n, 0, w / n, h); }
    if (lvl >= 2) for (let j = 0; j < 8; j++) if (j % 2) { g.fillStyle = "rgba(0,0,0,.05)"; g.fillRect(0, j * h / 8, w, h / 8); }
    if (!lvl) { g.fillStyle = "rgba(120,100,60,.45)"; [[90, h / 2, 60, 80], [w - 90, h / 2, 55, 75], [w / 2, h / 2, 80, 40]].forEach(([x, y, rx, ry]) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }); }
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? "0,0,0" : "255,255,255"},${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const s = w / 115, ox = 5 * s, oy = (h - 68 * s) / 2; g.strokeStyle = "rgba(255,255,255,.95)"; g.lineWidth = 3;
    g.strokeRect(ox, oy, 105 * s, 68 * s); g.beginPath(); g.moveTo(w / 2, oy); g.lineTo(w / 2, oy + 68 * s); g.stroke();
    g.beginPath(); g.arc(w / 2, h / 2, 9.15 * s, 0, 7); g.stroke();
    [[ox, 1], [ox + 105 * s, -1]].forEach(([x, d]) => { g.strokeRect(d > 0 ? x : x - 16.5 * s, h / 2 - 20.15 * s, 16.5 * s, 40.3 * s); g.strokeRect(d > 0 ? x : x - 5.5 * s, h / 2 - 9.15 * s, 5.5 * s, 18.3 * s); g.beginPath(); g.arc(x + d * 11 * s, h / 2, 9.15 * s, d > 0 ? -0.93 : Math.PI - 0.93, d > 0 ? 0.93 : Math.PI + 0.93); g.stroke(); });
    g.fillStyle = "#fff"; g.beginPath(); g.arc(w / 2, h / 2, 4, 0, 7); g.fill();
  });
  const fieldTex = () => canvasTex("field", 512, 340, (g, w, h) => {
    g.fillStyle = "#23772f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) if (i % 2) { g.fillStyle = "rgba(255,255,255,.06)"; g.fillRect(i * w / 10, 0, w / 10, h); }
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24); g.beginPath(); g.moveTo(w / 2, 12); g.lineTo(w / 2, h - 12); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 34, 0, 7); g.stroke();
    g.strokeRect(12, h / 2 - 70, 70, 140); g.strokeRect(w - 82, h / 2 - 70, 70, 140);
  });
  const seatTex = (c1, c2, comfort) => canvasTex(`seat${c1}${c2}${comfort}`, 256, 128, (g, w, h) => {
    const rows = 16;
    for (let r = 0; r < rows; r++) for (let x = 0; x < 32; x++) {
      let col = "#9ea3a8";
      if (comfort === 1) col = r % 2 ? c1 : "#b4b9bd";
      else if (comfort === 2) col = (x >> 3) % 2 ? c2 : c1;
      else if (comfort >= 3) col = comfort >= 4 && (r >> 2) % 2 ? c2 : c1;
      g.fillStyle = col; g.fillRect(x * 8 + 1, r * 8 + 2, 6, 5); g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x * 8 + 1, r * 8 + 7, 6, 1);
    }
  }, true);
  const windowTex = (wall, glass) => canvasTex(`win${wall}${glass}`, 128, 128, (g, w, h) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = glass; g.fillRect(x * 32 + 6, y * 32 + 8, 20, 16); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x * 32 + 6, y * 32 + 8, 20, 4); }
  }, true);
  const scoreTex = (short) => canvasTex("score" + short, 256, 128, (g, w, h) => {
    g.fillStyle = "#06101c"; g.fillRect(0, 0, w, h); g.fillStyle = "#0e2440"; g.fillRect(6, 6, w - 12, h - 12);
    g.font = "bold 44px Arial"; g.fillStyle = "#ffd54a"; g.textAlign = "center"; g.fillText(`${short} 2 × 0`, w / 2, 70);
    g.font = "bold 22px Arial"; g.fillStyle = "#7fd3ff"; g.fillText("45:00", w / 2, 104);
  });
  const labelTex = (text, lv) => canvasTex("lbl" + text + lv, 512, 96, (g, w, h) => {
    g.fillStyle = "rgba(13,43,29,.88)"; const r = 40; g.beginPath(); g.moveTo(r, 8); g.arcTo(w - 8, 8, w - 8, h - 8, r); g.arcTo(w - 8, h - 8, 8, h - 8, r); g.arcTo(8, h - 8, 8, 8, r); g.arcTo(8, 8, w - 8, 8, r); g.fill();
    g.font = "bold 40px Arial"; g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(text, 34, h / 2 + 2); g.fillStyle = "#ffd54a"; g.textAlign = "right"; g.fillText(String(lv), w - 34, h / 2 + 2);
  });
  // ---- materiais ----
  // cores em sRGB convertidas para o espaço linear (senão tudo fica lavado)
  const lin = c => new THREE.Color(c).convertSRGBToLinear();
  const M = (o) => { o = Object.assign({ roughness: 0.8, metalness: 0.05 }, o); if (o.color != null) o.color = lin(o.color); return new THREE.MeshStandardMaterial(o); };
  const col = c => lin(c);
  // ---- caminho do estádio: retângulo arredondado com normais ----
  function rrPath(a, b, r, n) {
    const pts = [], segs = [[2 * (a - r), "s"], [Math.PI / 2 * r, "c"], [2 * (b - r), "s"], [Math.PI / 2 * r, "c"], [2 * (a - r), "s"], [Math.PI / 2 * r, "c"], [2 * (b - r), "s"], [Math.PI / 2 * r, "c"]];
    const P = segs.reduce((s, x) => s + x[0], 0);
    for (let i = 0; i < n; i++) {
      let d = i / n * P, k = 0; while (d > segs[k][0]) { d -= segs[k][0]; k++; }
      const f = d / segs[k][0]; let x, z, nx, nz;
      // começa no meio do lado de cima (z = -b) e anda no sentido horário visto de cima
      const corner = (cx, cz, a0) => { const t = a0 + f * Math.PI / 2; return [cx + Math.cos(t) * r, cz + Math.sin(t) * r, Math.cos(t), Math.sin(t)]; };
      switch (k) {
        case 0: x = -(a - r) + f * 2 * (a - r); z = -b; nx = 0; nz = -1; break;
        case 1: [x, z, nx, nz] = corner(a - r, -(b - r), -Math.PI / 2); break;
        case 2: x = a; z = -(b - r) + f * 2 * (b - r); nx = 1; nz = 0; break;
        case 3: [x, z, nx, nz] = corner(a - r, b - r, 0); break;
        case 4: x = (a - r) - f * 2 * (a - r); z = b; nx = 0; nz = 1; break;
        case 5: [x, z, nx, nz] = corner(-(a - r), b - r, Math.PI / 2); break;
        case 6: x = -a; z = (b - r) - f * 2 * (b - r); nx = -1; nz = 0; break;
        default: [x, z, nx, nz] = corner(-(a - r), -(b - r), Math.PI);
      }
      pts.push({ x, z, nx, nz, side: k % 2 === 0 ? (k === 0 || k === 4 ? "long" : "short") : "corner", u: i / n * P });
    }
    return { pts, P };
  }
  // faixa entre dois contornos (offset, altura) -> malha
  function strip(path, o0, h0, o1, h1, mat, uScale, filter) {
    const pos = [], uv = [], idx = []; const n = path.pts.length; let vi = 0;
    for (let i = 0; i <= n; i++) {
      const p = path.pts[i % n];
      pos.push(p.x + p.nx * o0, h0, p.z + p.nz * o0, p.x + p.nx * o1, h1, p.z + p.nz * o1);
      const u = (i / n) * (uScale || 1); uv.push(u, 0, u, 1);
      if (i < n && (!filter || filter(p, path.pts[(i + 1) % n]))) idx.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2);
      vi += 2;
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  }
  function tree(grp, x, z, s) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5 * s, 0.7 * s, 4 * s, 6), M({ color: 0x6b4f32 })); t.position.set(x, 2 * s, z); t.castShadow = true; grp.add(t);
    const k = new THREE.Mesh(new THREE.IcosahedronGeometry(3.6 * s, 0), M({ color: [0x3f7a3a, 0x4d8a3f, 0x356b33][Math.floor(Math.random() * 3)], flatShading: true })); k.position.set(x, 6.5 * s, z); k.castShadow = true; grp.add(k);
  }
  // ---- marcar o que muda na prévia (brilho dourado pulsando) ----
  function mark(list, obj) { obj.traverse(o => { if (!o.material || o.isSprite) return; if (Array.isArray(o.material)) { o.material = o.material.map(m => m.clone()); list.push(...o.material); } else { o.material = o.material.clone(); list.push(o.material); } }); return obj; }

  // ================= ESTÁDIO =================
  function buildStadium(c, S, comfort, cap, hi, occ) {
    const scene = new THREE.Scene(), glow = [], c1 = c.c1 || "#cc0000", c2 = c.c2 && c.c2.toLowerCase() !== (c.c1 || "").toLowerCase() ? c.c2 : "#ffffff";
    const G = new THREE.Group(); scene.add(G);
    const hiGrp = k => { const g = new THREE.Group(); G.add(g); return k === hi ? { g, mark: true } : { g, mark: false }; };
    // chão, ruas e árvores
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), M({ color: 0x5f8a4b, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; G.add(ground);
    const plaza = new THREE.Mesh(new THREE.PlaneGeometry(330, 250), M({ color: 0xb9b4a8, roughness: 0.95 })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.05; plaza.receiveShadow = true; G.add(plaza);
    [[0, 150, 900, 16], [200, 0, 16, 900]].forEach(([x, z, w, d]) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M({ color: 0x4a4d52, roughness: 0.9 })); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.08, z); r.receiveShadow = true; G.add(r);
      const l = new THREE.Mesh(new THREE.PlaneGeometry(w > d ? w : 0.5, w > d ? 0.5 : d), M({ color: 0xeeeeee })); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.1, z); G.add(l); });
    const rnd = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < 46; i++) { const t = rnd(0, Math.PI * 2), R = rnd(190, 330); const x = Math.cos(t) * R * 1.2, z = Math.sin(t) * R * 0.95; if (Math.abs(z - 150) < 14 || Math.abs(x - 200) < 14) continue; tree(G, x, z, rnd(0.9, 1.5)); }
    // gramado
    const pitchW = 115, pitchH = 74.6;
    const grass = hiGrp("grama"); const pm = new THREE.Mesh(new THREE.PlaneGeometry(pitchW, pitchH), M({ map: pitchTex(S.grama), roughness: 0.95 })); pm.rotation.x = -Math.PI / 2; pm.position.y = 0.3; pm.receiveShadow = true; grass.g.add(pm); if (grass.mark) mark(glow, grass.g);
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(pitchW + 12, pitchH + 12), M({ color: 0x2b6e35 })); apron.rotation.x = -Math.PI / 2; apron.position.y = 0.2; apron.receiveShadow = true; G.add(apron);
    [-1, 1].forEach(s => { const gl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.44, 7.32), M({ color: 0xffffff })); gl.position.set(s * 52.5, 1.5, 0); G.add(gl); const net = new THREE.Mesh(new THREE.BoxGeometry(2, 2.44, 7.32), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })); net.position.set(s * 53.6, 1.5, 0); G.add(net); });
    // bancos de reservas
    [-12, 12].forEach(x => { const bnk = new THREE.Mesh(new THREE.BoxGeometry(14, 2.2, 2.4), new THREE.MeshStandardMaterial({ color: 0x9fd3f2, transparent: true, opacity: 0.6 })); bnk.position.set(x, 1.3, pitchH / 2 + 2.5); G.add(bnk); });
    // arquibancadas
    const path = rrPath(63, 44, 16, 220);
    const seatMat = M({ map: seatTex(c1, c2, comfort), roughness: 0.7 }); seatMat.map.repeat.set(Math.round(path.P / 5), 1.4);
    const concrete = M({ color: 0xc7c9cc }), facade = M({ map: windowTex(new THREE.Color(c1).multiplyScalar(0.55).getStyle(), "#c9e6ff"), roughness: 0.6 }); facade.map.repeat.set(70, 3);
    const tiers = [{ o0: 0, d: 24, h0: 1.2, h1: 13 }];
    let o = 24, top = 13;
    const camH = S.cam ? 4.5 : 0;
    for (let i = 0; i < S.arq; i++) { const o0 = o + 1 + (i === 0 ? 1 : 0), d = 17 - i, h0 = top + 3 + (i === 0 ? camH : 0); tiers.push({ o0, d, h0, h1: h0 + 11 }); o = o0 + d; top = h0 + 11; }
    tiers.forEach((t, i) => {
      const grp = hiGrp(i === tiers.length - 1 && i > 0 ? "arq" : i === 0 ? "cad" : "_");
      if (i === 0 && hi === "cad") grp.mark = true;
      const rake = strip(path, t.o0, t.h0, t.o0 + t.d, t.h1, seatMat, 1); rake.material = seatMat; grp.g.add(rake);
      grp.g.add(strip(path, t.o0 + t.d, t.h1, t.o0 + t.d, 0, facade, 1)); // fachada
      grp.g.add(strip(path, t.o0 + t.d, t.h1 + 1.2, t.o0 + t.d + 0.6, t.h1 + 1.2, concrete)); // mureta
      grp.g.add(strip(path, t.o0 + t.d - 0.1, t.h1, t.o0 + t.d - 0.1, t.h1 + 1.2, concrete));
      if (i > 0) grp.g.add(strip(path, t.o0, t.h0, t.o0, t.h0 - 3, concrete)); // frente do anel superior
      else grp.g.add(strip(path, 0, 1.2, 0, 0, M({ color: c1 })));
      // escadas
      const stairs = new THREE.Group();
      path.pts.forEach((p, k) => { if (k % 11) return; const len = Math.hypot(t.d, t.h1 - t.h0); const s = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.15, len), concrete); s.position.set(p.x + p.nx * (t.o0 + t.d / 2), (t.h0 + t.h1) / 2 + 0.1, p.z + p.nz * (t.o0 + t.d / 2)); s.lookAt(p.x + p.nx * (t.o0 + t.d), t.h1 + 0.1, p.z + p.nz * (t.o0 + t.d)); stairs.add(s); });
      grp.g.add(stairs);
      // torcida (público do último jogo)
      const rows = Math.floor(t.d / 1.6), perRow = Math.floor(path.P / 1.5), n = rows * perRow;
      const geo = new THREE.BoxGeometry(0.55, 1.15, 0.45), inst = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), n);
      const dummy = new THREE.Object3D(), cA = col(c1), cB = col(c2), cs = [cA, cA, cA, cB, col("#ffffff"), col("#222222"), col("#f2c14e")];
      let m = 0;
      for (let r = 0; r < rows; r++) for (let j = 0; j < perRow; j++) {
        if (Math.random() > occ) continue;
        const p = path.pts[Math.floor(j / perRow * path.pts.length)], f = (r + 0.5) / rows, off = t.o0 + f * t.d;
        dummy.position.set(p.x + p.nx * off + rnd(-0.2, 0.2), t.h0 + f * (t.h1 - t.h0) + 0.7, p.z + p.nz * off + rnd(-0.2, 0.2)); dummy.updateMatrix(); inst.setMatrixAt(m, dummy.matrix); inst.setColorAt(m, cs[Math.floor(Math.random() * cs.length)]); m++;
      }
      inst.count = m; inst.castShadow = false; grp.g.add(inst);
      if (grp.mark) mark(glow, grp.g);
    });
    const outer = tiers[tiers.length - 1].o0 + tiers[tiers.length - 1].d;
    // camarotes
    if (S.cam) {
      const grp = hiGrp("cam"), len = [0, 0.45, 0.75, 1][S.cam], glass = new THREE.MeshPhysicalMaterial({ color: lin(0x8fd0ff), roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.75, emissive: night ? 0xffc46b : 0x000000, emissiveIntensity: night ? 0.6 : 0 });
      const t0 = tiers[0];
      const filt = (p) => p.side === "long" && Math.abs(p.x) <= 47 * len + 1;
      if (tiers.length > 1) grp.g.add(strip(path, t0.d + 1.5, t0.h1 + 0.5, t0.d + 1.5, t0.h1 + 0.5 + camH, glass, 1, filt));
      else { grp.g.add(strip(path, t0.d + 0.3, t0.h1 + 1.2, t0.d + 0.3, t0.h1 + 5.5, glass, 1, filt)); grp.g.add(strip(path, t0.d - 3, t0.h1 + 5.5, t0.d + 0.6, t0.h1 + 5.5, concrete, 1, filt)); }
      if (grp.mark) mark(glow, grp.g);
    }
    // cobertura
    let roofIn = null;
    if (S.cob) {
      const grp = hiGrp("cob"), rm = new THREE.MeshStandardMaterial({ color: lin(0xe9edf1), roughness: 0.5, metalness: 0.1, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
      const filt = S.cob >= 2 ? null : (p) => p.side === "long";
      roofIn = Math.max(4, outer * 0.42); const rh = top + 9;
      grp.g.add(strip(path, roofIn, rh, outer + 3, rh + 3, rm, 1, filt));
      const beams = new THREE.Group(), steel = M({ color: 0x8d969e, metalness: 0.6, roughness: 0.4 });
      path.pts.forEach((p, k) => { if (k % 7 || (filt && !filt(p))) return; const col_ = new THREE.Mesh(new THREE.BoxGeometry(0.8, rh + 3, 0.8), steel); col_.position.set(p.x + p.nx * (outer + 3), (rh + 3) / 2, p.z + p.nz * (outer + 3)); beams.add(col_);
        const len = outer + 3 - roofIn, b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, len), steel); b.position.set(p.x + p.nx * (roofIn + len / 2), rh + 2, p.z + p.nz * (roofIn + len / 2)); b.lookAt(p.x + p.nx * (outer + 3), rh + 3.2, p.z + p.nz * (outer + 3)); beams.add(b); });
      grp.g.add(beams); if (grp.mark) mark(glow, grp.g);
    }
    // iluminação
    const lights = [];
    if (S.luz) {
      const grp = hiGrp("luz"), steel = M({ color: 0x9aa3ab, metalness: 0.6, roughness: 0.4 }), lamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff6c8, emissiveIntensity: night ? 2.2 : 0.35 });
      if (S.luz >= 2) {
        const ring = strip(path, (roofIn || outer * 0.5) - 0.2, (S.cob ? top + 8.6 : top + 3), (roofIn || outer * 0.5) + 1.2, (S.cob ? top + 8.6 : top + 3), lamp); grp.g.add(ring);
        if (!S.cob) { path.pts.forEach((p, k) => { if (k % 9) return; const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 3, 6), steel); const off = outer * 0.5 + 0.5; pole.position.set(p.x + p.nx * off, top + 1.5, p.z + p.nz * off); grp.g.add(pole); }); }
        lights.push([0, top + 20, 0, 1.6]);
      } else {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
          const x = sx * (63 + outer + 8) * 0.88, z = sz * (44 + outer + 8) * 0.88, H = top + 34;
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.2, H, 8), steel); pole.position.set(x, H / 2, z); pole.castShadow = true; grp.g.add(pole);
          const head = new THREE.Group(); const frame = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 1), steel); head.add(frame);
          for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { const l = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 0.4), lamp); l.position.set(-3.6 + a * 2.4, -1.8 + b * 1.8, 0.6); head.add(l); }
          head.position.set(x, H + 2, z); head.lookAt(0, 0, 0); grp.g.add(head); lights.push([x * 0.95, H, z * 0.95, 1]);
        });
      }
      if (grp.mark) mark(glow, grp.g);
    }
    // telões
    if (S.telao) {
      const grp = hiGrp("telao"), scr = M({ map: scoreTex(c.short), emissive: 0xffffff, emissiveMap: scoreTex(c.short), emissiveIntensity: 0.9 });
      const t0 = tiers[0], sides = S.telao >= 2 ? [-1, 1] : [-1];
      sides.forEach(s => { const sz = S.telao >= 2 ? 1.25 : 1; const box = new THREE.Mesh(new THREE.BoxGeometry(1, 8 * sz, 16 * sz), [M({ color: 0x111111 }), M({ color: 0x111111 }), M({ color: 0x111111 }), M({ color: 0x111111 }), M({ color: 0x111111 }), M({ color: 0x111111 })]);
        box.material[s < 0 ? 0 : 1] = scr; box.position.set(s * (63 + t0.d - 1), t0.h1 + 6 * sz, 0); box.castShadow = true; grp.g.add(box); });
      if (grp.mark) mark(glow, grp.g);
    }
    // bares e lojinhas
    if (S.bar) {
      const grp = hiGrp("bar"), n = [0, 8, 14, 20][S.bar], outerPath = rrPath(63 + outer + 12, 44 + outer + 10, 16 + outer + 10, n);
      outerPath.pts.forEach((p, i) => { if (p.z + 0 > 130) return; const k = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4), M({ color: 0xf3ede2 })); b.position.y = 1.5; b.castShadow = true; k.add(b);
        const aw = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 2.4), M({ color: i % 2 ? c1 : 0xe24b3b })); aw.position.set(0, 3.2, 2.6); aw.rotation.x = 0.35; k.add(aw);
        k.position.set(p.x, 0, p.z); k.rotation.y = Math.atan2(p.nx, p.nz); grp.g.add(k); });
      if (grp.mark) mark(glow, grp.g);
    }
    // estacionamento
    if (S.est) {
      const grp = hiGrp("est"), lots = S.est >= 2 ? [[-150, 95], [150, 95], [-150, -110]] : [[-150, 95]];
      const carCols = [0xd64545, 0x2d6cdf, 0xeeeeee, 0xf2b630, 0x333333, 0x8a8f94, 0x1c7c54];
      lots.forEach(([x, z]) => { const lot = new THREE.Mesh(new THREE.PlaneGeometry(80, 44), M({ color: 0x55595e })); lot.rotation.x = -Math.PI / 2; lot.position.set(x, 0.12, z); lot.receiveShadow = true; grp.g.add(lot);
        for (let r = 0; r < 4; r++) for (let j = 0; j < 14; j++) { if (Math.random() < 0.3) continue; const car = new THREE.Mesh(new THREE.BoxGeometry(2, 1.4, 4.2), M({ color: carCols[(r * 7 + j) % carCols.length], metalness: 0.5, roughness: 0.4 })); car.position.set(x - 36 + j * 5.4, 0.8, z - 16 + r * 10.5); car.castShadow = true; grp.g.add(car); } });
      if (S.est >= 2) [-40, 40].forEach(x => { const ramp = new THREE.Mesh(new THREE.PlaneGeometry(12, 60), M({ color: 0x4a4d52 })); ramp.rotation.x = -Math.PI / 2; ramp.position.set(x, 0.11, 115); grp.g.add(ramp); });
      if (grp.mark) mark(glow, grp.g);
    }
    // luzes do cenário
    const hemi = new THREE.HemisphereLight(night ? 0x2a3550 : 0xcfe6ff, night ? 0x0a0d0a : 0x4a5d3c, night ? 0.16 : 0.55); scene.add(hemi);
    const sun = new THREE.DirectionalLight(night ? 0x6c7fa8 : 0xffe9c9, night ? 0.12 : 1.6); sun.position.set(-160, 260, 120); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 10, far: 700 }); sun.shadow.bias = -0.0005; scene.add(sun);
    if (night) {
      const halo = canvasTex("halo", 128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,250,220,1)"); gr.addColorStop(0.25, "rgba(255,240,190,.6)"); gr.addColorStop(1, "rgba(255,230,160,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      lights.forEach(([x, y, z, k]) => { const pl = new THREE.PointLight(0xfff3d0, 0.9 * k, 340, 1.2); pl.position.set(x, y, z); scene.add(pl);
        if (k <= 1) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); sp.scale.set(38, 38, 1); sp.position.set(x / 0.95, y + 2, z / 0.95); scene.add(sp); } });
      const spot = new THREE.PointLight(0xfff6dc, S.luz ? 0.9 : 0.25, 260, 1); spot.position.set(0, top + 30, 0); scene.add(spot);
      ground.material.color = lin(0x2c3d27); plaza.material.color = lin(0x5d5a55);
    }
    scene.background = lin(night ? 0x0b1428 : 0x9fd0f0); scene.fog = new THREE.Fog(scene.background, 650, 1600);
    return { scene, glow, radius: 63 + outer + 40, top };
  }

  // ================= INSTALAÇÕES (cada uma vista de perto) =================
  const FOCI = { sede: [-150, -60], ct: [0, -60], base: [150, -60], dm: [-165, 80], tec: [-55, 80], cap: [55, 80], loja: [165, 80], all: [0, 10] };
  const signTex = (text, bg) => canvasTex("sign" + text + bg, 512, 128, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.15)"; g.fillRect(0, 0, w, 10); g.font = "bold 58px Arial"; g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4); });
  function buildComplex(c, I, hi) {
    const scene = new THREE.Scene(), glow = [], c1 = c.c1 || "#0b5", short = c.short || "";
    const G = new THREE.Group(); scene.add(G);
    const zone = k => { const g = new THREE.Group(); G.add(g); return { g, mark: k === hi }; };
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), M({ color: night ? 0x22301d : 0x5f8a4b, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; G.add(ground);
    const flat = (g, x, z, w, d, color, y, rough) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M({ color, roughness: rough || 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0.05, z); m.receiveShadow = true; g.add(m); return m; };
    // ruas e calçadas
    flat(G, 0, 10, 520, 12, 0x4a4d52, 0.06); flat(G, 0, 10, 520, 0.5, 0xeeeeee, 0.08);
    [-75, 75].forEach(x => flat(G, x, -60, 10, 120, 0x4a4d52, 0.06)); [-110, 0, 110].forEach(x => flat(G, x, 80, 10, 130, 0x4a4d52, 0.06));
    const box = (g, x, y, z, w, h, d, color, o) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), Array.isArray(color) ? color : M(Object.assign({ color }, o || {}))); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    const building = (g, x, z, w, d, h, wall, roof, opt = {}) => {
      const tex = windowTex(wall, "#bfe3ff").clone(); tex.needsUpdate = true; tex.repeat.set(Math.max(1, Math.round(w / 7)), Math.max(1, Math.round(h / 4.5)));
      const side = M({ map: tex, roughness: 0.55, emissive: night ? 0xffcc77 : 0x000000, emissiveMap: night ? tex : null, emissiveIntensity: night ? 0.55 : 0 });
      const top = M({ color: roof });
      box(g, x, h / 2, z, w, h, d, [side, side, top, top, side, side]);
      [[0, -d / 2, w + 0.6, 0.6], [0, d / 2, w + 0.6, 0.6], [-w / 2, 0, 0.6, d], [w / 2, 0, 0.6, d]].forEach(([dx, dz, bw, bd]) => box(g, x + dx, h + 0.6, z + dz, bw, 1.2, bd, 0xd9dcdf)); // mureta do telhado
      box(g, x, h + 1.3, z - d * 0.15, w * 0.3, 1.6, d * 0.25, 0x9aa3ab); // casa de máquinas
      box(g, x, 1.6, z + d / 2 + 0.6, 5, 3.2, 1.2, 0x2b3a46, { metalness: 0.4, roughness: 0.3 }); // porta de vidro
      if (opt.sign) { const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.8, 22), Math.min(w * 0.8, 22) / 4), new THREE.MeshStandardMaterial({ map: signTex(opt.sign, c1), emissive: 0xffffff, emissiveMap: signTex(opt.sign, c1), emissiveIntensity: night ? 0.8 : 0.15 })); s.position.set(x, h - 2.2, z + d / 2 + 0.15); g.add(s); }
      return g;
    };
    const goal = (g, x, z, rot) => { const gg = new THREE.Group(), wm = M({ color: 0xffffff }); [[-3.66, 0], [3.66, 0]].forEach(([dx]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.44, 0.15), wm); p.position.set(dx, 1.22, 0); gg.add(p); }); const bar = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.15, 0.15), wm); bar.position.y = 2.44; gg.add(bar); const net = new THREE.Mesh(new THREE.BoxGeometry(7.3, 2.4, 1.8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 })); net.position.set(0, 1.2, -0.9); gg.add(net); gg.position.set(x, 0, z); gg.rotation.y = rot; g.add(gg); };
    const field = (g, x, z, w, d, lights) => {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), M({ map: fieldTex(), roughness: 1 })); f.rotation.x = -Math.PI / 2; f.position.set(x, 0.1, z); f.receiveShadow = true; g.add(f);
      goal(g, x - w / 2 + 1.5, z, Math.PI / 2); goal(g, x + w / 2 - 1.5, z, -Math.PI / 2);
      const fence = M({ color: 0x5b6470, transparent: true, opacity: 0.55 }); [[0, -d / 2 - 1.5, w + 3, 0.1], [0, d / 2 + 1.5, w + 3, 0.1], [-w / 2 - 1.5, 0, 0.1, d + 3], [w / 2 + 1.5, 0, 0.1, d + 3]].forEach(([dx, dz, fw, fd]) => box(g, x + dx, 1.5, z + dz, fw, 3, fd, null).material = fence);
      if (lights) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { box(g, x + sx * (w / 2 + 2.5), 7, z + sz * (d / 2 + 2.5), 0.4, 14, 0.4, 0x9aa3ab); box(g, x + sx * (w / 2 + 2.5), 14.2, z + sz * (d / 2 + 2.5), 2.4, 1.2, 0.6, 0xffffff, { emissive: 0xfff3c0, emissiveIntensity: night ? 2 : 0.3 }); });
    };
    const car = (g, x, z, rot, color) => { const cg = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 4.2), M({ color, metalness: 0.5, roughness: 0.35 })); b.position.y = 0.75; cg.add(b); const cab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.8, 2.2), M({ color: 0x223040, metalness: 0.6, roughness: 0.2 })); cab.position.set(0, 1.55, -0.2); cg.add(cab); cg.children.forEach(m => { m.castShadow = true; }); cg.position.set(x, 0, z); cg.rotation.y = rot || 0; g.add(cg); return cg; };
    const water = () => new THREE.MeshPhysicalMaterial({ color: lin(0x1f9fd6), roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.92 });
    const people = (g, x, z, n, spread) => { for (let i = 0; i < n; i++) { const p = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1.3, 6), M({ color: [c1, "#ffffff", "#3d5a80", "#e07a5f"][i % 4] })); b.position.y = 0.9; p.add(b); const h = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), M({ color: 0xd9a57a })); h.position.y = 1.85; p.add(h); p.position.set(x + (Math.random() - 0.5) * spread, 0, z + (Math.random() - 0.5) * spread); g.add(p); } };
    const fill = (k, f) => { const Z = zone(k); f(Z.g); if (Z.mark) mark(glow, Z.g); };
    // sede e clube social
    fill("sede", g => { const [x, z] = FOCI.sede, L = I.sede || 1;
      building(g, x, z - 24, 34, 18, 8 + L * 3, "#efe7d8", 0x8f2a2a, { sign: "SEDE " + short });
      box(g, x - 30, 4, z - 22, 10, 8, 18, 0xd9cdb8);
      if (L >= 2) { flat(g, x, z + 8, 48, 22, 0xe8dcc6, 0.12); const pool = new THREE.Mesh(new THREE.BoxGeometry(34, 0.6, 12), water()); pool.position.set(x, 0.35, z + 8); g.add(pool);
        for (let i = 0; i < 6; i++) { box(g, x - 20 + i * 8, 0.5, z + 18, 1.8, 0.4, 4, 0xffffff); const u = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.1, 10), M({ color: i % 2 ? c1 : "#ffffff" })); u.position.set(x - 20 + i * 8, 3.2, z + 21); g.add(u); box(g, x - 20 + i * 8, 1.5, z + 21, 0.15, 3, 0.15, 0x888888); }
        people(g, x, z + 14, 8, 30); }
      if (L >= 3) [[x + 36, z - 12, 0x3d7ec2], [x + 36, z + 12, 0xd9774a]].forEach(([qx, qz, cc]) => { flat(g, qx, qz, 18, 22, cc, 0.12); box(g, qx, 0.6, qz, 18, 1.2, 0.1, 0xffffff); box(g, qx, 1.5, qz - 11.2, 18, 3, 0.1, 0x5b6470).material.transparent = true; });
      if (L >= 4) { const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x - 24, 13, z + 2), new THREE.Vector3(x - 30, 9, z + 12), new THREE.Vector3(x - 22, 5, z + 18), new THREE.Vector3(x - 14, 1.2, z + 10)]);
        const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 50, 1.1, 10), M({ color: 0xffc629, roughness: 0.3 })); tube.castShadow = true; g.add(tube); box(g, x - 24, 6.5, z + 1, 5, 13, 5, 0xff7043); }
      if (L >= 5) { const hall = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 9, 24), new THREE.MeshPhysicalMaterial({ color: lin(0x9fd3f2), roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.7 })); hall.position.set(x + 32, 4.5, z - 34); g.add(hall); }
      [0xd64545, 0x2d6cdf, 0xeeeeee].forEach((cc, i) => car(g, x - 16 + i * 6, z - 4, 0, cc)); });
    // CT
    fill("ct", g => { const [x, z] = FOCI.ct, L = I.ct || 1;
      building(g, x, z - 40, 40, 16, 10 + Math.min(L, 4) * 2, "#f1f3f5", 0xb71c1c, { sign: "CT " + short });
      [[x - 26, z - 8], [x + 26, z - 8], [x - 26, z + 30], [x + 26, z + 30], [x + 62, z - 40]].slice(0, L).forEach(([fx, fz], i) => field(g, fx, fz, 46, 30, L >= 4 && i < 2));
      if (L >= 3) { const gym = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 24, 24, 1, false, 0, Math.PI), M({ color: 0xcfd6dc, side: THREE.DoubleSide, metalness: 0.4, roughness: 0.4 })); gym.rotation.set(0, 0, Math.PI / 2); gym.rotation.order = "ZYX"; gym.position.set(x - 52, 0, z - 40); gym.castShadow = true; g.add(gym); }
      if (L >= 5) building(g, x + 60, z + 10, 18, 14, 18, "#ffffff", 0x37474f, { sign: "HOTEL" });
      people(g, x - 26, z - 8, 10, 30); car(g, x + 18, z - 54, 0, 0x111111); car(g, x + 24, z - 54, 0, 0xc0c0c0); });
    // academia de talentos
    fill("base", g => { const [x, z] = FOCI.base, L = I.base || 1;
      building(g, x, z - 36, 34, 16, 7 + L * 3, "#fff3d6", 0x455a64, { sign: "BASE " + short });
      [[x - 20, z - 4], [x + 20, z - 4], [x - 20, z + 26], [x + 20, z + 26]].slice(0, Math.max(1, L - 1)).forEach(([fx, fz]) => field(g, fx, fz, 34, 22));
      const bus = box(g, x + 30, 1.8, z - 36, 3, 3.2, 11, 0xffc629); bus.castShadow = true;
      if (L >= 5) box(g, x - 34, 5, z - 30, 18, 10, 26, 0xdfe6ec, { metalness: 0.3, roughness: 0.4 });
      people(g, x - 20, z - 4, 12, 24); });
    // departamento médico
    fill("dm", g => { const [x, z] = FOCI.dm, L = I.dm || 1;
      building(g, x, z - 6, 30, 20, 6 + L * 3, "#ffffff", 0x2e7d32, { sign: "MÉDICO" });
      const gm = M({ color: 0x2e9d4a, emissive: 0x2e9d4a, emissiveIntensity: night ? 1 : 0.3 }); const cr = new THREE.Group(); cr.add(new THREE.Mesh(new THREE.BoxGeometry(6, 2, 0.5), gm), new THREE.Mesh(new THREE.BoxGeometry(2, 6, 0.5), gm)); cr.position.set(x + 11, 6 + L * 3 - 4, z + 4.3); g.add(cr);
      if (L >= 3) { const amb = car(g, x + 22, z + 10, 0, 0xffffff); amb.scale.set(1.3, 1.5, 1.4); box(g, x + 22, 2.9, z + 10, 0.8, 0.4, 0.8, 0xe53935, { emissive: 0xe53935, emissiveIntensity: 1 }); }
      if (L >= 4) { const hp = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 7), water()); hp.position.set(x - 6, 0.35, z + 16); g.add(hp); for (let i = 0; i < 3; i++) { const cp = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 3, 12), M({ color: 0xe0f2fe, metalness: 0.6, roughness: 0.2 })); cp.position.set(x + 6 + i * 3, 1.5, z + 16); cp.castShadow = true; g.add(cp); } }
      if (L >= 5) box(g, x - 22, 3, z - 6, 12, 6, 18, 0x9fd3f2, { metalness: 0.3, roughness: 0.1 }); });
    // tecnologia
    fill("tec", g => { const [x, z] = FOCI.tec, L = I.tec || 1;
      building(g, x, z - 6, 28, 18, 8 + L * 3, "#263238", 0x1f6feb, { sign: "ANÁLISE" });
      for (let i = 0; i < L; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(2.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), M({ color: 0xeceff1, side: THREE.DoubleSide })); d.rotation.x = -0.9; d.position.set(x - 9 + i * 4.5, 8 + L * 3 + 3, z - 10); g.add(d); }
      if (L >= 3) { box(g, x + 22, 3, z - 6, 10, 6, 16, 0x37474f); for (let i = 0; i < 6; i++) box(g, x + 16.9, 1.2 + (i % 3) * 1.6, z - 12 + i * 2.2, 0.2, 0.5, 1.2, 0x5ad1ff, { emissive: 0x5ad1ff, emissiveIntensity: 1 }); }
      if (L >= 4) { const scr = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshStandardMaterial({ map: scoreTex(short), emissive: 0xffffff, emissiveMap: scoreTex(short), emissiveIntensity: 0.8 })); scr.position.set(x, 5, z + 3.2); g.add(scr); } });
    // olheiros
    fill("cap", g => { const [x, z] = FOCI.cap, L = I.cap || 1;
      building(g, x, z - 8, 24, 16, 8 + Math.min(L, 3) * 2, "#e3e7ea", 0x8d6e63, { sign: "SCOUTING" });
      for (let i = 0; i < L; i++) { const v = car(g, x - 10 + i * 6, z + 12, 0, 0xfafafa); v.scale.set(1.2, 1.5, 1.3); }
      if (L >= 3) { const gl = new THREE.Mesh(new THREE.SphereGeometry(3, 24, 16), M({ color: 0x2d6cdf, metalness: 0.2, roughness: 0.4 })); gl.position.set(x + 16, 4, z + 2); g.add(gl); box(g, x + 16, 0.6, z + 2, 2, 1.2, 2, 0x8d6e63); } });
    // loja e museu
    fill("loja", g => { const [x, z] = FOCI.loja, L = I.loja || 1;
      building(g, x - 10, z - 6, 26, 16, 6 + L * 2, "#ffffff", 0x111111, { sign: "LOJA " + short });
      const aw = box(g, x - 10, 5.5, z + 3.5, 26, 0.5, 4, c1); aw.rotation.x = 0.3;
      if (L >= 3) { const mus = new THREE.Group(); box(mus, 0, 1, 0, 24, 2, 16, 0xe8e0cf); for (let i = 0; i < 5; i++) { const cl = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.9, 10, 14), M({ color: 0xf3efe6 })); cl.position.set(-9.6 + i * 4.8, 7, 7); cl.castShadow = true; mus.add(cl); }
        box(mus, 0, 7, -2, 22, 10, 10, 0xf3efe6); box(mus, 0, 13, 0, 26, 2.2, 17, 0xe8e0cf); const tro = new THREE.Mesh(new THREE.CylinderGeometry(2, 1, 4, 18), M({ color: 0xffd54a, metalness: 0.9, roughness: 0.25 })); tro.position.y = 17; mus.add(tro); const tb = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), M({ color: 0xffd54a, metalness: 0.9, roughness: 0.25 })); tb.position.y = 19.5; mus.add(tb);
        mus.position.set(x + 20, 0, z - 6); g.add(mus); }
      people(g, x - 4, z + 10, 10, 24); });
    // árvores e iluminação de rua
    for (let i = 0; i < 70; i++) { const x = -280 + Math.random() * 560, z = -160 + Math.random() * 320; if (Object.values(FOCI).some(([fx, fz]) => Math.hypot(x - fx, z - fz) < 52) || Math.abs(z - 10) < 9) continue; tree(G, x, z, 1 + Math.random() * 0.6); }
    for (let x = -240; x <= 240; x += 40) { box(G, x, 4, 17, 0.3, 8, 0.3, 0x7d858c); box(G, x, 8.1, 16, 0.6, 0.3, 2, 0xffffff, { emissive: 0xfff1c0, emissiveIntensity: night ? 2 : 0 }); }
    const hemi = new THREE.HemisphereLight(night ? 0x2a3550 : 0xcfe6ff, night ? 0x0a0d0a : 0x4a5d3c, night ? 0.22 : 0.6); scene.add(hemi);
    const sun = new THREE.DirectionalLight(night ? 0x6c7fa8 : 0xffe9c9, night ? 0.2 : 1.55); sun.position.set(-120, 200, 150); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 200, bottom: -200, near: 10, far: 700 }); sun.shadow.bias = -0.0005; scene.add(sun);
    if (night) Object.values(FOCI).forEach(([x, z]) => { const pl = new THREE.PointLight(0xffe2b0, 0.7, 90, 1.5); pl.position.set(x, 30, z + 20); scene.add(pl); });
    scene.background = lin(night ? 0x0b1428 : 0x9fd0f0); scene.fog = new THREE.Fog(scene.background, 650, 1600);
    return { scene, glow, radius: 205, top: 20 };
  }

  // ---- montar, girar e animar ----
  function mount(kind, el, build) {
    if (!has()) return false;
    let v = views[kind];
    if (!v) {
      const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false });
      renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      const camera = new THREE.PerspectiveCamera(38, 16 / 10, 1, 2000);
      v = views[kind] = { renderer, camera, yaw: kind === "stad" ? 0.55 : 0.35, pitch: kind === "stad" ? 0.62 : 0.7, dist: 1, auto: true, last: performance.now(), tx: 0, tz: 0, tr: 70, fx: 0, fz: 0, fr: 70 };
      const cv = renderer.domElement; cv.className = "v3canvas"; cv.style.touchAction = "pan-y"; // no celular: arrastar de lado gira, pra cima/baixo rola a página
      let drag = null, pinch = null;
      cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, yaw: v.yaw, pitch: v.pitch }; v.auto = false; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener("pointermove", e => { if (!drag) return; v.yaw = drag.yaw - (e.clientX - drag.x) * 0.008; if (e.pointerType !== "touch") v.pitch = Math.max(0.18, Math.min(1.35, drag.pitch + (e.clientY - drag.y) * 0.006)); });
      cv.addEventListener("pointerup", () => { drag = null; }); cv.addEventListener("pointercancel", () => { drag = null; });
      cv.addEventListener("wheel", e => { e.preventDefault(); v.dist = Math.max(0.55, Math.min(1.6, v.dist * (e.deltaY > 0 ? 1.08 : 0.92))); }, { passive: false });
      cv.addEventListener("touchstart", e => { if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); }, { passive: true });
      cv.addEventListener("touchmove", e => { if (e.touches.length === 2 && pinch) { const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); v.dist = Math.max(0.55, Math.min(1.6, v.dist * pinch / d)); pinch = d; drag = null; } }, { passive: true });
      const loop = now => {
        v.raf = requestAnimationFrame(loop);
        if (!v.el || !document.body.contains(v.el) || document.hidden) return;
        const dt = Math.min(0.1, (now - v.last) / 1000); v.last = now;
        if (v.auto && CFG.spin) v.yaw += dt * 0.12;
        const k = 1 - Math.exp(-dt * 3.5); v.tx += (v.fx - v.tx) * k; v.tz += (v.fz - v.tz) * k; v.tr += (v.fr - v.tr) * k;
        const R = (v.kind === "stad" ? v.radius * 1.75 : v.tr) * v.dist * (v.camera.aspect < 1.3 ? 1.4 : 1), cam = v.camera;
        cam.position.set(v.tx + Math.sin(v.yaw) * Math.cos(v.pitch) * R, Math.sin(v.pitch) * R, v.tz + Math.cos(v.yaw) * Math.cos(v.pitch) * R); cam.lookAt(v.tx, v.lookY || 6, v.tz);
        const p = 0.5 + 0.5 * Math.sin(now / 220);
        const gi = v.kind === "cx" ? [0.08, 0.28] : [0.25, 0.65]; v.glow.forEach(m => { if (m.emissive) { m.emissive.setRGB(1, 0.78, 0.15); m.emissiveIntensity = gi[0] + p * gi[1]; } });
        v.renderer.toneMappingExposure = night ? 0.85 : 0.95; v.renderer.render(v.scene, cam);
      };
      v.raf = requestAnimationFrame(loop);
    }
    const { scene, glow, radius } = build();
    if (v.scene) v.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !o.isSprite) [].concat(o.material).forEach(m => m.dispose && !m.map && m.dispose()); });
    Object.assign(v, { scene, glow, radius, el, kind, lookY: kind === "stad" ? 6 : 4 });
    el.innerHTML = ""; el.appendChild(v.renderer.domElement);
    const w = el.clientWidth || 640, h = Math.round(w * (w < 600 ? 0.9 : kind === "stad" ? 0.62 : 0.6));
    v.renderer.setSize(w, h, false); v.renderer.domElement.style.width = "100%"; v.renderer.domElement.style.height = "auto"; v.camera.aspect = w / h; v.camera.updateProjectionMatrix();
    return true;
  }
  return {
    has, mount,
    stadium: (el, c, S, comfort, cap, hi, occ) => mount("stad", el, () => buildStadium(c, S, comfort, cap, hi, occ)),
    complex: (el, c, I, hi, focus) => { const ok = mount("cx", el, () => buildComplex(c, I, hi)); if (ok) V3.focus(focus || "ct"); return ok; },
    focus(key, instant) { const v = views.cx; if (!v) return; const [x, z] = FOCI[key] || FOCI.ct; v.fx = x; v.fz = z; v.fr = key === "all" ? 230 : 100; if (instant || v.first !== false) { v.tx = x; v.tz = z; v.tr = v.fr; v.first = false; } },
    get night() { return night; }, set night(v) { night = v; },
    resetAuto() { Object.values(views).forEach(v => { v.auto = true; }); },
  };
})();

// ---------- Desenhos: estádio e complexo do clube (mudam a cada obra) ----------
const _rr = (cx, cy, w, h, r) => { const x = cx - w / 2, y = cy - h / 2; r = Math.min(r, w / 2, h / 2); return `M${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x + r}A${r},${r} 0 0 1 ${x},${y + h - r}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}Z`; };
function shade(hex, f) { // f < 0 escurece, f > 0 clareia
  let h = String(hex || "#888").replace("#", ""); if (h.length === 3) h = h.split("").map(x => x + x).join("");
  const n = parseInt(h, 16) || 0x888888, ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f));
  return "#" + ch.map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("");
}
function stadiumSVG(c, S, comfort, cap, hi) {
  const W = 760, H = 450, cx = 380, cy = 232, PW = 300, PH = 176;
  const c1 = c.c1 || "#0b5", c2 = c.c2 && c.c2.toLowerCase() !== (c.c1 || "").toLowerCase() ? c.c2 : "#ffffff";
  const id = "s" + (crestN++), hl = k => hi === k ? ' class="hl"' : "";
  const tiers = [38, ...Array.from({ length: S.arq }, (_, i) => 24 - i * 1.5)];
  const camW = S.cam ? 7 : 0;
  // anéis: [dentro, fora]
  let r0 = 0; const rings = tiers.map((t, i) => { const a = r0 + (i === 1 ? camW : 0); r0 = a + t + (i ? 4 : 0); return [a + (i ? 4 : 0), r0]; });
  const total = r0, gW = PW + 26, gH = PH + 26;
  const box = d => [gW + d * 2, gH + d * 2 * 0.78, 40 + d * 0.9];
  const ringPath = (a, b) => { const [w1, h1, q1] = box(a), [w2, h2, q2] = box(b); return _rr(cx, cy, w2, h2, q2) + _rr(cx, cy, w1, h1, q1); };
  const seatCol = (ti, row) => {
    if (comfort <= 0) return row % 3 === 0 ? shade(c1, -0.15) : "#a6abb0";
    if (comfort === 1) return row % 2 ? c1 : "#b9bec3";
    if (comfort === 2) return ti % 2 ? (row % 2 ? c2 : shade(c2, -0.12)) : (row % 2 ? c1 : shade(c1, -0.18));
    return row % 2 ? c1 : (comfort >= 4 ? c2 : shade(c1, -0.22));
  };
  // fundo: terreno, ruas e árvores
  let g = `<defs><radialGradient id="${id}bg" cx="50%" cy="48%" r="70%"><stop offset="0" stop-color="#8fae7b"/><stop offset="1" stop-color="#5f7f55"/></radialGradient>
    <linearGradient id="${id}gr" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${S.grama >= 2 ? "#3fa34d" : S.grama ? "#3c9a48" : "#4a8f45"}"/><stop offset="1" stop-color="${S.grama >= 2 ? "#2e8a3c" : S.grama ? "#2f7f3a" : "#3d7a37"}"/></linearGradient>
    <linearGradient id="${id}roof" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".8"/><stop offset="1" stop-color="#dfe6ec" stop-opacity=".72"/></linearGradient>
    <radialGradient id="${id}glow"><stop offset="0" stop-color="#fff7c2" stop-opacity=".95"/><stop offset="1" stop-color="#fff7c2" stop-opacity="0"/></radialGradient>
    <filter id="${id}sh" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>
    <rect width="${W}" height="${H}" fill="url(#${id}bg)"/>
    <path d="M0 ${H - 34}H${W}M${W - 60} 0V${H}" stroke="#6e7378" stroke-width="22"/><path d="M0 ${H - 34}H${W}M${W - 60} 0V${H}" stroke="#f2f2f2" stroke-width="1.5" stroke-dasharray="14 12"/>`;
  [[40, 40], [90, 70], [52, 120], [700, 60], [735, 330], [30, 300], [70, 380], [660, 400], [120, 20], [620, 22], [26, 210]].forEach(([x, y], i) => { g += `<circle cx="${x}" cy="${y}" r="${12 + (i % 3) * 3}" fill="#3f6b3a"/><circle cx="${x - 3}" cy="${y - 3}" r="${7 + (i % 3) * 2}" fill="#5d8f4e"/>`; });
  // estacionamento
  if (S.est) {
    const lot = (x, y, w, h) => { let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="#585d62"/>`; for (let i = 0; i < Math.floor(w / 16); i++) { s += `<path d="M${x + 8 + i * 16} ${y + 4}v${h / 2 - 6}M${x + 8 + i * 16} ${y + h / 2 + 2}v${h / 2 - 6}" stroke="#e8e8e8" stroke-width="1"/>`; if ((i * 7 + y) % 3) s += `<rect x="${x + 10 + i * 16}" y="${y + ((i % 2) ? 6 : h / 2 + 4)}" width="10" height="${h / 2 - 12}" rx="2" fill="${["#d64545", "#2d6cdf", "#eee", "#f2b630", "#333"][(i + y) % 5]}"/>`; } return s; };
    g += `<g${hl("est")}>${lot(14, H - 128, 150, 70)}${S.est >= 2 ? lot(W - 220, H - 128, 140, 70) + `<path d="M${cx - 40} ${H - 34}V${H - 66}M${cx + 40} ${H - 34}V${H - 66}" stroke="#7c8186" stroke-width="16"/>` : ""}</g>`;
  }
  // sombra e fachada
  const [ow, oh, oq] = box(total + 6);
  g += `<path d="${_rr(cx + 8, cy + 18, ow, oh, oq)}" fill="#000" opacity=".35" filter="url(#${id}sh)"/>`;
  g += `<path d="${_rr(cx, cy + 9, ow, oh, oq)}" fill="${shade(c1, -0.45)}"/><path d="${_rr(cx, cy, ow, oh, oq)}" fill="#d9dde1" stroke="${shade(c1, -0.3)}" stroke-width="3"/>`;
  // bares e lojinhas em volta
  if (S.bar) {
    const n = [0, 6, 10, 14][S.bar]; let k = "";
    for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2, x = cx + Math.cos(t) * (ow / 2 + 18), y = cy + Math.sin(t) * (oh / 2 + 16); if (y > H - 50 || x < 10 || x > W - 80) continue;
      k += `<g transform="translate(${x - 9},${y - 7})"><rect width="18" height="13" rx="2" fill="#f4efe6"/><path d="M-1 0h20l-2 5H1z" fill="${i % 2 ? c1 : "#e24b3b"}"/><path d="M3 0v5M8 0v5M13 0v5" stroke="#fff" stroke-width="1.6"/></g>`; }
    g += `<g${hl("bar")}>${k}</g>`;
  }
  // arquibancadas: fileiras de cadeiras e escadas
  rings.forEach(([a, b], ti) => {
    const isNew = hi === "arq" && ti === rings.length - 1 && ti > 0;
    let k = `<path d="${ringPath(a, b)}" fill-rule="evenodd" fill="${shade(seatCol(ti, 0), -0.25)}"/>`;
    const rows = Math.max(3, Math.floor((b - a) / 4.2));
    for (let r = 0; r < rows; r++) { const d = a + 2.2 + r * (b - a - 3) / rows, [w, h, q] = box(d); k += `<path d="${_rr(cx, cy, w, h, q)}" fill="none" stroke="${seatCol(ti, r)}" stroke-width="${((b - a) / rows * 0.78).toFixed(1)}" stroke-dasharray="${comfort >= 2 ? "4 1" : "3 1.6"}"/>`; }
    const [w1, h1] = box(a), [w2, h2] = box(b);
    for (let i = 1; i < 8; i++) { const x = cx - w1 / 2 + 40 + i * (w1 - 80) / 8; k += `<path d="M${x} ${cy - h1 / 2}L${x} ${cy - h2 / 2}M${x} ${cy + h1 / 2}L${x} ${cy + h2 / 2}" stroke="#eef1f4" stroke-width="1.6" opacity=".85"/>`; }
    for (let i = 1; i < 4; i++) { const y = cy - h1 / 2 + 30 + i * (h1 - 60) / 4; k += `<path d="M${cx - w1 / 2} ${y}L${cx - w2 / 2} ${y}M${cx + w1 / 2} ${y}L${cx + w2 / 2} ${y}" stroke="#eef1f4" stroke-width="1.6" opacity=".85"/>`; }
    if (ti > 0) k += `<path d="${_rr(cx, cy, w1, h1, box(a)[2])}" fill="none" stroke="#c9ced3" stroke-width="3"/>`;
    g += isNew ? `<g class="hl">${k}</g>` : k;
  });
  // mosaico com a sigla do clube na arquibancada principal
  if (comfort >= 4) { const [, h2] = box(rings[0][1]); g += `<text x="${cx}" y="${cy + h2 / 2 - 9}" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="20" letter-spacing="8" fill="${c2}" opacity=".95"${hl("cad")}>${esc(c.short)}</text>`; }
  else if (hi === "cad") { const [w2, h2, q2] = box(rings[0][1]), [w1, h1, q1] = box(rings[0][0]); g += `<path class="hl" d="${_rr(cx, cy, w2, h2, q2)}${_rr(cx, cy, w1, h1, q1)}" fill-rule="evenodd" fill="none" stroke="#ffd54a" stroke-width="3"/>`; }
  // camarotes (faixa de vidro entre o anel inferior e o superior, ou no topo)
  if (S.cam) {
    const d = rings[0][1] + 1, [w, h, q] = box(d + camW / 2), len = [0, 0.4, 0.7, 1][S.cam];
    const x1 = cx - (w / 2 - q) * len, x2 = cx + (w / 2 - q) * len;
    let k = `<path d="M${x1} ${cy - h / 2}H${x2}M${x1} ${cy + h / 2}H${x2}" stroke="#7fc8f2" stroke-width="${camW}" />`;
    for (let x = x1 + 6; x < x2; x += 9) k += `<path d="M${x} ${cy - h / 2 - 3}v6M${x} ${cy + h / 2 - 3}v6" stroke="#e8f6ff" stroke-width="1.2"/>`;
    g += `<g${hl("cam")}>${k}</g>`;
  }
  // gramado
  g += `<path d="${_rr(cx, cy, gW, gH, 30)}" fill="#cfd4d8"/><rect x="${cx - PW / 2 - 8}" y="${cy - PH / 2 - 8}" width="${PW + 16}" height="${PH + 16}" rx="6" fill="url(#${id}gr)"/>`;
  let pitch = "";
  if (S.grama >= 1) for (let i = 0; i < 12; i++) if (i % 2) pitch += `<rect x="${cx - PW / 2 + i * PW / 12}" y="${cy - PH / 2}" width="${PW / 12}" height="${PH}" fill="#ffffff" opacity="${S.grama >= 2 ? .1 : .07}"/>`;
  if (S.grama >= 2) for (let j = 0; j < 6; j++) if (j % 2) pitch += `<rect x="${cx - PW / 2}" y="${cy - PH / 2 + j * PH / 6}" width="${PW}" height="${PH / 6}" fill="#000" opacity=".05"/>`;
  if (!S.grama) pitch += `<ellipse cx="${cx - PW / 2 + 26}" cy="${cy}" rx="16" ry="20" fill="#8b7a4a" opacity=".45"/><ellipse cx="${cx + PW / 2 - 26}" cy="${cy + 4}" rx="15" ry="18" fill="#8b7a4a" opacity=".45"/><ellipse cx="${cx}" cy="${cy}" rx="22" ry="12" fill="#8b7a4a" opacity=".3"/>`;
  g += `<g${hl("grama")}>${pitch}</g>`;
  g += `<g fill="none" stroke="#fff" stroke-width="1.6" opacity=".92"><rect x="${cx - PW / 2}" y="${cy - PH / 2}" width="${PW}" height="${PH}"/><path d="M${cx} ${cy - PH / 2}V${cy + PH / 2}"/><circle cx="${cx}" cy="${cy}" r="24"/>
    <rect x="${cx - PW / 2}" y="${cy - 44}" width="46" height="88"/><rect x="${cx + PW / 2 - 46}" y="${cy - 44}" width="46" height="88"/><rect x="${cx - PW / 2}" y="${cy - 20}" width="16" height="40"/><rect x="${cx + PW / 2 - 16}" y="${cy - 20}" width="16" height="40"/>
    <path d="M${cx - PW / 2 + 46} ${cy - 14}a18 18 0 0 1 0 28M${cx + PW / 2 - 46} ${cy - 14}a18 18 0 0 0 0 28"/></g><circle cx="${cx}" cy="${cy}" r="2" fill="#fff"/>
    <rect x="${cx - PW / 2 - 5}" y="${cy - 9}" width="5" height="18" fill="#fff" opacity=".9"/><rect x="${cx + PW / 2}" y="${cy - 9}" width="5" height="18" fill="#fff" opacity=".9"/>
    <rect x="${cx - 34}" y="${cy + PH / 2 + 2}" width="22" height="6" rx="2" fill="${c1}"/><rect x="${cx + 12}" y="${cy + PH / 2 + 2}" width="22" height="6" rx="2" fill="#555"/>`;
  // telões
  if (S.telao) {
    const [w1] = box(rings[0][0] + 6), scr = (x, big) => `<g transform="translate(${x},${cy})"><rect x="-${big ? 9 : 7}" y="-${big ? 40 : 28}" width="${big ? 18 : 14}" height="${big ? 80 : 56}" rx="2" fill="#111"/><rect x="-${big ? 6 : 4.5}" y="-${big ? 36 : 25}" width="${big ? 12 : 9}" height="${big ? 72 : 50}" fill="#1f6feb" opacity=".85"/><text transform="rotate(${x < cx ? -90 : 90})" text-anchor="middle" y="3" font-size="${big ? 8 : 6}" font-family="Arial" font-weight="700" fill="#fff">${esc(c.short)} 2 × 0</text></g>`;
    g += `<g${hl("telao")}>${scr(cx - w1 / 2 - 2, S.telao >= 2)}${S.telao >= 2 ? scr(cx + w1 / 2 + 2, true) : ""}</g>`;
  }
  // cobertura
  if (S.cob) {
    const a = total * 0.55, b = total + 4, [w1, h1, q1] = box(a), [w2, h2, q2] = box(b);
    let k;
    if (S.cob >= 2) { k = `<path d="${ringPath(a, b)}" fill-rule="evenodd" fill="url(#${id}roof)" stroke="#b9c2ca" stroke-width="1.5"/>`; for (let i = 0; i < 36; i++) { const t = i / 36 * Math.PI * 2; k += `<path d="M${cx + Math.cos(t) * w1 / 2} ${cy + Math.sin(t) * h1 / 2}L${cx + Math.cos(t) * w2 / 2} ${cy + Math.sin(t) * h2 / 2}" stroke="#aab4bd" stroke-width="1"/>`; } }
    else { const x1 = cx - w2 / 2 + q2, x2 = cx + w2 / 2 - q2; k = `<path d="M${x1} ${cy - h2 / 2}H${x2}V${cy - h1 / 2}H${x1}Z M${x1} ${cy + h1 / 2}H${x2}V${cy + h2 / 2}H${x1}Z" fill="url(#${id}roof)" stroke="#b9c2ca" stroke-width="1.5"/>`; for (let x = x1 + 12; x < x2; x += 16) k += `<path d="M${x} ${cy - h2 / 2}V${cy - h1 / 2}M${x} ${cy + h1 / 2}V${cy + h2 / 2}" stroke="#aab4bd" stroke-width="1"/>`; }
    g += `<g${hl("cob")}>${k}</g>`;
  }
  // iluminação
  if (S.luz) {
    let k = "";
    if (S.luz >= 2) { const [w, h, q] = box(S.cob ? total * 0.55 : rings[0][0] + 3); k += `<path d="${_rr(cx, cy, w, h, q)}" fill="none" stroke="#fffbe0" stroke-width="3" stroke-dasharray="2 5" /><path d="${_rr(cx, cy, w, h, q)}" fill="none" stroke="#fff3a0" stroke-width="9" opacity=".25"/>`; }
    else [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { const x = cx + sx * (ow / 2 - 14), y = cy + sy * (oh / 2 - 4); k += `<path d="M${x} ${y}L${cx + sx * PW * 0.32} ${cy + sy * PH * 0.3}" stroke="#fff6b0" stroke-width="26" opacity=".12" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="16" fill="url(#${id}glow)"/><rect x="${x - 8}" y="${y - 6}" width="16" height="12" rx="2" fill="#2b2f33" stroke="#fff" stroke-width="1"/><g fill="#fffbd6">${[0, 1, 2].map(i => `<circle cx="${x - 5 + i * 5}" cy="${y - 2}" r="1.6"/><circle cx="${x - 5 + i * 5}" cy="${y + 2.5}" r="1.6"/>`).join("")}</g>`; });
    g += `<g${hl("luz")}>${k}</g>`;
  }
  if (hi === "arq" && rings.length > 1) { const [a, b] = rings[rings.length - 1], [w1, h1, q1] = box(a), [w2, h2, q2] = box(b); g += `<path class="hl" d="${_rr(cx, cy, w2, h2, q2)}${_rr(cx, cy, w1, h1, q1)}" fill-rule="evenodd" fill="#ffd54a" fill-opacity=".18" stroke="#ffd54a" stroke-width="2.5"/>`; }
  // placa
  g += `<g transform="translate(16,16)"><rect width="250" height="54" rx="10" fill="#0d2b1d" opacity=".88"/>${badge(c, 30).replace("<svg", '<svg x="10" y="8"')}<text x="52" y="24" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="800" font-size="18" fill="#fff">Estádio do ${esc(c.short)}</text><text x="52" y="43" font-family="Inter,Arial" font-size="13" fill="#ffd54a">${cap.toLocaleString("pt-BR")} lugares</text></g>`;
  return `<svg class="stadsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Desenho do estádio com ${cap} lugares">${g}</svg>`;
}
function complexSVG(c, I, hi) {
  const W = 760, H = 390, id = "x" + (crestN++), c1 = c.c1 || "#0b5", hl = k => hi === k ? ' class="hl"' : "";
  const bld = (x, y, w, h, d, col, roof) => `<path d="M${x} ${y}h${w}l${d} ${-d * 0.6}h${-w}z" fill="${shade(roof || col, 0.25)}"/><path d="M${x + w} ${y}l${d} ${-d * 0.6}v${h}l${-d} ${d * 0.6}z" fill="${shade(col, -0.28)}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${col}"/>`;
  const wins = (x, y, w, floors) => { let s = ""; for (let f = 0; f < floors; f++) for (let i = 0; i < Math.floor((w - 8) / 12); i++) s += `<rect x="${x + 6 + i * 12}" y="${y + 6 + f * 14}" width="7" height="8" fill="#bfe3ff" opacity=".9"/>`; return s; };
  const field = (x, y, w, h, small) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#3f9a48"/><g fill="none" stroke="#fff" stroke-width="1.2" opacity=".9"><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}"/><path d="M${x + w / 2} ${y + 4}V${y + h - 4}"/><circle cx="${x + w / 2}" cy="${y + h / 2}" r="${small ? 5 : 8}"/></g>`;
  const label = (x, y, t, lv) => `<g transform="translate(${x},${y})"><rect x="-6" y="-14" width="${t.length * 6.4 + 36}" height="20" rx="10" fill="#0d2b1d" opacity=".85"/><text x="2" y="0" font-family="Inter,Arial" font-size="11.5" font-weight="700" fill="#fff">${t}</text><text x="${t.length * 6.4 + 10}" y="0" font-family="Inter,Arial" font-size="11.5" font-weight="800" fill="#ffd54a">${lv}</text></g>`;
  const zone = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#ffffff" opacity=".1"/>`;
  let g = `<defs><linearGradient id="${id}bg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#9cc58a"/><stop offset="1" stop-color="#6f9b62"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id}bg)"/>
    <path d="M0 ${H - 16}H${W}" stroke="#6e7378" stroke-width="18"/><path d="M0 ${H - 16}H${W}" stroke="#f2f2f2" stroke-width="1.3" stroke-dasharray="12 10"/>
    <path d="M252 0V244M507 0V244M0 246H${W}M190 250V${H - 26}M380 250V${H - 26}M570 250V${H - 26}" stroke="#d6cfb9" stroke-width="7"/>`;
  g += zone(6, 6, 240, 232) + zone(258, 6, 244, 232) + zone(513, 6, 241, 232) + [0, 190, 380, 570].map(x => zone(x + 6, 254, 178, 104)).join("");
  // sede e clube social
  const sede = I.sede || 1; let k = bld(18, 128 - sede * 14, 104, 58 + sede * 14, 18, "#e8e1d4", c1) + wins(18, 128 - sede * 14, 104, 1 + sede) + `<rect x="58" y="${172}" width="24" height="14" fill="${c1}"/>`;
  if (sede >= 2) k += `<rect x="22" y="198" width="96" height="32" rx="10" fill="#4fc3f7" stroke="#e6eef2" stroke-width="4"/><path d="M32 213q10 -6 20 0t20 0t20 0t20 0" stroke="#fff" stroke-width="2" fill="none" opacity=".8"/>`;
  if (sede >= 3) k += `<rect x="146" y="62" width="88" height="44" fill="#3d7ec2"/><path d="M190 62v44M146 84h88" stroke="#fff" stroke-width="1.5"/><rect x="146" y="114" width="88" height="44" fill="#d9774a"/><path d="M190 114v44M146 136h88" stroke="#fff" stroke-width="1.5"/>`;
  if (sede >= 4) k += `<path d="M150 226c16-40 44-48 70-34" stroke="#ffcc29" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M150 226c16-40 44-48 70-34" stroke="#ff7043" stroke-width="2.5" fill="none" stroke-dasharray="6 6"/><rect x="200" y="186" width="34" height="40" rx="8" fill="#4fc3f7"/>`;
  g += `<g${hl("sede")}>${k}</g>` + label(20, 26, "Sede e clube social", sede);
  // CT
  const ct = I.ct || 1; k = bld(268, 52, 92, 44, 14, "#f1f3f5", c1) + wins(268, 52, 92, 2);
  [[268, 120], [384, 120], [268, 180], [384, 180], [384, 56]].slice(0, ct).forEach(([x, y]) => { k += field(x, y, 106, 50); });
  g += `<g${hl("ct")}>${k}</g>` + label(272, 26, "Centro de treinamento", ct);
  // academia de talentos
  const base = I.base || 1; k = bld(524, 108 - base * 8, 92, 44 + base * 8, 14, "#fff3d6", c1) + wins(524, 108 - base * 8, 92, 1 + Math.floor(base / 2));
  [[524, 170], [594, 170], [664, 170], [664, 112]].slice(0, Math.max(1, base - 1)).forEach(([x, y]) => { k += field(x, y, 62, 44, true); });
  g += `<g${hl("base")}>${k}</g>` + label(527, 26, "Academia de talentos", base);
  // médico
  const dm = I.dm || 1; k = bld(30, 344 - 26 - dm * 7, 80, 26 + dm * 7, 12, "#ffffff", "#2e7d32") + `<path d="M62 ${326 - dm * 7}h7v-7h6v7h7v6h-7v7h-6v-7h-7z" fill="#2e9d4a"/>`;
  if (dm >= 3) k += `<rect x="128" y="316" width="44" height="28" rx="5" fill="#e3f2fd" stroke="#90caf9"/><path d="M134 330h32" stroke="#64b5f6" stroke-width="3"/>`;
  if (dm >= 4) k += `<rect x="128" y="288" width="44" height="22" rx="6" fill="#4fc3f7" stroke="#fff" stroke-width="2"/>`;
  g += `<g${hl("dm")}>${k}</g>` + label(20, 274, "Departamento médico", dm);
  // tecnologia
  const tec = I.tec || 1; k = bld(214, 344 - 24 - tec * 8, 72, 24 + tec * 8, 12, "#2f3a46", "#1f6feb") + `<g fill="#5ad1ff" opacity=".9">${Array.from({ length: tec }, (_, i) => `<rect x="${220 + i * 13}" y="${330 - tec * 8}" width="9" height="6"/>`).join("")}</g>`;
  for (let i = 0; i < tec; i++) k += `<g transform="translate(${300 + (i % 2) * 22},${338 - Math.floor(i / 2) * 26})"><path d="M0 0v-12" stroke="#cfd8dc" stroke-width="1.6"/><path d="M-8 -12a8 8 0 0 1 16 0z" fill="#eceff1" stroke="#b0bec5"/></g>`;
  g += `<g${hl("tec")}>${k}</g>` + label(210, 274, "Tecnologia", tec);
  // captação e olheiros
  const cap = I.cap || 1; k = bld(398, 304, 60, 40, 10, "#e3e7ea", "#8d6e63") + wins(398, 304, 60, 1);
  for (let i = 0; i < cap; i++) k += `<g transform="translate(${474 + (i % 3) * 26},${332 - Math.floor(i / 3) * 18})"><rect width="22" height="12" rx="2" fill="#fafafa" stroke="#90a4ae"/><rect x="15" y="2" width="6" height="5" fill="#90caf9"/><circle cx="5" cy="13" r="2.4" fill="#333"/><circle cx="17" cy="13" r="2.4" fill="#333"/></g>`;
  g += `<g${hl("cap")}>${k}</g>` + label(400, 274, "Olheiros", cap);
  // loja e museu
  const loja = I.loja || 1; k = bld(588, 344 - 22 - loja * 5, 84, 22 + loja * 5, 10, "#fff", c1) + `<path d="M588 ${322 - loja * 5}h84l-4 8h-76z" fill="${c1}"/>${[598, 610, 622, 634, 646, 658].map(x => `<path d="M${x} ${322 - loja * 5}v8" stroke="#fff" stroke-width="3"/>`).join("")}`;
  if (loja >= 3) k += `<g transform="translate(690,${302})"><path d="M0 42h56v-24l-28 -14 -28 14z" fill="#efe9dd" stroke="#bfb59f" transform="scale(.9)"/>${[6, 18, 30, 42].map(x => `<rect x="${x * 0.9}" y="15" width="4" height="20" fill="#d8cfbd"/>`).join("")}<path d="M25 3l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#ffd54a"/></g>`;
  g += `<g${hl("loja")}>${k}</g>` + label(590, 274, "Loja e museu", loja);
  return `<svg class="stadsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Desenho das instalações do clube">${g}</svg>`;
}
// ---------- Meu time ----------
function upRow(grp, key) {
  const U = upInfo(st, grp, key), wk = st.works.find(w => w.key === grp + ":" + key || w.key === key || (grp === "stad" && ((key === "arq" && w.key === "ampliar") || (key === "cad" && w.key === "modernizar"))));
  const me = club(st.userClub), dots = Array.from({ length: U.max }, (_, i) => `<i class="${i < U.lvl ? "on" : ""}"></i>`).join("");
  const btn = wk ? `<span class="pill warn">Obra: nível ${wk.level || U.lvl + 1} em ${wk.left} rod.</span>` : U.lvl >= U.max ? '<span class="pill">Máximo</span>'
    : isTecnico(st) ? `<span class="pill" title="Decisão do presidente e da diretoria">${money(U.cost)}</span>` : `<button class="sm" data-up="${grp}|${key}" ${me.money < U.cost ? 'title="Caixa insuficiente"' : ""}>${U.lvl ? "Melhorar" : "Construir"} · ${money(U.cost)}</button>`;
  const can = !wk && U.lvl < U.max;
  return `<div class="uprow ${can ? "canprev" : ""}" ${can ? `data-prev="${grp}|${key}"` : ""}><div><b>${esc(U.name)}</b><div class="dots">${dots}</div><small class="mute">${esc(U.desc)}${U.seats ? ` (+${U.seats.toLocaleString("pt-BR")} lugares)` : ""}${can ? ` · obra de ${U.rounds} rodadas` : ""}</small></div>
    <div class="upbtns">${can ? `<button class="sm ghost" data-eye="${grp}|${key}" title="Ver como fica">Prévia</button>` : ""}${btn}</div></div>`;
}
function drawStadium(c, prevKey) {
  const S = { ...stadOf(c) }; let comfort = c.comfort, cap = c.cap;
  if (prevKey) { const U = upInfo(st, "stad", prevKey); if (prevKey === "cad") comfort = U.lvl + 1; else S[prevKey] = U.lvl + 1; if (prevKey === "arq") cap += U.seats; }
  return stadiumSVG(c, S, comfort, cap, prevKey);
}
// desenho 3D (ou o desenho plano, se o 3D não estiver disponível)
function showArt(kind, prevKey) {
  const c = club(st.userClub), el = $(kind === "stad" ? "stadart" : "cxart"); if (!el) return;
  if (V3.has() && CFG.g3d) try {
    if (kind === "stad") {
      const S = { ...stadOf(c) }; let comfort = c.comfort, cap = c.cap;
      if (prevKey) { const U = upInfo(st, "stad", prevKey); if (prevKey === "cad") comfort = U.lvl + 1; else S[prevKey] = U.lvl + 1; if (prevKey === "arq") cap += U.seats; }
      const occ = st.lastGate ? Math.min(1, st.lastGate.fans / st.lastGate.cap) : 0.8;
      if (V3.stadium(el, c, S, comfort, cap, prevKey, occ)) return;
    } else { const I = { ...st.inv }; if (prevKey) I[prevKey] = upInfo(st, "inv", prevKey).lvl + 1; if (V3.complex(el, c, I, prevKey, prevKey || ui.facFocus || "ct")) return; }
  } catch (e) { console.error(e); }
  el.innerHTML = kind === "stad" ? drawStadium(c, prevKey) : drawComplex(c, prevKey);
}
function drawComplex(c, prevKey) { const I = { ...st.inv }; if (prevKey) I[prevKey] = upInfo(st, "inv", prevKey).lvl + 1; return complexSVG(c, I, prevKey); }
function vClubes() {
  const c = club(st.userClub), P = id => st.players[id];
  if (!c.tk) initUserClub(st);
  const pros = proIds(st, c.id).map(P), real = pros.filter(p => !p.v), base = baseIds(st, c.id).map(P);
  const avg = (a, f) => a.length ? a.reduce((s, x) => s + f(x), 0) / a.length : 0;
  const value = real.reduce((s, p) => s + p.val, 0), wages = pros.reduce((s, p) => s + p.sal, 0);
  const byPos = POS_ORDER.map(k => [k, pros.filter(p => p.p === k).length]);
  const top = [...real].sort((a, b) => b.f - a.f).slice(0, 5), scorer = [...real].sort((a, b) => (b.g + b.gc) - (a.g + a.gc))[0];
  const expiring = real.filter(p => p.ct <= st.season), injured = pros.filter(p => p.inj || p.sus);
  const lastRes = (st.results[c.div] || []).flat().filter(m => m.h === c.id || m.a === c.id).slice(-5).map(m => { const gf = m.h === c.id ? m.hg : m.ag, ga = m.h === c.id ? m.ag : m.hg; return gf > ga ? "V" : gf < ga ? "D" : "E"; });
  const g = st.lastGate, tec = isTecnico(st), F = st.fin;
  const est = gateCalc(st, c, null, false, true), soc = socioRevenue(c), target = socioTarget(st, c), pop = popularity(st, c);
  const youthRows = base.sort((a, b) => b.f - a.f).map(p => `<tr><td class="n num">${p.num || ""}</td><td>${posTag(p.p)}</td><td><b>${esc(p.n)}</b><br><small class="mute">${esc((p.tr || []).join(", "))}</small></td><td class="n">${p.a}</td><td><span class="fbar"><b style="width:${(p.f - 30) / 65 * 100}%"></b></span>${p.f}</td><td class="n">${potVisible(st, p) ? `<b>${p.pot}</b>` : '<span class="mute" title="Melhore a captação para ver">?</span>'}</td><td><button class="sm" data-promo="${p.id}">Promover</button></td></tr>`).join("");
  const finRow = (l, v, neg) => `<div class="finrow"><span>${l}</span><b style="color:${neg ? "var(--down)" : "var(--up)"}">${neg ? "−" : "+"} ${money(v || 0)}</b></div>`;
  const trend = st.socioDelta ? (st.socioDelta > 0 ? `<span style="color:var(--up)">▲ ${st.socioDelta.toLocaleString("pt-BR")}</span>` : `<span style="color:var(--down)">▼ ${(-st.socioDelta).toLocaleString("pt-BR")}</span>`) : "";
  $("view").innerHTML = `<div class="clubhead card"><div class="row" style="gap:16px">${badge(c, 70)}<div><h2 style="font-size:34px">${esc(c.name)}</h2><span class="mute">${esc(divFull(c.div))} ${st.season}${c.cc === "BRA" ? " · " + esc(c.uf) : ""} · caixa <b>${money(c.money)}</b> · folha ${money(wages)}/mês</span></div>
      <div class="form5">${lastRes.map(r => `<i class="${r}">${r}</i>`).join("") || '<span class="mute">sem jogos</span>'}</div></div></div>
    <div class="cgrid">
    <div class="card wide"><div class="row" style="justify-content:space-between"><div class="h" style="margin:0">Estádio</div><span class="mute" id="prevtag"></span></div>
      <div class="stadwrap"><div><div class="v3wrap"><div id="stadart"></div><div class="v3hud">${badge(c, 26)}<span><b>Estádio do ${esc(c.short)}</b><small>${c.cap.toLocaleString("pt-BR")} lugares</small></span></div><div class="v3btns"><button class="sm" data-night="1">${V3.night ? "Dia" : "Noite"}</button><button class="sm" data-spin="1">Girar</button></div></div>
        <div class="tiles" style="margin-top:10px"><div><small>Capacidade</small><b>${c.cap.toLocaleString("pt-BR")}</b></div><div><small>Último público</small><b>${g ? g.fans.toLocaleString("pt-BR") : "—"}</b>${g ? `<span class="mute">${Math.round(g.fans / g.cap * 100)}% · ${(g.soc || 0).toLocaleString("pt-BR")} sócios</span>` : ""}</div><div><small>Última renda</small><b>${g ? money(g.k) : "—"}</b>${g && g.tix != null ? `<span class="mute">ingressos ${money(g.tix)} · bares ${money(g.bar)} · camarotes ${money(g.cam)}</span>` : ""}</div><div><small>Previsão próximo jogo</small><b>${est.fans.toLocaleString("pt-BR")}</b><span class="mute">${money(est.k)} de renda</span></div></div></div>
        ${tec ? '<p class="mute" style="margin:8px 0 0">📋 Você é o técnico: obras e melhorias são decisão do presidente e da diretoria. Quando o caixa permite, ela mesma investe no começo da temporada.</p>' : ""}
        <div class="uplist">${STAD_KEYS.map(k => upRow("stad", k)).join("")}</div></div>
      <p class="mute" style="margin:6px 0 0">Passe o mouse numa melhoria (ou toque em "Prévia") para ver no desenho como o estádio fica depois da obra.</p></div>
    <div class="card"><div class="h">Ingressos e sócio-torcedor</div>
      ${tec ? '<p class="mute">No modo técnico, quem define os preços é a diretoria.</p>' : ""}
      <div class="prices"><label>Ingresso (R$)<input id="tkp" type="number" min="1" step="1" value="${c.tk}" ${tec ? "disabled" : ""}><small class="mute">referência R$ ${refTicket(c)}</small></label>
      <label>Sócio-torcedor (R$/mês)<input id="spp" type="number" min="1" step="1" value="${c.sp}" ${tec ? "disabled" : ""}><small class="mute">referência R$ ${refSocio(c)}/mês</small></label></div>
      <div class="row" style="flex-wrap:nowrap;gap:14px;margin-top:10px">${ring(pop, 96)}<div><b>Popularidade</b><br><span class="mute">Cresce com vitórias, títulos, preços justos e estrutura. Atrai sócios e ajuda a convencer jogadores.</span></div></div>
      <div class="tiles" style="margin-top:12px"><div><small>Sócios</small><b>${(c.socios || 0).toLocaleString("pt-BR")}</b><span>${trend}</span></div><div><small>Tendência</small><b>${target.toLocaleString("pt-BR")}</b><span class="mute">para onde caminha</span></div><div><small>Renda dos sócios</small><b>${money(soc)}</b><span class="mute">por rodada</span></div><div><small>Torcida</small><b>${(fanbase(c) / 1e6).toFixed(1).replace(".", ",")} mi</b><span class="mute">torcedores</span></div></div>
      <p class="mute" style="margin:0">Os sócios entram com meia-entrada. Eles aumentam com o clube social, o conforto e a cobertura do estádio, a boa fase do time e uma mensalidade justa, e diminuem quando o time vai mal ou o preço fica alto. Ingresso caro dá mais renda por torcedor, mas esvazia o estádio e irrita a torcida.</p></div>
    <div class="card"><div class="h">Finanças da última rodada</div>${F ? finRow("Bilheteria, bares e camarotes", F.gate) + finRow("Direitos de TV", F.tv) + finRow("Sócio-torcedor", F.soc) + finRow("Loja e museu", F.loja) + finRow("Salários", F.wages, true) + (F.works ? finRow("Obras", F.works, true) : "") + `<div class="finrow tot"><span>Saldo da rodada</span><b>${money((F.gate || 0) + (F.tv || 0) + (F.soc || 0) + (F.loja || 0) - (F.wages || 0) - (F.works || 0))}</b></div>` : '<p class="mute">Jogue uma rodada para ver as receitas e despesas.</p>'}
      <p class="mute">Caixa atual: <b>${money(c.money)}</b>. ${tec ? "As obras são pedidas à diretoria." : "No jogo normal você decide tudo: as obras saem do caixa do clube."}</p></div>
    <div class="card wide"><div class="row" style="justify-content:space-between"><div class="h" style="margin:0">Instalações do clube</div><span class="mute" id="prevtag2"></span></div>
      <div class="stadwrap"><div><div class="facchips">${[["all", "Visão geral"], ["sede", "Sede"], ["ct", "CT"], ["base", "Academia"], ["dm", "Médico"], ["tec", "Tecnologia"], ["cap", "Olheiros"], ["loja", "Loja e museu"]].map(([k, l]) => `<button class="sm ${(ui.facFocus || "ct") === k ? "gold" : "ghost"}" data-fac="${k}">${l}</button>`).join("")}</div><div class="v3wrap"><div id="cxart"></div><div class="v3btns"><button class="sm" data-night="1">${V3.night ? "Dia" : "Noite"}</button><button class="sm" data-spin="1">Girar</button></div></div></div><div class="uplist">${FAC_KEYS.map(k => upRow("inv", k)).join("")}</div></div>
      <p class="mute" style="margin:6px 0 0">A estrutura também pesa nas contratações: jogadores recusam clubes com CT, tecnologia e departamento médico fracos.</p></div>
    <div class="card"><div class="h">Ambiente do clube</div>
      <div class="gauges">${meter("Torcida", st.mood.torcida, `Resultados, preços e obras no estádio. ${g ? `Último público: ${g.fans.toLocaleString("pt-BR")} (${Math.round(g.fans / g.cap * 100)}% do estádio).` : ""}`)}
      ${meter("Elenco", st.mood.elenco, "Vitórias animam; derrotas e salários atrasados (caixa negativo) derrubam. Elenco motivado rende mais em campo.")}
      ${meter("Diretoria", st.board.conf, `Expectativa: terminar por volta do ${st.expected || "?"}º. Em zero, você é demitido.`)}
      ${meter("Comissão técnica", st.mood.comissao, "Resultados e estrutura (CT, tecnologia e departamento médico). Ajuda a base a evoluir.")}</div>
    </div>
    <div class="card"><div class="h">Elenco em números</div>
      <div class="tiles"><div><small>Jogadores</small><b>${pros.length}</b><span class="mute">${pros.length - real.length} a definir</span></div><div><small>Idade média</small><b>${avg(real, p => p.a).toFixed(1)}</b></div><div><small>Força média</small><b>${avg(real, p => p.f).toFixed(0)}</b></div><div><small>Valor do elenco</small><b>${money(value)}</b></div></div>
      <div class="posbars">${byPos.map(([k, n]) => `<div>${posTag(k)}<span class="pb"><i style="width:${Math.min(100, n / 8 * 100)}%"></i></span><b>${n}</b></div>`).join("")}</div>
      <div class="lists"><div><small class="mute">Destaques</small>${top.map(p => `<div class="li">${posTag(p.p)} ${esc(gameName(p.n))} <b>${p.f}</b></div>`).join("")}</div>
      <div><small class="mute">Artilheiro</small><div class="li">${scorer && (scorer.g + scorer.gc) ? `${esc(gameName(scorer.n))} <b>${scorer.g + scorer.gc} gols</b>` : "—"}</div>
        <small class="mute">Contratos acabando em ${st.season}</small><div class="li">${expiring.length ? expiring.map(p => esc(p.n)).join(", ") : "nenhum"}</div>
        <small class="mute">Desfalques</small><div class="li">${injured.length ? injured.map(p => esc(p.n) + (p.inj ? ` (lesão ${p.inj})` : " (suspenso)")).join(", ") : "nenhum"}</div></div></div>
    </div>
    <div class="card wide"><div class="row" style="justify-content:space-between"><div class="h" style="margin:0">Categoria de base</div><button class="ghost" id="youthmkt">Contratar jovens para a base</button></div>
      <p class="mute">Jovens reais de até 20 anos. Promova quem estiver pronto (aos 21 anos sobem sozinhos). Propostas de outros clubes por jovens da base são decididas pela diretoria. ${st.inv.cap >= 2 ? "" : "Melhore a captação para ver o potencial dos jovens."}</p>
      ${base.length ? `<div class="scroll"><table class="elenco"><thead><tr><th class="n">Nº</th><th>Pos</th><th>Nome</th><th class="n">Idade</th><th>Força</th><th class="n">Potencial</th><th></th></tr></thead><tbody>${youthRows}</tbody></table></div>` : '<p>Nenhum jovem na base agora. As fontes trazem poucos jogadores com menos de 20 anos; contrate jovens de outros clubes para formar a sua.</p>'}
    </div></div>`;
  // prévia: passar o mouse (ou tocar em "Prévia") mostra como fica depois da obra
  let tmr = null; const later = f => { clearTimeout(tmr); tmr = setTimeout(f, 90); };
  const show = (grp, key) => later(() => {
    const U = upInfo(st, grp, key), tag = `Prévia: ${U.name} nível ${U.lvl + 1}`;
    if (grp === "stad") { showArt("stad", key); $("prevtag").textContent = tag; } else { showArt("cx", key); V3.focus(key); $("prevtag2").textContent = tag; }
  });
  const reset = grp => later(() => { if (grp === "stad") { showArt("stad"); $("prevtag").textContent = ""; } else { showArt("cx"); V3.focus(ui.facFocus || "ct"); $("prevtag2").textContent = ""; } });
  showArt("stad"); showArt("cx");
  $("view").querySelectorAll("[data-prev]").forEach(row => { const [grp, key] = row.dataset.prev.split("|");
    row.addEventListener("mouseenter", () => show(grp, key)); row.addEventListener("mouseleave", () => { if (ui.pinPrev !== row.dataset.prev) reset(grp); }); });
  const setP = () => { const r = setPrices(st, +$("tkp").value, +$("spp").value); if (r.ok) { save(true); vClubes(); } else toast(r.msg); };
  $("tkp") && ($("tkp").onchange = setP); $("spp") && ($("spp").onchange = setP);
  ui.pinPrev = null;
  $("view").onclick = e => {
    const up = e.target.closest("[data-up]"), eye = e.target.closest("[data-eye]"), pr = e.target.closest("[data-promo]");
    if (eye) { const [grp, key] = eye.dataset.eye.split("|"); if (ui.pinPrev === eye.dataset.eye) { ui.pinPrev = null; reset(grp); } else { ui.pinPrev = eye.dataset.eye; show(grp, key); } return; }
    if (up) { const [grp, key] = up.dataset.up.split("|"), U = upInfo(st, grp, key);
      return confirmBox(`${U.lvl ? "Melhorar" : "Construir"} ${U.name} (nível ${U.lvl + 1}) por ${money(U.cost)}? A obra leva ${U.rounds} rodadas.`, () => { const r = requestUpgrade(st, grp, key); toast(r.msg); if (r.ok) { st.news.unshift(r.msg); save(true); } render(); }); }
    if (pr) { const p = P(+pr.dataset.promo); confirmBox(`Promover ${p.n} ao elenco profissional?`, () => { const r = promoteYouth(st, p.id); toast(r.msg); if (r.ok) { st.news.unshift(r.msg); save(true); } render(); }); }
    if (e.target.closest("#youthmkt")) youthMarket();
    if (e.target.closest("[data-night]")) { V3.night = !V3.night; vClubes(); }
    if (e.target.closest("[data-spin]")) V3.resetAuto();
    const fc = e.target.closest("[data-fac]"); if (fc) { ui.facFocus = fc.dataset.fac; V3.focus(ui.facFocus); $("view").querySelectorAll("[data-fac]").forEach(b => b.className = "sm " + (b.dataset.fac === ui.facFocus ? "gold" : "ghost")); }
  };
}

// ---------- Negociação com o jogador ----------
function termsModal(pid, fee, toBase, note, pre) {
  const p = st.players[pid], from = p.club ? club(p.club) : null, me = club(st.userClub), A = playerAsk(st, p, me.id);
  const sug = Math.round(Math.max(p.sal, playerSalary(p, me.div)) / 5) * 5, yrs = p.a >= 31 ? 2 : 3;
  modal(`<div class="row" style="gap:12px">${shirtSVG(from || me, p, 44)}<div><h2 style="font-size:26px">Negociar com ${esc(p.n)}</h2><span class="mute">${POS_LONG[p.p]} · ${p.a} anos · força ${p.f}${from ? " · " + esc(from.name) : " · sem clube"}</span></div></div>
    ${note ? `<p class="negnote">${esc(note)}</p>` : ""}
    <p>${fee ? `O ${esc(from.name)} aceitou ${money(fee)}. ` : ""}Agora é com o jogador: salário e tempo de contrato. Salário atual: <b>${money(p.sal)}/mês</b>.</p>
    <div class="prices"><label>Salário oferecido (R$ mil/mês)<input id="tsal" type="number" min="1" step="5" value="${ui.tSal && ui.tPid === pid ? ui.tSal : sug}"></label>
      <label>Anos de contrato<select id="tyrs">${[1, 2, 3, 4, 5].map(y => `<option value="${y}" ${y === (ui.tYrs && ui.tPid === pid ? ui.tYrs : yrs) ? "selected" : ""}>${y} ano${y > 1 ? "s" : ""}</option>`).join("")}</select></label></div>
    <p class="mute">O jogador compara o nível do campeonato, a estrutura do clube (CT, tecnologia, departamento médico e estádio), a popularidade e o salário. ${fee ? "" : `Sem clube: você paga luvas de 2 salários.`}</p>
    <div class="row"><button class="gold" id="tsend">Enviar proposta ao jogador</button><button class="ghost" id="tclose">Desistir</button></div>`);
  $("tclose").onclick = () => { ui.tSal = ui.tYrs = null; closeModal(); };
  $("tsend").onclick = () => {
    const sal = Math.round(+$("tsal").value), years = +$("tyrs").value; if (!sal || sal <= 0) return toast("Digite o salário.");
    ui.tPid = pid; ui.tSal = sal; ui.tYrs = years;
    const r = playerTerms(st, pid, me.id, sal, years);
    if (!r.ok) {
      if (r.final) { closeModal(); toast(r.reason); st.news.unshift(`Proposta recusada: ${r.reason}`); return; }
      st.news.unshift(`Proposta recusada por ${p.n}: ${r.reason}`);
      if (r.years) ui.tYrs = r.years;
      modal(`<h2 style="font-size:26px">Proposta recusada</h2><p class="negnote">${esc(r.reason)}</p>
        <div class="row"><button class="gold" id="tacc">Oferecer ${money(r.ask)}/mês${r.years ? ` por ${r.years} anos` : ""}</button><button class="ghost" id="tagain">Fazer outra proposta</button><button class="ghost" id="tno">Desistir</button></div>`);
      $("tacc").onclick = () => { ui.tSal = r.ask; termsModal(pid, fee, toBase, null, pre); setTimeout(() => $("tsend") && $("tsend").click(), 0); };
      $("tagain").onclick = () => termsModal(pid, fee, toBase, null, pre); $("tno").onclick = () => { ui.tSal = ui.tYrs = null; closeModal(); };
      return;
    }
    ui.tSal = ui.tYrs = null;
    const x = pre ? preContract(st, pid, { sal, years }) : p.club ? executeBuy(st, pid, fee, toBase, { sal, years }) : buyPlayer(st, pid, { sal, years });
    closeModal(); toast(x.msg); if (x.ok) { st.news.unshift(`${x.msg} Salário de ${money(sal)}/mês por ${years} ano${years > 1 ? "s" : ""}.`); save(true); } render();
  };
}

function youthMarket() {
  const me = st.userClub, cash = club(me).money, pr = p => Math.round(p.val * 1.2), sc = p => (potVisible(st, p) ? p.pot || 0 : p.f);
  const all = Object.values(st.players).filter(p => p.club && p.club !== me && !p.v && p.a <= 20);
  const list = [...all.filter(p => pr(p) <= cash).sort((a, b) => sc(b) - sc(a)).slice(0, 30), ...all.filter(p => pr(p) > cash).sort((a, b) => sc(b) - sc(a)).slice(0, 10)];
  modal(`<div class="row" style="justify-content:space-between"><h2 style="font-size:28px">Jovens de outros clubes</h2><button class="ghost" id="ymclose">Fechar</button></div>
    <p class="mute">Jogadores reais de até 20 anos, de todas as ligas. Primeiro os que cabem no seu caixa. Caixa: <b>${money(club(me).money)}</b>. ${st.inv.cap >= 3 ? "Seus olheiros mostram o potencial." : "Com captação nível 3, seus olheiros mostram o potencial."}</p>
    <div class="scroll"><table><thead><tr><th>Pos</th><th>Nome</th><th>Clube</th><th class="n">Idade</th><th class="n">Força</th><th class="n">Pot.</th><th class="n">Preço</th><th></th></tr></thead><tbody>
    ${list.map(p => `<tr><td>${posTag(p.p)}</td><td>${esc(p.n)}</td><td>${esc(club(p.club).short)}</td><td class="n">${p.a}</td><td class="n">${p.f}</td><td class="n">${potVisible(st, p) ? (p.pot || youthPot(p)) : "?"}</td><td class="n">${money(Math.round(p.val * 1.2))}</td><td><button class="sm" data-yb="${p.id}" ${pr(p) > cash ? 'disabled title="Caixa insuficiente"' : ""}>Contratar</button></td></tr>`).join("") || '<tr><td colspan="8">Nenhum jovem disponível.</td></tr>'}</tbody></table></div>`);
  $("ymclose").onclick = closeModal;
  $("modalbody").querySelectorAll("[data-yb]").forEach(b => b.onclick = () => { const r = signYouth(st, +b.dataset.yb); toast(r.msg); if (r.ok) { st.news.unshift(r.msg); save(true); closeModal(); render(); } });
}
function vEditor() {
  if (!ui.impClub) ui.impClub = st.userClub;
  const c = club(ui.impClub);
  const all = Object.keys(LG).flatMap(d => [...(st.divisions[d] || [])].sort((a, b) => club(a).name.localeCompare(club(b).name)).map(id => [d, id]));
  const cur = c.pids.map(id => st.players[id]).filter(p => !p.v).map(p => `${p.n};${POS_NAME[p.p]};${p.a};${p.num || ""}`).join("\n");
  return `<div class="card" style="margin-top:16px"><details><summary class="h" style="cursor:pointer">Editor de elencos (avançado)</summary>
    <p class="mute">Para corrigir ou completar elencos (útil nas Séries C e D). Uma linha por jogador: <b>Nome;Posição;Idade;Número</b>. Posição: G, L, Z, M ou A.</p>
    <select id="iclub">${all.map(([d, id]) => `<option value="${id}" ${id === ui.impClub ? "selected" : ""}>${esc(divFull(d))} · ${esc(club(id).name)}</option>`).join("")}</select>
    <textarea id="itext" style="margin-top:8px">${esc(cur)}</textarea>
    <div class="row" style="margin-top:8px"><button class="gold" id="iapply">Substituir elenco</button><span class="mute" id="iinfo"></span></div>
    <p class="mute">${DIVS.map(d => { const ids = st.divisions[d]; return `${DIV_NAME[d]}: ${ids.filter(id => club(id).pids.filter(p => !st.players[p].v).length >= 16).length}/${ids.length} com elenco real`; }).join(" · ")}. ${esc(DATA_SOURCES)}</p></details></div>`;
}
function bindEditor() {
  $("iclub").onchange = e => { ui.impClub = e.target.value; ui.editorOpen = true; vSalvar(); };
  $("itext").oninput = () => { $("iinfo").textContent = `${parseImport($("itext").value).length} jogadores reconhecidos`; };
  $("iapply").onclick = () => { const c = club(ui.impClub), list = parseImport($("itext").value); if (!list.length) return toast("Nenhuma linha reconhecida.");
    confirmBox(`Substituir o elenco do ${c.name} por ${list.length} jogadores?`, () => { replaceSquad(st, c.id, list); save(true); toast("Elenco atualizado."); ui.editorOpen = true; vSalvar(); }); };
  if (ui.editorOpen) document.querySelector("#view details").open = true;
}

// ---------- Clubes: escolher liga e clube, ver plantel e base, propor compra ou empréstimo ----------
function openClub(id) { if (id === st.userClub) { tab = "time"; } else { tab = "clubes"; ui.viewClub = id; ui.clubTab = "pro"; } render(); window.scrollTo(0, 0); }
function vClubesList() {
  if (ui.viewClub && st.clubs[ui.viewClub] && ui.viewClub !== st.userClub) return vClubPage(ui.viewClub);
  const cc = ui.clCountry || club(st.userClub).cc || "BRA", lgs = leaguesOf(cc).filter(k => st.divisions[k] && st.divisions[k].length);
  const d = lgs.includes(ui.clDiv) ? ui.clDiv : lgs.includes(club(st.userClub).div) ? club(st.userClub).div : lgs[0];
  const ids = [...st.divisions[d]].sort((a, b) => club(a).name.localeCompare(club(b).name));
  $("view").innerHTML = `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:12px"><div class="h" style="margin:0">Ligas e clubes</div>
      <div class="row">${countrySelect("clcc", cc)}<div class="comps" data-pick="Divisão" style="margin:0">${lgs.map(k => `<button class="${k === d ? "on" : ""}" data-cld="${k}">${esc(DIV_NAME[k])}</button>`).join("")}</div></div></div>
    <p class="mute hidem" style="margin-top:0">Escolha um clube para ver o plantel, a base e fazer propostas de compra ou empréstimo.</p>
    <div class="clgrid">${ids.map(id => { const c = club(id), real = proIds(st, id).filter(p => !st.players[p].v).length;
      return `<button class="clbtn ${id === st.userClub ? "mine" : ""}" data-club="${id}">${badge(c, 34)}<span><b>${esc(c.name)}</b><small>${esc(c.uf)} · ${real ? real + " jogadores" : "elenco a definir"}</small></span></button>`; }).join("")}</div></div>`;
  $("clcc").onchange = e => { ui.clCountry = e.target.value; ui.clDiv = null; vClubesList(); };
  $("view").querySelectorAll("[data-cld]").forEach(b => b.onclick = () => { ui.clDiv = b.dataset.cld; vClubesList(); });
}
// idade em amarelo para veteranos; salário em vermelho só quando pesa e o orçamento está em risco
function condCls(p) { const c = cond(p); return c >= 85 ? "cgood" : c >= 65 ? "cmid" : "cbad"; }
function condTd(p) { if (p.v) return `<td class="mute">—</td>`; const c = cond(p); return `<td title="Condição física ${c}%: ${c >= 85 ? "inteiro" : c >= 65 ? "um pouco cansado" : "cansado: rende menos e se machuca mais"}"><span class="cbar ${condCls(p)}"><b style="width:${c}%"></b></span>${c}%</td>`; }
function ageTd(p) { return p.v ? `<td class="n">—</td>` : p.a >= OLD_AGE ? `<td class="n"><span class="oldage" title="Veterano (${OLD_AGE} anos ou mais)">${p.a}</span></td>` : `<td class="n">${p.a}</td>`; }
// pé preferido curto (D, E, A) e ordenação do elenco pelo cabeçalho
// ficha rápida do jogador: posição, força, condição, idade, pé e qualidades
function playerInfoLine(p) {
  const f = footOf(p), pe = f === "Destro" ? "Direito" : f === "Canhoto" ? "Esquerdo" : "Os dois";
  return `<div class="pinfo2"><div class="pi-top">${posTag(p.p)} <b>${esc(p.n)}</b><span class="pi-f">${p.f}</span></div>
    <div class="pi-row"><span>💪 ${cond(p)}%</span><span>🎂 ${p.a} anos</span>${p.v ? "" : `<span>🦶 ${pe}</span>`}${p.inj ? `<span class="pi-bad">✚ lesionado ${p.inj} rod.</span>` : liveMarks()[p.id] === "inj" ? '<span class="pi-bad">✚ machucou neste jogo: troque-o</span>' : ""}${liveMarks()[p.id] === "yel" ? '<span class="pi-bad" style="color:#e0a100">🟨 já tem amarelo</span>' : ""}${p.sus ? '<span class="pi-bad">🟥 suspenso</span>' : ""}</div>
    ${(p.tr || []).length ? `<div class="pi-tr">${p.tr.map(t => `<span>${esc(t)}</span>`).join("")}</div>` : '<div class="pi-tr"><span class="mute">sem qualidade especial</span></div>'}</div>`;
}
function footShort(p) { const f = footOf(p); return `<span title="Chuta com o pé ${f === "Destro" ? "direito" : f === "Canhoto" ? "esquerdo" : "direito e o esquerdo"}">${f === "Destro" ? "Dir." : f === "Canhoto" ? "Esq." : "Ambos"}</span>`; }
function eSorted(ids) {
  const k = ui.eSort; if (!k) return ids; const P = id => st.players[id], ord = { G: 0, L: 1, Z: 2, M: 3, F: 4 };
  const v = { pos: id => ord[P(id).p], age: id => P(id).a, f: id => -P(id).f, cond: id => cond(P(id)), nota: id => -(P(id).rn ? P(id).rs / P(id).rn : 0) }[k];
  return [...ids].sort((a, b) => v(a) - v(b));
}
function salTd(p, risk, cls = "") { if (p.v) return `<td class="n mute ${cls}">—</td>`; const h = heavySalary(st, p, risk); return `<td class="n ${cls}">${h ? `<span class="salbad" title="Salário alto: pesa na folha e o orçamento está em risco">${money(p.sal)}</span>` : money(p.sal)}</td>`; }
function legendAS(risk) { return `<p class="mute legend"><span class="oldage">32</span> veterano (${OLD_AGE}+ anos)${risk ? ` · <span class="salbad">salário</span> pesa na folha: o orçamento está em risco` : ""}</p>`; }
function vClubPage(id) {
  const c = club(id), P = x => st.players[x], me = club(st.userClub);
  const pros = proIds(st, id).map(P).sort((a, b) => POS_ORDER.indexOf(a.p) - POS_ORDER.indexOf(b.p) || b.f - a.f), base = baseIds(st, id).map(P).sort((a, b) => b.f - a.f);
  const real = pros.filter(p => !p.v), avg = real.length ? real.reduce((s, p) => s + p.f, 0) / real.length : 0;
  const grp = grpOf(st, id);
  const pos = table(st, c.div, grp).findIndex(x => x.id === id) + 1;
  const list = ui.clubTab === "base" ? base : pros;
  const risk = budgetRisk(st, id);
  const row = p => `<tr><td class="n num">${p.num || ""}</td><td>${posTag(p.p)}</td><td class="${p.v ? "vac" : ""}"><b>${esc(p.n)}</b>${p.reb ? ' <span title="Nova geração: voltou à base depois de se aposentar">🌱</span>' : ""}${p.loan ? ' <span class="pill">emprestado</span>' : ""}${isKey(st, p) ? ' <span class="pill" title="Titular">titular</span>' : ""}<br><small class="mute">${esc((p.tr || []).join(", "))}</small></td>
    ${ageTd(p)}<td><span class="fbar"><b style="width:${(p.f - 30) / 65 * 100}%"></b></span>${p.f}</td>${ui.clubTab === "base" ? `<td class="n">${potVisible(st, p) ? p.pot || youthPot(p) : "?"}</td>` : ""}
    <td class="n">${p.v ? "—" : money(p.val)}</td>${salTd(p, risk)}<td>${p.v ? "" : `até ${p.ct}`}</td>
    <td>${p.v ? "" : `<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="sm" data-buy="${p.id}">Proposta</button>${p.base || p.loan ? "" : `<button class="sm ghost" data-loan="${p.id}">Empréstimo</button>`}</div>`}</td></tr>`;
  $("view").innerHTML = `<div class="card clubhead"><div class="row" style="gap:16px"><button class="ghost sm" id="clback">← Clubes</button>${badge(c, 64)}<div><h2 style="font-size:32px">${esc(c.name)}</h2>
      <span class="mute">${esc(divFull(c.div))}${c.cc === "BRA" ? " · " + esc(c.uf) : ""} · ${pos ? pos + "º lugar" : "sem jogos"}${grp ? " no grupo" : ""} · estádio ${c.cap.toLocaleString("pt-BR")} lugares</span></div>
      <div class="tiles" style="margin:0 0 0 auto;min-width:min(100%,380px)"><div><small>Jogadores</small><b>${pros.length}</b></div><div><small>Força média</small><b>${avg.toFixed(0)}</b></div><div><small>Base</small><b>${base.length}</b></div><div><small>Seu caixa</small><b style="font-size:18px">${money(me.money)}</b></div></div></div></div>
    <div class="card"><div class="row" style="margin-bottom:10px"><button class="${ui.clubTab !== "base" ? "gold" : "ghost"}" id="ctpro">Profissional (${pros.length})</button><button class="${ui.clubTab === "base" ? "gold" : "ghost"}" id="ctbase">Base (${base.length})</button></div>
      ${list.length ? `<div class="scroll"><table class="elenco"><thead><tr><th class="n">Nº</th><th>Pos</th><th>Nome</th><th class="n">Idade</th><th>Força</th>${ui.clubTab === "base" ? '<th class="n">Pot.</th>' : ""}<th class="n">Valor</th><th class="n">Salário</th><th>Contrato</th><th></th></tr></thead><tbody>${list.map(row).join("")}</tbody></table></div>${legendAS(risk)}`
        : `<p class="mute">${ui.clubTab === "base" ? "Este clube não tem jovens na base." : "Sem jogadores."}</p>`}
      <p class="mute">Titulares custam mais caro e raramente são emprestados. Empréstimos valem até o fim da temporada.</p></div>`;
  $("clback").onclick = () => { ui.viewClub = null; ui.clDiv = c.div; ui.clCountry = c.cc || "BRA"; vClubesList(); };
  $("ctpro").onclick = () => { ui.clubTab = "pro"; vClubPage(id); };
  $("ctbase").onclick = () => { ui.clubTab = "base"; vClubPage(id); };
  $("view").onclick = e => {
    const b = e.target.closest("[data-buy]"), l = e.target.closest("[data-loan]");
    if (b) offerModal(+b.dataset.buy); if (l) loanModal(+l.dataset.loan);
  };
}
function offerModal(pid, note) {
  const p = st.players[pid], c = club(p.club), me = club(st.userClub), ask = askPrice(st, p);
  const youth = p.a <= 20;
  modal(`<div class="row" style="gap:12px">${shirtSVG(c, p, 44)}<div><h2 style="font-size:26px">${esc(p.n)}</h2><span class="mute">${POS_LONG[p.p]} · ${p.a} anos · força ${p.f} · ${esc(c.name)}${p.base ? " (base)" : ""}</span></div></div>
    ${note ? `<p style="font-weight:700">${esc(note)}</p>` : ""}
    <p>Valor de mercado: <b>${money(p.val)}</b>${isKey(st, p) ? " · é titular, o clube pede mais" : ""}. Seu caixa: <b>${money(me.money)}</b>.</p>
    <label for="offv">Sua proposta (em R$ milhões)</label><br><input id="offv" inputmode="decimal" value="${(Math.round(p.val / 100) / 10).toString().replace(".", ",")}" style="width:160px">
    ${youth ? `<label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="offbase" style="width:20px;height:20px;min-height:0" ${p.base ? "checked" : ""}> Levar para a minha base</label>` : ""}
    <div class="row" style="margin-top:14px"><button class="gold" id="offsend">Enviar proposta</button><button class="ghost" id="offclose">Fechar</button></div>`);
  $("offclose").onclick = closeModal;
  $("offsend").onclick = () => {
    const amount = Math.round(parseFloat($("offv").value.replace(",", ".")) * 1000); if (!amount || amount <= 0) return toast("Digite um valor.");
    if (amount > me.money) return toast("Você não tem esse valor em caixa.");
    const toBase = youth && $("offbase") && $("offbase").checked, r = evalOffer(st, pid, amount);
    if (r.status === "accepted") { if (toBase) { const x = executeBuy(st, pid, amount, toBase); closeModal(); toast(x.msg); if (x.ok) { st.news.unshift(x.msg); save(true); } render(); } else termsModal(pid, amount, false); }
    else if (r.status === "counter") {
      modal(`<p style="font-size:18px">O <b>${esc(c.name)}</b> não aceitou ${money(amount)}, mas faz uma contraproposta: <b>${money(r.counter)}</b> por ${esc(p.n)}.</p>
        <div class="row"><button class="gold" id="cyes" ${me.money < r.counter ? "disabled" : ""}>Aceitar ${money(r.counter)}</button><button class="ghost" id="cnew">Nova proposta</button><button class="ghost" id="cno">Desistir</button></div>`);
      $("cyes").onclick = () => { if (toBase) { const x = executeBuy(st, pid, r.counter, toBase); closeModal(); toast(x.msg); if (x.ok) { st.news.unshift(x.msg); save(true); } render(); } else termsModal(pid, r.counter, false); };
      $("cnew").onclick = () => offerModal(pid); $("cno").onclick = closeModal;
    } else offerModal(pid, `O ${c.name} recusou ${money(amount)}. A proposta ficou muito abaixo do que eles querem.`);
  };
}
function loanModal(pid) {
  const p = st.players[pid], c = club(p.club);
  modal(`<div class="row" style="gap:12px">${shirtSVG(c, p, 44)}<div><h2 style="font-size:26px">Empréstimo: ${esc(p.n)}</h2><span class="mute">${POS_LONG[p.p]} · ${p.a} anos · força ${p.f} · ${esc(c.name)}</span></div></div>
    <p>Empréstimo até o fim de ${st.season}, sem custo de compra. Quanto do salário (${money(p.sal)}/mês) você paga?</p>
    <div class="row">${[[0.5, "50%"], [0.75, "75%"], [1, "100%"]].map(([v, l]) => `<button class="${v === 1 ? "gold" : "ghost"}" data-sh="${v}">${l} · ${money(Math.round(p.sal * v))}/mês</button>`).join("")}</div>
    <p class="mute">Quanto mais você pagar, maior a chance de o clube aceitar. Titulares quase nunca são emprestados.</p><button class="ghost" id="lclose">Fechar</button>`);
  $("lclose").onclick = closeModal;
  $("modalbody").querySelectorAll("[data-sh]").forEach(b => b.onclick = () => {
    const sh = +b.dataset.sh, r = evalLoan(st, pid, sh);
    if (!r.ok) { toast(r.msg); return; }
    const x = executeLoan(st, pid, sh); closeModal(); toast(x.msg); if (x.ok) { st.news.unshift(x.msg); save(true); } render();
  });
}

// ---------- Histórico ----------
function histCont() {
  const rows = [...st.history].reverse().filter(x => x.ct && Object.keys(x.ct).length);
  if (!rows.length) return '<p class="mute">Termine uma temporada para ver os campeões continentais.</p>';
  return `<div class="scroll"><table><thead><tr><th>Ano</th>${CONT_LIST.map(([, l]) => `<th>${esc(l)}</th>`).join("")}</tr></thead><tbody>${rows.map(x => `<tr><td>${x.season}</td>${CONT_LIST.map(([k]) => `<td>${x.ct[k] ? `<span class="clk" data-club="${x.ct[k]}">${esc(club(x.ct[k]).name)}</span>` : "—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function histWorld() {
  const lgs = leaguesOf(ui.hCountry).filter(k => k.length > 1), rows = [...st.history].reverse().filter(x => x.w);
  if (!rows.length) return '<p class="mute">Termine uma temporada para ver os campeões das ligas de fora.</p>';
  return `<div class="scroll"><table><thead><tr><th>Ano</th>${lgs.map(k => `<th>${esc(DIV_NAME[k])}</th>`).join("")}</tr></thead><tbody>${rows.map(x => `<tr><td>${x.season}</td>${lgs.map(k => `<td>${x.w[k] ? `<span class="clk" data-club="${x.w[k]}">${esc(club(x.w[k]).name)}</span>` : "—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function vHist() {
  if (!ui.hCountry || ui.hCountry === "BRA") ui.hCountry = (club(st.userClub).cc !== "BRA" && club(st.userClub).cc) || "ENG";
  const h = [...st.history].reverse();
  $("view").innerHTML = `<div class="grid2"><div class="card"><div class="h">Campeões</div>${h.length ? `<div class="scroll"><table><thead><tr><th>Ano</th><th>Série A</th><th>Série B</th><th>Série C</th><th>Série D</th><th>Copa</th><th>Supercopa</th></tr></thead><tbody>${h.map(x => `<tr><td>${x.season}</td>${["A", "B", "C", "D", "cup", "sup"].map(k => `<td>${x[k] ? esc(club(x[k]).name) : "—"}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : '<p class="mute">Termine uma temporada para ver os campeões aqui.</p>'}</div>
    <div class="card"><div class="h">Sua carreira</div>${h.length ? h.map(x => `<p style="margin:0 0 8px">${x.season}: ${esc(club(x.user).name)} — ${x.pos}º na ${esc(divFull(x.div))}</p>`).join("") : ""}${st.career.map(x => `<p class="mute" style="margin:0 0 6px">Deixou o ${esc(x.club)} em ${x.until} (rodada ${x.round})</p>`).join("")}<p class="mute">Atual: ${esc(club(st.userClub).name)} desde ${st.career.length ? st.career[st.career.length - 1].until : "o início"}.</p></div></div>
    <div class="card" style="margin-top:16px"><div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="h" style="margin:0">Campeões pelo mundo</div>${countrySelect("hcc", ui.hCountry)}</div>${histWorld()}</div>
    <div class="card" style="margin-top:16px"><div class="h">Campeões continentais e mundiais</div>${histCont()}</div>`;
  $("hcc").onchange = e => { ui.hCountry = e.target.value; vHist(); };
}

// ---------- Salvar ----------
function cfgHTML() {
  const opt = (k, v, l) => `<button class="sm ${CFG[k] === v ? "gold" : "ghost"}" data-cfg="${k}" data-v="${v}">${l}</button>`;
  const tog = (k, l, d) => `<label class="cfgrow"><input type="checkbox" data-cfgb="${k}" ${CFG[k] ? "checked" : ""}><span><b>${l}</b><small class="mute">${d}</small></span></label>`;
  return `<div class="card" id="cfgcard" style="margin-bottom:16px"><div class="h">Configurações</div>
    <div class="cfggrid"><div><b>Velocidade da partida</b><div class="row" style="margin-top:6px">${opt("speed", "lento", "Lenta")}${opt("speed", "normal", "Normal")}${opt("speed", "rapido", "Rápida")}</div><small class="mute">Dá para trocar também durante o jogo.</small></div>
    <div><b>Sons da partida</b><div class="row" style="margin-top:6px;align-items:center"><button class="sm ${SFX.on ? "gold" : "ghost"}" id="cfgsnd">${SFX.on ? "Ligados" : "Desligados"}</button><input id="cfgvol" type="range" min="0" max="1" step="0.05" value="${SFX.vol}" aria-label="Volume" style="width:140px;accent-color:var(--gold)"></div><small class="mute">Apito, torcida, gol, cartões e lesões.</small></div></div>
    <div class="cfggrid" style="margin-top:12px">
      ${tog("pauseHT", "Parar no intervalo", "Abre o campo e o banco para mexer no time.")}
      ${tog("pauseRed", "Parar no cartão vermelho", "Para o jogo e abre o banco na expulsão.")}
      ${tog("pauseInj", "Parar na lesão do meu time", "Se desligado, o jogo troca o lesionado sozinho.")}
      ${tog("g3d", "Gráficos 3D", "Estádio e instalações em 3D. Desligue em celulares mais fracos.")}
      ${tog("spin", "Câmera 3D girando sozinha", "Você ainda pode girar arrastando.")}
    </div></div>`;
}
function bindCfg() {
  const card = $("cfgcard"); if (!card) return;
  card.querySelectorAll("[data-cfg]").forEach(b => b.onclick = () => { CFG[b.dataset.cfg] = b.dataset.v; saveCfg(); card.outerHTML = cfgHTML(); bindCfg(); toast("Configuração salva."); });
  card.querySelectorAll("[data-cfgb]").forEach(b => b.onchange = () => { CFG[b.dataset.cfgb] = b.checked; saveCfg(); toast("Configuração salva."); });
  $("cfgsnd").onclick = () => { SFX.setOn(!SFX.on); card.outerHTML = cfgHTML(); bindCfg(); };
  $("cfgvol").oninput = e => SFX.setVol(+e.target.value);
}
function vSalvar() {
  $("view").innerHTML = `${cfgHTML()}<div class="grid2"><div class="card"><div class="h">Salvar jogo</div>
    <p class="mute" style="margin-top:0">O jogo salva sozinho neste navegador a cada partida. Para levar a carreira para outro aparelho, copie o código e cole lá.</p>
    <div class="row"><button class="gold" id="snow">Salvar agora</button><button class="ghost" id="scopy">Copiar código do save</button><button class="ghost" id="sdown">Baixar arquivo do save</button></div>
    <div class="h" style="margin-top:22px">Carregar</div>
    <textarea id="sin" placeholder="Cole aqui o código do save" style="min-height:120px"></textarea>
    <div class="row" style="margin-top:8px"><button id="sload">Carregar código</button><label class="ghost upl">Abrir arquivo<input type="file" id="sfile" accept=".json,.txt" hidden></label></div></div>
    <div class="card"><div class="h">Este jogo</div><p style="margin-top:0"><b>${esc(st.saveName || "Sem nome")}</b> ${ON ? "" : `<button class="ghost sm" id="sren">Renomear</button>`}</p><p class="mute">O jogo salva sozinho a cada partida. Você pode ter vários jogos salvos e trocar entre eles.</p><div class="row" style="margin-bottom:16px"><button class="ghost" id="smine">💾 Meus jogos salvos</button></div>
    <div class="h">Nova carreira</div><p class="mute" style="margin-top:0">Volta ao menu para começar outro jogo. Este continua salvo na lista.</p><button class="ghost" id="snew">Escolher outro clube</button></div></div>${vEditor()}`;
  bindEditor(); bindCfg();
  $("snow").onclick = () => save();
  $("sdown").onclick = async () => { const code = await packSave(st), fname = `resenha-fute-${club(st.userClub).short}-${st.season}-r${st.round + 1}.txt`;
    // dentro do Claude: usa o recurso de download da página; fora (ex.: site no Netlify): link normal
    try { const dl = window.claude && window.claude.use ? await Promise.race([window.claude.use("downloads"), new Promise(r => setTimeout(() => r(null), 1500))]) : null;
      if (dl) { await dl.save({ filename: fname, data: code }); return toast("Arquivo do save baixado."); } } catch (e) { return toast("Download cancelado."); }
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([code], { type: "text/plain" })); a.download = `resenha-fute-${club(st.userClub).short}-${st.season}-r${st.round + 1}.txt`; document.body.append(a); a.click(); a.remove(); toast("Arquivo do save baixado. Para continuar em outro aparelho, use \"Abrir arquivo\"."); };
  $("scopy").onclick = async () => { const code = await packSave(st); try { await navigator.clipboard.writeText(code); toast("Código copiado."); } catch (e) { $("sin").value = code; toast("Copie o código da caixa abaixo."); } };
  const load = async txt => { try { const s = await unpackSave(txt); if (!s.clubs || !s.userClub) throw 0; st = migrate(s); save(true); startGame(); toast("Carreira carregada."); } catch (e) { toast("Código inválido."); } };
  $("sload").onclick = () => load($("sin").value);
  $("sfile").onchange = e => { const f = e.target.files[0]; if (f) f.text().then(load); };
  $("snew").onclick = () => { save(true); st = null; ui.pick = null; ui.proto = null; ui.saves = undefined; $("game").style.display = "none"; showHome(); };
  $("smine") && ($("smine").onclick = () => { save(true); st = null; ui.saves = undefined; $("game").style.display = "none"; showHome(true); });
  $("sren") && ($("sren").onclick = () => { const n = prompt("Nome deste jogo:", st.saveName || ""); if (n && n.trim()) { st.saveName = n.trim().slice(0, 40); save(); vSalvar(); } });
}

document.addEventListener("click", e => { const el = e.target.closest("#game [data-club]"); if (el && !e.target.closest("button[data-buy],button[data-loan]")) openClub(el.dataset.club); });
// ---------- Início do app ----------
const hot = window.claude?.hot;
const boot = d => { if (d && d.st && d.st.userClub) { st = migrate(d.st); startGame(); } else showHome(); };
hot && hot.ready ? hot.ready(boot) : boot(hot?.data ?? {});
}
