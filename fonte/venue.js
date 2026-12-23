// ---------- Mando de campo, estádio, público e renda estimada (todos os modos) ----------
const STADIUM = { fla: "Maracanã", flu: "Maracanã", vas: "São Januário", bot: "Nilton Santos", pal: "Allianz Parque", cor: "Neo Química Arena", sao: "MorumBIS", san: "Vila Belmiro",
  cru: "Mineirão", cam: "Arena MRV", amg: "Independência", gre: "Arena do Grêmio", int: "Beira-Rio", cap: "Ligga Arena", cfc: "Couto Pereira", bah: "Arena Fonte Nova", vit: "Barradão",
  for: "Castelão", cea: "Castelão", rbb: "Nabi Abi Chedid", juv: "Alfredo Jaconi", mir: "Maião", nov: "Jorge Ismael de Biasi", vil: "OBA", goi: "Serrinha", acg: "Antônio Accioly",
  cui: "Arena Pantanal", spt: "Ilha do Retiro", nau: "Aflitos", scz: "Arruda", cha: "Arena Condá", cri: "Heriberto Hülse", ava: "Ressacada", fig: "Orlando Scarpelli",
  pon: "Moisés Lucarelli", gua: "Brinco de Ouro", lon: "Estádio do Café", rem: "Baenão", pay: "Curuzu", crb: "Rei Pelé", abc: "Frasqueirão", bfs: "Santa Cruz", fer: "Fonte Luminosa",
  ope: "Germano Krüger", itu: "Novelli Júnior", vrd: "Raulino de Oliveira", ypi: "Colosso da Lagoa", cax: "Centenário", bru: "Augusto Bauer", ama: "Carlos Zamith" };
// vale onde o clube de fato mandou os jogos (ESPN); a lista curta só corrige acentos ou cobre quem a ESPN não tem
function stadiumName(c) {
  if (c.own) return c.stadName || `Estádio do ${c.name}`;
  const real = STADIUM_REAL[c.id], cur = STADIUM[c.id], nz = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/^estadio (do |de |da )?/, "");
  if (real && cur && nz(real).includes(nz(cur))) return cur;
  return real || cur || `Estádio do ${c.name}`;
}
// fx: partida do seu clube; devolve uma linha com mando, estádio, público e renda estimados
function venueInfo(fx) {
  const me = st.userClub, H = club(fx.h), home = fx.h === me, A = club(fx.a);
  if (!H || !A || String(fx.h).startsWith("nt_") || String(fx.a).startsWith("nt_")) return "";
  const g = gateCalc(st, H, fx.a, fx.kind === "K", true), cap = (H.cap || 0).toLocaleString("pt-BR"), pub = g.fans.toLocaleString("pt-BR");
  const money_ = home ? ` · renda estimada <b>${money(g.k)}</b>` : "";
  if (fx.neutral) return `<div class="venue">🏟️ <b>Campo neutro</b> · público estimado <b>${pub}</b>${money_}</div>`;
  const where = home ? `🏠 <b>Em casa</b>` : `✈️ <b>Fora de casa</b>`;
  return `<div class="venue">${where} · ${esc(stadiumName(H))} · público estimado <b>${pub}</b> de ${cap}${money_}${home ? "" : ` <span class="mute">(a renda fica com o ${esc(H.short)})</span>`}</div>`;
}
