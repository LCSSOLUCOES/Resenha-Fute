
// =====================================================================
// ---------- Modo online: salas com até 10 técnicos no mesmo campeonato ----------
// =====================================================================
// Servidor: Supabase (tabelas rooms e seats). Sem servidor configurado, usa um "servidor de teste"
// dentro do próprio navegador (localStorage), que funciona entre abas — bom para testar.
const NETCFG = { url: "https://gqloeqwsdacplkvjvuvk.supabase.co", key: "sb_publishable_tHbNpnnkdngkSAI8YgN37w_E_VXMR_G" };
// para testar sem internet (abas do mesmo navegador): abra o jogo com #teste no fim do endereço
if (location.hash.includes("teste")) NETCFG.url = "";
const MAX_SEATS = 10;
const PROF_KEYS = ["lineup", "bench", "tactic", "vac", "formation", "posture", "marking", "style", "side", "fkTaker", "tickets", "captain", "penTaker"];
const ONLINE_OPS = ["acceptNT", "answerNTRenew", "declineNT", "leaveNT", "setNTSquad", "preContract", "placeBid", "answerRetire", "rescindPlayer", "punishPlayer", "requestUpgrade", "setPrices", "executeBuy", "executeLoan", "promoteYouth", "signYouth", "buyPlayer", "sellPlayer", "renewPlayer", "answerOffer", "takeJob"];
const LIGHT = "code,host,status,version,tag,opened_at,time_limit,lock,lock_at,opts";
const SEAT_LIGHT = "room,slot,cid,coach,club,ready,tag,ready_at";
const iso = (t = Date.now()) => new Date(t).toISOString();
let SKEW = 0; const srvNow = () => Date.now() + SKEW; // relógio do servidor (cada aparelho pode estar adiantado ou atrasado)
const noteNow = r => { if (r && r.now) SKEW = Date.parse(r.now) - Date.now(); return r; };
// identidade desta aba (duas abas no mesmo navegador contam como dois técnicos)
let myCid = (() => { let c = sessionStorage.getItem("fm_cid"); if (!c) { c = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("fm_cid", c); } return c; })();
const tagOf = s => s.season + ":" + s.round;

const LocalNet = {
  test: true,
  _get(k) { try { return JSON.parse(localStorage.getItem("fmnet:" + k) || "null"); } catch (e) { return null; } },
  _set(k, v) { localStorage.setItem("fmnet:" + k, JSON.stringify(v)); },
  _light(r) { if (!r) return null; const o = {}; LIGHT.split(",").forEach(k => { o[k] = r[k] ?? null; }); return o; },
  async createRoom(row) { if (this._get("room:" + row.code)) return null; const r = Object.assign({ lock: null, lock_at: null, recs: null, summary: null }, row); this._set("room:" + row.code, r); this._set("seats:" + row.code, []); return this._light(r); },
  async getRoom(code, full) { const r = this._get("room:" + code); return full ? r : this._light(r); },
  async patchRoom(code, patch, cond = {}) {
    const r = this._get("room:" + code); if (!r) return null;
    if (cond.version != null && r.version !== cond.version) return null;
    if (cond.lockFree && r.lock && Date.parse(r.lock_at) > Date.now() - 90000) return null;
    Object.assign(r, patch); this._set("room:" + code, r); return this._light(r);
  },
  async seats(code, full) { const s = this._get("seats:" + code) || []; return s.map(x => full ? x : (({ ops, prof, ...rest }) => rest)(x)).sort((a, b) => a.slot - b.slot); },
  async addSeat(row) { const s = this._get("seats:" + row.room) || []; if (s.some(x => x.slot === row.slot)) return null; s.push(Object.assign({ ready: false, tag: null, ready_at: null, ops: null, prof: null }, row)); this._set("seats:" + row.room, s); return row; },
  async patchSeat(code, slot, patch) { const s = this._get("seats:" + code) || [], x = s.find(y => y.slot === slot); if (!x) return null; Object.assign(x, patch); this._set("seats:" + code, s); return x; },
  async kick(code, hk, slot) { const r = this._get("room:" + code); if (!r || !r.host_key || r.host_key !== hk) return null; const s = this._get("seats:" + code) || [], x = s.find(y => y.slot === slot); if (!x || x.cid === r.host) return null; Object.assign(x, { gone: true, ready: true }); this._set("seats:" + code, s); return x; },
  async deleteRoom(code, hk) { const r = this._get("room:" + code); if (!r || !r.host_key || r.host_key !== hk) return false; localStorage.removeItem("fmnet:room:" + code); localStorage.removeItem("fmnet:seats:" + code); return true; },
};
const SupaNet = {
  test: false,
  // o jogo só usa funções do servidor (as tabelas ficam fechadas: ninguém consegue listar as salas)
  async rpc(fn, args) {
    const r = await fetch(NETCFG.url + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: NETCFG.key, "Content-Type": "application/json" }, body: JSON.stringify(args) });
    if (!r.ok) throw new Error("Servidor: " + r.status);
    const t = await r.text(); return t && t !== "null" ? JSON.parse(t) : null;
  },
  // o estado (~1 MB) vai em partes de 300 KB e o servidor monta
  async withState(code, patch) {
    if (patch.state == null) return patch;
    const up = Math.random().toString(36).slice(2), s = patch.state, parts = Math.ceil(s.length / 300000);
    for (let i = 0; i < parts; i++) { const ok = await this.rpc("fm_put_chunk", { p_code: code, p_up: up, p_idx: i, p_data: s.slice(i * 300000, (i + 1) * 300000) }); if (!ok) throw new Error("falha ao enviar parte"); }
    const p = Object.assign({}, patch, { state_up: up, state_parts: parts }); delete p.state; return p;
  },
  async createRoom(row) { const { state, ...rest } = row; const r = await this.rpc("fm_create_room", { p: rest }); if (!r) return null; if (state) await this.patchRoom(row.code, { state }, { version: 0 }); return r; },
  getRoom(code, full) { return this.rpc("fm_get_room", { p_code: code, p_full: !!full }); },
  async patchRoom(code, patch, cond = {}) { const p = await this.withState(code, patch); return this.rpc("fm_patch_room", { p_code: code, p_patch: p, p_version: cond.version ?? null, p_lockfree: !!cond.lockFree }); },
  async seats(code, full) { return (await this.rpc("fm_seats", { p_code: code, p_full: !!full })) || []; },
  addSeat(row) { return this.rpc("fm_add_seat", { p: row }); },
  patchSeat(code, slot, patch) { return this.rpc("fm_patch_seat", { p_code: code, p_slot: slot, p_patch: patch }); },
  kick(code, hk, slot) { return this.rpc("fm_kick", { p_code: code, p_host: hk, p_slot: slot }); },
  deleteRoom(code, hk) { return this.rpc("fm_delete_room", { p_code: code, p_host: hk }); },
};
const NET = () => NETCFG.url ? SupaNet : LocalNet;

// ----- grava as ações do técnico (compras, vendas, obras...) para o servidor repetir na rodada -----
const ORIG = {}; let opDepth = 0;
ONLINE_OPS.forEach(f => {
  if (typeof window[f] !== "function") return;
  ORIG[f] = window[f];
  window[f] = function (s, ...a) {
    if (ON && s === st && opDepth === 0) ON.ops.push({ f, a: JSON.parse(JSON.stringify(a)) });
    opDepth++; try { return ORIG[f].call(this, s, ...a); } finally { opDepth--; }
  };
});

function onlineSaveLocal() { if (ON) { const m = JSON.stringify({ code: ON.code, slot: ON.slot, cid: myCid, hk: ON.hk || undefined }); localStorage.setItem("fm_online", m); sessionStorage.setItem("fm_online", m);
  // a sala também entra em "Meus jogos salvos" (sem precisar do código de novo)
  const id = "room_" + ON.code; Store.getMeta(id).then(old => { const nm = (old && old.name) || (ui.saveName && ui.saveName.trim()) || `Sala ${ON.code}`; return Store.putMeta(saveMeta(st, { id, name: nm, mode: "amigos", code: ON.code, slot: ON.slot, cid: myCid, hk: ON.hk || (old && old.hk) || undefined })); }).catch(() => {}); } }
// link de convite: quem abre cai direto na tela de entrar, com o código já preenchido
function inviteLink(code) { return location.origin + location.pathname + "#sala=" + code; }
function inviteCode() { const m = /sala=([A-Za-z0-9]{4,8})/.exec(location.hash || ""); return m ? m[1].toUpperCase() : null; }
function onlineMeta() { try { return JSON.parse(sessionStorage.getItem("fm_online") || localStorage.getItem("fm_online") || "null"); } catch (e) { return null; } }
function removedFromRoom(code, msg) {
  if (ON && ON.timer) clearInterval(ON.timer); ON = null; hideOverlay();
  localStorage.removeItem("fm_online"); sessionStorage.removeItem("fm_online");
  Store.del("room_" + code).catch(() => {});
  modal(`<div class="h">Sala ${esc(code)}</div><p>${esc(msg)}</p><p class="mute">Ela saiu da sua lista de jogos salvos.</p><div class="row" style="justify-content:flex-end"><button class="gold" id="rmok">Voltar ao menu</button></div>`);
  $("rmok").onclick = () => { closeModal(); st = null; ui.saves = undefined; $("game").style.display = "none"; showHome(); };
}
// criador: remover técnico (o clube dele passa a ser do computador) e excluir a sala
function kickSeat(slot) {
  const s = (ON.seats || []).find(x => x.slot === slot); if (!s) return;
  confirmBox(`Remover ${s.coach} da sala? O clube dele passa a ser comandado pelo computador e ele não volta mais com este lugar. Não dá para desfazer.`, async () => {
    try { const r = await NET().kick(ON.code, ON.hk, slot); if (!r) return toast("Só o criador da sala, no aparelho em que criou, pode remover técnicos."); Object.assign(s, { gone: true }); toast(`${s.coach} foi removido da sala.`); onlinePoll(); if ($("lstart")) showLobby(); }
    catch (e) { toast("Sem conexão com a sala. Tente de novo."); }
  });
}
function deleteRoomAsk() {
  confirmBox(`Excluir a sala ${ON.code} para todos? O campeonato da sala é apagado e ninguém consegue mais entrar. Não dá para desfazer.`, async () => {
    try { const ok = await NET().deleteRoom(ON.code, ON.hk); if (!ok) return toast("Só o criador da sala, no aparelho em que criou, pode excluir."); removedFromRoom(ON.code, "Você excluiu esta sala."); }
    catch (e) { toast("Sem conexão com a sala. Tente de novo."); }
  });
}
function hostTools() { return ON && ON.host && ON.hk ? `<button class="ghost sm danger" id="netdel">🗑 Excluir sala</button>` : ""; }
function bindSeatTools(root) {
  root.querySelectorAll("[data-kick]").forEach(b => b.onclick = () => kickSeat(+b.dataset.kick));
  const d = root.querySelector("#netdel"); if (d) d.onclick = deleteRoomAsk;
}
function leaveOnline() { if (ON && ON.timer) clearInterval(ON.timer); ON = null; localStorage.removeItem("fm_online"); sessionStorage.removeItem("fm_online"); location.reload(); }
// pronto = apertou Pronto nesta rodada, ou foi removido da sala (não segura mais ninguém)
const seatReady = (s, room) => !!(s.gone || (s.ready && s.tag === (room || {}).tag));
function newSession(code, slot, host, hk) { return { code, slot, host, hk: hk || null, cid: myCid, version: -1, tag: null, base: null, ops: [], timer: null, room: null, seats: [], waiting: false, busy: false, shownSummary: -1 }; }

// ---------- Tela inicial: sozinho / criar sala / entrar ----------
(function setupModes() {
  const wrap = $("setup").querySelector(".wrap"), anchor = wrap.querySelector(".row");
  const bar = document.createElement("div"); bar.id = "netmodes"; bar.className = "netmodes";
  bar.innerHTML = `<button data-nm="solo" class="on">Jogar sozinho</button><button data-nm="host">Criar sala online</button><button data-nm="join">Entrar numa sala</button>`;
  const opts = document.createElement("div"); opts.id = "netopts";
  anchor.before(bar); anchor.before(opts);
  ui.nm = "solo";
  bar.onclick = e => { const b = e.target.closest("[data-nm]"); if (!b) return; ui.nm = b.dataset.nm; if (ui.nm !== "join" && ui.joinRoom) { ui.joinRoom = null; ui.proto = null; ui.pick = null; } if (ui.nm === "solo") $("divtabs").style.display = ""; renderSetup(); };
  const solo = $("startbtn").onclick;
  $("startbtn").onclick = () => ui.nm === "host" ? hostCreate() : ui.nm === "join" ? joinEnter() : solo();
  if ($("setup").style.display !== "none") renderSetup();
})();
function netNoPick() { return (ui.nm === "host" && ui.nDraw === "1") || (ui.nm === "join" && !!ui.joinRoom && !!ui.joinRoom.draw); }
function roomOpts(r) { try { return JSON.parse((r && r.opts) || "{}"); } catch (e) { return {}; } }
function netSetupHook() {
  const bar = $("netmodes"); if (!bar) return;
  bar.querySelectorAll("[data-nm]").forEach(b => b.classList.toggle("on", b.dataset.nm === ui.nm));
  const o = $("netopts"), test = NET().test;
  const testNote = test ? `<p class="mute" style="margin:6px 0 0">Servidor online ainda não ligado: por enquanto a sala funciona como <b>teste</b>, entre abas deste mesmo navegador.</p>` : "";
  if (ui.nm === "host") {
    if (!$("tlimit")) o.innerHTML = `<div class="card netcard"><b>Criar sala online</b><p class="mute" style="margin:4px 0 10px">Escolha seu nome e seu clube. Depois mande o código da sala para os amigos (até ${MAX_SEATS} técnicos).</p>
      <div class="netopt"><label>Divisão em que todos começam ${divSelect("ndiv", ui.nDiv || "A").replace(">", `><option value="any" ${ui.nDiv === "any" ? "selected" : ""}>Qualquer divisão (cada um escolhe)</option>`)}</label></div>
      <div class="netopt"><label>Clubes <select id="ndraw"><option value="0">Escolha livre</option><option value="1" ${ui.nDraw === "1" ? "selected" : ""}>Sorteio aleatório</option></select></label></div>
      <div class="netopt"><label>Tempo por rodada <select id="tlimit"><option value="">Livre (sem limite)</option><option value="60">1 minuto</option><option value="120">2 minutos</option><option value="180">3 minutos</option><option value="300">5 minutos</option><option value="600">10 minutos</option></select></label></div>${testNote}</div>`;
    $("ndiv").onchange = e => { ui.nDiv = e.target.value; if (ui.nDiv === "any") { ui.nDraw = "0"; $("ndraw").value = "0"; } else { ui.setupCountry = LG[ui.nDiv].c; ui.setupDiv = ui.nDiv; } ui.pick = null; renderSetup(); };
    $("ndraw").onchange = e => { ui.nDraw = e.target.value; if (ui.nDraw === "1" && ui.nDiv === "any") { ui.nDiv = "A"; $("ndiv").value = "A"; ui.setupCountry = "BRA"; ui.setupDiv = "A"; } ui.pick = null; renderSetup(); };
    if (!ui.nDiv) { ui.nDiv = "A"; ui.setupCountry = "BRA"; ui.setupDiv = "A"; ui.pick = null; renderSetup(); return; }
    $("startbtn").textContent = "Criar sala";
  } else if (ui.nm === "join") {
    if (!$("jcode")) o.innerHTML = `<div class="card netcard"><b>Entrar numa sala</b><p class="mute" style="margin:4px 0 10px">Digite o código que seu amigo mandou e clique em Buscar. Depois escolha um clube que ainda está livre.</p>
      <div class="row"><input id="jcode" placeholder="Código da sala" maxlength="8" style="width:160px;text-transform:uppercase"><button class="ghost" id="jfind">Buscar sala</button><span id="jinfo" class="mute"></span></div>${testNote}</div>`;
    $("jfind").onclick = joinFind;
    $("startbtn").textContent = "Entrar na sala";
  } else { o.innerHTML = ""; $("startbtn").textContent = "Começar carreira"; }
  const lockDiv = ui.nm === "host" ? (ui.nDiv && ui.nDiv !== "any" ? ui.nDiv : null) : ui.nm === "join" && ui.joinRoom ? (ui.joinRoom.div !== "any" ? ui.joinRoom.div : null) : null;
  const draw = netNoPick();
  $("divtabs").style.display = lockDiv || draw || (ui.nm === "join" && !ui.joinRoom) ? "none" : "";
  if (draw) { $("clubgrid").innerHTML = `<p class="netdraw">🎲 Os clubes serão <b>sorteados</b> entre os times da ${esc(divFull(lockDiv || "A"))} quando o campeonato começar.</p>`; ui.pick = null; }
  else if (lockDiv && ui.nm !== "solo" && !$("clubgrid").querySelector(".lockmsg")) { const h = document.createElement("p"); h.className = "mute lockmsg"; h.innerHTML = `Todos começam na <b>${esc(divFull(lockDiv))}</b>. Escolha seu clube:`; $("clubgrid").prepend(h); }
  if (ui.nm !== "solo") updateStart();
  if (ui.nm === "join" && !draw) {
    if (!ui.joinRoom) $("clubgrid").innerHTML = `<p class="mute">Busque a sala para ver os clubes livres.</p>`;
    else $("clubgrid").querySelectorAll("[data-c]").forEach(b => { if (ui.joinRoom.taken.has(b.dataset.c)) { b.disabled = true; b.classList.add("taken"); b.title = "Já escolhido por outro técnico"; } });
  }
  bar.querySelector('[data-nm="solo"]').style.display = ui.nm === "solo" ? "none" : "none"; bar.style.display = ui.nm === "solo" ? "none" : "";
  const meta = onlineMeta();
  if (meta && $("loadwrap") && !$("netresume")) { const b = document.createElement("button"); b.className = "gold"; b.id = "netresume"; b.textContent = `Voltar para a sala ${meta.code}`; b.onclick = () => resumeOnline(meta); $("loadwrap").append(" ", b); }
}
async function hostCreate() {
  ui.saveName = $("gname").value.trim();
  const name = $("coach").value.trim(), draw = ui.nDraw === "1", div = ui.nDiv || "A";
  if ((!ui.pick && !draw) || name.length < 2) { updateStart(); return toast(draw ? "Digite seu nome." : "Escolha o clube e digite seu nome."); }
  if (!draw && div !== "any" && ui.proto.clubs[ui.pick].div !== div) return toast(`Escolha um clube da ${divFull(div)}.`);
  $("startbtn").disabled = true;
  try {
    st = ui.proto; ui.proto = null; st.coach = name;
    if (!draw) { st.userClub = ui.pick; initUserClub(st); st.expected = expectedPos(st, st.userClub); st.news.unshift(`${st.coach} é o novo técnico do ${club(st.userClub).name}.`); }
    else st.userClub = null;
    st.mgrs = [{}]; st.cur = 0;
    const opts = JSON.stringify({ div, draw });
    const tl = $("tlimit") && $("tlimit").value ? +$("tlimit").value : null;
    const state = await packSave(st);
    let code, room = null;
    const hk = Array.from(crypto.getRandomValues(new Uint8Array(18)), b => b.toString(36).padStart(2, "0")).join("").slice(0, 28);
    for (let i = 0; i < 6 && !room; i++) { code = Array.from({ length: 5 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join(""); room = await NET().createRoom({ code, host: myCid, host_key: hk, status: "lobby", version: 0, tag: tagOf(st), opened_at: iso(), time_limit: tl, opts, state }); }
    if (!room) throw new Error("sem código");
    await NET().addSeat({ room: code, slot: 0, cid: myCid, coach: name, club: st.userClub || null });
    ON = newSession(code, 0, true, hk); onlineSaveLocal();
    showLobby();
  } catch (e) { console.error(e); toast("Não foi possível criar a sala. Verifique a internet."); $("startbtn").disabled = false; }
}
async function joinFind() {
  const code = ($("jcode").value || "").trim().toUpperCase(); if (code.length < 4) return toast("Digite o código da sala.");
  $("jinfo").textContent = "Buscando...";
  try {
    const room = await NET().getRoom(code, true);
    if (!room) { $("jinfo").textContent = "Sala não encontrada."; return; }
    const seats = await NET().seats(code), mine = seats.find(s => s.cid === myCid);
    if (mine) { $("jinfo").textContent = "Você já está nesta sala. Entrando..."; return resumeOnline({ code, slot: mine.slot }); }
    if (room.status !== "lobby") { $("jinfo").textContent = "Este campeonato já começou."; return; }
    if (seats.length >= MAX_SEATS) { $("jinfo").textContent = "Sala cheia (10 técnicos)."; return; }
    ui.proto = migrate(await unpackSave(room.state)); ui.pick = null;
    const O = roomOpts(room);
    ui.joinRoom = { code, taken: new Set(seats.map(s => s.club).filter(Boolean)), div: O.div || "any", draw: !!O.draw };
    if (ui.joinRoom.div !== "any" && LG[ui.joinRoom.div]) { ui.setupCountry = LG[ui.joinRoom.div].c; ui.setupDiv = ui.joinRoom.div; }
    const host = seats.find(s => s.slot === 0);
    $("jinfo").textContent = `Sala ${code}${host ? ` de ${host.coach}` : ""} · ${seats.length} técnico(s) · ${ui.joinRoom.div !== "any" ? divFull(ui.joinRoom.div) : "qualquer divisão"} · ${ui.joinRoom.draw ? "clubes por sorteio: digite seu nome e entre." : "escolha um clube livre."}`;
    renderSetup();
  } catch (e) { console.error(e); $("jinfo").textContent = "Erro ao buscar a sala."; }
}
async function joinEnter() {
  ui.saveName = $("gname").value.trim();
  const name = $("coach").value.trim(), J = ui.joinRoom;
  if (!J) return toast("Busque a sala primeiro.");
  if ((!ui.pick && !J.draw) || name.length < 2) { updateStart(); return toast(J.draw ? "Digite seu nome." : "Escolha o clube e digite seu nome."); }
  if (!J.draw && J.div !== "any" && ui.proto.clubs[ui.pick].div !== J.div) return toast(`Escolha um clube da ${divFull(J.div)}.`);
  $("startbtn").disabled = true;
  try {
    for (let i = 0; i < 4; i++) {
      const seats = await NET().seats(J.code);
      if (!J.draw && seats.some(s => s.club === ui.pick)) { J.taken = new Set(seats.map(s => s.club)); ui.pick = null; renderSetup(); $("startbtn").disabled = false; return toast("Esse clube acabou de ser escolhido por outro técnico."); }
      if (seats.length >= MAX_SEATS) { $("startbtn").disabled = false; return toast("Sala cheia."); }
      const slot = Math.max(-1, ...seats.map(s => s.slot)) + 1;
      const ok = await NET().addSeat({ room: J.code, slot, cid: myCid, coach: name, club: J.draw ? null : ui.pick });
      if (ok) { st = ui.proto; ON = newSession(J.code, slot, false); onlineSaveLocal(); return showLobby(); }
    }
    throw new Error("vaga");
  } catch (e) { console.error(e); toast("Não foi possível entrar na sala."); $("startbtn").disabled = false; }
}
async function resumeOnline(meta) {
  if (meta.cid) { myCid = meta.cid; sessionStorage.setItem("fm_cid", myCid); }
  try {
    const room = await NET().getRoom(meta.code, true);
    if (!room) { ON = null; return removedFromRoom(meta.code, "Esta sala foi excluída pelo criador."); }
    ON = newSession(meta.code, meta.slot, room.host === myCid, meta.hk);
    const me = (await NET().seats(meta.code)).find(s => s.slot === meta.slot); if (me && me.gone) { ON = null; return removedFromRoom(meta.code, "Você foi removido desta sala pelo criador."); }
    if (room.status === "lobby") { st = migrate(await unpackSave(room.state)); return showLobby(); }
    await pullNew(room, true);
  } catch (e) { console.error(e); toast("Não foi possível voltar para a sala."); }
}

// ---------- Sala de espera antes de começar ----------
function overlay(html) { let o = $("netov"); if (!o) { o = document.createElement("div"); o.id = "netov"; document.body.append(o); } const h = `<div class="netbox">${html}</div>`, key = h.replace(/"k\d+"|#k\d+\)/g, ""); o.dataset.same = o._h === key && o.style.display === "flex" ? "1" : ""; if (!o.dataset.same) { o.innerHTML = h; o._h = key; } o.style.display = "flex"; return o; }
function hideOverlay() { const o = $("netov"); if (o) o.style.display = "none"; }
function seatRow(s, status) { const c = st && s.club && st.clubs[s.club]; if (s.gone) status = "gone"; const kick = ON && ON.host && ON.hk && !s.gone && s.slot !== ON.slot ? `<button class="ghost sm" data-kick="${s.slot}" title="Remover da sala">Remover</button>` : ""; return `<li class="seat ${status}">${c ? badge(c, 30) : `<span class="dice">🎲</span>`}<span><b>${esc(s.coach)}</b><small>${c ? esc(c.name) : "clube será sorteado"}</small></span><em>${status === "ok" ? "✅ Pronto" : status === "wait" ? "⏳ Mexendo no time" : status === "in" ? "Na sala" : status === "gone" ? "🚫 Removido (computador joga)" : ""}</em>${kick}</li>`; }
function tlText(v) { return v ? `${Math.round(v / 60)} min por rodada` : "sem tempo limite"; }
async function showLobby() {
  $("setup").style.display = "none";
  const draw = (room, seats) => {
    const o = overlay(`<div class="h" style="margin:0">Sala ${esc(ON.code)}</div>
      <p class="mute" style="margin:4px 0 12px">${ON.host ? "Mande este código para os amigos. Cada um abre o jogo, clica em <b>Entrar numa sala</b> e digita o código." : "Aguardando o criador da sala começar o campeonato."} · ${(() => { const O = roomOpts(room); return `${O.div && O.div !== "any" ? esc(divFull(O.div)) : "qualquer divisão"} · ${O.draw ? "clubes sorteados" : "escolha livre"}`; })()} · ${tlText(room && room.time_limit)}</p>
      <div class="netcode">${esc(ON.code)}</div>${ON.host ? `<div class="row" style="justify-content:center;margin:-4px 0 10px"><button class="ghost sm" id="lcopy">🔗 Copiar link de convite</button></div>` : ""}
      <ul class="seats">${seats.map(s => seatRow(s, "in")).join("")}</ul>
      <p class="mute">${seats.length} de ${MAX_SEATS} técnicos</p>
      <div class="row" style="justify-content:flex-end">${ON.host ? `<button class="gold" id="lstart">Começar campeonato</button>` : ""}${hostTools()}<button class="ghost" id="lleave">Sair da sala</button></div>`);
    bindSeatTools(o);
    o.querySelector("#lleave").onclick = leaveOnline;
    const cp = o.querySelector("#lcopy"); if (cp) cp.onclick = () => { const url = inviteLink(ON.code); (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(() => toast("Link copiado. Mande no grupo dos amigos: quem abrir entra direto na sala."), () => prompt("Copie o link de convite:", url)); };
    const b = o.querySelector("#lstart"); if (b) b.onclick = hostStart;
  };
  const poll = async () => {
    if (ON.busy) return;
    try {
      const room = await NET().getRoom(ON.code), seats = await NET().seats(ON.code); ON.seats = seats;
      if (!room) { clearInterval(ON.timer); return removedFromRoom(ON.code, "Esta sala foi excluída pelo criador."); }
      if ((seats.find(s => s.slot === ON.slot) || {}).gone) { clearInterval(ON.timer); return removedFromRoom(ON.code, "Você foi removido desta sala pelo criador."); }
      if (room && room.status === "playing") { clearInterval(ON.timer); ON.timer = null; return pullNew(room, true); }
      draw(room, seats);
    } catch (e) {}
  };
  await poll(); ON.timer = setInterval(poll, 2000);
}
async function hostStart() {
  if (ON.busy) return; ON.busy = true;
  try {
    const seats = (await NET().seats(ON.code)).sort((a, b) => a.slot - b.slot);
    seats.forEach((s, i) => { if (s.slot !== i) throw new Error("vagas fora de ordem"); });
    const room0 = await NET().getRoom(ON.code), O = roomOpts(room0);
    if (O.draw) {
      const pool = shuffle([...st.divisions[O.div && O.div !== "any" ? O.div : "A"]]);
      if (pool.length < seats.length) throw new Error("poucos clubes");
      seats.forEach((s, i) => { s.club = pool[i]; });
      st.userClub = seats[0].club; initUserClub(st); st.expected = expectedPos(st, st.userClub);
      st.news.unshift(`Sorteio: ${st.coach} vai treinar o ${club(st.userClub).name}.`);
      for (const s of seats) await NET().patchSeat(ON.code, s.slot, { club: s.club });
    }
    if (!st.mgrs) { st.mgrs = [{}]; st.cur = 0; }
    seats.slice(1).forEach(s => { addManager(st, s.coach, s.club); });
    forEachMgr(st, i => { if (i > 0) st.news.unshift(O.draw ? `Sorteio: ${st.coach} vai treinar o ${club(st.userClub).name}.` : `${st.coach} é o novo técnico do ${club(st.userClub).name}.`); });
    const state = await packSave(st);
    const r = await NET().patchRoom(ON.code, { status: "playing", version: 1, state, tag: tagOf(st), opened_at: iso(), recs: null, summary: null }, { version: 0 });
    if (!r) throw new Error("conflito");
    clearInterval(ON.timer); ON.timer = null; ON.busy = false;
    await pullNew(await NET().getRoom(ON.code), true);
  } catch (e) { console.error(e); ON.busy = false; toast("Não foi possível começar. Tente de novo."); }
}

// ---------- Durante o campeonato ----------
async function pullNew(roomLight, first) {
  ON.busy = true;
  try {
    const room = await NET().getRoom(ON.code, true);
    const lost = !first && ON.ops.length && !ON.waiting;
    ON.base = room.state; ON.version = room.version; ON.tag = room.tag; ON.room = room; ON.ops = []; ON.waiting = false;
    const s2 = migrate(await unpackSave(room.state)); useMgr(s2, ON.slot); st = s2;
    hideOverlay();
    if ($("setup").style.display !== "none" || first) startGame(); else render();
    if (!ON.timer) ON.timer = setInterval(onlinePoll, 2500);
    if (lost) toast("O tempo da rodada acabou: suas últimas mudanças não entraram.");
    const recs = room.recs ? JSON.parse(room.recs) : {}; (window.__recs = window.__recs || []).push(recs);
    if (!first) {
      const mine = Object.values(recs).filter(r => r.h === st.userClub || r.a === st.userClub);
      for (const r of mine) await replayMatch(r);
    }
    if (room.summary && ON.shownSummary !== room.version) {
      ON.shownSummary = room.version;
      const S = JSON.parse(room.summary), P = (S.per || [])[ON.slot] || {};
      if (!first) showSeasonEnd(Object.assign({}, S, { userPos: P.userPos, jobOffers: P.jobOffers || [], leaving: P.leaving || [], loansBack: P.loansBack || [] }), P.oldDiv || club(st.userClub).div);
    }
  } catch (e) { console.error(e); toast("Falha ao receber a rodada. Tentando de novo..."); ON.version = -1; }
  ON.busy = false; if (!live) render();
}
async function onlinePoll() {
  if (!ON || ON.busy) return;
  try {
    const room = noteNow(await NET().getRoom(ON.code)); if (!room) return removedFromRoom(ON.code, "Esta sala foi excluída pelo criador.");
    if (room.version > ON.version) { if (live) return; return pullNew(room); }
    const seats = await NET().seats(ON.code); ON.seats = seats; ON.room = Object.assign(ON.room || {}, room);
    if ((seats.find(s => s.slot === ON.slot) || {}).gone) return removedFromRoom(ON.code, "Você foi removido desta sala pelo criador.");
    const ready = s => seatReady(s, room);
    const deadline = room.time_limit ? Date.parse(room.opened_at) + room.time_limit * 1000 : null;
    if (ON.waiting) drawWaiting(); else if (tab === "inicio" && $("netround")) drawRoundCard();
    updateNetHeader();
    if ((seats.every(ready) || (deadline && srvNow() > deadline + 1500)) && !room.lock) processRound(room);
  } catch (e) {}
}
function updateNetHeader() {
  if (!ON || !ON.room) return; const room = ON.room, seats = ON.seats || [], n = seats.filter(s => seatReady(s, room)).length;
  let el = $("hnet"); if (!el) { el = document.createElement("div"); el.id = "hnet"; el.className = "hnet"; $("hmoney").before(el); }
  const left = room.time_limit ? Math.max(0, Math.ceil((Date.parse(room.opened_at) + room.time_limit * 1000 - srvNow()) / 1000)) : null;
  el.innerHTML = `Sala <b>${esc(ON.code)}</b> · ${n}/${seats.length} prontos${left != null ? ` · ⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : ""}`;
}
function readyNow() { return !!(ON && ON.seats && ON.seats.find(s => s.slot === ON.slot && s.ready && s.tag === ON.tag)); }
async function setReady(v) {
  if (!ON || ON.busy) return;
  try {
    const patch = v ? { ready: true, tag: ON.tag, ready_at: iso(), ops: JSON.stringify(ON.ops), prof: JSON.stringify(Object.fromEntries(PROF_KEYS.map(k => [k, st[k] ?? null]))) } : { ready: false };
    await NET().patchSeat(ON.code, ON.slot, patch);
    const me = (ON.seats || []).find(s => s.slot === ON.slot); if (me) Object.assign(me, { ready: v, tag: ON.tag });
    ON.waiting = v; if (v) drawWaiting(); else { hideOverlay(); render(); }
    onlinePoll();
  } catch (e) { toast("Sem conexão com a sala. Tente de novo."); }
}
function drawWaiting() {
  const room = ON.room || {}, seats = ON.seats || [], ready = s => seatReady(s, room), n = seats.filter(ready).length, all = seats.length && n === seats.length;
  const left = room.time_limit ? Math.max(0, Math.ceil((Date.parse(room.opened_at) + room.time_limit * 1000 - srvNow()) / 1000)) : null;
  const o = overlay(`<div class="h" style="margin:0">${all ? "Todos prontos!" : "Aguardando os outros técnicos"}</div>
    <p class="mute" style="margin:4px 0 12px">Rodada ${st.round + 1} · ${n} de ${seats.length} prontos${left != null ? ` · ⏱ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : " · sem tempo limite"}</p>
    <div class="netbar"><i style="width:${seats.length ? n / seats.length * 100 : 0}%"></i></div>
    <ul class="seats">${seats.map(s => seatRow(s, ready(s) ? "ok" : "wait")).join("")}</ul>
    <p class="mute">${all ? "A rodada está sendo jogada. Sua partida começa em instantes..." : "A partida só começa quando todos apertarem Pronto. Esta lista atualiza sozinha."}</p>
    ${all ? "" : `<div class="row" style="justify-content:flex-end"><button class="ghost" id="wback">Voltar e mexer no time</button></div>`}`);
  const b = o.querySelector("#wback"); if (b) b.onclick = () => setReady(false);
  bindSeatTools(o);
}
function drawRoundCard() {
  const el = $("netround"); if (!el) return;
  const room = ON.room || {}, seats = ON.seats || [], ready = s => seatReady(s, room);
  const pend = pendingUserFixtures(st);
  const html = `<div class="h">Rodada ${st.round + 1} · sala ${esc(ON.code)}</div>
    ${pend.length ? pend.map(fx => `<div class="mute">${esc(fxLabel(st, fx))}</div><div class="fx"><div class="tm clk" data-club="${fx.h}">${badge(club(fx.h), 54)}${esc(club(fx.h).name)}</div><div class="vs">×</div><div class="tm clk" data-club="${fx.a}">${badge(club(fx.a), 54)}${esc(club(fx.a).name)}</div></div>` + venueInfo(fx)).join("") : `<p class="mute">Sem jogo seu nesta rodada. As outras competições seguem.</p>`}
    <p class="mute" style="margin:4px 0 10px">Arrume escalação, tática e mercado. Quando terminar, aperte Pronto: o jogo começa quando todos estiverem prontos.</p>
    <div class="row" style="justify-content:center"><button class="gold" id="netready">Pronto, ir para o jogo</button></div>
    <ul class="seats mini">${seats.map(s => seatRow(s, ready(s) ? "ok" : "wait")).join("")}</ul>
    <div class="row" style="justify-content:flex-end">${hostTools()}<button class="ghost sm" id="netleave">Sair da sala</button></div>`;
  // só redesenha quando algo mudou (senão o botão some no meio do toque)
  const key = html.replace(/"k\d+"|#k\d+\)/g, ""); if (el._h === key && $("netready")) return; el._h = key; el.innerHTML = html;
  bindSeatTools(el);
  $("netready").onclick = () => setReady(true);
  $("netleave").onclick = () => confirmBox("Sair da sala? Você pode voltar depois pelo botão na tela inicial.", leaveOnline);
}
function onlineHome() {
  const card = $("view").querySelector(".card"); if (!card) return;
  card.id = "netround"; drawRoundCard();
  if (readyNow()) { ON.waiting = true; drawWaiting(); }
}
// o servidor da rodada: qualquer técnico pode processar, quem pegar a "trava" primeiro
async function processRound(room) {
  if (!ON || ON.busy || !ON.base || room.version !== ON.version) return;
  const got = await NET().patchRoom(ON.code, { lock: myCid, lock_at: iso() }, { version: room.version, lockFree: true });
  if (!got || got.lock !== myCid) return;
  ON.busy = true;
  try {
    const seats = await NET().seats(ON.code, true);
    const ps = migrate(await unpackSave(ON.base));
    seats.forEach(s => { if (s.gone && ps.mgrs && ps.mgrs[s.slot]) ps.mgrs[s.slot].gone = true; });
    const order = seats.filter(s => !s.gone && s.ready && s.tag === room.tag).sort((a, b) => String(a.ready_at).localeCompare(String(b.ready_at)));
    for (const s of order) {
      if (!ps.mgrs || s.slot >= ps.mgrs.length) continue;
      useMgr(ps, s.slot);
      const prof = s.prof ? JSON.parse(s.prof) : {}; PROF_KEYS.forEach(k => { if (k in prof) ps[k] = prof[k]; });
      for (const op of (s.ops ? JSON.parse(s.ops) : [])) { try { if (ORIG[op.f]) ORIG[op.f](ps, ...op.a); } catch (e) { console.warn("op", op.f, e); } }
    }
    useMgr(ps, 0);
    ps._rec = {}; finishRound(ps); const recs = ps._rec; delete ps._rec;
    forEachMgr(ps, () => {
      (ps.roundNews || []).forEach(n => ps.news.unshift(n)); ps.roundNews = [];
      if (ps.offer && !ps.offer.told) { ps.offer.told = true; ps.news.unshift(`Proposta do ${ps.clubs[ps.offer.club].name} por ${ps.players[ps.offer.pid].n}.`); }
      if (ps.news.length > 40) ps.news.length = 40;
    });
    let summary = null;
    if (seasonOver(ps)) { const s = endSeason(ps); summary = JSON.stringify(s); }
    const state = await packSave(ps);
    const ok = await NET().patchRoom(ON.code, { state, version: room.version + 1, tag: tagOf(ps), opened_at: iso(), lock: null, lock_at: null, recs: JSON.stringify(recs), summary }, { version: room.version });
    if (!ok) throw new Error("versão mudou");
  } catch (e) { console.error(e); try { await NET().patchRoom(ON.code, { lock: null, lock_at: null }, { version: room.version }); } catch (x) {} }
  ON.busy = false;
  onlinePoll();
}

// ---------- Partida ao vivo (reprodução do jogo que o servidor da rodada jogou) ----------
function replayMatch(rec) {
  return new Promise(res => {
    const blank = { posse: 0, fin: 0, alvo: 0, esc: 0, falta: 0, amar: 0, verm: 0 };
    const m = { h: rec.h, a: rec.a, ev: [], hg: 0, ag: 0, min: 0, pen: null, done: false, winner: rec.winner, stats: { [rec.h]: { ...blank }, [rec.a]: { ...blank } } };
    const endMin = rec.endMin || Math.max(90, ...rec.ev.map(e => e.m)); m.etStart = rec.etStart || null;
    live = { replay: true, rec, m, endMin, fx: Object.assign({}, rec.fx, { h: rec.h, a: rec.a }), shown: 0, speed: SPEEDS[CFG.speed] || SPEEDS.normal, timer: null, paused: false, resolve: res, fouls: 0 };
    SFX.startAmb(); SFX.fx("kickoff"); sfxBtn(); speedBtns();
    $("mlabel").textContent = rec.label + (rec.fx.kind === "K" && rec.fx.leg === 1 && rec.fx.agg ? ` · ida ${rec.fx.agg[1]}×${rec.fx.agg[0]}` : "");
    $("mh").innerHTML = badge(club(rec.h), 54) + esc(club(rec.h).name); $("ma").innerHTML = badge(club(rec.a), 54) + esc(club(rec.a).name);
    $("msc").textContent = "0 × 0"; $("mclock").textContent = "0'"; $("feed").innerHTML = ""; $("mprog").style.width = "0";
    $("mdone").style.display = "none"; $("mtac").style.display = "none"; ["mslow", "mfast", "mpause", "mskip"].forEach(id => $(id) && ($(id).style.display = ""));
    $("match").classList.remove("mfull");
    addFeed(0, `Bola rolando: ${club(rec.h).name} × ${club(rec.a).name}.`);
    $("match").style.display = "block"; rtick();
  });
}
function rtick() {
  clearTimeout(live.timer); if (live.paused) return;
  const m = live.m, rec = live.rec; m.min++;
  rec.ev.filter(e => e.m === m.min).forEach(e => { m.ev.push(e); if (e.t === "goal") { if (e.c === m.h) m.hg++; else m.ag++; } });
  flushEvents(); live.red = null;
  if (m.min === 45) { if (rec.statsHT) m.stats = rec.statsHT; SFX.fx("ht"); addFeed(45, "Fim do primeiro tempo. Começa o segundo tempo!"); setTimeout(() => SFX.fx("second"), 1500); live.timer = setTimeout(rtick, Math.max(1500, live.speed * 4)); return; }
  if (m.min >= live.endMin) return rfinish();
  live.timer = setTimeout(rtick, live.speed);
}
function rfinish() {
  const m = live.m, rec = live.rec; clearTimeout(live.timer);
  m.ev = rec.ev.slice(); live.shown = m.ev.length; m.hg = rec.hg; m.ag = rec.ag; m.pen = rec.pen; m.stats = rec.stats; m.done = true; m.min = live.endMin; m.ratings = rec.ratings; m.mvp = rec.mvp; m.played = Object.keys(rec.ratings || {}).map(Number);
  $("msc").textContent = `${m.hg} × ${m.ag}`; $("mprog").style.width = "100%";
  finishLive();
}
function rskip() { live.skip = true; live.paused = false; const m = live.m, rec = live.rec; m.ev = rec.ev.filter(e => e.m <= m.min); live.shown = m.ev.length; rec.ev.filter(e => e.m > m.min).forEach(e => { m.ev.push(e); if (e.t === "goal") { if (e.c === m.h) m.hg++; else m.ag++; } }); flushEvents(); rfinish(); }
function rpause() { live.paused = !live.paused; $("mpause").textContent = live.paused ? "Continuar" : "Pausar"; if (!live.paused) rtick(); }

// estilo do modo online
(() => { const s = document.createElement("style"); s.textContent = `
.netmodes{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0 4px}.netmodes button{background:var(--card);border:1px solid var(--line);color:var(--ink)}.netmodes button.on{background:var(--pitch);color:#fff;border-color:var(--pitch)}
#setup .netcard{background:rgba(255,255,255,.07);border-color:rgba(255,255,255,.16);color:#fff}#setup .netcard .mute,#setup .netcard p{color:#b9d3c2}#setup .netmodes button{background:rgba(255,255,255,.08);color:#fff;border-color:rgba(255,255,255,.2)}#setup .netmodes button.on{background:var(--gold);color:#10201a;border-color:var(--gold)}#setup .netcard select,#setup .netcard input{color:var(--ink)}.netcard{margin:10px 0 4px;max-width:640px}.seat.gone{opacity:.55}.seat button[data-kick]{margin-left:8px}button.danger{color:#c0392b!important;border-color:rgba(192,57,43,.5)!important}.netopt{margin:6px 0}.netdraw{font-size:18px;padding:18px;background:var(--card);border:1px dashed var(--line);border-radius:12px}.dice{font-size:26px;width:30px;text-align:center}.netcard label{font-weight:600}.netcard select{margin-left:8px}
#clubgrid button.taken{opacity:.35;cursor:not-allowed}
#netov{position:fixed;inset:0;background:rgba(8,20,12,.72);z-index:50;display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px}
.netbox{background:var(--card);border-radius:14px;padding:20px;width:min(560px,100%);box-shadow:0 20px 60px rgba(0,0,0,.35)}
.netcode{font:700 46px "Barlow Condensed",sans-serif;letter-spacing:8px;text-align:center;background:var(--bg);border:2px dashed var(--line);border-radius:12px;padding:6px;margin-bottom:12px;user-select:all}
ul.seats{list-style:none;margin:8px 0;padding:0;display:grid;gap:6px}ul.seats li{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--bg)}
ul.seats li span{display:grid;flex:1}ul.seats li small{color:var(--mute)}ul.seats li em{font-style:normal;font-weight:700;font-size:14px;white-space:nowrap}
ul.seats li.ok{border-color:#1f9d55;background:#eaf7ef}ul.seats li.ok em{color:#1f7a45}ul.seats li.wait em{color:#a36a00}
ul.seats.mini{margin-top:14px}ul.seats.mini li{padding:5px 8px}
.netbar{height:10px;border-radius:6px;background:var(--line);overflow:hidden;margin-bottom:8px}.netbar i{display:block;height:100%;background:#1f9d55;transition:width .4s}
.hnet{font-size:14px;color:#cfe3d6;background:rgba(255,255,255,.08);border-radius:8px;padding:4px 10px}
`; document.head.append(s); })();
