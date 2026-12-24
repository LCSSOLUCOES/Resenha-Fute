
// ---------- Modos carreira (tela inicial, criação, avisos e restrições) ----------
const CAREER_INFO = {
  tecnico: { ic: "📋", t: "Técnico", d: "Comece do zero: sorteamos 3 clubes da divisão mais baixa com elencos reais para você escolher. A diretoria cuida de preços, obras e patrocínio e libera uma verba para contratar. Vá bem e receba propostas de clubes maiores; vá mal e seja demitido." },
  presidente: { ic: "💼", t: "Presidente", d: "Você comanda tudo fora de campo: finanças, estádio, preços, patrocínio, contratações e o técnico que vai escalar o time. Mandato de 3 temporadas: no fim, o conselho vota a sua reeleição." },
  meuclube: { ic: "🛡️", t: "Meu clube", d: "Crie o seu clube: nome, sigla, cores, escudo, estado e orçamento. Ele entra no lugar de um clube da divisão escolhida, e você monta o elenco com jogadores reais." },
};
function careerMenuHTML() {
  return `<div class="slist"><div class="row" style="justify-content:space-between"><b style="font:700 24px 'Barlow Condensed',sans-serif">Modo carreira</b><button class="ghost sm" id="hback">← Voltar</button></div>
    ${Object.entries(CAREER_INFO).map(([k, v]) => `<button class="mbtn" data-career="${k}" style="min-height:auto"><span class="ic">${v.ic}</span><span>${v.t}<small>${v.d}</small></span></button>`).join("")}</div>`;
}
function bindCareerMenu(draw) {
  $("hback").onclick = () => { ui.homeCareer = false; draw(); };
  $("hmenu").querySelectorAll("[data-career]").forEach(b => b.onclick = () => openCareer(b.dataset.career));
}
function openCareer(kind) { ui.career = kind; ui.draw = null; ui.own = null; openSetup("solo"); }
// tela de escolha adaptada a cada modo
function careerSetupHook() {
  const k = ui.career, head = $("careerhead");
  if (head) head.remove();
  $("divtabs").style.display = ""; $("clubgrid").style.display = ""; const of = $("ownform"); if (of) of.remove();
  if (!k) return;
  const I = CAREER_INFO[k];
  $("clubgrid").insertAdjacentHTML("beforebegin", `<div id="careerhead" class="netcard card"><b>${I.ic} Carreira · ${I.t}</b><p class="mute" style="margin:4px 0 0">${I.d}</p></div>`);
  if (k === "tecnico") {
    const P = ui.proto, cc = ui.tecCC || "BRA"; if (!ui.draw) ui.draw = careerDraw(P, cc);
    $("divtabs").innerHTML = `<span style="align-self:center">País onde você começa:</span> ${countrySelect("teccc", cc)} <button class="ghost sm" id="tecdraw">🎲 Sortear de novo</button>`;
    $("teccc").onchange = e => { ui.tecCC = e.target.value; ui.draw = null; ui.pick = null; careerSetupHook(); };
    $("tecdraw").onclick = () => { ui.draw = null; ui.pick = null; careerSetupHook(); };
    const dv = P.clubs[ui.draw[0]] ? divFull(P.clubs[ui.draw[0]].div) : "";
    $("clubgrid").innerHTML = `<p style="grid-column:1/-1;margin:0">Sorteamos 3 clubes da divisão mais baixa com elencos reais (${esc(dv)}). Escolha um:</p>` + ui.draw.map(id => { const c = P.clubs[id]; return `<button data-c="${id}" class="${ui.pick === id ? "on" : ""}">${badge(c, 30)}<span>${esc(c.name)}<br><small>${esc(divFull(c.div))} · ${esc(c.uf)}</small></span></button>`; }).join("");
    if (ui.pick && !ui.draw.includes(ui.pick)) ui.pick = null;
  }
  if (k === "meuclube") { $("divtabs").style.display = "none"; $("clubgrid").style.display = "none"; ownForm(); }
  if (k === "tecnico") updateStart();
}
const UF_LIST = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];
function ownForm() {
  const P = ui.proto, o = ui.own || (ui.own = { name: "", short: "", c1: "#ffd43b", c2: "#0b3321", pat: 2, uf: "SP", div: "D", replace: null, budget: "medio", squad: "escolher" });
  const ids = [...P.divisions[o.div]].sort((a, b) => P.clubs[a].name.localeCompare(P.clubs[b].name));
  if (!o.replace || !ids.includes(o.replace)) o.replace = ids.find(id => P.clubs[id].uf === o.uf) || ids[0];
  ui.pick = o.replace;
  const prev = c => badge({ id: "own", name: o.name || "Meu clube", short: o.short || "MEU", c1: o.c1, c2: o.c2, pat: c }, 40);
  $("clubgrid").insertAdjacentHTML("afterend", `<div id="ownform" class="netcard card" style="display:grid;gap:10px">
    <div class="row"><label>Nome do clube <input id="oname" maxlength="28" placeholder="Ex.: Resenha FC" value="${esc(o.name)}"></label><label>Sigla <input id="oshort" maxlength="3" style="width:70px;text-transform:uppercase" placeholder="RES" value="${esc(o.short)}"></label></div>
    <div class="row"><label>Cor principal <input type="color" id="oc1" value="${o.c1}"></label><label>Cor secundária <input type="color" id="oc2" value="${o.c2}"></label>
      <span>Escudo:</span>${[0, 1, 2, 3, 4].map(i => `<button type="button" class="ghost sm ${o.pat === i ? "on" : ""}" data-pat="${i}" style="padding:4px">${prev(i)}</button>`).join("")}</div>
    <div class="row"><label>Estado <select id="ouf">${UF_LIST.map(u => `<option ${u === o.uf ? "selected" : ""}>${u}</option>`).join("")}</select></label>
      <label>Divisão <select id="odiv">${DIVS.map(d => `<option value="${d}" ${d === o.div ? "selected" : ""}>${esc(divFull(d))}</option>`).join("")}</select></label>
      <label>Entra no lugar de <select id="orep">${ids.map(id => `<option value="${id}" ${id === o.replace ? "selected" : ""}>${esc(P.clubs[id].name)} (${esc(P.clubs[id].uf)})</option>`).join("")}</select></label></div>
    <div class="row"><label>Orçamento <select id="obud"><option value="modesto" ${o.budget === "modesto" ? "selected" : ""}>Modesto</option><option value="medio" ${o.budget === "medio" ? "selected" : ""}>Médio</option><option value="rico" ${o.budget === "rico" ? "selected" : ""}>Rico</option></select></label>
      <label>Elenco <select id="osq"><option value="escolher" ${o.squad === "escolher" ? "selected" : ""}>Montar com jogadores reais (você escolhe)</option><option value="herdar" ${o.squad === "herdar" ? "selected" : ""}>Ficar com os jogadores do clube substituído</option></select></label></div>
    <p class="mute" style="margin:0">O clube substituído sai do jogo; o seu ocupa a vaga dele na tabela e no calendário. A Série D e boa parte da Série C ainda não têm elencos reais nos dados, por isso "Montar com jogadores reais" é o recomendado.</p></div>`);
  const sync = () => { o.name = $("oname").value; o.short = $("oshort").value.toUpperCase(); o.c1 = $("oc1").value; o.c2 = $("oc2").value; o.uf = $("ouf").value; o.budget = $("obud").value; o.squad = $("osq").value; };
  ["oname", "oshort"].forEach(id => $(id).addEventListener("input", () => { sync(); updateStart(); ownInfo(); }));
  ["oc1", "oc2"].forEach(id => $(id).addEventListener("change", () => { sync(); ownForm(); }));
  ["obud", "osq"].forEach(id => $(id).onchange = () => { sync(); ownInfo(); });
  $("ouf").onchange = () => { sync(); o.replace = null; careerSetupHook(); };
  $("odiv").onchange = e => { sync(); o.div = e.target.value; o.replace = null; careerSetupHook(); };
  $("orep").onchange = e => { sync(); o.replace = e.target.value; ui.pick = o.replace; ownInfo(); };
  $("ownform").querySelectorAll("[data-pat]").forEach(b => b.onclick = () => { sync(); o.pat = +b.dataset.pat; careerSetupHook(); });
  updateStart(); ownInfo();
}
function ownInfo() { const o = ui.own, P = ui.proto; if (!o || !$("pickinfo")) return; $("pickinfo").textContent = `${o.name.trim() || "Seu clube"} · ${divFull(o.div)} · no lugar do ${P.clubs[o.replace].name} · orçamento ${({ modesto: "modesto", medio: "médio", rico: "rico" })[o.budget]}`; }
// aplica o modo escolhido logo depois de criar o jogo
function careerStart() {
  const k = ui.career; if (!k) return;
  st.mode = k; st.gameMode = "carreira";
  if (k === "meuclube") { const o = ui.own; if (!o.name.trim()) o.name = "Meu Clube"; ownClubSetup(st, o); regReset(st); initUserClub(st); st.expected = expectedPos(st, st.userClub); st.news.unshift(`Nasce o ${club(st.userClub).name}! ${st.coach} assume como técnico.`); }
  if (k === "tecnico") { setBudget(st); st.news.unshift(`A diretoria liberou R$ ${fmtMoney(st.tBudget)} para contratações nesta temporada.`); }
  if (k === "presidente") { st.mandate = { start: st.season, until: st.season + 2 }; st.news[0] = `${st.coach} é o novo presidente do ${club(st.userClub).name}. Mandato até o fim de ${st.mandate.until}.`; }
  sponsorSeason(st);
  if (st.saveName === `${club(st.userClub).name} ${st.season}` || !$("gname").value.trim()) st.saveName = `${CAREER[k]} · ${club(st.userClub).name}`.slice(0, 40);
  ui.career = null;
}
// avisos do modo carreira (chamados no render, um por vez)
function careerPrompt() {
  if (live || $("modal").style.display === "grid") return false;
  if (st.gameOver) { showGameOver(); return true; }
  if (st.mode === "meuclube" && !st.ownDone) { showOwnSquad(); return true; }
  if (isPresidente(st) && !st.coachP) { showCoachHire(true); return true; }
  if (st.sponsorOffers && !isTecnico(st)) { showSponsor(); return true; }
  return false;
}
function showGameOver() {
  modal(`<h2 style="font-size:30px;margin-bottom:8px">Fim da carreira</h2><p>${esc(st.gameOver)}</p><p class="mute">O jogo continua salvo na sua lista, mas esta carreira acabou. Comece outra pelo menu.</p><div class="row" style="justify-content:flex-end"><button class="gold" id="gook">Voltar ao menu</button></div>`);
  $("gook").onclick = () => { closeModal(); st = null; ui.saves = undefined; $("game").style.display = "none"; showHome(); };
}
function showSponsor() {
  const L = st.sponsorOffers, c = club(st.userClub);
  modal(`<div class="h">Patrocínio ${st.season}</div><p class="mute" style="margin-top:0">As propostas dependem da popularidade do ${esc(c.name)} e da divisão. Escolha uma para a temporada:</p>
    ${L.map(o => `<button class="ghost jobbtn" data-sp="${o.id}" style="display:block;width:100%;text-align:left;margin-bottom:8px"><b>${esc(o.who)}</b><br>
      <span>${o.perRound ? `${money(o.perRound)} por rodada` : ""}${o.perWin ? ` + ${money(o.perWin)} por vitória` : ""}${o.upfront ? ` + ${money(o.upfront)} na assinatura` : ""}</span><br><small class="mute">${esc(o.desc)}</small></button>`).join("")}`);
  $("modalbody").querySelectorAll("[data-sp]").forEach(b => b.onclick = () => { const r = chooseSponsor(st, b.dataset.sp); closeModal(); toast(r.msg); save(true); render(); });
}
function showCoachHire(first) {
  const L = ui.coachList || (ui.coachList = coachMarket(st)), cur = st.coachP;
  modal(`<div class="h">${first ? "Contrate o técnico" : "Trocar de técnico"}</div><p class="mute" style="margin-top:0">${first ? "Quem escala e define a tática é o técnico. Escolha o perfil de trabalho:" : `Atual: ${esc(COACH_KIND[cur.kind].name)} ${"★".repeat(cur.q)}. Demitir custa metade dos salários que faltam até o fim da temporada, e a torcida não gosta de troca.`}</p>
    ${L.map((o, i) => { const K = COACH_KIND[o.kind]; return `<button class="ghost jobbtn" data-ch="${i}" style="display:block;width:100%;text-align:left;margin-bottom:8px"><b>${esc(K.name)}</b> <span style="color:var(--gold)">${"★".repeat(o.q)}${"☆".repeat(5 - o.q)}</span> · ${money(o.wage)} por rodada<br><small class="mute">${esc(K.desc)} Joga no ${K.formation}, estilo ${esc(STYLES[K.style])}.</small></button>`; }).join("")}
    ${first ? "" : '<div class="row" style="justify-content:flex-end"><button class="ghost" id="chx">Manter o atual</button></div>'}`);
  $("modalbody").querySelectorAll("[data-ch]").forEach(b => b.onclick = () => { const r = hireCoach(st, L[+b.dataset.ch]); if (!r.ok) return toast(r.msg); ui.coachList = null; closeModal(); toast(r.msg); save(true); render(); });
  $("chx") && ($("chx").onclick = () => { closeModal(); });
}
// Meu clube: montar o elenco com jogadores reais
function showOwnSquad() {
  const c = club(st.userClub), mine = proIds(st, c.id).map(id => st.players[id]).filter(p => !p.v), have = { G: 0, L: 0, Z: 0, M: 0, F: 0 };
  mine.forEach(p => have[p.p]++);
  const pos = ui.ownPos || "G", pool = ownPool(st).filter(p => p.p === pos).sort((a, b) => b.f - a.f).slice(0, 40);
  const ok = mine.length >= 16 && have.G >= 2;
  modal(`<div class="h">Monte o elenco do ${esc(c.name)}</div>
    <p style="margin:0 0 6px">Caixa: <b>${money(c.money)}</b> · Elenco: <b>${mine.length}</b> jogadores (${POS_ORDER.map(k => `${k} ${have[k]}`).join(" · ")}). Mínimo para começar: 16, com 2 goleiros.</p>
    <div class="subs" style="margin:6px 0">${POS_ORDER.map(k => `<button class="${k === pos ? "on" : ""}" data-op="${k}">${POS_LONG[k]}</button>`).join("")}</div>
    <div class="scroll" style="max-height:46vh"><table><thead><tr><th>Jogador</th><th>Idade</th><th>Força</th><th>Clube</th><th class="n">Custo</th><th class="n">Salário</th><th></th></tr></thead><tbody>
    ${pool.map(p => `<tr><td><b>${esc(p.n)}</b><br><small class="mute">${esc((p.tr || []).join(", "))}</small></td><td>${p.a}</td><td>${p.f}</td><td>${p.club ? esc(club(p.club).short) : "livre"}</td><td class="n">${money(ownPrice(st, p))}</td><td class="n">${money(p.sal)}</td><td><button class="sm gold" data-os="${p.id}" ${ownPrice(st, p) > c.money ? "disabled" : ""}>Contratar</button></td></tr>`).join("") || '<tr><td colspan="7" class="mute">Ninguém disponível nesta posição.</td></tr>'}
    </tbody></table></div>
    <div class="row" style="justify-content:space-between;margin-top:10px"><button class="ghost" id="oauto">Completar automaticamente</button><button class="gold" id="odone" ${ok ? "" : "disabled"}>${ok ? "Pronto, começar" : "Faltam jogadores"}</button></div>`, true);
  $("modalbody").querySelectorAll("[data-op]").forEach(b => b.onclick = () => { ui.ownPos = b.dataset.op; showOwnSquad(); });
  $("modalbody").querySelectorAll("[data-os]").forEach(b => b.onclick = () => { const r = ownSign(st, b.dataset.os); toast(r.msg); showOwnSquad(); });
  $("oauto").onclick = () => { const n = ownAuto(st); toast(n ? `${n} jogadores contratados.` : "Não deu para completar: falta dinheiro ou jogador disponível."); showOwnSquad(); };
  $("odone").onclick = () => { st.ownDone = true; st.lineup = null; st.bench = null; closeModal(); save(true); render(); };
}
// linha de status do modo carreira na tela inicial do jogo
function careerLine() {
  if (!isCareer(st)) return ON ? "" : `<p class="mute" style="margin:6px 0 0">⚽ Técnico do ${esc(club(st.userClub).name)} · <a href="#" id="resign">pedir demissão</a></p>`;
  if (isPresidente(st)) { const K = st.coachP && COACH_KIND[st.coachP.kind]; return `<p class="mute" style="margin:6px 0 0">💼 Presidente · mandato até ${st.mandate ? st.mandate.until : "-"} · aprovação do conselho ${st.board.conf}% · técnico: ${K ? `${esc(K.name)} ${"★".repeat(st.coachP.q)}` : "nenhum"} <a href="#" id="chchg">trocar</a></p>`; }
  if (isTecnico(st)) return `<p class="mute" style="margin:6px 0 0">📋 Carreira de técnico · verba para contratações: <b>${money(st.tBudget || 0)}</b>${st.sponsor ? ` · patrocínio: ${esc(st.sponsor.who)}` : ""} · <a href="#" id="resign">pedir demissão</a></p>`;
  return `<p class="mute" style="margin:6px 0 0">🛡️ Meu clube${st.sponsor ? ` · patrocínio: ${esc(st.sponsor.who)}` : ""}</p>`;
}
function careerBind() {
  $("chchg") && ($("chchg").onclick = e => { e.preventDefault(); ui.coachList = null; showCoachHire(false); });
  $("resign") && ($("resign").onclick = e => { e.preventDefault();
    confirmBox(isPresidente(st) ? `Renunciar à presidência do ${club(st.userClub).name}? A carreira de presidente termina aqui. Não dá para desfazer.` : `Pedir demissão do ${club(st.userClub).name}? Você sai agora e escolhe um dos clubes que te quiserem. Não dá para voltar atrás.`,
      () => { const r = resign(st); toast(r.msg); save(true); render(); }); });
}

// ---------- Minha carreira: avaliações, números, títulos, prêmios e trajetória ----------
function careerTitles() {
  const out = [], H = st.history || [];
  H.forEach((x, i) => {
    const u = x.user, add = (t, ic = "🏆") => out.push({ season: x.season, club: u, t, ic });
    ["A", "B", "C", "D"].forEach(k => { if (x[k] === u) add("Campeão da " + divFull(k)); });
    if (x.cup === u) add("Copa do Brasil"); if (x.sup === u) add("Supercopa Rei");
    Object.entries(x.w || {}).forEach(([k, id]) => { if (id === u) add(DIV_NAME[k] || k); });
    Object.entries(x.ct || {}).forEach(([k, id]) => { if (id === u) { const L = (CONT_LIST.find(([kk]) => kk === k) || [])[1] || k; add(L, "🌎"); } });
    Object.entries(x.rg || {}).forEach(([k, id]) => { if (id === u) add((x.rgn && x.rgn[k]) || k, "🥇"); });
    const nxt = H[i + 1], nd = nxt ? nxt.div : (u === st.userClub ? club(st.userClub).div : null);
    if (nd && x.div && nd < x.div && (!nxt || nxt.user === u)) out.push({ season: x.season, club: u, t: `Acesso para a ${divFull(nd)}`, ic: "⬆️", acc: true });
  });
  ((st.cst && st.cst.nt) || []).forEach(n => out.push({ season: n.season, club: null, t: n.name, ic: "🌍" }));
  return out;
}
function careerAwards(T) {
  const A = [];
  T.filter(t => !t.acc && /^Campeão da Série/.test(t.t)).forEach(t => A.push({ season: t.season, t: `Técnico do ano · ${t.t.replace("Campeão da ", "")}`, ic: "🎖️" }));
  T.filter(t => t.acc).forEach(t => A.push({ season: t.season, t: `Prêmio de campanha de acesso`, ic: "🎖️" }));
  const byS = {}; T.filter(t => !t.acc).forEach(t => byS[t.season] = (byS[t.season] || 0) + 1);
  Object.entries(byS).filter(([, n]) => n >= 2).forEach(([s, n]) => A.push({ season: +s, t: `Temporada de ${n} títulos`, ic: "✨" }));
  const C = careerStats(st); Object.entries(C.seasons).forEach(([s, S]) => { if (S.j >= 10 && S.d === 0) A.push({ season: +s, t: "Campanha invicta na temporada", ic: "🛡️" }); });
  return A.sort((a, b) => b.season - a.season);
}
function pressScore() {
  const R = (st.roundResults || []).slice(-8), pts = R.length ? R.reduce((s, r) => s + (r === "V" ? 3 : r === "E" ? 1 : 0), 0) / (R.length * 3) * 100 : 50;
  const exp = st.expected || 10, pos = st.round >= 3 ? (userPos(st) || exp) : exp;
  return Math.max(0, Math.min(100, Math.round(45 + (pts - 50) * 0.6 + (exp - pos) * 3)));
}
function vCarreira() {
  const c = club(st.userClub), P = isPresidente(st), mode = st.mode && CAREER_INFO[st.mode] ? CAREER_INFO[st.mode] : { ic: "📋", t: "Técnico" };
  const C = careerStats(st), apr = C.j ? Math.round((C.v * 3 + C.e) / (C.j * 3) * 100) : 0;
  const mood = st.mood || { torcida: 60, elenco: 60 }, press = pressScore(), elen = Math.round(mood.elenco);
  const T = careerTitles(), titles = T.filter(t => !t.acc), A = careerAwards(T);
  const seasons = (st.history || []).length + 1, firstSeason = (st.history && st.history[0] && st.history[0].season) || st.season;
  const say = (v, good, mid, bad) => v >= 65 ? good : v >= 40 ? mid : bad;
  const ev = [
    [P ? "Conselho" : "Diretoria", st.board.conf, say(st.board.conf, "Confia no seu trabalho e banca o projeto.", "Está satisfeita, mas cobra resultados.", "Perdeu a paciência: o cargo está em risco.")],
    ["Torcida", mood.torcida, say(mood.torcida, "Canta o seu nome na arquibancada.", "Apoia, mas desconfia de alguns jogos.", "Protesta e pede mudanças.")],
    ["Elenco", elen, say(elen, "O grupo está fechado com você.", "Ambiente normal, alguns insatisfeitos.", "Vestiário rachado, jogadores reclamando.")],
    ["Imprensa", press, say(press, "Elogia o time e a sua campanha.", "Divide opiniões sobre o seu trabalho.", "Critica as escolhas e a campanha.")]
  ];
  const overall = Math.round(ev.reduce((s, e) => s + e[1], 0) / ev.length);
  const yr = Object.entries(C.seasons || {}).sort((a, b) => b[0] - a[0]);
  const hist = (st.history || []).slice().reverse();
  $("view").innerHTML = `<div class="crhead card"><div class="row" style="gap:12px;flex-wrap:nowrap">${badge(c, 54)}<div style="min-width:0"><div class="crname">${esc(st.coach)}</div>
      <div class="mute">${mode.ic} ${esc(P ? "Presidente" : mode.t === "Meu clube" ? "Dono e técnico" : "Técnico")} do ${esc(c.name)} · ${seasons}ª temporada na carreira (desde ${firstSeason})${st.ntCoach ? ` · técnico da seleção ${esc(NT_NAME[st.ntCoach])}` : ""}</div></div>
      <div class="crover">${ring(overall, 64)}<small>Geral</small></div></div></div>
    <div class="card"><div class="h">Avaliações</div><div class="crev">${ev.map(([l, v, t]) => { const col = v >= 65 ? "var(--up)" : v >= 40 ? "#e0a100" : "var(--down)"; return `<div class="crrow"><div class="crl"><b>${l}</b><span style="color:${col}">${Math.round(v)}%</span></div><div class="crbar"><i style="width:${Math.max(3, Math.min(100, v))}%;background:${col}"></i></div><small class="mute">${t}</small></div>`; }).join("")}</div></div>
    ${isTecnico(st) ? (() => { const fl = Math.round(cashFlow(st)), w = weeklyWages(st, c), tv = (st.tv && st.tv[c.div]) || 0, sale = c.pids.filter(id => st.players[id].sale).map(id => esc(gameName(st.players[id].n)));
      return `<div class="card"><div class="h">💼 Finanças (diretoria)</div><div class="crnums">${[["Caixa", money(c.money)], ["Folha/rodada", money(w)], ["Cota de TV", money(tv)], ["Saldo/rodada", (fl >= 0 ? "+" : "") + money(fl)]].map(([l, v]) => `<div><b style="font-size:17px">${v}</b><small>${l}</small></div>`).join("")}</div>
      <p style="margin:8px 0 0">${st.finCrisis ? "🔴 <b>Contas no limite.</b> Verba congelada; a diretoria vende reservas de salário alto na janela." : fl < 0 ? "🟡 A folha passa do que entra, mas o caixa aguenta a temporada." : "🟢 Contas equilibradas."} Verba para contratações: <b>${money(st.tBudget || 0)}</b>.</p>
      <p class="mute" style="margin:4px 0 0">${sale.length ? `À venda a seu pedido: ${sale.join(", ")}.` : "Para pedir uma venda, toque em 🏷️ Pôr à venda no Elenco."}</p></div>`; })() : ""}
    <div class="card"><div class="h">Números da carreira</div><div class="crnums">
      ${[["Jogos", C.j], ["Vitórias", C.v], ["Empates", C.e], ["Derrotas", C.d], ["Aproveit.", apr + "%"], ["Gols pró", C.gp], ["Gols contra", C.gc], ["Títulos", titles.length]].map(([l, v]) => `<div><b>${v}</b><small>${l}</small></div>`).join("")}</div>
      ${C.best ? `<p class="mute" style="margin:8px 0 0">Maior vitória: ${C.best.txt} (${C.best.season})</p>` : ""}</div>
    <div class="card"><div class="h">🏆 Títulos e conquistas</div>${T.length ? `<div class="crlist">${T.slice().reverse().map(t => `<div class="cri"><span class="ic">${t.ic}</span><span><b>${esc(t.t)}</b><small class="mute">${t.season}${t.club ? " · " + esc(club(t.club) ? club(t.club).name : "") : ""}</small></span></div>`).join("")}</div>` : `<p class="mute" style="margin:0">Nenhum título ainda. As conquistas aparecem aqui ao fim de cada temporada.</p>`}</div>
    <div class="card"><div class="h">🎖️ Prêmios</div>${A.length ? `<div class="crlist">${A.map(t => `<div class="cri"><span class="ic">${t.ic}</span><span><b>${esc(t.t)}</b><small class="mute">${t.season}</small></span></div>`).join("")}</div>` : `<p class="mute" style="margin:0">Ganhe títulos, acessos ou faça uma campanha invicta para receber prêmios.</p>`}</div>
    <div class="card"><div class="h">Trajetória</div><div class="crlist">
      <div class="cri"><span class="ic">${badge(c, 26)}</span><span><b>${st.season} · ${esc(c.name)}</b><small class="mute">${esc(divFull(c.div))} · em andamento${C.seasons && C.seasons[st.season] ? ` · ${C.seasons[st.season].v}V ${C.seasons[st.season].e}E ${C.seasons[st.season].d}D` : ""}</small></span></div>
      ${hist.map(x => { const S = C.seasons && C.seasons[x.season], cl = club(x.user); return `<div class="cri"><span class="ic">${cl ? badge(cl, 26) : ""}</span><span><b>${x.season} · ${esc(cl ? cl.name : "")}</b><small class="mute">${x.pos}º na ${esc(divFull(x.div))}${S ? ` · ${S.v}V ${S.e}E ${S.d}D` : ""}</small></span></div>`; }).join("")}
      ${(st.career || []).map(x => `<div class="cri"><span class="ic">🚪</span><span><b>Saiu do ${esc(x.club)}</b><small class="mute">${x.until}, rodada ${x.round}</small></span></div>`).join("")}</div></div>`;
}

// ---------- Departamento técnico (modo técnico): pedidos de contratação para a diretoria ----------
function vDepto() {
  if (!isTecnico(st)) { tab = "inicio"; return render(); }
  const q = ui.scoutQ = ui.scoutQ || { pos: "M", tr: [], foot: "", ageMax: 30, fMin: 0, urg: 0 }, c = club(st.userClub);
  const avgPos = p => { const l = c.pids.map(id => st.players[id]).filter(x => !x.v && x.p === p).sort((a, b) => b.f - a.f).slice(0, 3); return l.length ? Math.round(l.reduce((s, x) => s + x.f, 0) / l.length) : 0; };
  const REQ = st.scout || [], stat = { open: "🔎 Procurando", done: "✅ Contratado", fail: "❌ Não encontrou", cancel: "✖ Cancelado" };
  $("view").innerHTML = `<div class="card"><div class="h">📋 Novo pedido à diretoria</div>
    <p class="mute" style="margin-top:0"><b>Urgente</b> e <b>muito urgente</b> viram cobrança: a diretoria negocia mais rápido, aceita perfil parecido antes e pode completar a verba. A diretoria procura na janela de transferências alguém parecido, dentro da verba (<b>${money(st.tBudget || 0)}</b>) e do salário que o clube aguenta. Ela pode afrouxar pé, qualidade, idade e força, mas <b>nunca muda a posição</b>.</p>
    <div class="dform">
      <label class="pickl"><small>Posição</small><select id="sqpos">${Object.entries(POS_LONG).map(([k, v]) => `<option value="${k}" ${q.pos === k ? "selected" : ""}>${v} (seus 3 melhores: força ${avgPos(k)})</option>`).join("")}</select></label>
      <div class="pickl"><small>Qualidades (basta ter uma)</small><div class="trchips">${TRAITS[q.pos].map(t => `<button class="${q.tr.includes(t) ? "gold" : "ghost"} sm" data-sqtr="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>
      <label class="pickl"><small>Pé</small><select id="sqfoot"><option value="">Tanto faz</option><option value="Destro" ${q.foot === "Destro" ? "selected" : ""}>Direito</option><option value="Canhoto" ${q.foot === "Canhoto" ? "selected" : ""}>Esquerdo</option></select></label>
      <label class="pickl"><small>Idade máxima</small><input id="sqage" type="number" min="17" max="40" value="${q.ageMax}"></label>
      <label class="pickl"><small>Força mínima</small><input id="sqf" type="number" min="0" max="99" value="${q.fMin}"></label>
      <div class="pickl"><small>Prioridade</small><div class="trchips">${["Normal", "🔥 Urgente", "🚨 Muito urgente"].map((t, i) => `<button class="${(q.urg || 0) === i ? "gold" : "ghost"} sm" data-squrg="${i}">${t}</button>`).join("")}</div></div>
    </div>
    <div class="row" style="margin-top:10px"><button class="gold" id="sqsend">📨 Enviar pedido à diretoria</button></div></div>
    <div class="card"><div class="h">Pedidos</div>${REQ.length ? `<div class="crlist">${REQ.slice(0, 12).map(r => `<div class="cri"><span class="ic">${posTag(r.pos)}</span><span style="flex:1"><b>${r.urg === 2 ? "🚨 " : r.urg === 1 ? "🔥 " : ""}${POS_LONG[r.pos]}${r.fMin ? ` · força ${r.fMin}+` : ""} · até ${r.ageMax} anos${r.foot ? ` · pé ${r.foot === "Destro" ? "direito" : "esquerdo"}` : ""}${r.tr.length ? ` · ${esc(r.tr.join(" ou "))}` : ""}</b>
      <small class="mute">${stat[r.status]}${r.note ? " — " + esc(r.note) : ""}</small></span>${r.status === "open" ? `<button class="ghost sm" data-sqx="${r.id}">Cancelar</button>` : ""}</div>`).join("")}</div>` : '<p class="mute" style="margin:0">Nenhum pedido ainda.</p>'}</div>`;
  $("sqpos").onchange = e => { q.pos = e.target.value; q.tr = []; vDepto(); };
  $("view").querySelectorAll("[data-squrg]").forEach(b => b.onclick = () => { q.urg = +b.dataset.squrg; vDepto(); });
  $("view").querySelectorAll("[data-sqtr]").forEach(b => b.onclick = () => { const t = b.dataset.sqtr; q.tr = q.tr.includes(t) ? q.tr.filter(x => x !== t) : [...q.tr, t]; vDepto(); });
  $("sqfoot").onchange = e => q.foot = e.target.value; $("sqage").onchange = e => q.ageMax = +e.target.value || 30; $("sqf").onchange = e => q.fMin = +e.target.value || 0;
  $("sqsend").onclick = () => { q.foot = $("sqfoot").value; q.ageMax = +$("sqage").value || 30; q.fMin = +$("sqf").value || 0; const r = scoutAdd(st, q); toast(r.msg); if (r.ok) { st.news.unshift(r.msg); save(true); } vDepto(); };
  $("view").querySelectorAll("[data-sqx]").forEach(b => b.onclick = () => { scoutCancel(st, +b.dataset.sqx); save(true); vDepto(); });
}
