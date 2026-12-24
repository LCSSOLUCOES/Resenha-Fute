
// =====================================================================
// ---------- Seleções (tela) ----------
// =====================================================================
function ntBadge(code, size = 30) { const [c1, c2] = NT_COL[code] || ["#fff", "#000"]; return badge({ id: "nt_" + code, name: NT_NAME[code], short: code, c1, c2 }, size); }
function ntNextTxt() {
  const r = st.round, y = (st.season - 2027) % 4, out = [];
  const w = ELI_ROUNDS.find(x => x[1] >= r), hasQ = y !== 3 || Object.values(st.ntc.quals || {}).some(Q => Q.season === st.season && !Q.done);
  if (w && hasQ) out.push(`Próxima data FIFA: rodadas ${w[0] + 1} e ${w[1] + 1}`);
  Object.values(st.ntc.tours || {}).forEach(T => { if (T.season === st.season && !T.done) out.push(`${ntKeyName("NT_" + T.key)} a partir da rodada ${T.start + 1}`); });
  return out.join(" · ") || "Sem jogos de seleções nesta temporada";
}
function vSel() {
  if (!st.nt) { $("view").innerHTML = `<div class="card"><p class="mute">As seleções começam na próxima temporada deste save.</p></div>`; return; }
  ui.ntv = ui.ntv || "eli";
  const me = st.ntCoach, tours = Object.values(st.ntc.tours || {}).filter(T => T.season === st.season);
  const quals = Object.values(st.ntc.quals || {}).filter(Q => Q.season === st.season);
  const chips = [["eli", "Eliminatórias SA"], ...quals.map(Q => ["q_" + Q.key, ntKeyName("NT_" + Q.key)]), ...tours.map(T => [T.key, ntKeyName("NT_" + T.key)]), ["rank", "Ranking"], ["camp", "Campeões"]];
  if (!chips.some(c => c[0] === ui.ntv)) ui.ntv = "eli";
  let mine = "";
  if (me) {
    const sq = ntSquad(st, me).map(id => st.players[id]).sort((a, b) => POS_ORDER.indexOf(a.p) - POS_ORDER.indexOf(b.p) || b.f - a.f), R = st.ntRank[me];
    mine = `<div class="card"><div class="row" style="gap:12px">${ntBadge(me, 48)}<div style="flex:1"><div class="h" style="margin:0">Seleção ${esc(NT_NAME[me])}</div>
      <span class="mute">${R.pos}º no ranking (força ${R.str}) · contrato até ${st.ntUntil} · meta no próximo torneio: chegar às ${reachedTxt(ntGoal(st, me))}</span><br><span class="mute">${esc(ntNextTxt())}</span></div>
      <button class="gold" id="ntcall">Convocação</button><button class="ghost" id="ntleave">Deixar a seleção</button></div>
      <p class="mute" style="margin:8px 0 4px">${st.ntSquad ? "Sua convocação" : "Convocação automática (os melhores de cada posição) — clique em Convocação para escolher"} · ${sq.length} jogadores</p>
      <div class="ntsq">${sq.map(p => `<span class="ntp" title="${esc(club(p.club) ? club(p.club).name : "sem clube")}">${posTag(p.p)} ${esc(p.n)} <b>${p.f}</b>${p.inj ? ` ${MK.inj()}` : ""}</span>`).join("")}</div></div>`;
  } else {
    mine = `<div class="card"><div class="h">Seleções</div><p class="mute">Você ainda não treina uma seleção. Ao fim de cada temporada, se o seu trabalho chamar atenção (bom resultado e diretoria satisfeita), chegam convites de federações. Dá para treinar seleção e clube ao mesmo tempo.</p><p class="mute">${esc(ntNextTxt())}</p></div>`;
  }
  let body = "";
  const tableHTML = (teams, res, zone) => { const t = ntTable(teams, res); return `<div class="scroll"><table><thead><tr><th class="n">#</th><th>Seleção</th><th class="n">P</th><th class="n">J</th><th class="n">V</th><th class="n">E</th><th class="n">D</th><th class="n">SG</th></tr></thead><tbody>${t.map((x, i) => `<tr class="${x.c === me ? "me" : ""}"><td class="n ${zone ? zone(i) : ""}">${i + 1}</td><td><span class="row clk" data-nt="${x.c}" style="gap:8px;flex-wrap:nowrap">${ntBadge(x.c, 22)}${esc(NT_NAME[x.c])}</span></td><td class="n"><b>${x.P}</b></td><td class="n">${x.J}</td><td class="n">${x.V}</td><td class="n">${x.E}</td><td class="n">${x.D}</td><td class="n">${x.SG}</td></tr>`).join("")}</tbody></table></div>`; };
  const resLine = r => `<li>${ntBadge(r.h, 18)} ${esc(NT_NAME[r.h])} <b>${r.hg} × ${r.ag}</b> ${esc(NT_NAME[r.a])} ${ntBadge(r.a, 18)}${r.pen ? ` <small class="mute">(pên. ${r.pen[0]}×${r.pen[1]})</small>` : ""}${r.sc && r.sc.length ? `<br><small class="mute">${r.sc.map(g => `${esc(g.p)} ${g.m > 90 ? "90+" + (g.m - 90) : g.m}'${g.pen ? " (pên.)" : g.og ? " (contra)" : ""}`).join(", ")}</small>` : ""}</li>`;
  if (ui.ntv === "eli") {
    const E = st.ntc.eli;
    body = E ? `<div class="h">Eliminatórias Sul-Americanas · rodada ${E.md} de 18</div><p class="mute">Os 7 primeiros vão à Copa do Mundo de 2030 (verde). Jogos nas datas FIFA: 6 por temporada em 2027, 2028 e 2029.</p>${tableHTML(E.teams, E.res, i => i < 7 ? "zone-up" : "")}
      <div class="subh">Últimos resultados</div><ul class="ntres">${E.res.slice(-10).reverse().map(resLine).join("") || '<li class="mute">Ainda sem jogos.</li>'}</ul>` : `<p class="mute">As Eliminatórias começam em 2027.</p>`;
  } else if (ui.ntv.startsWith("q_")) {
    const Q = st.ntc.quals[ui.ntv.slice(2)];
    const info = { EQ: "Turno único. Os 3 primeiros de cada grupo e os melhores 4º colocados (24 no total) jogam a Eurocopa do ano seguinte.", UNL: "Liga A com as 16 melhores da Europa. Os líderes de cada grupo vão às finais (semifinal e final) no meio do ano seguinte.", WQE: "Os líderes de cada grupo e os melhores 2º colocados (14 vagas) vão à Copa do Mundo. Espanha e Portugal já estão classificados como sede.", WQA: "Ida e volta. Os líderes e os melhores 2º colocados (8 vagas) vão à Copa do Mundo. Marrocos já está classificado como sede." }[Q.key] || "";
    body = `<div class="h">${esc(ntKeyName("NT_" + Q.key))} · rodada ${Q.md} de ${Q.days.length}</div><p class="mute">${info} Jogos nas datas FIFA.</p>
      <div class="ntgroups">${Q.groups.map((g, i) => `<div><div class="subh">Grupo ${"ABCDEFGHIJKL"[i]}</div>${tableHTML(g, Q.res.filter(r => g.includes(r.h) && g.includes(r.a)), null)}</div>`).join("")}</div>
      <div class="subh">Últimos resultados</div><ul class="ntres">${Q.res.slice(-12).reverse().map(resLine).join("") || '<li class="mute">Ainda sem jogos.</li>'}</ul>`;
  } else if (ui.ntv === "rank") {
    const list = Object.entries(st.ntRank).sort((a, b) => a[1].pos - b[1].pos);
    body = `<div class="h">Ranking das seleções</div><p class="mute">Pela força dos melhores jogadores de cada país. Clique para ver os convocados.</p><div class="scroll"><table><thead><tr><th class="n">#</th><th>Seleção</th><th>Confederação</th><th class="n">Força</th><th>Títulos</th><th>Técnico</th></tr></thead><tbody>${list.map(([c, r]) => { const N = st.nt[c], t = N.titles || {}; return `<tr class="${c === me ? "me" : ""}"><td class="n">${r.pos}</td><td><span class="row clk" data-nt="${c}" style="gap:8px;flex-wrap:nowrap">${ntBadge(c, 22)}${esc(NT_NAME[c])}</span></td><td class="mute">${NT_CONF[c]}</td><td class="n">${r.str}</td><td>${[["WC", "🏆 Copa"], ["CA", "Copa América"], ["EURO", "Euro"], ["AFCON", "Copa Africana"], ["GOLD", "Copa Ouro"], ["ASIA", "Copa da Ásia"], ["UNLF", "Liga das Nações"], ["FIN", "Finalíssima"]].filter(([k]) => t[k]).map(([k, l]) => `${l} ×${t[k]}`).join(" · ") || "—"}</td><td>${N.coach === "user" ? (c === me ? "<b>Você</b>" : "Técnico humano") : "—"}</td></tr>`; }).join("")}</tbody></table></div>`;
  } else if (ui.ntv === "camp") {
    const h = [...st.ntc.hist].reverse();
    body = `<div class="h">Campeões de seleções</div>${h.length ? `<div class="scroll"><table><thead><tr><th>Ano</th><th>Competição</th><th>Campeã</th><th>Vice</th></tr></thead><tbody>${h.map(x => `<tr><td>${x.season}</td><td>${ntKeyName("NT_" + x.key)}</td><td>${ntBadge(x.champion, 20)} <b>${esc(NT_NAME[x.champion])}</b></td><td>${x.vice ? esc(NT_NAME[x.vice]) : "—"}</td></tr>`).join("")}</tbody></table></div>` : '<p class="mute">Ainda não houve torneio de seleções. Em 2027: Copa Africana, Copa Ouro e Copa da Ásia; em 2028: Copa América e Eurocopa; em 2029: finais da Liga das Nações e Finalíssima; em 2030: Copa do Mundo.</p>'}`;
  } else {
    const T = st.ntc.tours[ui.ntv];
    if (T) {
      const q = T.step >= 3 ? tourQualify(T) : null, qset = q ? new Set([...q.first, ...q.second, ...q.thirds]) : null;
      body = `<div class="h">${ntKeyName("NT_" + T.key)} ${T.season} ${T.done ? `· 🏆 ${ntBadge(T.champion, 22)} ${esc(NT_NAME[T.champion])}` : ""}</div>
        <p class="mute">${T.groups.length ? `${T.teams.length} seleções em ${T.groups.length} grupo${T.groups.length > 1 ? "s" : ""}; ${T.ko[0]} avançam ao mata-mata` : `${T.teams.length} seleções em mata-mata`} (jogo único, com prorrogação e pênaltis). Começa na rodada ${T.start + 1}; os convocados desfalcam os clubes enquanto a seleção estiver viva.</p>
        ${T.kr.length ? T.kr.map((round, i) => `<div class="subh">${tourPhaseName(round.length)}</div><ul class="ntres">${round.map(resLine).join("")}</ul>`).reverse().join("") : ""}
        <div class="ntgroups">${T.groups.map((g, i) => `<div><div class="subh">Grupo ${"ABCDEFGHIJKL"[i]}</div>${tableHTML(g, T.res.filter(r => g.includes(r.h)), qset ? (j => "") : null)}</div>`).join("")}</div>`;
    }
  }
  $("view").innerHTML = mine + `<div class="card"><div class="row" data-pick="Competição" style="gap:6px;flex-wrap:wrap;margin-bottom:10px">${chips.map(([k, l]) => `<button class="${ui.ntv === k ? "gold" : "ghost"} sm" data-ntv="${k}">${esc(l)}</button>`).join("")}</div>${body}</div>`;
  $("view").onclick = e => {
    const v = e.target.closest("[data-ntv]"); if (v) { ui.ntv = v.dataset.ntv; return vSel(); }
    const n = e.target.closest("[data-nt]"); if (n) return ntSquadModal(n.dataset.nt);
    if (e.target.closest("#ntcall")) return ntCallModal();
    if (e.target.closest("#ntleave")) return confirmBox(`Deixar a seleção de ${NT_NAME[me]}? Você continua no seu clube.`, () => { const r = leaveNT(st); toast(r.msg); save(true); render(); });
  };
}
function ntSquadModal(code) {
  const sq = ntSquad(st, code).map(id => st.players[id]).sort((a, b) => POS_ORDER.indexOf(a.p) - POS_ORDER.indexOf(b.p) || b.f - a.f);
  modal(`<div class="row" style="gap:12px">${ntBadge(code, 44)}<div><h2 style="font-size:24px">${esc(NT_NAME[code])}</h2><span class="mute">${NT_CONF[code]} · ${st.ntRank[code].pos}º no ranking · força ${st.ntRank[code].str}</span></div></div>
    <div class="scroll" style="max-height:60vh"><table><thead><tr><th>Pos</th><th>Jogador</th><th>Clube</th><th class="n">Idade</th><th class="n">Força</th></tr></thead><tbody>${sq.map(p => `<tr><td>${posTag(p.p)}</td><td>${esc(p.n)}</td><td class="mute">${p.club && club(p.club) ? esc(club(p.club).name) : "sem clube"}</td><td class="n">${p.a}</td><td class="n">${p.f}</td></tr>`).join("")}</tbody></table></div>
    <div class="row"><button class="ghost" onclick="closeModal()">Fechar</button></div>`);
}
function ntCallModal(opt = {}) {
  // como no Brasfoot: lista por posição, do mais forte para o mais fraco (de 8 a 30 por posição)
  // opt.forKey: convocação obrigatória para um campeonato; começa com a última lista do técnico (ou vazia)
  const code = st.ntCoach, pool = ntPool(st, code), sel = new Set(opt.forKey ? (st.ntSquad || []).filter(id => st.players[id] && st.players[id].nat === code) : ntSquad(st, code));
  ui.ntPos = ui.ntPos || "G";
  const byPos = {}; POS_ORDER.forEach(k => { byPos[k] = pool.filter(p => p.p === k).sort((a, b) => b.f - a.f || a.a - b.a).slice(0, 30); });
  const cnt = k => [...sel].filter(id => st.players[id] && st.players[id].p === k).length;
  const draw = () => {
    const list = byPos[ui.ntPos];
    $("ntbody").innerHTML = list.length ? list.map((p, i) => { const c = p.club && club(p.club); return `<tr class="${sel.has(p.id) ? "me" : ""}">
      <td><input type="checkbox" data-ntc="${p.id}" ${sel.has(p.id) ? "checked" : ""}></td><td class="n mute">${i + 1}</td>
      <td><b>${esc(p.n)}</b>${p.inj ? ` <span class="pill bad">${MK.inj()} ${p.inj}r</span>` : ""}${p.ntAway ? "" : ""}</td>
      <td>${posTag(p.p)} <small class="mute">${esc(POS_LONG[p.p] || "")}</small></td><td class="n">${p.a}</td>
      <td><span class="fbar"><b style="width:${(p.f - 30) / 65 * 100}%"></b></span><b>${p.f}</b></td>
      <td>${footOf(p)}</td><td class="mute tr">${(p.tr || []).join(", ") || "—"}</td>
      <td class="mute">${c ? `${badge(c, 16)} ${esc(c.name)}` : "sem clube"}</td><td><span class="${condCls(p)}">${cond(p)}%</span></td></tr>`; }).join("")
      : `<tr><td colspan="10" class="mute">Nenhum jogador desta posição disponível.</td></tr>`;
    $("ntsum").innerHTML = `<b>${sel.size}</b> convocados (de 18 a 26) · ` + POS_ORDER.map(k => `${POS_NAME[k] || k}: <b>${cnt(k)}</b>`).join(" · ");
    $("ntposbar").querySelectorAll("[data-ntpos]").forEach(b => { b.className = (b.dataset.ntpos === ui.ntPos ? "gold" : "ghost") + " sm"; b.querySelector("i").textContent = cnt(b.dataset.ntpos); });
    $("ntbody").querySelectorAll("[data-ntc]").forEach(cb => cb.onchange = () => { const id = +cb.dataset.ntc; if (cb.checked) { if (sel.size >= 26) { cb.checked = false; return toast("Máximo de 26 convocados."); } sel.add(id); } else sel.delete(id); draw(); });
  };
  modal(`<h2 style="font-size:24px">${ntBadge(code, 30)} Convocação · ${esc(NT_NAME[code])}</h2>
    <p class="mute">Escolha os convocados posição por posição (lista do mais forte para o mais fraco). Lesionados e cansados rendem menos; nos torneios do meio do ano os convocados desfalcam os clubes. O pé preferido e as características são estimados pelo jogo.</p>
    <div class="row" id="ntposbar" style="gap:6px;flex-wrap:wrap">${POS_ORDER.map(k => `<button class="ghost sm" data-ntpos="${k}">${esc(POS_LONG[k] || k)} (<i>0</i>)</button>`).join("")}</div>
    <p id="ntsum" style="margin:8px 0"></p>
    <div class="scroll" style="max-height:52vh"><table><thead><tr><th></th><th class="n">#</th><th>Jogador</th><th>Posição</th><th class="n">Idade</th><th>Força</th><th>Pé</th><th>Características</th><th>Clube</th><th>Cond.</th></tr></thead><tbody id="ntbody"></tbody></table></div>
    ${opt.forKey ? `<p style="margin:6px 0"><b>📋 Convocação para ${esc(ntKeyName(opt.forKey))}.</b> A seleção só entra em campo depois que você confirmar a lista.</p>` : ""}
    <div class="row"><button class="gold" id="ntsave">Confirmar convocação</button><button class="ghost" id="ntauto">${opt.forKey ? "Marcar os melhores de cada posição" : "Usar convocação automática"}</button><button class="ghost" onclick="closeModal()">${opt.forKey ? "Depois" : "Cancelar"}</button></div>`, true);
  $("ntposbar").querySelectorAll("[data-ntpos]").forEach(b => b.onclick = () => { ui.ntPos = b.dataset.ntpos; draw(); });
  draw();
  $("ntsave").onclick = () => { const r = setNTSquad(st, [...sel]); toast(r.msg); if (r.ok) { if (opt.forKey) st.ntSquadFor = opt.forKey + "@" + st.season; closeModal(); save(true); if (opt.then) opt.then(); else if (tab === "selecoes") vSel(); else render(); } };
  $("ntauto").onclick = () => { if (opt.forKey) { const saved = st.ntSquad; st.ntSquad = null; ntSquad(st, code).forEach(id => sel.add(id)); st.ntSquad = saved; return draw(); } st.ntSquad = null; closeModal(); save(true); vSel(); };
}
function showNTOffers() {
  const offers = st.ntOffers; if (!offers || !offers.length) return;
  modal(`<h2 style="font-size:24px">🌎 Convite para treinar seleção</h2><p>Seu trabalho chamou a atenção. ${offers.length > 1 ? "Estas federações querem" : "Esta federação quer"} você como técnico — você continua também no seu clube.</p>${st.ntOfferWhen ? `<p class="mute">${esc(st.ntOfferWhen)} Se recusar, você ainda pode receber ${Math.max(0, 3 - (st.ntOfferN || 0))} convite(s) nesta temporada.</p>` : ""}
    <div class="ntoff">${offers.map(c => `<button class="ghost" data-acc="${c}">${ntBadge(c, 36)}<span><b>${esc(NT_NAME[c])}</b><small>${st.ntRank[c].pos}º no ranking · ${NT_CONF[c]} · meta: ${reachedTxt(ntGoal(st, c))}</small></span></button>`).join("")}</div>
    <div class="row"><button class="ghost" id="ntdecl">Recusar</button></div>`);
  $("modalbody").querySelectorAll("[data-acc]").forEach(b => b.onclick = () => { const r = acceptNT(st, b.dataset.acc); closeModal(); toast(r.msg); save(true); render(); });
  $("ntdecl").onclick = () => { declineNT(st); closeModal(); save(true); render(); };
}
function showNTRenew() {
  const R = st.ntRenew; if (!R) return;
  modal(`<div class="row" style="gap:12px">${ntBadge(R.code, 44)}<h2 style="font-size:24px">Renovação com ${esc(NT_NAME[R.code])}</h2></div><p>${esc(R.msg)} A federação quer renovar seu contrato até ${R.until}.</p>
    <div class="row"><button class="gold" id="nry">Renovar</button><button class="ghost" id="nrn">Não renovar</button></div>`);
  $("nry").onclick = () => { const r = answerNTRenew(st, true); closeModal(); toast(r.msg); save(true); render(); };
  $("nrn").onclick = () => { const r = answerNTRenew(st, false); closeModal(); toast(r.msg); save(true); render(); };
}
(() => { const s = document.createElement("style"); s.textContent = `
.ntsq{display:flex;flex-wrap:wrap;gap:6px}.ntp{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:3px 8px;font-size:13px}
ul.ntres{list-style:none;margin:4px 0 10px;padding:0}ul.ntres li{padding:6px 4px;border-bottom:1px solid var(--line)}
.ntgroups{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}
.ntoff{display:grid;gap:8px;margin:10px 0}.ntoff button{display:flex;gap:12px;align-items:center;text-align:left;padding:10px}.ntoff small{display:block;color:var(--mute);font-weight:400}
`; document.head.append(s); })();

// ---------- Dias das seleções: os clubes param e as seleções jogam ----------
function ntBreakCard() {
  const plan = ntDayPlan(st), my = st.ntCoach, mine = my ? plan.find(f => f.h === my || f.a === my) : null;
  const comps = [...new Set(plan.map(f => ntKeyName(f.key)))];
  const row = f => `<div class="res"><div class="t">${esc(NT_NAME[f.h])} ${ntBadge(f.h, 22)}</div><div class="r" style="background:var(--line);color:var(--ink)">×</div><div class="t">${ntBadge(f.a, 22)} ${esc(NT_NAME[f.a])}</div></div>`;
  const show = mine ? plan.filter(f => f.key === mine.key && f !== mine).slice(0, 8) : plan.slice(0, 10);
  const head = `<div class="h">🌎 Pausa para as seleções</div><p class="mute" style="margin-top:0">${esc(comps.join(" · "))}. O campeonato dos clubes está parado e volta na rodada ${st.round + 1} quando as seleções terminarem.</p>`;
  if (mine) return head + `<div class="mute">${esc(ntKeyName(mine.key))} · ${esc(mine.fase)}${mine.ko ? " · prorrogação e pênaltis se empatar" : ""}</div>
    <div class="fx"><div class="tm">${ntBadge(mine.h, 60)}${esc(NT_NAME[mine.h])}</div><div class="vs">×</div><div class="tm">${ntBadge(mine.a, 60)}${esc(NT_NAME[mine.a])}</div></div>
    ${st.ntSquadFor !== mine.key + "@" + st.season ? `<p style="text-align:center;margin:8px 0"><b>📋 Antes de jogar, faça a convocação para ${esc(ntKeyName(mine.key))}.</b></p><div class="row" style="justify-content:center"><button class="gold" id="ntcall">📋 Convocar jogadores</button></div>`
      : `<div class="row" style="justify-content:center"><button class="gold" id="ntplay">Jogar partida</button><button class="ghost" id="ntsim">Simular rápido</button><button class="ghost" id="ntcall2">📋 Ver convocação</button></div>`}
    ${show.length ? `<p class="mute" style="margin:10px 0 4px">Outros jogos:</p>${show.map(row).join("")}` : ""}`;
  return head + `${show.map(row).join("")}${plan.length > show.length ? `<p class="mute">e mais ${plan.length - show.length} jogo(s).</p>` : ""}<div class="row" style="justify-content:center;margin-top:10px"><button class="gold" id="ntadv">Ver resultados das seleções</button></div>`;
}
function ntBreakBind() {
  const plan = ntDayPlan(st), my = st.ntCoach, mine = my ? plan.find(f => f.h === my || f.a === my) : null;
  const go = () => { ntDay(st); afterRound(); };
  const need = mine && st.ntSquadFor !== mine.key + "@" + st.season;
  $("ntadv") && ($("ntadv").onclick = go);
  $("ntsim") && ($("ntsim").onclick = () => need ? ntCallModal({ forKey: mine.key, then: go }) : go());
  $("ntplay") && ($("ntplay").onclick = () => need ? ntCallModal({ forKey: mine.key, then: () => ntLive(mine) }) : ntLive(mine));
  $("ntcall") && ($("ntcall").onclick = () => ntCallModal({ forKey: mine.key }));
  $("ntcall2") && ($("ntcall2").onclick = () => ntCallModal({ forKey: mine.key }));
  // abre a convocação sozinha quando começa um campeonato novo
  if (need && ui.ntAsked !== mine.key + st.season) { ui.ntAsked = mine.key + st.season; setTimeout(() => ntCallModal({ forKey: mine.key }), 300); }
}
// jogo da seleção ao vivo: mesma tela dos clubes (narração, intervalo, substituições)
function ntLive(f) {
  const my = st.ntCoach, H = ntClubId(f.h), A = ntClubId(f.a), me = ntClubId(my);
  ntInject(st, [f.h, f.a]); NT_MATCH = true;
  NT_USER = { [me]: { formation: st.ntFormation || "4-3-3", posture: "eq", marking: "mod", ntm: true } };
  const keepClub = st.userClub; st.userClub = me;
  const fx = { kind: f.ko ? "K" : "L", key: f.key, h: H, a: A, decisive: !!f.ko, legs: 1, leg: 0, agg: [0, 0], phase: f.ko ? f.fase : null, i: 0 };
  liveMatch(fx);
  live.ntf = { f, keepClub };
  $("mlabel").textContent = `🌎 ${ntKeyName(f.key)} · ${f.fase}`;
}
function ntLiveDone(ntf, m) {
  st.userClub = ntf.keepClub; NT_USER = {}; NT_MATCH = false; ntEject(st);
  NT_PRE[ntf.f.key + "|" + ntf.f.h + "|" + ntf.f.a] = m;
  ntDay(st); afterRound();
}
