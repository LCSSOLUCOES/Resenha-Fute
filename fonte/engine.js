// ===== Motor do jogo v2 (lógica pura, sem interface) =====
const DIVS = ["A", "B", "C", "D"];
// ----- Países e ligas -----
const COUNTRY = { BRA: "Brasil", ARG: "Argentina", URU: "Uruguai", PAR: "Paraguai", CHI: "Chile", COL: "Colômbia", ECU: "Equador", PER: "Peru", BOL: "Bolívia", VEN: "Venezuela",
  ENG: "Inglaterra", ESP: "Espanha", GER: "Alemanha", ITA: "Itália", FRA: "França", POR: "Portugal",
  NED: "Holanda", BEL: "Bélgica", TUR: "Turquia", SCO: "Escócia", GRE: "Grécia", SUI: "Suíça", AUT: "Áustria", DEN: "Dinamarca", MEX: "México", USA: "Estados Unidos", KSA: "Arábia Saudita", JPN: "Japão" };
const REGIONS = [["Brasil", ["BRA"]], ["América do Sul", ["ARG", "URU", "PAR", "CHI", "COL", "ECU", "PER", "BOL", "VEN"]], ["Europa", ["ENG", "ESP", "GER", "ITA", "FRA", "POR"]], ["Outros", ["NED", "BEL", "TUR", "SCO", "GRE", "SUI", "AUT", "DEN", "MEX", "USA", "KSA", "JPN"]]];
// base = força média; econ = peso econômico (Brasil = 1); down/up = rebaixados/promovidos; po = playoff de acesso; rpo = playoff de permanência
const LG = {
  A: { c: "BRA", t: 1, name: "Série A", base: 66 }, B: { c: "BRA", t: 2, name: "Série B", base: 58 }, C: { c: "BRA", t: 3, name: "Série C", base: 52 }, D: { c: "BRA", t: 4, name: "Série D", base: 46 },
  ENG1: { c: "ENG", t: 1, name: "Premier League", base: 73, econ: 4, down: 3 }, ENG2: { c: "ENG", t: 2, name: "Championship", base: 63, econ: 1.3, up: 2, po: 1 },
  ESP1: { c: "ESP", t: 1, name: "LaLiga", base: 72, econ: 3, down: 3 }, ESP2: { c: "ESP", t: 2, name: "LaLiga 2", base: 61, econ: 0.9, up: 2, po: 1 },
  GER1: { c: "GER", t: 1, name: "Bundesliga", base: 71, econ: 3, down: 2, rpo: 1 }, GER2: { c: "GER", t: 2, name: "2. Bundesliga", base: 62, econ: 1, up: 2 },
  ITA1: { c: "ITA", t: 1, name: "Serie A", base: 71, econ: 2.6, down: 3 }, ITA2: { c: "ITA", t: 2, name: "Serie B", base: 61, econ: 0.8, up: 2, po: 1 },
  FRA1: { c: "FRA", t: 1, name: "Ligue 1", base: 69, econ: 2, down: 2, rpo: 1 }, FRA2: { c: "FRA", t: 2, name: "Ligue 2", base: 60, econ: 0.7, up: 2 },
  POR1: { c: "POR", t: 1, name: "Liga Portugal", base: 66, econ: 1.1 },
  ARG1: { c: "ARG", t: 1, name: "Liga Profesional", base: 64, econ: 0.6, down: 2, fmt: "zonas" }, ARG2: { c: "ARG", t: 2, name: "Primera Nacional", base: 55, econ: 0.25, up: 2, fmt: "zonasFinal" },
  URU1: { c: "URU", t: 1, name: "Liga AUF Uruguaya", base: 57, econ: 0.3 }, PAR1: { c: "PAR", t: 1, name: "Primera División", base: 57, econ: 0.3 },
  CHI1: { c: "CHI", t: 1, name: "Liga de Primera", base: 57, econ: 0.4 }, COL1: { c: "COL", t: 1, name: "Liga BetPlay", base: 59, econ: 0.4, fmt: "cuadr" },
  ECU1: { c: "ECU", t: 1, name: "LigaPro", base: 58, econ: 0.4 }, PER1: { c: "PER", t: 1, name: "Liga 1", base: 55, econ: 0.3 },
  BOL1: { c: "BOL", t: 1, name: "División Profesional", base: 52, econ: 0.2 }, VEN1: { c: "VEN", t: 1, name: "Liga FUTVE", base: 52, econ: 0.2 },
  NED1: { c: "NED", t: 1, name: "Eredivisie", base: 67, econ: 1.3 }, BEL1: { c: "BEL", t: 1, name: "Pro League", base: 65, econ: 1 }, TUR1: { c: "TUR", t: 1, name: "Süper Lig", base: 66, econ: 1.3 },
  SCO1: { c: "SCO", t: 1, name: "Premiership", base: 61, econ: 0.7 }, GRE1: { c: "GRE", t: 1, name: "Super League", base: 61, econ: 0.6 }, SUI1: { c: "SUI", t: 1, name: "Super League", base: 61, econ: 0.8 },
  AUT1: { c: "AUT", t: 1, name: "Bundesliga", base: 61, econ: 0.7 }, DEN1: { c: "DEN", t: 1, name: "Superliga", base: 61, econ: 0.7 },
  MEX1: { c: "MEX", t: 1, name: "Liga MX", base: 64, econ: 1.2, fmt: "liguilla" }, USA1: { c: "USA", t: 1, name: "MLS", base: 63, econ: 1.5 },
  KSA1: { c: "KSA", t: 1, name: "Saudi Pro League", base: 65, econ: 2 }, JPN1: { c: "JPN", t: 1, name: "J1 League", base: 60, econ: 0.9 },
};
const DIV_NAME = Object.fromEntries(Object.entries(LG).map(([k, v]) => [k, v.name]));
const DIV_BASE = Object.fromEntries(Object.entries(LG).map(([k, v]) => [k, v.base]));
const WORLD_KEYS = Object.keys(LG).filter(k => LG[k].c !== "BRA");
function leaguesOf(cc) { return Object.keys(LG).filter(k => LG[k].c === cc).sort((a, b) => LG[a].t - LG[b].t); }
function eqDiv(div) { if (DIVS.includes(div)) return div; const b = DIV_BASE[div] || 46; return b >= 64 ? "A" : b >= 57 ? "B" : b >= 52 ? "C" : "D"; }
function econ(div) { return (LG[div] && LG[div].econ) || 1; }
function divRank(div) { return (66 - (DIV_BASE[div] || 46)) / 7.5; } // menor = mais forte
function divFull(div) { const L = LG[div]; return L && L.c !== "BRA" ? `${L.name} (${COUNTRY[L.c]})` : DIV_NAME[div]; }
const POS_NAME = { G: "G", L: "L", Z: "Z", M: "M", F: "A" };
const POS_LONG = { G: "Goleiro", L: "Lateral", Z: "Zagueiro", M: "Meio-campo", F: "Atacante" };
const POS_ORDER = ["G", "L", "Z", "M", "F"];
// Laterais conhecidos (o resto dos defensores vira zagueiro; clubes sem laterais conhecidos têm laterais estimados)
const LATERAIS = new Set(["Ayrton Lucas","Alex Sandro","Emerson Royal","Guillermo Varela","Agustín Giay","Jefté","Khellven","Joaquín Piquerez","Fagner","William","Matías Viña","Gabriel Rojas","Kauã Moraes","Samuel Xavier","René","Gabriel Fuentes","Guilherme Arana","Guga","Fabrizio Angileri","Hugo","Matheus Bidu","Mateuzinho","Pedro Milans","Cédric","Wendell","Lucas Ramon","Enzo Díaz","Buta","Rodinei","Gonzalo Escobar","Vinicius Lira","Lucas Piton","Paulo Henrique","Cuiabano","Riquelme Avellar","Renan Lodi","Ángelo Preciado","Natanael","Marcos Rocha","João Pedro","Marlon","Caio Paulista","Lucas Esquivel","Filipinho","Luciano Juba","Román Gómez","Zé Guilherme","Bruno Pacheco","Diogo Barbosa","Tinga","Eros Mancuso","Jamerson","Matheusinho","Juninho Capixaba","Agustín Sant'Anna","Vanderlan","José Hurtado","Alan Ruschel","Marcelo Hermes","Reginaldo","Bruno Melo","Zeca","Victor Luis","Daniel Borges","Sander","Carlinhos","Hayner","Igor Cariús","Willian Formiga","Fernando Marçal","Alex Telles","Vitinho","Mateo Ponte","Matheus Bahia","Alexander Bernabei","Rafael Ramos","Hereda","Matheus Alexandre","Luan Cândido","Aderlan","Willean Lepo","Marcinho","Mádson"]);
const TRAITS = { G: ["Reflexo", "Pênalti", "Saída do gol"], L: ["Velocidade", "Cruzamento", "Marcação"], Z: ["Cabeceio", "Desarme", "Marcação"], M: ["Passe", "Armação", "Desarme", "Chute de longe"], F: ["Finalização", "Cabeceio", "Velocidade", "Drible"] };
const FORMATIONS = {
  "4-4-2": { G: 1, L: 2, Z: 2, M: 4, F: 2 }, "4-3-3": { G: 1, L: 2, Z: 2, M: 3, F: 3 }, "3-5-2": { G: 1, L: 2, Z: 3, M: 3, F: 2 },
  "4-5-1": { G: 1, L: 2, Z: 2, M: 5, F: 1 }, "5-3-2": { G: 1, L: 2, Z: 3, M: 3, F: 2 }, "3-4-3": { G: 1, L: 2, Z: 3, M: 2, F: 3 },
};
const BENCH_SIZE = 10;
const POSTURES = { def: "Defensivo", eq: "Equilibrado", of: "Ofensivo" };
// Marcação: mais forte defende melhor, mas faz mais faltas (cartões) e machuca mais o adversário
const MARKINGS = { leve: "Leve", mod: "Moderada", duro: "Jogo duro" };
// ----- Estilos de jogo: cada um muda a força dos setores e tem confrontos bons e ruins -----
const STYLES = { eq: "Equilibrado", posse: "Toque de bola", contra: "Contra-ataque", pressao: "Pressão alta", direto: "Jogo direto", retranca: "Retranca" };
const STYLE_INFO = {
  eq: "Sem ajuste. Bom para quando você não conhece o adversário.",
  posse: "Fica com a bola e troca passes. Melhora o meio, ainda mais com jogadores de Passe/Armação. Sofre contra Pressão alta e contra Retranca; vai bem contra Jogo direto.",
  contra: "Recua e sai rápido. Rende mais com atacantes e laterais de Velocidade. Mortal contra Toque de bola e contra quem joga Ofensivo; sofre contra Retranca.",
  pressao: "Marca em cima e rouba a bola no campo de ataque. Domina Toque de bola, mas cansa mais, faz mais faltas e sofre contra Jogo direto.",
  direto: "Lançamentos e cruzamentos, pulando o meio. Rende com Cabeceio e Chute de longe. Quebra a Pressão alta; sofre contra Toque de bola.",
  retranca: "Todo mundo atrás. Defesa muito mais forte, ataque bem mais fraco. Segura Contra-ataque e Toque de bola; boa para segurar resultado ou enfrentar um gigante.",
};
// multiplicador dos gols de quem usa o estilo da linha contra o estilo da coluna
const STYLE_VS = {
  posse: { pressao: 0.88, retranca: 0.9, direto: 1.08, contra: 1.0 },
  contra: { posse: 1.14, retranca: 0.86, pressao: 1.04 },
  pressao: { posse: 1.12, direto: 0.9, retranca: 0.96 },
  direto: { pressao: 1.12, posse: 0.92, retranca: 1.05 },
  retranca: { posse: 0.95, contra: 0.95 },
};
function styleVs(a, b) { return ((STYLE_VS[a] || {})[b]) || 1; }
// por onde o time ataca: pelo meio (meias de passe), pelas laterais (laterais/pontas com cruzamento ou velocidade) ou por todos os lados
const SIDES = { todos: "Por todos os lados", meio: "Pelo meio", lados: "Pelas laterais" };
function sideFx(st, s) {
  if (!s || !s.side || s.side === "todos") return { att: 0, mid: 0, def: 0 };
  const P = id => st.players[id], on = s.on.map(P).filter(Boolean), has = (p, t) => (p.tr || []).some(x => t.includes(x));
  if (s.side === "meio") { const n = on.filter(p => p.p === "M" && has(p, ["Passe", "Visão de jogo", "Drible"])).length; return { att: Math.min(1.2, n * 0.4) - 0.2, mid: 0.6, def: 0 }; }
  const n = on.filter(p => (p.p === "L" || p.p === "F" || p.p === "M") && has(p, ["Cruzamento", "Velocidade", "Drible"])).length, hd = on.filter(p => p.p === "F" && has(p, ["Cabeceio"])).length;
  return { att: Math.min(1.4, n * 0.3 + hd * 0.3) - 0.2, mid: -0.3, def: -0.2 };
}
function styleFx(st, s, sty) { // ajuste dos setores conforme o elenco em campo
  const tr = t => s.on.reduce((n, id) => n + ((st.players[id].tr || []).includes(t) ? 1 : 0), 0);
  switch (sty) {
    case "posse": return { mid: 1.5 + 0.5 * Math.min(4, tr("Passe") + tr("Armação")), att: 0, def: 0.5, pos: 0.06 };
    case "contra": return { mid: -1.5, att: 1 + 0.6 * Math.min(4, tr("Velocidade") + tr("Drible")), def: 1, pos: -0.06 };
    case "pressao": return { mid: 2, att: 0.5, def: -1, pos: 0.02, foul: 1.2 };
    case "direto": return { mid: -2, att: 1 + 0.5 * Math.min(4, tr("Cabeceio") + tr("Chute de longe")), def: 0, pos: -0.03 };
    case "retranca": return { mid: -1, att: -4, def: 4.5, pos: -0.07 };
    default: return { mid: 0, att: 0, def: 0, pos: 0 };
  }
}
// IA: time bem mais fraco se fecha ou contra-ataca; o mais forte propõe o jogo
function aiStyle(st, id, oid) {
  const a = st.clubs[id], b = st.clubs[oid], d = (a.rep || 5) - (b.rep || 5) + (divRank(b.div) - divRank(a.div)) * 3, h = [...String(id)].reduce((x, c) => x + c.charCodeAt(0), 0) % 4;
  if (d <= -4) return h < 2 ? "retranca" : "contra"; if (d <= -1.5) return ["contra", "eq", "contra", "direto"][h];
  if (d >= 3) return ["posse", "pressao", "posse", "eq"][h]; return ["eq", "posse", "direto", "pressao"][h];
}
const MARK_FX = { leve: { def: -1.5, card: 0.5, red: 0.4, inj: 0.7 }, mod: { def: 0, card: 1, red: 1, inj: 1 }, duro: { def: 2.2, card: 2.1, red: 2.6, inj: 1.8 } };
const MAX_SUBS = 5;
const STARS = new Set(["Giorgian de Arrascaeta","Lucas Paquetá","Pedro","Neymar","Philippe Coutinho","Memphis Depay","Hulk","Vitor Roque","Flaco López","Jhon Arias","Gerson","Kaio Jorge","Matheus Pereira","Thiago Silva","Lucas Moura","Jonathan Calleri","Gustavo Scarpa","Yuri Alberto","Alan Patrick","Éverton Ribeiro","Weverton","Cássio","Hugo Souza","Agustín Rossi","Carlos Miguel","Léo Jardim","Hakim Ziyech","Andreas Pereira","Samuel Lino","Jorge Carrascal","Danilo","Alex Sandro","Gustavo Gómez","Joaquín Piquerez","Fabrício Bruno","Renan Lodi","Jesse Lingard","Rodrigo Garro","Jefferson Savarino","Guilherme Arana","Bruno Henrique","Luciano Acosta","Yeferson Soteldo","Vitão","Léo Ortiz","Léo Pereira","Erick Pulgar","Nicolás de la Cruz","Felipe Anderson","Marlon Freitas","Ramón Sosa","Alexander Barboza","Luis Sinisterra","Gabriel Barbosa","Rony","Germán Cano","Kevin Serna","Rafael Tolói","Marcos Antônio","Arthur Cabral","Alex Telles","Sergio Rochet","Antonio Sanabria","Willian José","Erick Pulga","Luciano Juba","Dudu","Bernard","Fred","Tiago Volpi","Martin Braithwaite","Walter Kannemann","Bruno Fuchs","Khellven","Kanu","Cédric","Wendell","Robert Arboleda","Pablo Maia","Breno Bidon","Gabriel Paulista","Isidro Pitta"]);

["Kylian Mbappé","Erling Haaland","Vinícius Júnior","Jude Bellingham","Lamine Yamal","Harry Kane","Mohamed Salah","Jamal Musiala","Florian Wirtz","Pedri","Rodri","Bukayo Saka","Declan Rice","Martin Ødegaard","Raphinha","Robert Lewandowski","Ousmane Dembélé","Khvicha Kvaratskhelia","Achraf Hakimi","Vitinha","Lautaro Martínez","Victor Osimhen","Federico Valverde","Thibaut Courtois","Alisson","Virgil van Dijk","Viktor Gyökeres","Michael Olise","Cole Palmer","Alexander Isak","Bruno Fernandes","Lionel Messi","Julián Álvarez","Gianluigi Donnarumma","William Saliba","Gabriel Magalhães","Marquinhos","Joshua Kimmich","Frenkie de Jong","Alexis Mac Allister","Enzo Fernández","Moisés Caicedo","Nico Williams","Dani Olmo","Antoine Griezmann","Jan Oblak","Nicolò Barella","Alessandro Bastoni","Hakan Çalhanoğlu","Désiré Doué","João Neves","Nuno Mendes","Bradley Barcola","Rafael Leão","Christian Pulisic","Scott McTominay","Kevin De Bruyne","Mike Maignan","Arda Güler","Aurélien Tchouaméni","Eduardo Camavinga","Trent Alexander-Arnold","Dean Huijsen","Joško Gvardiol","Phil Foden","Rúben Dias","Bernardo Silva","Omar Marmoush","Rayan Cherki","Tijjani Reijnders","Hugo Ekitike","Dominik Szoboszlai","Ryan Gravenberch","Morgan Rogers","Estêvão","João Pedro","Matheus Cunha","Bryan Mbeumo","Benjamin Šeško","Cristiano Ronaldo","Karim Benzema","Riyad Mahrez","Rodrygo","Éder Militão","Antonio Rüdiger","Franco Mastantuono","Leandro Paredes","Edinson Cavani","Miguel Borja","Juanfer Quintero"].forEach(n => STARS.add(n));
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function rnd(a, b) { return a + Math.random() * (b - a); }
function rint(a, b) { return Math.floor(rnd(a, b + 1)); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function ageAdj(age, pos) {
  const peak = pos === "G" ? 31 : 28;
  if (age <= 17) return -10;
  if (age < peak - 4) return -(peak - 4 - age) * 1.6;
  if (age <= peak + 2) return 1;
  return -(age - peak - 2) * (pos === "G" ? 0.9 : 1.6);
}
function calcForce(p, div, rep) {
  if (p.v) return clamp(Math.round(DIV_BASE[div] + rep * 0.5 - 6), 30, 90);
  const noise = (hash(p.n + p.a) % 13) - 6, star = STARS.has(p.n) ? 9 : 0;
  return clamp(Math.round(DIV_BASE[div] + rep * 0.9 + ageAdj(p.a, p.p) + noise + star), 30, 95);
}
function playerValue(p, div) {
  const base = Math.pow(Math.max(p.f - 35, 1), 2.4) * 2.2;
  const ageF = p.a <= 23 ? 1.5 : p.a <= 28 ? 1.15 : p.a <= 31 ? 0.8 : p.a <= 34 ? 0.45 : 0.2;
  return Math.max(20, Math.round(base * ageF * (div ? Math.pow(econ(div), 0.8) : 1) / 10) * 10);
}
function playerSalary(p, div) { return Math.max(5, Math.round(Math.pow(Math.max(p.f - 35, 1), 2.1) * 0.35 * (div ? econ(div) : 1))); }

function parseSquad(str) {
  if (!str) return [];
  return str.split(";").map(s => s.trim()).filter(Boolean).map(s => { const [n, p, a, num] = s.split("|").map(x => x.trim()); return { n, p: (p || "M").toUpperCase(), a: parseInt(a) || 25, num: parseInt(num) || 0 }; });
}
function parseImport(text) {
  const map = { G: "G", GOL: "G", GOLEIRO: "G", GK: "G", D: "Z", DEF: "Z", Z: "Z", ZAG: "Z", ZAGUEIRO: "Z", L: "L", LAT: "L", LATERAL: "L", LD: "L", LE: "L", M: "M", MEI: "M", VOL: "M", MEIA: "M", VOLANTE: "M", F: "F", A: "F", ATA: "F", ATACANTE: "F", FW: "F", MC: "M" };
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const parts = line.split(/[;|\t,]/).map(x => x.trim()).filter(Boolean);
    if (parts.length < 2) continue; const pos = map[(parts[1] || "").toUpperCase()]; if (!pos) continue;
    out.push({ n: parts[0], p: pos, a: parseInt(parts[2]) || 25, num: parseInt(parts[3]) || 0 });
  }
  return out;
}

const MIN_POS = { G: 3, L: 4, Z: 4, M: 7, F: 5 };
const MAX_SQUAD = 30;

function newState(DATA) {
  const st = { v: 15, bench: null, season: DATA.DATA_SEASON, round: 0, clubs: {}, players: {}, divisions: Object.fromEntries(Object.keys(LG).map(k => [k, []])), free: [], nextPid: 1, news: [], history: [], userClub: null, coach: "Técnico", lineup: null, formation: "4-4-2", posture: "eq", tickets: 1, board: { conf: 60 }, offer: null, pendingJobs: null, career: [] };
  const seen = new Set();
  const addClub = (row, div) => {
    const [id, name, short, uf, c1, c2, rep, squad0] = row;
    const fill = (DATA.BR_FILL || {})[id], squad = squad0 && (!fill || parseSquad(squad0).length >= 16) ? squad0 : (fill || squad0 || "");
    const club = { id, name, short, uf, c1, c2, rep, div, cc: LG[div].c, pids: [] };
    st.clubs[id] = club; st.divisions[div].push(id);
    let list = parseSquad(squad).filter(p => { const key = p.n + "|" + p.a; if (p.n.includes(" ") && seen.has(key)) return false; seen.add(key); return true; });
    while (list.length > MAX_SQUAD) {
      const victim = [...list].sort((x, y) => x.a - y.a).find(x => list.filter(y => y.p === x.p).length > MIN_POS[x.p] + 1);
      if (!victim) break; list.splice(list.indexOf(victim), 1);
    }
    list.forEach(p => addPlayer(st, club, p));
    balanceDefense(st, club); fillVacancies(st, club);
    if (list.some(p => p.num)) assignNumbers(st, club, null, true); else assignNumbers(st, club, (DATA.NUMBERS || {})[id]);
    club.money = initialMoney(div, rep);
  };
  DATA.CLUBS_A.forEach(r => addClub(r, "A")); DATA.CLUBS_B.forEach(r => addClub(r, "B")); DATA.CLUBS_C.forEach(r => addClub(r, "C"));
  const palette = [["#0047ab","#ffffff"],["#d50000","#ffffff"],["#00843d","#ffffff"],["#111111","#ffffff"],["#ffd500","#111111"],["#7a0c2e","#ffffff"],["#4fa3e0","#ffffff"],["#ff7a00","#111111"]];
  DATA.CLUBS_D_RAW.split(";").forEach(chunk => {
    const [uf, names] = chunk.split(":");
    names.split(",").forEach(n => {
      const nm = n.trim(), id = "d_" + nm.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""), col = palette[hash(nm) % palette.length];
      addClub([id, nm, nm.normalize("NFD").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase(), uf, col[0], col[1], 0, ""], "D");
    });
  });
  st._addClub = addClub; addWorld(st, DATA); delete st._addClub;
  setupClubMgmt(st);
  Object.values(st.clubs).forEach(c => fillVacancies(st, c));
  Object.values(st.players).forEach(p => { if (p.club && !p.v) p.orig = p.club; });
  setupSeason(st, { first: true });
  ntSeason(st);
  return st;
}
// clubes estrangeiros (linha: [id, nome, sigla, cor1, cor2, reputação, elenco])
function addWorld(st, DATA) {
  const W = DATA.WORLD_CLUBS || {};
  for (const k of WORLD_KEYS) { st.divisions[k] = st.divisions[k] || []; (W[k] || []).forEach(r => { if (!st.clubs[r[0]]) st._addClub([r[0], r[1], r[2], COUNTRY[LG[k].c], r[3], r[4], r[5], r[6]], k); }); }
}
function initialMoney(div, rep) { return Math.round(({ A: 40000, B: 9000, C: 2500, D: 600 })[eqDiv(div)] * econ(div) * (1 + rep * 0.12)); }

function addPlayer(st, club, p) {
  let pos = p.p === "A" ? "F" : p.p;
  if (pos === "D") pos = LATERAIS.has(p.n) ? "L" : "Z";
  const pl = { id: st.nextPid++, n: p.n, p: pos, a: p.a, v: !!p.v, club: club.id, g: 0, gc: 0, gt: 0, j: 0, inj: 0, sus: 0, yc: 0 };
  pl.ct = st.season + (pl.v ? 5 : 1 + hash(p.n) % 3);
  pl.f = calcForce(pl, club.div, club.rep); pl.val = playerValue(pl, club.div); pl.sal = playerSalary(pl, club.div);
  pl.tr = pl.v ? [] : assignTraits(pl);
  pl.num = p.num && !club.pids.some(id => st.players[id] && st.players[id].num === p.num) ? p.num : freeNumber(st, club, pl.p);
  st.players[pl.id] = pl; club.pids.push(pl.id);
  return pl;
}
function assignTraits(p) {
  const list = TRAITS[p.p]; let h = hash("tr" + p.n + p.a); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995) >>> 0; h = (h ^ (h >>> 15)) >>> 0;
  const n = p.f >= 75 || h % 3 === 0 ? 2 : 1;
  const out = [list[h % list.length]]; if (n > 1) { const t2 = list[(h >>> 8) % list.length]; if (t2 !== out[0]) out.push(t2); }
  return out;
}
// ----- Números das camisas -----
const PREF_NUM = { G: [1, 12, 23, 22, 31, 40, 41], L: [2, 6, 13, 16, 26, 36, 66], Z: [3, 4, 14, 15, 33, 34, 44, 43], M: [5, 8, 10, 20, 18, 21, 25, 30, 35, 88], F: [7, 9, 11, 17, 19, 27, 29, 99, 77] };
const normName = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
function freeNumber(st, club, pos, exceptId) {
  const used = new Set(club.pids.filter(id => id !== exceptId).map(id => st.players[id] && st.players[id].num).filter(Boolean));
  for (const n of PREF_NUM[pos]) if (!used.has(n)) return n;
  for (let n = 1; n <= 99; n++) if (!used.has(n)) return n;
  return 0;
}
function assignNumbers(st, club, table, keep) {
  const entries = Object.entries(table || {}).map(([n, v]) => [normName(n), v]);
  const used = new Set();
  const pls = club.pids.map(id => st.players[id]);
  if (keep) { pls.forEach(p => { if (p.num && !used.has(p.num)) used.add(p.num); else p.num = 0; }); pls.forEach(p => { if (!p.num) p.num = freeNumber(st, club, p.p, p.id); }); return; }
  pls.forEach(p => { p.num = 0; });
  pls.forEach(p => {
    if (p.v) return; const nn = normName(p.n);
    let hit = entries.find(([n]) => n === nn);
    if (!hit && (nn.includes(" ") || nn.length >= 6)) { const c = entries.filter(([n]) => n.startsWith(nn + " ") || n.endsWith(" " + nn)); if (c.length === 1) hit = c[0]; }
    if (hit && !used.has(hit[1])) { p.num = hit[1]; used.add(hit[1]); }
  });
  pls.forEach(p => { if (!p.num) p.num = freeNumber(st, club, p.p, p.id); });
}
// Se o clube não tem laterais conhecidos, transforma alguns zagueiros em laterais (estimativa)
function balanceDefense(st, club) {
  const real = club.pids.map(id => st.players[id]).filter(p => !p.v);
  const L = real.filter(p => p.p === "L"), Z = real.filter(p => p.p === "Z");
  const need = Math.min(2 - L.length, Z.length - 3);
  if (need > 0) [...Z].sort((a, b) => hash(a.n) - hash(b.n)).slice(0, need).forEach(p => { p.p = "L"; p.tr = assignTraits(p); });
}
// clube com elenco real: nunca cria "A definir". Falta numa posição é coberta pela base do próprio clube
// (promove o melhor garoto) ou por um jogador real sem clube. Vagas "A definir" só existem em clubes ainda sem elenco.
const MIN_REAL = { G: 2, L: 2, Z: 3, M: 4, F: 3 };
function fillVacancies(st, club) {
  const real = club.pids.map(id => st.players[id]).filter(p => p && !p.v && !p.base);
  if (real.length >= 11) {
    for (const pos of POS_ORDER) {
      let have = real.filter(p => p.p === pos).length;
      while (have < MIN_REAL[pos]) {
        const kid = club.pids.map(id => st.players[id]).filter(p => p && p.base && p.p === pos).sort((a, b) => b.f - a.f)[0];
        if (kid) { kid.base = false; have++; continue; }
        const lvl = real.length ? real.reduce((s, p) => s + p.f, 0) / real.length : 55;
        const fa = (st.free || []).map(id => st.players[id]).filter(p => p && !p.v && !p.retired && p.p === pos && p.a <= 34).sort((a, b) => Math.abs(a.f - lvl + 4) - Math.abs(b.f - lvl + 4))[0];
        if (fa) { st.free = st.free.filter(x => x !== fa.id); fa.club = club.id; club.pids.push(fa.id); fa.sal = playerSalary(fa, club.div); fa.ct = st.season + 1; if (club.pids.some(x => x !== fa.id && st.players[x].num === fa.num)) fa.num = freeNumber(st, club, fa.p); have++; if (st.userClub === club.id && st.news) st.news.unshift(`📝 ${fa.n} (${POS_LONG[pos]}, sem clube) foi contratado para completar o elenco.`); continue; }
        // sem base e sem livre: compra um reserva de um clube que tem sobra nessa posição (de divisão igual ou mais fraca)
        const di = divRank(club.div), src = Object.values(st.clubs).filter(o => o.id !== club.id && !isHuman(st, o.id) && divRank(o.div) >= di )
          .map(o => ({ o, l: o.pids.map(id => st.players[id]).filter(p => p && !p.v && !p.base && p.p === pos && !p.loan) })).filter(x => x.l.length > MIN_REAL[pos] + 1).sort((x, y) => (y.o.cc === club.cc) - (x.o.cc === club.cc)).slice(0, 12);
        const pk = src.length ? src[Math.floor(Math.random() * src.length)] : null;
        if (pk) { const p = pk.l.sort((a, b) => a.f - b.f)[0], fee = Math.round(p.val * 0.6); pk.o.pids = pk.o.pids.filter(x => x !== p.id); pk.o.money += fee; club.money -= fee; p.club = club.id; club.pids.push(p.id); p.sal = playerSalary(p, club.div); if (club.pids.some(x => x !== p.id && st.players[x].num === p.num)) p.num = freeNumber(st, club, p.p); have++; if (st.userClub === club.id && st.news) st.news.unshift(`📝 ${p.n} (${POS_LONG[pos]}) veio do ${pk.o.name} por R$ ${fmtMoney(fee)} para completar o elenco.`); continue; }
        break;
      }
    }
    // tira vagas "A definir" que tenham sobrado num clube com elenco real
    club.pids.filter(id => st.players[id] && st.players[id].v).forEach(id => { club.pids = club.pids.filter(x => x !== id); delete st.players[id]; });
    return;
  }
  const count = { G: 0, L: 0, Z: 0, M: 0, F: 0 };
  club.pids.forEach(id => { if (!st.players[id].base) count[st.players[id].p]++; });
  for (const pos of POS_ORDER) {
    let k = 1;
    while (count[pos] < MIN_POS[pos]) {
      const n = `A definir (${POS_NAME[pos]} ${k++})`;
      if (club.pids.some(id => st.players[id].n === n)) continue;
      addPlayer(st, club, { n, p: pos, a: 25, v: true }); count[pos]++;
    }
  }
}
function removeOneVacancy(st, club, pos) {
  const vac = club.pids.map(id => st.players[id]).find(x => x.v && x.p === pos);
  if (vac) { club.pids = club.pids.filter(id => id !== vac.id); delete st.players[vac.id]; }
}
function replaceSquad(st, clubId, list) {
  const club = st.clubs[clubId];
  club.pids.forEach(id => delete st.players[id]); club.pids = [];
  list.slice(0, 40).forEach(p => addPlayer(st, club, p));
  balanceDefense(st, club); fillVacancies(st, club);
  if (st.userClub === clubId) { st.lineup = null; st.bench = null; }
}
// move jogador entre clubes (ou para/da lista de livres: clubId null)
function movePlayer(st, pid, toId) {
  const p = st.players[pid];
  if (p.club) { const from = st.clubs[p.club]; from.pids = from.pids.filter(x => x !== pid); fillVacancies(st, from); if (from.id === st.userClub) { if (st.lineup) st.lineup = st.lineup.filter(x => x !== pid); if (st.bench) st.bench = st.bench.filter(x => x !== pid); } }
  else st.free = st.free.filter(x => x !== pid);
  if (!toId && p.club) p.lastClub = p.club; p.club = toId || null; p.sus = 0; p.yc = 0;
  if (toId) { const to = st.clubs[toId]; removeOneVacancy(st, to, p.p); if (to.pids.some(id => st.players[id].num === p.num)) p.num = freeNumber(st, to, p.p); to.pids.push(pid); } else st.free.push(pid);
}

// ----- Calendário e competições (formatos reais de 2027) -----
const COMP_NAME = { A: "Série A", B: "Série B", C: "Série C", C2: "Série C · 2ª fase", D: "Série D", CDB: "Copa do Brasil", SUP: "Supercopa Rei", BPO: "Série B · playoffs de acesso", CF: "Série C · final", DKO: "Série D · mata-mata", DPO: "Série D · playoffs de acesso" };
const CUP_KEYS = new Set(["CDB", "SUP"]);
const KO_PRIZE = { CDB: [150, 300, 600, 1200, 3000, 6000, 12000, 25000, 60000], SUP: [8000], BPO: [0], CF: [2000], DKO: [100, 150, 200, 300, 400, 600], DPO: [200] };
function roundRobin(ids) {
  const t = [...ids]; if (t.length % 2) t.push(null);
  const n = t.length, rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const games = [];
    for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; if (a && b) games.push(r % 2 === 0 ? [a, b] : [b, a]); }
    rounds.push(games); t.splice(1, 0, t.pop());
  }
  return rounds;
}
function doubleRR(ids) { const first = roundRobin(ids); return first.concat(first.map(r => r.map(([a, b]) => [b, a]))); }
function mergeRounds(list) { const n = Math.max(0, ...list.map(x => x.length)); return Array.from({ length: n }, (_, r) => list.flatMap(x => x[r] || [])); }
function splitEven(ids, n) { const g = Array.from({ length: n }, () => []); ids.forEach((id, i) => g[Math.floor(i * n / ids.length)].push(id)); return g; }
function setLeague(st, key, rounds, offset) { st.fixtures[key] = rounds; st.results[key] = rounds.map(() => []); st.lgOffset[key] = offset; }
function lastIndex(st, key) { return st.lgOffset[key] + st.fixtures[key].length - 1; }
function seedPower(st, id) { return (3 - divRank(st.clubs[id].div)) * 100 + st.clubs[id].rep * 3; }

// ----- Economia: a cota de TV (paga a cada rodada) cobre a folha de um clube médio da divisão;
// a bilheteria é o lucro. Só quebra quem gasta muito acima do que arrecada (má gestão).
function divWageMed(st, d) { const ids = st.divisions[d] || [], real = ids.filter(id => st.clubs[id].pids.filter(p => !st.players[p].v).length >= 16), w = (real.length >= 4 ? real : ids).map(id => weeklyWages(st, st.clubs[id])).sort((a, b) => a - b); return w.length ? w[w.length >> 1] : 0; }
function setupTV(st) { st.tv = {}; for (const d in st.divisions) if (st.divisions[d].length) st.tv[d] = Math.round(divWageMed(st, d) * TV_FACTOR); }
const TV_FACTOR = 1.1;
// gestão dos clubes da IA: quem entra no vermelho vende (ou dispensa) o salário mais alto do elenco
function aiSellTop(st, c) {
  const p = c.pids.map(id => st.players[id]).filter(x => !x.v && !x.base && !x.loan).sort((a, b) => b.sal - a.sal)[0]; if (!p) return false;
  const fee = Math.round(p.val * 0.9), cc = c.cc;
  const buyers = Object.values(st.clubs).filter(b => b.id !== c.id && !isHuman(st, b.id) && b.money > fee * 1.5 + p.sal * 10 && divRank(b.div) <= divRank(c.div) + 1);
  const same = buyers.filter(x => x.cc === cc), b = same.length ? pick(same) : buyers.length ? pick(buyers) : null;
  if (b) { b.money -= fee; c.money += fee; movePlayer(st, p.id, b.id); p.sal = playerSalary(p, b.div); }
  else movePlayer(st, p.id, null);
  return true;
}
function aiFinance(st, r) {
  if (r % 4 !== 1) return;
  for (const c of Object.values(st.clubs)) { if (isHuman(st, c.id)) continue; const w = weeklyWages(st, c), tv = (st.tv && st.tv[c.div]) || 0;
    if (c.money < 0 || (w > tv * 1.6 && c.money < w * 8)) aiSellTop(st, c); }
}
// começo de temporada: clube da IA com folha bem acima da receita da divisão (ex.: rebaixado) enxuga o elenco
function aiTrim(st) {
  for (const c of Object.values(st.clubs)) {
    if (isHuman(st, c.id)) continue; const lim = (st.tv[c.div] || 0) * 1.5; if (!lim) continue;
    for (let i = 0; i < 12 && weeklyWages(st, c) > lim && c.money < weeklyWages(st, c) * 20; i++) if (!aiSellTop(st, c)) break;
  }
}
function setupSeason(st, opts = {}) {
  setupTV(st); if (!opts.first) aiTrim(st);
  st.round = 0; st.skip = []; st.fixtures = {}; st.results = {}; st.lgOffset = {}; st.ko = {}; st.groups = {}; st.played = {}; st.lastRound = null; st.roundNews = [];
  if (!opts.first) { st.auctions = {}; openAuctions(st); }
  if (!opts.first) ntSeason(st);
  setLeague(st, "A", doubleRR(shuffle([...st.divisions.A])), 0);
  setLeague(st, "B", doubleRR(shuffle([...st.divisions.B])), 0);
  const C = shuffle([...st.divisions.C]);
  if (C.length >= 28) { st.groups.C = splitEven(C, 2); setLeague(st, "C", mergeRounds(st.groups.C.map(g => doubleRR(g))), 0); }
  else { st.groups.C = [C]; setLeague(st, "C", roundRobin(C), 0); }
  const D = [...st.divisions.D].sort((x, y) => st.clubs[x].uf.localeCompare(st.clubs[y].uf) || st.clubs[x].name.localeCompare(st.clubs[y].name));
  st.groups.D = splitEven(D, Math.max(1, Math.round(D.length / 6))); st.dGroups = st.groups.D;
  setLeague(st, "D", mergeRounds(st.groups.D.map(g => doubleRR(shuffle([...g])))), 0);
  Object.values(st.players).forEach(p => { p.g = 0; p.gc = 0; p.j = 0; p.yc = 0; });
  setupCopa(st, opts.first); setupSupercopa(st, opts.first); st.lgSlots = {}; regSetup(st);
  setupWorld(st, 0, WT);
  contSetup(st, !!opts.first);
  st.totalRounds = Math.max(...Object.keys(st.fixtures).map(k => lastIndex(st, k))) + 3;
}
function newKO(key, phases) {
  return { key, name: COMP_NAME[key], cur: 0, carry: [], champion: null, done: false,
    phases: phases.map(p => ({ name: p.name, legs: p.legs || 1, rounds: p.rounds, entrants: p.entrants || [], pairs: p.pairs || null, tb: p.tb || "pen", neutral: !!p.neutral, ties: null })) };
}
function mkTie(h, a) { return { h, a, legs: [], winner: null, pen: null }; }
function buildTies(st, ko) {
  const ph = ko.phases[ko.cur];
  if (ph.pairs) { ph.ties = ph.pairs.map(([h, a]) => mkTie(h, a)); return; }
  // fases sem clubes novos seguem a chave (vencedor do duelo 1 x vencedor do duelo 2...); as demais são sorteadas
  const pool = ph.entrants.length ? shuffle([...ko.carry, ...ph.entrants]) : [...ko.carry]; ko.carry = [];
  ph.ties = [];
  for (let i = 0; i + 1 < pool.length; i += 2) {
    let [x, y] = [pool[i], pool[i + 1]];
    if (ph.legs === 2) { if (seedPower(st, x) > seedPower(st, y)) [x, y] = [y, x]; } // o mais forte decide em casa
    else if (!ph.neutral) { const dx = divRank(st.clubs[x].div), dy = divRank(st.clubs[y].div); if (dy > dx || (dy === dx && Math.random() < 0.5)) [x, y] = [y, x]; } // o de divisão inferior joga em casa
    ph.ties.push(mkTie(x, y));
  }
  if (pool.length % 2) ko.carry.push(pool[pool.length - 1]); // número ímpar: passa direto
}
function setupCopa(st, first) {
  const A = [...st.divisions.A], info = st.lastInfo || {};
  let p3 = first ? ["spt", "pay", "anp", "ava", "mar", "ube", "cri", "acg"] : [info.cChamp, info.dChamp, ...(info.bRank || [])];
  p3 = [...new Set(p3.filter(id => id && st.clubs[id] && !A.includes(id)))];
  const byRep = arr => [...arr].sort((x, y) => st.clubs[y].rep - st.clubs[x].rep || st.clubs[x].name.localeCompare(st.clubs[y].name));
  for (const id of byRep(st.divisions.B)) { if (p3.length >= 8) break; if (!p3.includes(id)) p3.push(id); }
  p3 = p3.slice(0, 8);
  const used = new Set([...A, ...p3]);
  const rest = [...byRep(st.divisions.B), ...byRep(st.divisions.C), ...byRep(st.divisions.D)].filter(id => !used.has(id));
  const p2 = rest.slice(0, 60), p1 = rest.slice(60, 100);
  st.ko.CDB = newKO("CDB", [
    { name: "1ª fase", rounds: [0], entrants: p1 }, { name: "2ª fase", rounds: [1], entrants: p2 }, { name: "3ª fase", rounds: [3], entrants: p3 },
    { name: "4ª fase", rounds: [5] }, { name: "5ª fase", legs: 2, rounds: [8, 10], entrants: A }, { name: "Oitavas de final", legs: 2, rounds: [14, 16] },
    { name: "Quartas de final", legs: 2, rounds: [20, 22] }, { name: "Semifinal", legs: 2, rounds: [27, 29] }, { name: "Final", rounds: [34], neutral: true }]);
}
function setupSupercopa(st, first) {
  const info = st.lastInfo || {};
  let a = first ? "fla" : info.aChamp, b = first ? "pal" : info.copaChamp;
  if (!b || b === a) b = info.aRunner;
  if (a && b && st.clubs[a] && st.clubs[b]) st.ko.SUP = newKO("SUP", [{ name: "Final", rounds: [0], neutral: true, pairs: [[b, a]] }]);
}
// ----- Estaduais, regionais, copas nacionais de fora e Mundial de Clubes -----
const UF_ADJ = { AC: "Acreano", AL: "Alagoano", AM: "Amazonense", AP: "Amapaense", BA: "Baiano", CE: "Cearense", DF: "Brasiliense", ES: "Capixaba", GO: "Goiano", MA: "Maranhense", MG: "Mineiro", MS: "Sul-Mato-Grossense", MT: "Mato-Grossense", PA: "Paraense", PB: "Paraibano", PE: "Pernambucano", PI: "Piauiense", PR: "Paranaense", RJ: "Carioca", RN: "Potiguar", RO: "Rondoniense", RR: "Roraimense", RS: "Gaúcho", SC: "Catarinense", SE: "Sergipano", SP: "Paulista", TO: "Tocantinense" };
const NC_NAME = { ENG: "FA Cup", ESP: "Copa del Rey", GER: "DFB-Pokal", ITA: "Coppa Italia", FRA: "Coupe de France", POR: "Taça de Portugal", ARG: "Copa Argentina", NED: "KNVB Beker", BEL: "Copa da Bélgica", TUR: "Copa da Turquia", SCO: "Scottish Cup", GRE: "Copa da Grécia", SUI: "Copa da Suíça", AUT: "ÖFB-Cup", DEN: "Copa da Dinamarca", USA: "U.S. Open Cup", KSA: "King's Cup", JPN: "Copa do Imperador", CHI: "Copa Chile", COL: "Copa Colombia", URU: "Copa AUF Uruguay", PAR: "Copa Paraguay", ECU: "Copa Ecuador" };
const EST_SLOTS = [2, 4, 6, 9, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 23, 24];
const REG_SLOTS = [25, 26, 28, 30, 31, 32, 33];
const NC_SLOTS = [4, 10, 16, 22, 28, 32, 35];
const CWC_SLOTS = [12, 13, 15, 17, 19, 21, 23];
const NE_UF = ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"], VERDE_UF = ["AC", "AM", "AP", "PA", "RO", "RR", "TO", "DF", "GO", "MS", "MT", "ES"];
const CONF_OF = cc => ["BRA", "ARG", "URU", "PAR", "CHI", "COL", "ECU", "PER", "BOL", "VEN"].includes(cc) ? "CONMEBOL" : ["MEX", "USA"].includes(cc) ? "CONCACAF" : ["KSA", "JPN"].includes(cc) ? "AFC" : "UEFA";
function isRegKey(k) { return /^(E_|RG_|NC_|CWC)/.test(String(k)); }
function regNames(st) { (st.regs || []).forEach(d => { COMP_NAME[d.key] = d.name; if (d.lg) COMP_NAME[d.lg] = d.name; COMP_NAME[d.ko] = d.name + (d.lg ? " · mata-mata" : ""); DIV_NAME[d.lg || d.key] = d.name; }); }
function regByLg(key) { return (typeof st !== "undefined" && st && st.regs || []).find(d => d.lg === key) || null; }
function lgRoundNo(st, key, i) { const s = st.lgSlots && st.lgSlots[key]; return s ? s.indexOf(st.lgOffset[key] + i) + 1 : i + 1; }
function koName(n) { return n === 2 ? "Final" : n === 4 ? "Semifinal" : n === 8 ? "Quartas de final" : n === 16 ? "Oitavas de final" : `Fase de ${n}`; }
function strongFirst(st, ids) { return [...ids].sort((x, y) => divRank(st.clubs[x].div) - divRank(st.clubs[y].div) || st.clubs[y].rep - st.clubs[x].rep || st.clubs[x].name.localeCompare(st.clubs[y].name)); }
function setSparse(st, key, rounds, slots) {
  const off = slots[0], last = slots[rounds.length - 1], arr = Array.from({ length: last - off + 1 }, () => []);
  rounds.forEach((g, i) => { arr[slots[i] - off] = g; }); setLeague(st, key, arr, off); (st.lgSlots = st.lgSlots || {})[key] = slots.slice(0, rounds.length);
}
// mata-mata a partir de uma lista (mais fortes primeiro). Sobra para potência de 2 vira fase preliminar.
function koPhases(st, ids, slots, o = {}) {
  let P = 1; while (P * 2 <= ids.length) P *= 2;
  const phases = []; let si = 0, n = P;
  if (ids.length > P) { const k = ids.length - P, weak = ids.slice(ids.length - 2 * k); phases.push({ name: "Fase preliminar", rounds: [slots[si++]], entrants: weak }); phases.push({ name: koName(n), rounds: [slots[si++]], entrants: ids.slice(0, ids.length - 2 * k) }); n /= 2; }
  else { phases.push({ name: koName(n), rounds: [slots[si++]], entrants: o.pairs ? [] : ids, pairs: o.pairs || null }); n /= 2; }
  while (n >= 2) { const fin = n === 2, legs = fin ? (o.finalLegs || 1) : (o.legs || 1); phases.push({ name: koName(n), legs, rounds: legs === 2 ? [slots[si], slots[si + 1]] : [slots[si]], neutral: fin && o.neutralFinal || o.neutral }); si += legs; n /= 2; }
  return phases;
}
function regAdd(st, d) { st.regs.push(d); COMP_NAME[d.key] = d.name; if (d.lg) COMP_NAME[d.lg] = d.name; COMP_NAME[d.ko] = d.name + (d.lg ? " · mata-mata" : ""); DIV_NAME[d.lg || d.key] = d.name; }
function groupStage(st, d, groups, slots, double) {
  st.groups[d.lg] = groups;
  setSparse(st, d.lg, mergeRounds(groups.map(g => (double ? doubleRR : roundRobin)(shuffle([...g])))), slots);
}
function regSetup(st) {
  st.regs = [];
  const BR = Object.values(st.clubs).filter(c => c.cc === "BRA" && DIVS.includes(c.div));
  // Estaduais
  for (const uf of Object.keys(UF_ADJ)) {
    const ids = strongFirst(st, BR.filter(c => c.uf === uf).map(c => c.id)).slice(0, 12); if (ids.length < 2) continue;
    const key = "E_" + uf, d = { key, type: "E", uf, name: "Campeonato " + UF_ADJ[uf], ko: key + "_KO", lg: null, q: 0, prize: ["SP", "RJ", "MG", "RS"].includes(uf) ? 4000 : ["PR", "SC", "BA", "PE", "CE", "GO"].includes(uf) ? 1500 : 500 };
    if (ids.length === 2) { regAdd(st, d); st.ko[d.ko] = newKO(d.ko, [{ name: "Final", legs: 2, rounds: [EST_SLOTS[0], EST_SLOTS[1]], pairs: [[ids[1], ids[0]]] }]); d.info = "Só dois clubes do estado estão no jogo: final em ida e volta."; continue; }
    d.lg = key; d.q = ids.length >= 4 ? 4 : 2; regAdd(st, d);
    groupStage(st, d, [ids], EST_SLOTS, ids.length <= 5);
    d.info = ids.length <= 5 ? `Turno e returno. Os ${d.q} primeiros vão ${d.q === 4 ? "às semifinais (jogo único na casa do mais bem colocado) e à final em ida e volta" : "à final em ida e volta"}.` : "Turno único. Os 4 primeiros vão às semifinais (jogo único na casa do mais bem colocado); final em ida e volta.";
  }
  // Copa do Nordeste: 4 grupos de 4 + mata-mata
  const ne = strongFirst(st, BR.filter(c => NE_UF.includes(c.uf)).map(c => c.id)).slice(0, 16);
  if (ne.length === 16) { const d = { key: "RG_NE", type: "R", name: "Copa do Nordeste", lg: "RG_NE", ko: "RG_NE_KO", q: 2, prize: 6000, info: "4 grupos de 4 em turno único. Os 2 primeiros de cada grupo vão às quartas (1º de um grupo contra o 2º de outro, na casa do 1º). Semifinal em jogo único e final em ida e volta." }; regAdd(st, d);
    const pots = [0, 1, 2, 3].map(i => shuffle(ne.slice(i * 4, i * 4 + 4))); groupStage(st, d, [0, 1, 2, 3].map(g => pots.map(p => p[g])), REG_SLOTS, false); }
  // Copa Verde: mata-mata
  const vd = strongFirst(st, BR.filter(c => VERDE_UF.includes(c.uf)).map(c => c.id)).slice(0, 16);
  if (vd.length >= 8) { const d = { key: "RG_VD", type: "R", name: "Copa Verde", lg: null, ko: "RG_VD", q: 0, prize: 2500, info: "Clubes do Norte, Centro-Oeste e Espírito Santo em mata-mata de jogo único; final em ida e volta. O campeão ganha prestígio e prêmio." }; regAdd(st, d);
    st.ko[d.ko] = newKO(d.ko, koPhases(st, vd, [25, 26, 28, 30, 31, 32], { finalLegs: 2 })); }
  // Copas nacionais de fora
  for (const cc of Object.keys(NC_NAME)) {
    const ids = strongFirst(st, Object.values(st.clubs).filter(c => c.cc === cc && LG[c.div]).map(c => c.id)); if (ids.length < 8) continue;
    const top = leaguesOf(cc)[0], d = { key: "NC_" + cc, type: "NC", cc, name: NC_NAME[cc], lg: null, ko: "NC_" + cc, prize: Math.round(2500 * ((LG[top] && LG[top].econ) || 1)), info: "Copa nacional com todos os clubes do país no jogo, em mata-mata de jogo único (o clube de divisão inferior joga em casa). Final em campo neutro." };
    regAdd(st, d); const ph = koPhases(st, ids, NC_SLOTS.slice(Math.max(0, NC_SLOTS.length - Math.ceil(Math.log2(ids.length)) - 1)), { neutralFinal: true });
    st.ko[d.ko] = newKO(d.ko, ph);
  }
  // Mundial de Clubes da FIFA (2029, 2033...)
  if ((st.season - 2025) % 4 === 0) {
    const all = Object.values(st.clubs).filter(c => LG[c.div] && LG[c.div].t === 1).sort((a, b) => b.rep - a.rep || divRank(a.div) - divRank(b.div));
    const champs = Object.values((st.lastInfo && st.lastInfo.cont) || {}).filter(id => st.clubs[id]);
    const quota = { UEFA: 12, CONMEBOL: 8, CONCACAF: 6, AFC: 6 }, per = {}, got = [];
    const take = c => { const f = CONF_OF(c.cc), cnt = got.filter(id => st.clubs[id].cc === c.cc).length; if (got.includes(c.id) || (per[f] || 0) >= quota[f] || cnt >= 3) return; got.push(c.id); per[f] = (per[f] || 0) + 1; };
    champs.forEach(id => take(st.clubs[id])); all.forEach(take);
    if (got.length === 32) {
      const d = { key: "CWC", type: "CWC", name: "Mundial de Clubes da FIFA", lg: "CWC_G", ko: "CWC", q: 2, prize: 40000, info: "32 clubes em 8 grupos de 4 (turno único). Os 2 primeiros de cada grupo vão às oitavas. Mata-mata em jogo único e campo neutro, com prorrogação." }; regAdd(st, d);
      const s = strongFirst(st, got).sort((a, b) => st.clubs[b].rep - st.clubs[a].rep), pots = [0, 1, 2, 3].map(i => shuffle(s.slice(i * 8, i * 8 + 8)));
      groupStage(st, d, Array.from({ length: 8 }, (_, g) => pots.map(p => p[g])), CWC_SLOTS, false);
      got.forEach(id => { st.clubs[id].money += 3000; });
    }
  }
  regNames(st);
}
// fim da fase de grupos: monta o mata-mata
function regHooks(st, r) {
  for (const d of st.regs || []) {
    if (d.lg && !st.ko[d.ko] && st.fixtures[d.lg] && r === lastIndex(st, d.lg)) {
      const G = st.groups[d.lg], tabs = G.map(g => table(st, d.lg, g).map(x => x.id)), next = [];
      let s = d.type === "E" ? EST_SLOTS : d.type === "CWC" ? CWC_SLOTS : REG_SLOTS; s = s.filter(x => x > r);
      if (d.type === "E") { const t = tabs[0];
        if (d.q === 4) st.ko[d.ko] = newKO(d.ko, [{ name: "Semifinal", rounds: [s[0]], pairs: [[t[0], t[3]], [t[1], t[2]]] }, { name: "Final", legs: 2, rounds: [s[1], s[2]] }]);
        else st.ko[d.ko] = newKO(d.ko, [{ name: "Final", legs: 2, rounds: [s[0], s[1]], pairs: [[t[1], t[0]]] }]); }
      else { const pairs = []; for (let i = 0; i < G.length; i += 2) { pairs.push([tabs[i][0], tabs[i + 1][1]], [tabs[i + 1][0], tabs[i][1]]); }
        const ph = koPhases(st, pairs.flat(), s, { pairs, finalLegs: d.type === "R" ? 2 : 1, neutral: d.type === "CWC", neutralFinal: true });
        st.ko[d.ko] = newKO(d.ko, ph); }
    }
    const ko = st.ko[d.ko];
    if (ko && ko.done && !d.champ) { d.champ = ko.champion; const c = st.clubs[d.champ]; c.money += d.prize; const ph = ko.phases[ko.phases.length - 1]; const vice = ph.ties && ph.ties[0] ? (ph.ties[0].winner === ph.ties[0].h ? ph.ties[0].a : ph.ties[0].h) : null; if (vice) st.clubs[vice].money += Math.round(d.prize * 0.4);
      forEachMgr(st, () => { if (st.userClub === d.champ) st.news.unshift(`🏆 ${c.name} é campeão: ${d.name} ${st.season}!`); else if (st.userClub === vice) st.news.unshift(`${d.name}: vice-campeão. O título ficou com o ${c.name}.`); else if (d.type === "CWC") st.news.unshift(`🏆 ${c.name} é campeão do ${d.name}!`); }); }
  }
}
function regChampions(st) { const o = {}; (st.regs || []).forEach(d => { const ko = st.ko[d.ko]; if (ko && ko.done) o[d.key] = ko.champion; }); return o; }
function regInfo(key) { return (typeof st !== "undefined" && st && st.regs || []).find(d => d.key === key) || null; }

// ----- Ligas estrangeiras (rodam junto com o Brasileirão) -----
const WT = 36; // rodadas do calendário usadas pelas ligas de fora
for (const K of WORLD_KEYS) { const n = LG[K].name;
  Object.assign(COMP_NAME, { [K]: n, [K + "_KO"]: n + (LG[K].fmt === "liguilla" ? " · liguilla" : " · mata-mata"), [K + "_F"]: n + " · final", [K + "_C2"]: n + " · quadrangulares", [K + "_PO"]: n + " · playoff de acesso", [K + "_RPO"]: n + " · playoff de permanência" }); }
function fitRounds(rounds, T) { // ligas longas: algumas rodadas são jogadas juntas
  if (rounds.length <= T) return rounds; const n = rounds.length;
  return Array.from({ length: T }, (_, j) => rounds.slice(Math.floor(j * n / T), Math.floor((j + 1) * n / T)).flat());
}
function worldKeys(st) { return WORLD_KEYS.filter(k => st.divisions[k] && st.divisions[k].length >= 2); }
function baseKey(key) { return String(key).split("_")[0]; }
function isWorldKey(key) { const b = baseKey(key); return !!LG[b] && LG[b].c !== "BRA"; }
function setupWorld(st, start, T) {
  for (const K of worldKeys(st)) {
    const L = LG[K], ids = shuffle([...st.divisions[K]]);
    if (L.fmt === "zonas" || L.fmt === "zonasFinal") { st.groups[K] = splitEven(ids, 2); setLeague(st, K, fitRounds(mergeRounds(st.groups[K].map(g => doubleRR(g))), T), start); }
    else if (L.fmt === "liguilla" || L.fmt === "cuadr") setLeague(st, K, fitRounds(roundRobin(ids), T), start);
    else setLeague(st, K, fitRounds(doubleRR(ids), T), start);
  }
}
function tier2Of(K) { const L = LG[K]; return leaguesOf(L.c).find(k => LG[k].t === L.t + 1); }
function worldHooks(st, r) {
  for (const K of worldKeys(st)) {
    const L = LG[K]; if (!st.fixtures[K]) continue;
    const end = lastIndex(st, K);
    if (r === end) {
      if (L.fmt === "zonas" && !st.ko[K + "_KO"]) { // 8 melhores de cada zona, jogo único
        const [a, b] = st.groups[K].map(g => table(st, K, g).map(x => x.id)), pairs = [];
        for (let i = 0; i < 8; i++) pairs.push(i < 4 ? [a[i], b[7 - i]] : [b[7 - i], a[i]]);
        const order = [0, 7, 3, 4, 1, 6, 2, 5].map(i => pairs[i]);
        st.ko[K + "_KO"] = newKO(K + "_KO", [{ name: "Oitavas de final", rounds: [r + 1], pairs: order }, { name: "Quartas de final", rounds: [r + 2] }, { name: "Semifinal", rounds: [r + 3] }, { name: "Final", rounds: [r + 4], neutral: true }]);
      }
      if (L.fmt === "zonasFinal" && !st.ko[K + "_F"]) { const w = st.groups[K].map(g => table(st, K, g)[0].id); st.ko[K + "_F"] = newKO(K + "_F", [{ name: "Final", rounds: [r + 1], neutral: true, pairs: [[w[1], w[0]]] }]); }
      if (L.fmt === "liguilla" && !st.ko[K + "_KO"]) { // Liga MX: 8 melhores, ida e volta; o mais bem colocado avança no empate
        const t = table(st, K).map(x => x.id);
        st.ko[K + "_KO"] = newKO(K + "_KO", [{ name: "Quartas de final", legs: 2, tb: "better", rounds: [r + 1, r + 2], pairs: [[t[7], t[0]], [t[4], t[3]], [t[6], t[1]], [t[5], t[2]]] }, { name: "Semifinal", legs: 2, tb: "better", rounds: [r + 3, r + 4] }, { name: "Final", legs: 2, rounds: [r + 5, r + 6] }]);
      }
      if (L.fmt === "cuadr" && !st.fixtures[K + "_C2"]) { // Colômbia: 8 melhores em dois quadrangulares
        const t = table(st, K).map(x => x.id), g1 = [t[0], t[3], t[4], t[7]], g2 = [t[1], t[2], t[5], t[6]];
        st.groups[K + "_C2"] = [g1, g2]; setLeague(st, K + "_C2", mergeRounds([doubleRR(g1), doubleRR(g2)]), r + 1);
      }
      if (L.po && !st.ko[K + "_PO"]) { // 3º a 6º disputam a última vaga de acesso
        const t = table(st, K).map(x => x.id);
        st.ko[K + "_PO"] = newKO(K + "_PO", [{ name: "Semifinal", legs: 2, rounds: [r + 1, r + 2], pairs: [[t[5], t[2]], [t[4], t[3]]] }, { name: "Final", rounds: [r + 3], neutral: true }]);
      }
    }
    if (L.fmt === "cuadr" && st.fixtures[K + "_C2"] && !st.ko[K + "_F"] && r === lastIndex(st, K + "_C2")) {
      const w = st.groups[K + "_C2"].map(g => table(st, K + "_C2", g)[0]); const [x, y] = w[0].P >= w[1].P ? [w[1].id, w[0].id] : [w[0].id, w[1].id];
      st.ko[K + "_F"] = newKO(K + "_F", [{ name: "Final", legs: 2, rounds: [r + 1, r + 2], pairs: [[x, y]] }]);
    }
    const K2 = L.t === 1 && L.rpo ? tier2Of(K) : null;
    if (K2 && st.fixtures[K2] && !st.ko[K + "_RPO"] && r === Math.max(end, lastIndex(st, K2))) { // 16º da elite x 3º da segunda
      const t1 = table(st, K).map(x => x.id), t2 = table(st, K2).map(x => x.id);
      st.ko[K + "_RPO"] = newKO(K + "_RPO", [{ name: "Playoff", legs: 2, rounds: [r + 1, r + 2], pairs: [[t2[2], t1[t1.length - L.down - 1]]] }]);
    }
  }
}
function worldChampion(st, K) {
  const L = LG[K]; if (!st.fixtures[K]) return null;
  if (L.fmt === "zonas" || L.fmt === "liguilla") return st.ko[K + "_KO"] && st.ko[K + "_KO"].champion;
  if (L.fmt === "zonasFinal" || L.fmt === "cuadr") return st.ko[K + "_F"] && st.ko[K + "_F"].champion;
  return table(st, K)[0].id;
}
// acesso e rebaixamento nos outros países
function worldEndSeason(st) {
  const champs = {}, moves = [];
  for (const K of worldKeys(st)) { const ch = worldChampion(st, K); if (ch) { champs[K] = ch; st.clubs[ch].money += Math.round((LG[K].t === 1 ? 30000 : 6000) * econ(K)); } }
  for (const K of worldKeys(st)) {
    const L = LG[K], K2 = L.t === 1 ? tier2Of(K) : null;
    if (!K2 || !st.fixtures[K] || !st.fixtures[K2] || !L.down) continue;
    const L2 = LG[K2], t1 = table(st, K).map(x => x.id), t2 = table(st, K2).map(x => x.id);
    const down = t1.slice(-L.down);
    const up = L2.fmt === "zonasFinal" ? st.groups[K2].map(g => table(st, K2, g)[0].id) : t2.slice(0, L2.up || 0);
    const po = st.ko[K2 + "_PO"]; if (L2.po && po && po.done) up.push(po.champion);
    const rpo = st.ko[K + "_RPO"]; if (L.rpo && rpo && rpo.done) { const w = koWinners(rpo)[0], top = t1[t1.length - L.down - 1]; if (w !== top) { down.push(top); up.push(w); } }
    moves.push([down, K, K2], [up, K2, K]);
  }
  return { champs, moves };
}
function fixturesForRound(st, r) {
  const out = [];
  for (const k in st.ko) {
    const ko = st.ko[k]; if (ko.done) continue; const ph = ko.phases[ko.cur], leg = ph.rounds.indexOf(r); if (leg < 0) continue;
    if (!ph.ties) buildTies(st, ko);
    ph.ties.forEach((t, ti) => {
      if (t.winner) return; const h = leg === 0 ? t.h : t.a, a = leg === 0 ? t.a : t.h;
      const agg = leg === 1 && t.legs[0] ? [t.legs[0].ag, t.legs[0].hg] : [0, 0];
      out.push({ kind: "K", key: k, ti, leg, h, a, decisive: leg === ph.legs - 1, legs: ph.legs, agg, tb: ph.tb, better: t.a, phase: ph.name, neutral: !!ph.neutral, id: `K:${k}:${ko.cur}:${ti}:${leg}` });
    });
  }
  for (const key in st.fixtures) {
    const i = r - st.lgOffset[key], games = st.fixtures[key][i];
    if (games) games.forEach(([h, a], gi) => out.push({ kind: "L", key, i, h, a, id: `L:${key}:${i}:${gi}` }));
  }
  return out;
}
function fxLabel(st, fx) {
  if (fx.kind === "L") return `${COMP_NAME[fx.key]} · rodada ${lgRoundNo(st, fx.key, fx.i)}`;
  return `${COMP_NAME[fx.key]} · ${fx.phase}${fx.legs === 2 ? (fx.leg === 0 ? " · ida" : " · volta") : ""}`;
}
function pendingUserFixtures(st) { return fixturesForRound(st, st.round).filter(fx => (fx.h === st.userClub || fx.a === st.userClub) && !st.played[fx.id]); }
function userFixture(st) { const f = pendingUserFixtures(st)[0]; return f ? [f.h, f.a] : null; }
// prorrogação: finais em jogo único e mata-mata europeu/intercontinental (no Brasil, mata-mata vai direto aos pênaltis)
const ET_COMPS = new Set(["UCL", "UEL", "UECL", "USC", "INT"]);
function koOpts(fx) { return fx && fx.kind === "K" ? { decisive: fx.decisive, agg: fx.agg, tb: fx.tb, better: fx.better, et: !!fx.decisive && fx.tb !== "better" && ((fx.phase === "Final" && fx.legs === 1) || ET_COMPS.has(contBase(fx.key) || fx.key) || String(fx.key).startsWith("NT_")) } : null; }

function playFixture(st, fx, m) {
  m = m || quickMatch(st, fx.h, fx.a, koOpts(fx), compOf(fx.key));
  applyMatch(st, fx, m);
  const res = packResult(st, m, isWorldKey(fx.key) && !isHuman(st, fx.h) && !isHuman(st, fx.a));
  if (fx.kind === "L") st.results[fx.key][fx.i].push(res);
  else { const ko = st.ko[fx.key], t = ko.phases[ko.cur].ties[fx.ti]; t.legs[fx.leg] = res; if (fx.decisive) { t.winner = m.winner; if (m.pen) t.pen = fx.leg === 1 ? [m.pen[1], m.pen[0]] : m.pen; } }
  st.played[fx.id] = true;
  if (st._rec && (isHuman(st, fx.h) || isHuman(st, fx.a))) st._rec[fx.id] = { id: fx.id, label: fxLabel(st, fx), fx: { kind: fx.kind, key: fx.key, decisive: fx.decisive, legs: fx.legs, leg: fx.leg, phase: fx.phase, agg: fx.agg, tb: fx.tb }, h: m.h, a: m.a, hg: m.hg, ag: m.ag, pen: m.pen || null, winner: m.winner || null, ev: m.ev.map(e => ({ t: e.t, m: e.m, c: e.c, p: e.p, p2: e.p2, sub: e.sub, second: e.second, by: e.by, sev: e.sev, kind: e.kind, og: e.og, pen: e.pen, why: e.why })), endMin: m.min, etStart: m.etStart || null, add: m.add, ratings: m.ratings || null, mvp: m.mvp || null, stats: m.stats, statsHT: m.statsHT || null };
  [fx.h, fx.a].forEach(cid => { const i = mgrIdx(st, cid); if (i >= 0) withMgr(st, i, () => userAfterGame(st, fx, m)); });
  return res;
}
// números da carreira: jogos, vitórias, empates, derrotas, gols; e por temporada
function careerCount(st, gf, ga) { if (gf > ga) st._winsRound = (st._winsRound || 0) + 1; }
// campanha de um clube na temporada atual, em todas as competições (liga e mata-mata)
function seasonRecord(st, cid) {
  const R = { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, club: cid, best: null }, add = r => {
    if (!r || (r.h !== cid && r.a !== cid) || r.hg == null) return; const gf = r.h === cid ? r.hg : r.ag, ga = r.h === cid ? r.ag : r.hg;
    R.j++; R.gp += gf; R.gc += ga; if (gf > ga) R.v++; else if (gf < ga) R.d++; else R.e++;
    if (gf > ga && (!R.best || gf - ga > R.best.d)) R.best = { d: gf - ga, txt: `${gf} × ${ga}`, season: st.season };
  };
  Object.values(st.results || {}).forEach(rounds => (rounds || []).forEach(rr => (rr || []).forEach(add)));
  Object.values(st.ko || {}).forEach(ko => (ko.phases || []).forEach(ph => (ph.ties || []).forEach(t => (t.legs || []).forEach(add))));
  return R;
}
// fim de temporada: guarda a campanha do técnico
function freezeSeason(st) {
  if (!st.userClub) return; const C = st.cst = st.cst || { seasons: {}, nt: [] }; C.seasons = C.seasons || {};
  C.seasons[st.season] = seasonRecord(st, st.userClub);
}
function careerStats(st) {
  const C = st.cst || {}, all = { ...(C.seasons || {}) }; all[st.season] = seasonRecord(st, st.userClub);
  const T = { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, best: null, seasons: all };
  Object.values(all).forEach(S => { if (!S) return; ["j", "v", "e", "d", "gp", "gc"].forEach(k => T[k] += S[k] || 0); if (S.best && (!T.best || S.best.d > T.best.d)) T.best = S.best; });
  return T;
}
function userAfterGame(st, fx, m) {
  {
    const me = st.userClub, gf = fx.h === me ? m.hg : m.ag, ga = fx.h === me ? m.ag : m.hg, opp = st.clubs[fx.h === me ? fx.a : fx.h].name;
    let tail = gf > ga ? "vitória!" : gf < ga ? "derrota." : "empate.";
    if (fx.kind === "K" && fx.decisive) tail = (m.winner === me ? "classificado!" : "eliminado.") + (m.pen ? ` (pênaltis ${fx.h === me ? m.pen[0] : m.pen[1]}-${fx.h === me ? m.pen[1] : m.pen[0]})` : "");
    st.roundNews.push(`${fxLabel(st, fx)}: ${st.clubs[me].name} ${gf} × ${ga} ${opp} — ${tail}`);
    (st.roundResults = st.roundResults || []).push(m.winner === me ? "V" : m.winner ? "D" : "E");
    careerCount(st, gf, ga);
    if (fx.kind === "L") boardAfter(st, m.winner === me ? 4 : m.winner ? -3 : 1);
    else if (fx.decisive) boardAfter(st, m.winner === me ? 3 : -5);
  }
}
function finishRound(st) {
  while (ntBreakDue(st)) ntDay(st); // se ninguém jogou os dias das seleções pela tela, simula aqui
  const r = st.round;
  fixturesForRound(st, r).forEach(fx => { if (!st.played[fx.id]) playFixture(st, fx); });
  st.played = {};
  for (const k of Object.keys(st.ko)) { const ko = st.ko[k]; if (ko.done) continue; const ph = ko.phases[ko.cur]; if (ph.ties && ph.rounds[ph.rounds.length - 1] === r) advanceKO(st, ko, r); }
  stageHooks(st, r);
  Object.values(st.players).forEach(p => { if (p.inj > 0) p.inj--; });
  if (!st.tv) setupTV(st);
  Object.values(st.clubs).forEach(c => { const w = weeklyWages(st, c); c.money -= w; finAddC(st, c.id, "wages", w); const tv = st.tv[c.div] || 0; c.money += tv; finAddC(st, c.id, "tv", tv); });
  st.lastRound = r; st.round++;
  evoRound(st, r); aiFinance(st, r); recoverRound(st); moraleRound(st, r); auctionRound(st); if (st.round === 18) openAuctions(st);
  forEachMgr(st, () => {
    if (st.inv) { clubRound(st, r); maybeBaseOffer(st); }
    st.fin = st.finCur || null; st.finCur = null;
    boardReview(st); maybeOffer(st); ntOfferRound(st); sponsorRound(st); presidentRound(st); boardFinance(st); boardScout(st);
  });
  return r;
}
// compatibilidade: joga a rodada inteira (usada pelos testes e por "simular")
function playRound(st) { finishRound(st); return st.lastRound; }
function advanceKO(st, ko, r) {
  const ph = ko.phases[ko.cur], winners = ph.ties.map(t => t.winner), losers = ph.ties.map(t => t.winner === t.h ? t.a : t.h);
  ph.losers = losers;
  const prize = (KO_PRIZE[ko.key] || [])[ko.cur] || 0; winners.forEach(id => st.clubs[id].money += prize);
  if (ko.key === "DKO" && ph.name === "Quartas de final") {
    const next = ko.phases[ko.cur + 1];
    st.ko.DPO = newKO("DPO", [{ name: "Playoff de acesso", legs: 2, rounds: next.rounds, pairs: [[losers[0], losers[3]], [losers[1], losers[2]]].map(([x, y]) => seedPower(st, x) > seedPower(st, y) ? [y, x] : [x, y]) }]);
  }
  if (ko.cur + 1 < ko.phases.length) { ko.cur++; ko.carry = [...ko.carry, ...winners]; }
  else { ko.champion = winners[0]; ko.done = true; st.clubs[ko.champion].money += ko.key === "CDB" ? 30000 : 0; }
}
function stageHooks(st, r) {
  worldHooks(st, r); contHooks(st, r); regHooks(st, r);
  const skip = st.skip || [];
  // Série B: 3º x 6º e 4º x 5º, ida e volta; o mais bem colocado avança no empate
  if (!st.ko.BPO && !skip.includes("BPO") && r === lastIndex(st, "B")) {
    const t = table(st, "B");
    st.ko.BPO = newKO("BPO", [{ name: "Playoff", legs: 2, rounds: [r + 1, r + 2], tb: "better", pairs: [[t[5].id, t[2].id], [t[4].id, t[3].id]] }]);
  }
  // Série C: 8 melhores em dois grupos de 4 (turno e returno); os dois primeiros sobem; líderes fazem a final
  if (!st.fixtures.C2 && !skip.includes("CF") && r === lastIndex(st, "C")) {
    let g1, g2;
    if (st.groups.C.length === 1) { const t = table(st, "C").map(x => x.id); g1 = [t[0], t[3], t[4], t[7]]; g2 = [t[1], t[2], t[5], t[6]]; }
    else { const a = table(st, "C", st.groups.C[0]).map(x => x.id), b = table(st, "C", st.groups.C[1]).map(x => x.id); g1 = [a[0], b[1], a[2], b[3]]; g2 = [b[0], a[1], b[2], a[3]]; }
    st.groups.C2 = [g1, g2]; setLeague(st, "C2", mergeRounds([doubleRR(g1), doubleRR(g2)]), r + 1);
  }
  if (st.fixtures.C2 && !st.ko.CF && r === lastIndex(st, "C2")) {
    const w = st.groups.C2.map(g => table(st, "C2", g)[0]);
    const [x, y] = w[0].P >= w[1].P ? [w[1].id, w[0].id] : [w[0].id, w[1].id];
    st.ko.CF = newKO("CF", [{ name: "Final", legs: 2, rounds: [r + 1, r + 2], pairs: [[x, y]] }]);
  }
  // Série D: os melhores de cada grupo vão ao mata-mata (ida e volta)
  if (!st.ko.DKO && !skip.includes("DKO") && r === lastIndex(st, "D")) {
    const cand = [];
    st.groups.D.forEach(g => table(st, "D", g).forEach((x, i) => cand.push({ id: x.id, pos: i, P: x.P, SG: x.SG, GP: x.GP })));
    cand.sort((a, b) => a.pos - b.pos || b.P - a.P || b.SG - a.SG || b.GP - a.GP);
    let Q = 8; while (Q * 2 <= Math.min(64, st.groups.D.length * 4)) Q *= 2;
    const q = cand.slice(0, Q).map(x => x.id), pairs = [];
    for (let i = 0; i < Q / 2; i++) pairs.push([q[Q - 1 - i], q[i]]);
    const name = n => n === 2 ? "Final" : n === 4 ? "Semifinal" : n === 8 ? "Quartas de final" : n === 16 ? "Oitavas de final" : `Fase de ${n}`;
    const phases = []; let s = r + 1;
    for (let n = Q; n >= 2; n /= 2) { phases.push({ name: name(n), legs: 2, rounds: [s, s + 1], pairs: n === Q ? pairs : null }); s += 2; }
    st.ko.DKO = newKO("DKO", phases);
  }
}
function seasonOver(st) {
  const lg = Object.keys(st.fixtures).every(k => st.round > lastIndex(st, k));
  if (!lg) return false;
  const skip = st.skip || [];
  const need = ["BPO", "CF", "DKO", "DPO", "CDB"].filter(k => !skip.includes(k)).concat(st.ko.SUP ? ["SUP"] : [], Object.keys(st.ko).filter(k => isWorldKey(k) || isContKey(k) || isRegKey(k)));
  return need.every(k => st.ko[k] && st.ko[k].done);
}
function koParticipants(ko, phaseName) { const ph = ko && ko.phases.find(p => p.name === phaseName); return ph && ph.ties ? ph.ties.flatMap(t => [t.h, t.a]) : []; }
function userKOStatus(st, key) {
  const ko = st.ko[key], me = st.userClub; if (!ko) return null;
  if (ko.champion === me) return "campeão";
  for (let i = 0; i < ko.phases.length; i++) {
    const ph = ko.phases[i], inPh = (ph.ties || []).some(t => t.h === me || t.a === me) || ph.entrants.includes(me) || (i === ko.cur && ko.carry.includes(me));
    if (!inPh) continue;
    const t = (ph.ties || []).find(t => t.h === me || t.a === me);
    if (t && t.winner && t.winner !== me) return `eliminado na ${ph.name}`;
    if (i >= ko.cur && !ko.done) return `vivo · ${ph.name} (rodada ${ph.rounds[0] + 1})`;
  }
  return "não disputa";
}
function zones(st, div) {
  const n = (st.divisions[div] || []).length;
  if (isWorldKey(div)) { const L = LG[div] || {}, K2 = L.t === 1 ? tier2Of(div) : null, has2 = K2 && st.divisions[K2] && st.divisions[K2].length;
    return { up: L.t === 2 ? (L.fmt === "zonasFinal" ? 1 : L.up || 0) : 0, po: L.po ? 4 : 0, down: has2 ? L.down || 0 : 0, n }; }
  if (div === "A") return { up: 0, down: 4, n }; if (div === "B") return { up: 2, po: 4, down: 4, n };
  if (div === "C") return { up: 8, down: st.groups.C.length > 1 ? 3 : 2, n }; return { up: 4, down: 0, n };
}
function scorers(st, div, limit = 20) {
  if (div === "CUP") return Object.values(st.players).filter(p => p.gc > 0 && p.club).sort((a, b) => b.gc - a.gc || a.n.localeCompare(b.n)).slice(0, limit);
  const ids = new Set(st.divisions[div]);
  return Object.values(st.players).filter(p => p.g > 0 && ids.has(p.club)).sort((a, b) => b.g - a.g || a.n.localeCompare(b.n)).slice(0, limit);
}
function koWinners(ko) { return ko && ko.done ? ko.phases[ko.phases.length - 1].ties.map(t => t.winner) : []; }

function ccOf(st, id) { const c = st.clubs[id]; return c ? (LG[c.div] ? LG[c.div].c : "BRA") : ""; }
// ----- Competições continentais: Libertadores, Sul-Americana, Champions, Europa e Conference League, Recopa, Supercopa da UEFA e Intercontinental -----
const CONT = ["LIB", "SUL", "UCL", "UEL", "UECL", "REC", "USC", "INT"];
const CONT_NAME = { LIB: "Libertadores", SUL: "Sul-Americana", UCL: "Champions League", UEL: "Europa League", UECL: "Conference League", REC: "Recopa Sul-Americana", USC: "Supercopa da UEFA", INT: "Copa Intercontinental" };
Object.assign(COMP_NAME, {
  LIB_Q: "Libertadores · fases preliminares", LIB_G: "Libertadores · fase de grupos", LIB: "Libertadores · mata-mata",
  SUL_Q: "Sul-Americana · primeira fase", SUL_G: "Sul-Americana · fase de grupos", SUL_PO: "Sul-Americana · playoffs", SUL: "Sul-Americana · mata-mata",
  UCL_L: "Champions League · fase de liga", UCL_PO: "Champions League · playoffs", UCL: "Champions League · mata-mata",
  UEL_L: "Europa League · fase de liga", UEL_PO: "Europa League · playoffs", UEL: "Europa League · mata-mata",
  UECL_L: "Conference League · fase de liga", UECL_PO: "Conference League · playoffs", UECL: "Conference League · mata-mata",
  REC: "Recopa Sul-Americana", USC: "Supercopa da UEFA", INT: "Copa Intercontinental",
});
Object.assign(KO_PRIZE, { LIB_Q: [1000, 1500, 2500], LIB: [7000, 10000, 15000, 100000], SUL_Q: [800], SUL_PO: [2500], SUL: [3000, 4500, 7500, 30000],
  UCL_PO: [8000], UCL: [12000, 20000, 30000, 90000], UEL_PO: [3000], UEL: [5000, 8000, 12000, 35000], UECL_PO: [1500], UECL: [2500, 4000, 6000, 18000], REC: [8000], USC: [10000], INT: [25000] });
const CONT_MATCH = { LIB_G: 3000, SUL_G: 1200, UCL_L: 12000, UEL_L: 4000, UECL_L: 2000 }; // renda por jogo da fase de grupos/liga
const CONT_LEAGUE = new Set(Object.keys(CONT_MATCH));
function contBase(key) { return CONT.find(c => key === c || String(key).startsWith(c + "_")); }
function isContKey(key) { return !!contBase(key); }
const SA_CC = ["BRA", "ARG", "URU", "PAR", "CHI", "COL", "ECU", "PER", "BOL", "VEN"], UEFA_CC = ["ENG", "ESP", "ITA", "GER", "FRA", "POR", "NED", "BEL", "TUR", "SCO", "GRE", "SUI", "AUT", "DEN"];
function topLeague(cc) { return leaguesOf(cc).find(k => LG[k].t === 1); }
// classificação da temporada anterior (ou a força do clube, na primeira temporada)
function contRank(st, cc) {
  const K = topLeague(cc); if (!K || !st.divisions[K]) return [];
  const cur = new Set(st.divisions[K]), last = (st.lastTables || {})[K] || [];
  const byRep = [...st.divisions[K]].sort((a, b) => st.clubs[b].rep - st.clubs[a].rep || seedPower(st, b) - seedPower(st, a));
  return [...new Set([...last.filter(id => cur.has(id)), ...byRep])];
}
function drawGroups(st, ids, n) { // potes por força; evita clubes do mesmo país no mesmo grupo
  const sorted = [...ids].sort((a, b) => seedPower(st, b) - seedPower(st, a)), size = ids.length / n, pots = splitEven(sorted, size);
  let best = null, bestBad = 1e9;
  for (let t = 0; t < 300 && bestBad > 0; t++) {
    const g = Array.from({ length: n }, () => []);
    pots.forEach(p => { const s = shuffle([...p]); s.forEach(id => { const cands = g.filter(x => x.length < pots.indexOf(p) + 1).sort((x, y) => x.filter(o => ccOf(st,o) === ccOf(st,id)).length - y.filter(o => ccOf(st,o) === ccOf(st,id)).length || Math.random() - 0.5); cands[0].push(id); }); });
    const bad = g.reduce((s, x) => s + x.length - new Set(x.map(o => ccOf(st,o))).size, 0);
    if (bad < bestBad) { best = g; bestBad = bad; }
  }
  return best;
}
// fase de liga (formato "suíço"): cada clube enfrenta adversários diferentes, sem repetir país
function swissRounds(st, ids, nR) {
  const sorted = [...ids].sort((a, b) => seedPower(st, b) - seedPower(st, a)), potOf = {}; splitEven(sorted, 4).forEach((p, i) => p.forEach(id => { potOf[id] = i; }));
  const cc = id => ccOf(st, id);
  for (let att = 0; att < 60; att++) {
    const met = new Set(), home = {}, rounds = []; let ok = true;
    for (let r = 0; r < nR && ok; r++) {
      let games = null;
      for (let t = 0; t < 80 && !games; t++) {
        const pool = shuffle([...ids]), used = new Set(), gs = [];
        for (const a of pool) {
          if (used.has(a)) continue;
          const want = (potOf[a] + (r >> 1)) % 4;
          const cand = pool.filter(b => b !== a && !used.has(b) && !met.has(a + "|" + b) && cc(a) !== cc(b)).sort((x, y) => (potOf[x] === want ? 0 : 1) - (potOf[y] === want ? 0 : 1) || Math.random() - 0.5);
          if (!cand.length) break;
          const b = cand[0]; used.add(a); used.add(b); gs.push((home[a] || 0) <= (home[b] || 0) ? [a, b] : [b, a]);
        }
        if (gs.length * 2 === ids.length) games = gs;
      }
      if (!games) { ok = false; break; }
      games.forEach(([h, a]) => { met.add(h + "|" + a); met.add(a + "|" + h); home[h] = (home[h] || 0) + 1; });
      rounds.push(games);
    }
    if (ok) return rounds;
  }
  return roundRobin(ids).slice(0, nR);
}
function pairSeeded(st, hi, lo) { return hi.map((h, i) => [lo[i], h]); } // o mais bem colocado decide em casa
function contSetup(st, first) {
  const C = st.cont = { champs: (st.cont && st.cont.champs) || {}, lib3: [], sul2: [], top: {} };
  const prev = (st.lastInfo && st.lastInfo.cont) || {};
  const taken = new Set(), take = (arr, n) => { const out = []; for (const id of arr) { if (out.length >= n) break; if (id && st.clubs[id] && !taken.has(id)) { taken.add(id); out.push(id); } } return out; };
  // ---------- CONMEBOL ----------
  if (SA_CC.every(cc => topLeague(cc) && (st.divisions[topLeague(cc)] || []).length >= 8)) {
    const R = {}; SA_CC.forEach(cc => { R[cc] = contRank(st, cc); });
    const libG = [], libQ = [], sulD = [], sulQ = [];
    const libChamp = first ? "pal" : prev.LIB, sulChamp = first ? null : prev.SUL;
    [libChamp, sulChamp].forEach(id => { if (id && st.clubs[id] && SA_CC.includes(ccOf(st,id))) libG.push(...take([id], 1)); });
    if (first) { libG.push(...take(["fla", "cru", "gre", "flu", "bah"], 5)); libQ.push(...take(["san", "cap"], 2)); }
    else { const bra = R.BRA, cup = st.lastInfo && st.lastInfo.cup; libG.push(...take(bra, 4)); libG.push(...take([cup, ...bra], 1)); libQ.push(...take(bra, 2)); }
    libG.push(...take(R.ARG, 5)); libQ.push(...take(R.ARG, 1));
    SA_CC.slice(2).forEach(cc => { libG.push(...take(R[cc], 2)); libQ.push(...take(R[cc], 2)); });
    while (libG.length < 28) libG.push(...take([...R.BRA, ...R.ARG], 1));
    while (libG.length > 28) libQ.unshift(libG.pop());
    while (libQ.length < 19) libQ.push(...take([...R.ARG, ...R.BRA], 1));
    while (libQ.length > 19) taken.delete(libQ.pop());
    sulD.push(...take(R.BRA, 6), ...take(R.ARG, 6));
    SA_CC.slice(2).forEach(cc => sulQ.push(take(R[cc], 4)));
    // Libertadores: 3 fases preliminares (os mais fracos começam antes)
    const q = [...libQ].sort((a, b) => seedPower(st, a) - seedPower(st, b)), p1 = q.slice(0, 6), p2 = q.slice(6);
    st.ko.LIB_Q = newKO("LIB_Q", [{ name: "1ª fase", legs: 2, rounds: [0, 1], entrants: p1 }, { name: "2ª fase", legs: 2, rounds: [2, 3], entrants: p2 }, { name: "3ª fase", legs: 2, rounds: [4, 5] }]);
    C.libDirect = libG;
    // Sul-Americana: primeira fase entre clubes do mesmo país (ida e volta)
    const pairs = sulQ.flatMap(g => g.length === 4 ? [[g[3], g[0]], [g[2], g[1]]] : []);
    st.ko.SUL_Q = newKO("SUL_Q", [{ name: "Primeira fase", legs: 2, rounds: [2, 3], pairs }]);
    C.sulDirect = sulD;
    if (!first && prev.LIB && prev.SUL && st.clubs[prev.LIB] && st.clubs[prev.SUL] && prev.LIB !== prev.SUL) st.ko.REC = newKO("REC", [{ name: "Final", legs: 2, rounds: [1, 2], pairs: [[prev.SUL, prev.LIB]] }]);
  }
  // ---------- UEFA ----------
  if (UEFA_CC.every(cc => topLeague(cc) && (st.divisions[topLeague(cc)] || []).length >= 8)) {
    const R = {}; UEFA_CC.forEach(cc => { R[cc] = contRank(st, cc); });
    const ucl = [], uel = [], uecl = [];
    if (prev.UCL && st.clubs[prev.UCL] && UEFA_CC.includes(ccOf(st,prev.UCL))) ucl.push(...take([prev.UCL], 1));
    const U = { ENG: 5, ESP: 5, ITA: 4, GER: 4, FRA: 3, POR: 3, NED: 2, BEL: 2, TUR: 2, SCO: 1, GRE: 1, SUI: 1, AUT: 1, DEN: 1 };
    UEFA_CC.forEach(cc => ucl.push(...take(R[cc], U[cc])));
    for (let i = 0; ucl.length < 36; i++) ucl.push(...take(R[UEFA_CC[i % 4]], 1));
    if (prev.UEL && st.clubs[prev.UEL] && !taken.has(prev.UEL)) uel.push(...take([prev.UEL], 1));
    UEFA_CC.forEach(cc => uel.push(...take(R[cc], 2)));
    for (let i = 0; uel.length < 36; i++) uel.push(...take(R[UEFA_CC[i % 8]], 1));
    UEFA_CC.forEach(cc => uecl.push(...take(R[cc], 2)));
    for (let i = 0; uecl.length < 36; i++) uecl.push(...take(R[UEFA_CC[(i + 4) % UEFA_CC.length]], 1));
    [["UCL_L", ucl, 8, 4], ["UEL_L", uel, 8, 4], ["UECL_L", uecl, 6, 5]].forEach(([k, ids, n, off]) => { if (ids.length !== 36) return; st.groups[k] = [ids]; setLeague(st, k, swissRounds(st, ids, n), off); });
    if (!first && prev.UCL && prev.UEL && st.clubs[prev.UCL] && st.clubs[prev.UEL] && prev.UCL !== prev.UEL) st.ko.USC = newKO("USC", [{ name: "Final", rounds: [1], neutral: true, pairs: [[prev.UEL, prev.UCL]] }]);
  }
}
function contHooks(st, r) {
  const C = st.cont; if (!C) return;
  const K = k => st.ko[k];
  if (r === 5 && K("LIB_Q") && K("LIB_Q").done && !st.fixtures.LIB_G) { // grupos da Libertadores e da Sul-Americana
    const ph = K("LIB_Q").phases[2], libIds = [...C.libDirect, ...koWinners(K("LIB_Q"))];
    st.groups.LIB_G = drawGroups(st, libIds, 8); setLeague(st, "LIB_G", mergeRounds(st.groups.LIB_G.map(g => doubleRR(g))), 7);
    const sulIds = [...C.sulDirect, ...koWinners(K("SUL_Q")), ...(ph.losers || [])].slice(0, 32);
    if (sulIds.length === 32) { st.groups.SUL_G = drawGroups(st, sulIds, 8); setLeague(st, "SUL_G", mergeRounds(st.groups.SUL_G.map(g => doubleRR(g))), 7); }
  }
  if (st.fixtures.LIB_G && !K("LIB") && r === lastIndex(st, "LIB_G")) {
    const T = st.groups.LIB_G.map(g => table(st, "LIB_G", g).map(x => x.id)), w = T.map(t => t[0]), s2 = T.map(t => t[1]);
    C.lib3 = T.map(t => t[2]);
    st.ko.LIB = newKO("LIB", [{ name: "Oitavas de final", legs: 2, rounds: [15, 17], pairs: w.map((x, i) => [s2[(i + 1) % 8], x]) }, { name: "Quartas de final", legs: 2, rounds: [20, 22] }, { name: "Semifinal", legs: 2, rounds: [26, 28] }, { name: "Final", rounds: [33], neutral: true }]);
  }
  if (st.fixtures.SUL_G && !K("SUL_PO") && r === lastIndex(st, "SUL_G") && C.lib3.length) {
    const T = st.groups.SUL_G.map(g => table(st, "SUL_G", g)); C.sulW = T.map(t => t[0].id);
    const s2 = T.map(t => t[1]).sort((a, b) => b.P - a.P || b.SG - a.SG).map(x => x.id), l3 = [...C.lib3].sort((a, b) => seedPower(st, a) - seedPower(st, b));
    st.ko.SUL_PO = newKO("SUL_PO", [{ name: "Playoffs", legs: 2, rounds: [15, 17], pairs: s2.map((x, i) => [l3[i], x]) }]);
  }
  if (K("SUL_PO") && K("SUL_PO").done && !K("SUL")) {
    const pw = koWinners(K("SUL_PO")), w = C.sulW;
    st.ko.SUL = newKO("SUL", [{ name: "Oitavas de final", legs: 2, rounds: [19, 21], pairs: w.map((x, i) => [pw[(i + 3) % 8], x]) }, { name: "Quartas de final", legs: 2, rounds: [24, 26] }, { name: "Semifinal", legs: 2, rounds: [29, 31] }, { name: "Final", rounds: [34], neutral: true }]);
  }
  ["UCL", "UEL", "UECL"].forEach(c => {
    const L = c + "_L";
    if (st.fixtures[L] && !K(c + "_PO") && r === lastIndex(st, L)) {
      const t = table(st, L).map(x => x.id); C.top[c] = t.slice(0, 8);
      st.ko[c + "_PO"] = newKO(c + "_PO", [{ name: "Playoffs", legs: 2, rounds: [14, 16], pairs: t.slice(8, 16).map((x, i) => [t[23 - i], x]) }]);
    }
    if (K(c + "_PO") && K(c + "_PO").done && !K(c)) {
      const pw = koWinners(K(c + "_PO")), top = C.top[c];
      st.ko[c] = newKO(c, [{ name: "Oitavas de final", legs: 2, rounds: [19, 21], pairs: top.map((x, i) => [pw[7 - i], x]) }, { name: "Quartas de final", legs: 2, rounds: [24, 26] }, { name: "Semifinal", legs: 2, rounds: [29, 31] }, { name: "Final", rounds: [35], neutral: true }]);
    }
  });
  if (r === 35 && !K("INT") && K("LIB") && K("LIB").done && K("UCL") && K("UCL").done) st.ko.INT = newKO("INT", [{ name: "Final", rounds: [37], neutral: true, pairs: [[K("LIB").champion, K("UCL").champion]] }]);
}
// ordem final da liga (campeão primeiro), usada para as vagas da temporada seguinte
function worldChampion0(st, K) { const t = table(st, K).map(x => x.id); const ch = K === "A" ? t[0] : worldChampion(st, K); return ch ? [ch, ...t.filter(x => x !== ch)] : t; }
function contChampions(st) { const out = {}; ["LIB", "SUL", "UCL", "UEL", "UECL", "REC", "USC", "INT"].forEach(k => { if (st.ko[k] && st.ko[k].done) out[k] = st.ko[k].champion; }); return out; }

// ----- Vários técnicos humanos na mesma carreira -----
// os dados do técnico ativo ficam no próprio st; os dos outros ficam guardados em st.mgrs[i]
const MKEYS = ["preseason", "side", "scout", "_mh", "_lastSale", "finCrisis", "_winsRound", "cst", "fkTaker", "resigned", "coachP", "tBudget", "sponsor", "sponsorOffers", "mandate", "gameOver", "style", "retireReq", "discipline", "captain", "penTaker", "userClub", "coach", "lineup", "bench", "tactic", "vac", "formation", "posture", "marking", "tickets", "inv", "mood", "works", "offer", "board", "news", "roundNews", "roundResults", "lastGate", "expected", "pendingJobs", "neg", "finCur", "fin", "career", "socioDelta", "fired", "mode", "baseOffer"];
function mgrCount(st) { return st.mgrs ? st.mgrs.length : 1; }
function useMgr(st, i) {
  if (!st.mgrs || i === st.cur) return;
  const o = st.mgrs[st.cur]; MKEYS.forEach(k => { o[k] = st[k]; });
  const n = st.mgrs[i]; MKEYS.forEach(k => { st[k] = n[k]; }); st.cur = i;
}
function withMgr(st, i, fn) { if (!st.mgrs) return fn(); const c = st.cur; useMgr(st, i); try { return fn(); } finally { useMgr(st, c); } }
function forEachMgr(st, fn) { if (!st.mgrs) return fn(0); for (let i = 0; i < st.mgrs.length; i++) { if (st.mgrs[i] && st.mgrs[i].gone && i !== st.cur) continue; withMgr(st, i, () => fn(i)); } }
function mgrIdx(st, clubId) {
  if (!clubId) return -1;
  if (clubId === st.userClub) return st.mgrs ? st.cur : 0;
  return st.mgrs ? st.mgrs.findIndex((m, i) => i !== st.cur && !m.gone && m.userClub === clubId) : -1;
}
function isHuman(st, clubId) { return mgrIdx(st, clubId) >= 0; }
function mgrData(st, clubId) { if (NT_USER[clubId]) return NT_USER[clubId]; const i = mgrIdx(st, clubId); return i < 0 ? null : !st.mgrs || i === st.cur ? st : st.mgrs[i]; }
function humanClubs(st) { return st.mgrs ? st.mgrs.map((m, i) => i === st.cur ? st.userClub : m.gone ? null : m.userClub).filter(Boolean) : [st.userClub]; }
function finAddC(st, clubId, key, v) { const i = mgrIdx(st, clubId); if (i >= 0) withMgr(st, i, () => finAdd(st, key, v)); }
// adiciona um técnico humano (o primeiro é o próprio st)
function addManager(st, coach, clubId) {
  if (!st.mgrs) { st.mgrs = [{}]; st.cur = 0; }
  const prev = st.cur; st.mgrs.push({}); const i = st.mgrs.length - 1;
  const save = {}; MKEYS.forEach(k => { save[k] = st[k]; });
  st.mgrs[prev] = save; MKEYS.forEach(k => { st[k] = undefined; }); st.cur = i;
  Object.assign(st, { userClub: clubId, coach, lineup: null, bench: null, formation: "4-4-2", posture: "eq", tickets: 1, board: { conf: 60 }, offer: null, pendingJobs: null, career: [], news: [], roundNews: [], works: [], fired: false, mode: save.mode, mood: { torcida: 60, elenco: 60, comissao: 60 }, lastGate: null, roundResults: [] });
  initUserClub(st); st.expected = expectedPos(st, clubId);
  useMgr(st, prev);
  return i;
}

// =====================================================================
// ----- Seleções (sem amistosos). Ciclo de 4 anos:
// 2027: Eliminatórias Sul-Americanas (1ª parte), Eliminatórias da Eurocopa, Copa Africana, Copa Ouro e Copa da Ásia
// 2028: Eliminatórias SA (2ª parte), Copa América, Eurocopa e Liga das Nações (fase de grupos)
// 2029: Eliminatórias SA (3ª parte), Eliminatórias europeia e africana da Copa, finais da Liga das Nações, Finalíssima, Copa Africana e Copa Ouro
// 2030: Copa do Mundo (48 seleções). Convocados ficam fora dos clubes durante os torneios do meio do ano.
// =====================================================================
const NTL = typeof NT_LIST !== "undefined" ? NT_LIST : [];
const NT_NAME = {}, NT_CONF = {}, NT_COL = {};
NTL.forEach(([c, n, conf, c1, c2]) => { NT_NAME[c] = n; NT_CONF[c] = conf; NT_COL[c] = [c1, c2]; });
const NT_SQUAD = { G: 3, L: 4, Z: 5, M: 8, F: 6 }; // 26 convocados
const ELI_ROUNDS = [[7, 8], [22, 23], [29, 30], [35, 36]];  // datas FIFA (2 jogos por janela, fora do período dos torneios)
const SLOT_ROUND = ELI_ROUNDS.flat();
const TOUR_START = 13;                              // torneios no meio do ano (rodadas 14 em diante)
const NT_EXTRA = ["ntSquadFor", "ntCoach", "ntSquad", "ntFormation", "ntOffers", "ntRenew", "ntUntil", "ntOfferN", "ntOfferWhen"];
MKEYS.push(...NT_EXTRA);

function ntPlayerNat(st, p) {
  if (p.nat !== undefined) return p.nat;
  const x = typeof NATX !== "undefined" ? NATX[p.n] : undefined;
  if (x === "-") return (p.nat = null);
  if (x) return (p.nat = x);
  const cid = p.club || p.lastClub || p.orig, c = cid && st.clubs[cid], cc = c && LG[c.div] ? LG[c.div].c : null;
  return (p.nat = cc && NT_NAME[cc] ? cc : null);
}
function ntSetup(st) {
  if (!NTL.length) return;
  Object.values(st.players).forEach(p => { if (!p.v) ntPlayerNat(st, p); });
  st.nt = st.nt || {};
  NTL.forEach(([c]) => { st.nt[c] = st.nt[c] || { code: c, coach: "ia", titles: {} }; });
  st.ntc = st.ntc || { eli: null, tours: {}, hist: [] };
  ntRanks(st);
}
function ntPool(st, code) { return Object.values(st.players).filter(p => !p.v && p.nat === code && (p.club || p.a <= 34) && p.a >= 17); }
// convocação automática: os melhores de cada posição
function ntAutoSquad(st, code) {
  const pool = ntPool(st, code).filter(p => !p.inj || p.inj <= 1).sort((a, b) => effF(b) - effF(a)), out = [];
  for (const pos of POS_ORDER) pool.filter(p => p.p === pos).slice(0, NT_SQUAD[pos]).forEach(p => out.push(p.id));
  return out;
}
function ntSquad(st, code) {
  const M = humanNT(st, code);
  if (M && M.ntSquad && M.ntSquad.length >= 18) { const ok = M.ntSquad.filter(id => st.players[id] && st.players[id].nat === code && !st.players[id].v); if (ok.length >= 18) return ok; }
  return ntAutoSquad(st, code);
}
function humanNT(st, code) { if (!st.mgrs) return st.ntCoach === code ? st : null; for (let i = 0; i < st.mgrs.length; i++) { const M = i === st.cur ? st : st.mgrs[i]; if (M.ntCoach === code) return M; } return null; }
function ntStrength(st, code) {
  const sq = ntAutoSquad(st, code).map(id => st.players[id]); if (!sq.length) return 0;
  const xi = [...sq].sort((a, b) => b.f - a.f).slice(0, 11); return xi.reduce((s, p) => s + p.f, 0) / Math.max(1, xi.length) - (11 - xi.length) * 4;
}
function ntRanks(st) { const r = NTL.map(([c]) => [c, ntStrength(st, c)]).sort((a, b) => b[1] - a[1]); st.ntRank = {}; r.forEach(([c, s], i) => { st.ntRank[c] = { pos: i + 1, str: Math.round(s * 10) / 10 }; }); }
// clube "temporário" da seleção para usar o mesmo motor de jogo
function ntClubId(code) { return "nt_" + code; }
function ntInject(st, codes) {
  for (const code of codes) { const id = ntClubId(code); const [c1, c2] = NT_COL[code] || ["#fff", "#000"];
    st.clubs[id] = { id, name: NT_NAME[code], short: code, c1, c2, div: "NT", cc: code, pids: ntSquad(st, code), money: 0, rep: 10, nt: true }; }
}
function ntEject(st) { for (const id of Object.keys(st.clubs)) if (st.clubs[id].nt) delete st.clubs[id]; }
function ntPlay(st, h, a, key, ko) {
  const H = ntClubId(h), A = ntClubId(a), fx = { id: "nt" + key + h + a + st.season + st.round, h: H, a: A, key, kind: ko ? "K" : "L", decisive: !!ko, legs: 1, phase: ko ? "Final" : null };
  const pk = key + "|" + h + "|" + a; let m = NT_PRE[pk]; delete NT_PRE[pk];
  if (!m) { NT_MATCH = true; try { m = quickMatch(st, H, A, ko ? { decisive: true, et: true, agg: [0, 0] } : null, key); } finally { NT_MATCH = false; } }
  applyMatch(st, fx, m);
  const r = { h, a, hg: m.hg, ag: m.ag, pen: m.pen || null, w: ko ? (m.winner === H ? h : m.winner === A ? a : null) : null, sc: m.ev.filter(e => e.t === "goal").map(e => ({ p: st.players[e.p] ? st.players[e.p].n : "?", c: e.c === H ? h : a, m: e.m, og: !!e.og, pen: !!e.pen })) };
  if (ko && !r.w) r.w = m.hg > m.ag ? h : a;
  [h, a].forEach(c => { const M = humanNT(st, c); if (M && M.news) M.news.unshift(`🌎 ${NT_NAME[h]} ${m.hg} × ${m.ag} ${NT_NAME[a]}${r.pen ? ` (pênaltis ${r.pen[0]}×${r.pen[1]})` : ""} · ${ntKeyName(key)}`); });
  return r;
}
const NT_KEYS = { ELI: "Eliminatórias Sul-Americanas", EQ: "Eliminatórias da Eurocopa", WQE: "Eliminatórias europeias da Copa", WQA: "Eliminatórias africanas da Copa", UNL: "Liga das Nações", UNLF: "Finais da Liga das Nações", FIN: "Finalíssima", CA: "Copa América", EURO: "Eurocopa", WC: "Copa do Mundo", AFCON: "Copa Africana de Nações", GOLD: "Copa Ouro", ASIA: "Copa da Ásia" };
function ntKeyName(key) { return NT_KEYS[String(key).replace(/^NT_/, "")] || "Seleções"; }
// ---------- eliminatórias e ligas em grupos (jogadas nas datas FIFA) ----------
function qualNew(st, key, groups, double, slot0, pass) {
  const per = groups.map(g => double ? doubleRR(g) : roundRobin(g));
  return { key, groups, days: mergeRounds(per), md: 0, res: [], slot0, pass, season: st.season, done: false };
}
function qualPlay(st, Q, slot) {
  if (Q.done || slot - Q.slot0 !== Q.md || !Q.days[Q.md]) return;
  const teams = Q.groups.flat(); ntInject(st, teams);
  Q.days[Q.md].forEach(([h, a]) => Q.res.push(ntPlay(st, h, a, "NT_" + Q.key, false))); ntEject(st);
  Q.md++; if (Q.md >= Q.days.length) Q.done = true;
}
function qualTables(Q) { return Q.groups.map(g => ntTable(g, Q.res.filter(r => g.includes(r.h) && g.includes(r.a)))); }
// classificados: os N primeiros de cada grupo + os melhores do lugar seguinte até completar
function qualWinners(Q, total, perGroup) {
  const tabs = qualTables(Q), out = [];
  tabs.forEach(t => t.slice(0, perGroup).forEach(x => out.push(x.c)));
  const next = tabs.map(t => t[perGroup]).filter(Boolean).sort((a, b) => b.P / Math.max(1, b.J) - a.P / Math.max(1, a.J) || b.SG - a.SG || b.GP - a.GP);
  while (out.length < total && next.length) out.push(next.shift().c);
  return out.slice(0, total);
}
function seedGroups(st, teams, n) { const s = [...teams].sort((a, b) => st.ntRank[a].pos - st.ntRank[b].pos), g = Array.from({ length: n }, () => []); s.forEach((c, i) => { const row = Math.floor(i / n), k = row % 2 ? n - 1 - (i % n) : i % n; g[k].push(c); }); return g; }
const confTeams = conf => NTL.filter(x => x[2] === conf).map(x => x[0]);
function ntTable(teams, results) {
  const T = {}; teams.forEach(c => { T[c] = { c, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, P: 0 }; });
  results.forEach(r => { const h = T[r.h], a = T[r.a]; if (!h || !a) return; h.J++; a.J++; h.GP += r.hg; h.GC += r.ag; a.GP += r.ag; a.GC += r.hg;
    if (r.hg > r.ag) { h.V++; a.D++; h.P += 3; } else if (r.hg < r.ag) { a.V++; h.D++; a.P += 3; } else { h.E++; a.E++; h.P++; a.P++; } });
  return Object.values(T).map(x => Object.assign(x, { SG: x.GP - x.GC })).sort((a, b) => b.P - a.P || b.SG - a.SG || b.GP - a.GP);
}
// ---------- Eliminatórias Sul-Americanas (10 seleções, ida e volta, 18 rodadas em 3 anos) ----------
function eliNew(st) {
  const teams = NTL.filter(x => x[2] === "CONMEBOL").map(x => x[0]); const rr = roundRobin(teams);
  const days = [...rr, ...rr.map(d => d.map(([h, a]) => [a, h]))];
  return { teams, days, md: 0, res: [], cycle: st.season };
}
function eliDayThisRound(st, r) { const y = (st.season - 2027) % 4; if (y === 3) return -1; const s = SLOT_ROUND.indexOf(r); return s < 0 || s > 5 ? -1 : y * 6 + s; }
// ---------- Torneios ----------
function tourNew(st, key, teams, ngroups, ko) {
  // potes por ranking; cada pote é sorteado entre os grupos
  const sorted = [...teams].sort((a, b) => (st.ntRank[a] ? st.ntRank[a].pos : 99) - (st.ntRank[b] ? st.ntRank[b].pos : 99)), groups = Array.from({ length: ngroups }, () => []);
  for (let i = 0; i < sorted.length; i += ngroups) shuffle(sorted.slice(i, i + ngroups)).forEach((c, k) => groups[k].push(c));
  return { key, teams, groups, md: 0, res: [], ko, kr: [], step: 0, done: false, champion: null, start: TOUR_START };
}
function tourStepRound(T, r) { return r - T.start; }
function tourAlive(T) {
  if (T.done) return [];
  if (T.step < 3) return T.teams;
  const last = T.kr[T.kr.length - 1]; return last ? last.map(x => x.w) : T.teams;
}
function tourQualify(T) {
  const tabs = T.groups.map(g => ntTable(g, T.res.filter(r => g.includes(r.h))));
  const first = tabs.map(t => t[0].c), second = tabs.map(t => t[1].c);
  const thirds = tabs.map(t => t[2]).sort((a, b) => b.P - a.P || b.SG - a.SG || b.GP - a.GP);
  const need = T.ko[0] - first.length - second.length;
  return { first, second, thirds: thirds.slice(0, Math.max(0, need)).map(x => x.c) };
}
function tourPairs(T) {
  const q = tourQualify(T), top = [...q.first, ...q.second], rest = q.thirds;
  const all = [...top, ...rest]; // emparelha melhores contra piores, evitando quem é do mesmo grupo quando possível
  const n = all.length, out = [], used = new Set();
  for (const a of all) { if (used.has(a)) continue; used.add(a);
    const ga = T.groups.findIndex(g => g.includes(a));
    let b = [...all].reverse().find(x => !used.has(x) && T.groups.findIndex(g => g.includes(x)) !== ga) || [...all].reverse().find(x => !used.has(x));
    if (!b) break; used.add(b); out.push([a, b]); }
  return out;
}
function tourStep(st, T) {
  if (T.done) return;
  if (T.step < 3) { // rodada de grupos
    for (const g of T.groups) { const rr = roundRobin(g)[T.step] || []; for (const [h, a] of rr) T.res.push(ntPlay(st, h, a, "NT_" + T.key, false)); }
  } else {
    const prev = T.kr[T.kr.length - 1], pairs = prev ? (() => { const w = prev.map(x => x.w), p = []; for (let i = 0; i < w.length; i += 2) p.push([w[i], w[i + 1]]); return p; })() : T.seed || tourPairs(T);
    const results = pairs.map(([h, a]) => ntPlay(st, h, a, "NT_" + T.key, true));
    T.kr.push(results);
    if (results.length === 1) { T.done = true; T.champion = results[0].w; T.vice = results[0].w === results[0].h ? results[0].a : results[0].h; }
  }
  T.step++;
}
function tourPhaseName(n) { return ({ 32: "16 avos de final", 16: "Oitavas de final", 8: "Quartas de final", 4: "Semifinal", 2: "Final" })[n * 2] || "Mata-mata"; }
function finalsNew(st, key, pairs) { return { key, teams: pairs.flat(), groups: [], md: 0, res: [], ko: [pairs.length * 2], kr: [], step: 3, done: false, champion: null, start: TOUR_START, seed: pairs, season: st.season }; }
// ---------- calendário por rodada ----------
// ---------- dias das seleções: o calendário dos clubes para enquanto as seleções jogam ----------
let NT_PRE = {}, NT_USER = {};
Object.keys(NT_KEYS).forEach(k => { COMP_NAME["NT_" + k] = NT_KEYS[k]; });
function tourNextPairs(T) { const prev = T.kr[T.kr.length - 1]; if (!prev) return T.seed || tourPairs(T); const w = prev.map(x => x.w), p = []; for (let i = 0; i < w.length; i += 2) p.push([w[i], w[i + 1]]); return p; }
function ntToursDue(st) { return Object.values((st.ntc && st.ntc.tours) || {}).filter(T => T.season === st.season && !T.done && st.round >= T.start); }
// jogos do próximo dia de seleções (antes da rodada atual dos clubes)
function ntDayPlan(st) {
  if (!st.nt || !NTL.length || !st.ntc) return [];
  const r = st.round, out = [], y = (st.season - 2027) % 4;
  if (st.ntDateDone !== st.season * 100 + r) {
    const d = eliDayThisRound(st, r);
    if (d >= 0) { let E = st.ntc.eli; if (!E || (y === 0 && d === 0 && E.md >= 18)) E = eliNew(st); if (E.md === d && E.days[d]) E.days[d].forEach(([h, a]) => out.push({ key: "NT_ELI", h, a, ko: false, fase: `rodada ${d + 1}` })); }
    const slot = SLOT_ROUND.indexOf(r);
    if (slot >= 0) Object.values(st.ntc.quals || {}).forEach(Q => { if (Q.season === st.season && !Q.done && slot - Q.slot0 === Q.md && Q.days[Q.md]) Q.days[Q.md].forEach(([h, a]) => out.push({ key: "NT_" + Q.key, h, a, ko: false, fase: `rodada ${Q.md + 1}` })); });
  }
  for (const T of ntToursDue(st)) {
    if (T.step < 3) T.groups.forEach((g, gi) => (roundRobin(g)[T.step] || []).forEach(([h, a]) => out.push({ key: "NT_" + T.key, h, a, ko: false, fase: `grupo ${"ABCDEFGHIJKL"[gi]} · ${T.step + 1}ª rodada` })));
    else { const pairs = tourNextPairs(T); pairs.forEach(([h, a]) => out.push({ key: "NT_" + T.key, h, a, ko: true, fase: tourPhaseName(pairs.length) })); }
  }
  return out;
}
function ntBreakDue(st) { return ntDayPlan(st).length > 0; }
function ntDay(st) {
  const r = st.round, y = (st.season - 2027) % 4, dk = st.season * 100 + r;
  if (st.ntDateDone !== dk) {
    st.ntDateDone = dk;
    const d = eliDayThisRound(st, r);
    if (d >= 0) {
      if (!st.ntc.eli || (y === 0 && d === 0 && st.ntc.eli.md >= 18)) st.ntc.eli = eliNew(st);
      const E = st.ntc.eli;
      if (E.md === d && E.days[d]) { ntInject(st, E.teams); E.days[d].forEach(([h, a]) => E.res.push(ntPlay(st, h, a, "NT_ELI", false))); E.md++; ntEject(st); }
    }
    const slot = SLOT_ROUND.indexOf(r);
    if (slot >= 0) Object.values(st.ntc.quals || {}).forEach(Q => { if (Q.season === st.season) qualPlay(st, Q, slot); });
  }
  for (const T of ntToursDue(st)) {
    const alive = tourAlive(T); ntInject(st, alive.length ? alive : T.teams);
    ntAway(st, T); tourStep(st, T); ntEject(st);
    if (T.done) { ntAway(st, T, true); ntChampion(st, T); }
    else ntAway(st, T);
  }
  NT_PRE = {}; recoverRound(st);
}
// próximos compromissos das seleções nesta temporada: [rodada, nome]
function ntEvents(st) {
  if (!st.ntc) return [];
  const y = (st.season - 2027) % 4, hasQ = Object.values(st.ntc.quals || {}).some(Q => Q.season === st.season), ev = [];
  ELI_ROUNDS.forEach(([a]) => { if (y !== 3 || hasQ) ev.push([a, "data FIFA (eliminatórias)"]); });
  const T = Object.values(st.ntc.tours || {}).filter(t => t.season === st.season);
  if (T.length) ev.push([TOUR_START, T.map(t => ntKeyName(t.key)).join(", ")]);
  return ev.sort((a, b) => a[0] - b[0]);
}
// convite chega 3 rodadas antes do compromisso; quem recusa recebe nova chance no próximo (até 3 por temporada)
function ntOfferRound(st) {
  if (!st.nt || st.ntCoach || st.ntOffers || st.ntRenew || isPresidente(st) || (st.ntOfferN || 0) >= 3) return;
  const e = ntEvents(st).find(([R]) => R - st.round === 3); if (!e) return;
  const rep = coachRep(st), taken = new Set(Object.values(st.nt).filter(n => n.coach === "user").map(n => n.code));
  const cands = NTL.map(x => x[0]).filter(c => !taken.has(c)).filter(c => { const pos = st.ntRank[c].pos; return pos >= Math.max(1, 60 - rep * 0.9) && pos <= 73; });
  const good = userPos(st) <= 4 || (st.board && st.board.conf >= 70);
  if (!cands.length || !(good || (st.ntOfferN || 0) > 0 || Math.random() < 0.5)) return;
  st.ntOffers = shuffle(cands).sort((a, b) => st.ntRank[a].pos - st.ntRank[b].pos).slice(0, 2);
  st.ntOfferN = (st.ntOfferN || 0) + 1; st.ntOfferWhen = `Próximo compromisso: ${e[1]}, a partir da rodada ${e[0] + 1}.`;
  st.news.unshift(`🌎 Convite para treinar ${st.ntOffers.map(c => NT_NAME[c]).join(" ou ")}. ${st.ntOfferWhen}`);
}
// convocados ficam fora dos clubes enquanto a seleção está viva no torneio
function ntAway(st, T, clear) {
  Object.values(st.players).forEach(p => { if (p.ntAway === T.key) delete p.ntAway; });
  if (clear || T.done) return;
  for (const c of tourAlive(T)) ntSquad(st, c).forEach(id => { const p = st.players[id]; if (p) p.ntAway = T.key; });
}
function ntChampion(st, T) {
  const name = ntKeyName(T.key);
  st.ntc.hist.push({ season: st.season, key: T.key, champion: T.champion, vice: T.vice });
  const N = st.nt[T.champion]; N.titles[T.key] = (N.titles[T.key] || 0) + 1;
  { const H = humanNT(st, T.champion); if (H) { H.cst = H.cst || { j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, since: st.season, seasons: {}, nt: [] }; (H.cst.nt = H.cst.nt || []).push({ season: st.season, name: `${name} (${NT_NAME[T.champion]})` }); } }
  forEachMgr(st, () => { st.news.unshift(`🏆 ${NT_NAME[T.champion]} é campeã da ${name} ${st.season}!`); });
}
// ---------- começo de cada temporada ----------
function ntSeason(st) {
  if (!NTL.length) return;
  ntSetup(st); ntRanks(st);
  const y = (st.season - 2027) % 4, Y = st.season; st.ntc.tours = {}; st.ntc.quals = st.ntc.quals || {}; st.ntc.qual = st.ntc.qual || {};
  for (const k of Object.keys(st.ntc.quals)) if (st.ntc.quals[k].season !== Y) delete st.ntc.quals[k];
  const rankSort = list => [...list].sort((a, b) => st.ntRank[a].pos - st.ntRank[b].pos);
  const T = (key, teams, ng, ko) => { st.ntc.tours[key] = Object.assign(tourNew(st, key, teams, ng, ko), { season: Y }); };
  const uefa = confTeams("UEFA"), caf = confTeams("CAF"), afc = confTeams("AFC"), cc = confTeams("CONCACAF"), sa = confTeams("CONMEBOL");
  if (y === 0) {
    // Eliminatórias da Eurocopa: 6 grupos, turno único, 4 primeiros (24) vão à Euro do ano seguinte
    st.ntc.quals.EQ = qualNew(st, "EQ", seedGroups(st, uefa, 6), false, 0, 24);
    T("AFCON", rankSort(caf).slice(0, 16), 4, [8]); T("GOLD", rankSort(cc), 2, [4]); T("ASIA", rankSort(afc).slice(0, 4), 1, [2]);
  }
  if (y === 1) {
    const euro = st.ntc.qual.EURO && st.ntc.qual.EURO.length === 24 ? st.ntc.qual.EURO : rankSort(uefa).slice(0, 24);
    T("CA", [...sa, ...rankSort(cc).slice(0, 6)], 4, [8]); T("EURO", euro, 6, [16]);
    // Liga das Nações (Liga A): 16 melhores da Europa, 4 grupos, turno único nas datas FIFA do 2º semestre
    st.ntc.quals.UNL = qualNew(st, "UNL", seedGroups(st, rankSort(uefa).slice(0, 16), 4), false, 5, 4);
  }
  if (y === 2) {
    const hosts = ["ESP", "POR", "MAR"];
    const ue = uefa.filter(c => !hosts.includes(c)), ca = caf.filter(c => !hosts.includes(c));
    st.ntc.quals.WQE = qualNew(st, "WQE", seedGroups(st, ue, 7), false, 0, 14);
    st.ntc.quals.WQA = qualNew(st, "WQA", seedGroups(st, ca, 4), true, 0, 8);
    if (st.ntc.qual.UNL && st.ntc.qual.UNL.length === 4) { const w = st.ntc.qual.UNL; st.ntc.tours.UNLF = finalsNew(st, "UNLF", [[w[0], w[3]], [w[1], w[2]]]); }
    const last = st.ntc.hist.filter(h => h.season === Y - 1), ca1 = last.find(h => h.key === "CA"), eu1 = last.find(h => h.key === "EURO");
    if (ca1 && eu1) { st.ntc.tours.FIN = finalsNew(st, "FIN", [[ca1.champion, eu1.champion]]); st.ntc.tours.FIN.start = TOUR_START + 3; }
    T("AFCON", rankSort(caf).slice(0, 16), 4, [8]); T("GOLD", rankSort(cc), 2, [4]);
  }
  if (y === 3) { // Copa do Mundo: 48 seleções
    const hosts = Y === 2030 ? ["ESP", "POR", "MAR"] : [];
    const E = st.ntc.eli, saq = E && E.md >= 18 ? ntTable(E.teams, E.res).slice(0, 7).map(x => x.c) : rankSort(sa).slice(0, 7);
    const q = st.ntc.qual;
    let teams = [...new Set([...hosts, ...saq, ...(q.WQE || []), ...(q.WQA || []), ...afc, ...cc])];
    if (!q.WQE) teams.push(...rankSort(uefa).filter(c => !teams.includes(c)).slice(0, 14));
    if (!q.WQA) teams.push(...rankSort(caf).filter(c => !teams.includes(c)).slice(0, 8));
    const rest = rankSort(NTL.map(x => x[0]).filter(c => !teams.includes(c))); // repescagem: os melhores que sobraram
    while (teams.length < 48 && rest.length) teams.push(rest.shift());
    T("WC", teams.slice(0, 48), 12, [32]);
  }
  if (y === 0 && (!st.ntc.eli || st.ntc.eli.md >= 18)) st.ntc.eli = eliNew(st);
}
// fim de temporada: guarda quem se classificou para os torneios seguintes
function ntQualEnd(st) {
  const Q = st.ntc.quals || {}, q = st.ntc.qual = st.ntc.qual || {};
  if (Q.EQ && Q.EQ.season === st.season) q.EURO = qualWinners(Q.EQ, 24, 3);
  if (Q.UNL && Q.UNL.season === st.season) q.UNL = qualTables(Q.UNL).map(t => t[0].c);
  if (Q.WQE && Q.WQE.season === st.season) q.WQE = qualWinners(Q.WQE, 14, 1);
  if (Q.WQA && Q.WQA.season === st.season) q.WQA = qualWinners(Q.WQA, 8, 1);
}
// ---------- técnico de seleção: convites, renovação e demissão ----------
function coachRep(st) {
  const c = st.clubs[st.userClub]; if (!c) return 0;
  const titles = (st.career || []).reduce((s, x) => s + (x.titles ? x.titles.length : 0), 0);
  return (c.rep || 5) * 6 + titles * 4 + Math.max(0, (st.board ? st.board.conf : 50) - 50) / 5 + (st.season - 2027) * 1.5;
}
function ntGoal(st, code) { const p = st.ntRank[code] ? st.ntRank[code].pos : 40; return p <= 6 ? 4 : p <= 16 ? 8 : p <= 32 ? 16 : 32; } // até onde precisa chegar no torneio (nº de seleções vivas)
function ntReached(st, code) {
  // pior fase alcançada no último torneio do ciclo: 1 = campeã, 2 = final, 4 = semi, 8 = quartas...
  const T = Object.values(st.ntc.tours || {}).find(t => t.teams.includes(code) && t.season === st.season); if (!T) return null;
  if (T.champion === code) return 1; let alive = T.teams.length;
  T.kr.forEach(round => { if (round.some(x => x.h === code || x.a === code)) alive = round.length * 2; });
  if (T.vice === code) return 2; return alive;
}
function ntEndSeason(st) {
  if (!st.nt) return;
  ntQualEnd(st); ntRanks(st);
  forEachMgr(st, () => {
    st.ntOffers = null; st.ntRenew = null; st.ntOfferN = 0;
    if (st.ntCoach) {
      const code = st.ntCoach, reached = ntReached(st, code);
      if (st.ntUntil && st.season >= st.ntUntil) {
        const ok = reached == null || reached <= ntGoal(st, code);
        if (ok) st.ntRenew = { code, until: nextBig(st, st.season + 1), msg: reached ? `Meta cumprida (${reachedTxt(reached)}).` : "Bom trabalho no ciclo." };
        else { st.news.unshift(`A federação de ${NT_NAME[code]} não renovou seu contrato (${reachedTxt(reached)}).`); st.nt[code].coach = "ia"; st.ntCoach = null; st.ntSquad = null; }
      }
      return;
    }
    st.ntOfferN = 0;
  });
}
function nextBig(st, from) { for (let y = from; y < from + 5; y++) if (((y - 2027) % 4) === 1 || ((y - 2027) % 4) === 3) return y; return from + 2; }
function reachedTxt(r) { return r == null ? "sem torneio" : r === 1 ? "campeão" : r === 2 ? "vice-campeão" : r === 4 ? "semifinal" : r === 8 ? "quartas de final" : r === 16 ? "oitavas" : "eliminado cedo"; }
function acceptNT(st, code) {
  if (!st.nt || !st.nt[code] || st.nt[code].coach === "user") return { ok: false, msg: "Convite indisponível." };
  if (st.ntCoach) st.nt[st.ntCoach].coach = "ia";
  st.ntCoach = code; st.nt[code].coach = "user"; st.ntUntil = nextBig(st, st.season + 1); st.ntOffers = null; st.ntSquad = null; st.ntFormation = st.ntFormation || "4-3-3";
  const msg = `Você é o novo técnico da seleção de ${NT_NAME[code]}, com contrato até ${st.ntUntil}. Continua também no seu clube.`; st.news.unshift(msg); return { ok: true, msg };
}
function answerNTRenew(st, yes) {
  const R = st.ntRenew; if (!R) return { ok: false }; st.ntRenew = null;
  if (yes) { st.ntUntil = R.until; const msg = `Contrato com a seleção de ${NT_NAME[R.code]} renovado até ${R.until}.`; st.news.unshift(msg); return { ok: true, msg }; }
  st.nt[R.code].coach = "ia"; st.ntCoach = null; st.ntSquad = null; const msg = `Você deixou a seleção de ${NT_NAME[R.code]}.`; st.news.unshift(msg); return { ok: true, msg };
}
function declineNT(st) { st.ntOffers = null; return { ok: true }; }
function leaveNT(st) { if (!st.ntCoach) return { ok: false }; const c = st.ntCoach; st.nt[c].coach = "ia"; st.ntCoach = null; st.ntSquad = null; const msg = `Você pediu demissão da seleção de ${NT_NAME[c]}.`; st.news.unshift(msg); return { ok: true, msg }; }
function setNTSquad(st, ids) { if (!st.ntCoach) return { ok: false }; const ok = ids.filter(id => st.players[id] && st.players[id].nat === st.ntCoach); if (ok.length < 18 || ok.length > 26) return { ok: false, msg: "Convoque de 18 a 26 jogadores." }; st.ntSquad = ok; return { ok: true, msg: `${ok.length} jogadores convocados.` }; }

// ----- Fim de temporada -----
function endSeason(st) {
  const tA = table(st, "A"), tB = table(st, "B");
  const summary = { season: st.season, champions: {}, up: {}, down: {}, cup: st.ko.CDB && st.ko.CDB.champion, sup: st.ko.SUP && st.ko.SUP.champion };
  summary.champions.A = tA[0].id; summary.champions.B = tB[0].id;
  const downA = tA.slice(-4).map(x => x.id), downB = tB.slice(-4).map(x => x.id);
  const upB = st.ko.BPO && st.ko.BPO.done ? [tB[0].id, tB[1].id, ...koWinners(st.ko.BPO)] : tB.slice(0, 4).map(x => x.id);
  // Série C
  let downC = [];
  if (st.groups.C.length > 1) st.groups.C.forEach(g => downC.push(...table(st, "C", g).slice(-3).map(x => x.id)));
  else downC = table(st, "C").slice(-2).map(x => x.id);
  const upC = st.fixtures.C2 ? st.groups.C2.flatMap(g => table(st, "C2", g).slice(0, 2).map(x => x.id)) : table(st, "C").slice(0, 4).map(x => x.id);
  summary.champions.C = st.ko.CF && st.ko.CF.champion || upC[0];
  // Série D
  const upD = st.ko.DKO && st.ko.DKO.done ? [...koParticipants(st.ko.DKO, "Semifinal"), ...koWinners(st.ko.DPO)] : st.groups.D.map(g => table(st, "D", g)[0]).sort((x, y) => y.P - x.P).slice(0, 6).map(x => x.id);
  summary.champions.D = st.ko.DKO && st.ko.DKO.champion || upD[0];
  const per = []; forEachMgr(st, i => { per[i] = { club: st.userClub, oldDiv: st.clubs[st.userClub].div, userPos: userPos(st) }; });
  const uc = st.clubs[st.userClub], oldDiv = uc.div; summary.userPos = userPos(st); summary.userDiv = oldDiv; summary.per = per;
  st.lastInfo = { aChamp: tA[0].id, aRunner: tA[1].id, copaChamp: summary.cup, cChamp: summary.champions.C, dChamp: summary.champions.D,
    bRank: tB.map(x => x.id).filter(id => !upB.includes(id) && !downB.includes(id)) };
  const move = (ids, from, to) => ids.forEach(id => { if (!st.divisions[from].includes(id)) return; st.divisions[from] = st.divisions[from].filter(x => x !== id); st.divisions[to].push(id); st.clubs[id].div = to; });
  const W = worldEndSeason(st); summary.world = W.champs;
  summary.cont = contChampions(st); summary.reg = regChampions(st);
  st.lastInfo.cont = summary.cont; st.lastInfo.cup = summary.cup;
  st.lastTables = {}; ["A", ...WORLD_KEYS].forEach(K => { if (LG[K] && LG[K].t === 1 && st.fixtures[K] && worldChampion0(st, K)) st.lastTables[K] = worldChampion0(st, K); });
  { const CP = { LIB: 30000, SUL: 12000, UCL: 60000, UEL: 20000, UECL: 10000 }; for (const [k, id] of Object.entries(summary.cont)) if (CP[k] && st.clubs[id]) st.clubs[id].money += CP[k]; }
  move(downA, "A", "B"); move(upB, "B", "A"); move(downB, "B", "C"); move(upC, "C", "B"); move(downC, "C", "D"); move(upD, "D", "C");
  W.moves.forEach(([ids, from, to]) => move(ids, from, to));
  Object.assign(summary.up, { B: upB, C: upC, D: upD }); Object.assign(summary.down, { A: downA, B: downB, C: downC });
  const prize = { A: 30000, B: 6000, C: 1500, D: 400 }; // (estrangeiros já recebem em worldEndSeason)
  for (const [d, id] of Object.entries(summary.champions)) if (id) st.clubs[id].money += prize[d];
  forEachMgr(st, i => { const P = per[i], uc = st.clubs[st.userClub], oldDiv = P.oldDiv;
    const up = divRank(uc.div) < divRank(oldDiv), down = divRank(uc.div) > divRank(oldDiv);
    const champ = Object.values(summary.champions).includes(uc.id) || summary.cup === uc.id || Object.values(summary.world).includes(uc.id) || Object.values(summary.cont || {}).includes(uc.id) || Object.entries(summary.reg || {}).some(([k, id]) => id === uc.id && !k.startsWith("E_"));
    st.board.conf = clamp(Math.round(st.board.conf * 0.5 + 30 + (up ? 25 : 0) + (champ ? 25 : 0) - (down ? 30 : 0)), 5, 100);
    P.jobOffers = !isPresidente(st) && (champ || up || P.userPos <= 3) ? jobOffers(st, uc, true).slice(0, 2) : [];
    P.leaving = []; P.loansBack = [];
  });
  const loansBack = returnLoans(st);
  Object.entries(loansBack).forEach(([cid, names]) => { const i = mgrIdx(st, cid); if (i >= 0) per[i].loansBack = names; });
  Object.values(st.players).forEach(p => {
    if (p.v || !p.club || p.ct > st.season) return;
    if (p.pre && st.clubs[p.pre.club] && p.pre.club !== p.club) { const P = p.pre; delete p.pre; const from = p.club; movePlayer(st, p.id, P.club); p.sal = P.sal; p.ct = st.season + P.years; const i = mgrIdx(st, P.club); if (i >= 0) per[i].arrivals = (per[i].arrivals || []).concat(p.n); if (isHuman(st, from)) per[mgrIdx(st, from)].leaving.push(p.n); return; }
    if (isHuman(st, p.club)) { per[mgrIdx(st, p.club)].leaving.push(p.n); movePlayer(st, p.id, null); }
    else if (Math.random() < 0.75 && p.a < 36) p.ct = st.season + rint(1, 3);
    else movePlayer(st, p.id, null);
  });
  Object.values(st.players).forEach(p => { if (!p.v && p.club && p.a >= 34 && isHuman(st, p.club) && p.ct > st.season && Math.random() < (p.a - 33) * 0.12) { const M = mgrData(st, p.club); M.retireReq = M.retireReq || []; if (!M.retireReq.includes(p.id)) M.retireReq.push(p.id); } });
  Object.values(st.players).forEach(p => { if (!p.v && p.a >= 34 && !(p.club && isHuman(st, p.club)) && Math.random() < (p.a - 33) * 0.16 * (p.f >= 80 ? 0.6 : 1)) rebirth(st, p); });
  Object.values(st.players).forEach(p => {
    p.peak = Math.max(p.peak || 0, p.f); p.a++; p.inj = 0; p.sus = 0; p.yc = 0; delete p.rs; delete p.rn; delete p.mvp; delete p.ycc; delete p.ss; delete p.cond; delete p.susWhy;
    { const M = !p.v && p.a <= 24 && mgrData(st, p.club); if (M && M.inv) p.f = clamp(p.f + Math.floor((p.base ? M.inv.base : M.inv.ct) / 2), 30, p.base && p.pot ? Math.max(p.pot, p.f) : 95); }
    if (!p.v) { const d = p.a <= 21 ? rint(1, 5) : p.a <= 25 ? rint(0, 3) : p.a <= 30 ? rint(-1, 1) : p.a <= 33 ? rint(-3, 0) : rint(-5, -1); p.f = clamp(p.f + d, 30, 95); }
    { const dv = p.club && st.clubs[p.club] ? st.clubs[p.club].div : null; p.val = playerValue(p, dv); p.sal = playerSalary(p, dv); }
  });
  // os 10 melhores livres (força 68+) vão a leilão no começo da temporada; os outros a IA pode contratar direto
  const toAuction = new Set(st.free.map(id => st.players[id]).filter(p => p && !p.v && !p.retired && p.f >= 68).sort((a, b) => b.f - a.f).slice(0, 10).map(p => p.id));
  const pool = {}; POS_ORDER.forEach(pos => pool[pos] = st.free.map(id => st.players[id]).filter(p => p && p.p === pos && !toAuction.has(p.id) && !p.retired).sort((a, b) => b.f - a.f));
  for (const c of shuffle(Object.values(st.clubs))) {
    if (isHuman(st, c.id)) continue;
    for (const pos of POS_ORDER) {
      const vac = c.pids.filter(id => st.players[id].v && st.players[id].p === pos).length;
      for (let i = 0; i < vac; i++) { const lst = pool[pos], j = lst.findIndex(p => p.f <= DIV_BASE[c.div] + 14 && (p.f >= DIV_BASE[c.div] - 12 || i > 0)); if (j < 0) break; const fp = lst.splice(j, 1)[0]; fp.ct = st.season + 1 + rint(1, 2); movePlayer(st, fp.id, c.id); }
    }
  }
  forEachMgr(st, () => freezeSeason(st));
  st.history.push({ season: summary.season, A: summary.champions.A, B: summary.champions.B, C: summary.champions.C, D: summary.champions.D, cup: summary.cup, sup: summary.sup, w: summary.world, ct: summary.cont, rg: summary.reg, rgn: Object.fromEntries((st.regs || []).map(d => [d.key, d.name])), user: st.userClub, pos: summary.userPos, div: oldDiv, per: per.map((P, i) => ({ club: P.club, pos: P.userPos, div: P.oldDiv, coach: st.mgrs ? (i === st.cur ? st.coach : st.mgrs[i].coach) : st.coach })) });
  seasonYouth(st);
  ntEndSeason(st);
  aiMarket(st);
  forEachMgr(st, () => { const el = presidentElection(st); if (el) summary.election = el; });
  st.legacy = false; st.season++; setupSeason(st); forEachMgr(st, () => { st.expected = expectedPos(st, st.userClub); if (!st.mgrs && isCareer(st)) { if (isTecnico(st)) { setBudget(st); boardWorks(st); st.tickets = 1; const c = st.clubs[st.userClub]; c.tk = refTicket(c); c.sp = refSocio(c); } } if (!st.mgrs) sponsorSeason(st); });
  if (!st.mgrs) st.preseason = { week: 1, of: 4 };
  const me = per[st.mgrs ? st.cur : 0]; Object.assign(summary, { jobOffers: me.jobOffers, leaving: me.leaving, loansBack: me.loansBack });
  return summary;
}

// ----- Escalação -----
let NT_MATCH = false; // em jogo de seleção, o convocado está disponível
function available(p) { return p && !p.inj && !p.sus && !(p.ntAway && !NT_MATCH); }
// ----- Condição física (0-100): cai ao jogar, recupera a cada rodada; pesa na força e nas lesões -----
function cond(p) { return p.cond == null ? 100 : p.cond; }
function condFactor(p) { return 0.78 + 0.22 * cond(p) / 100; }
function mor(p) { return p.mor == null ? 70 : p.mor; }
function effF(p) { return p.f * condFactor(p) * (0.96 + 0.08 * mor(p) / 100) + (p.afast ? -30 : 0); }
// desgaste de um jogo inteiro pela idade: jovem cansa pouco, veterano cansa mais
function ageDrain(a) { return a <= 23 ? 8 : a <= 28 ? 9 : a <= 31 ? 11 : a <= 33 ? 13 : 15; }
function drainMatch(st, m) {
  const mins = {}; m.played.forEach(id => { mins[id] = 90; });
  m.ev.forEach(e => { if (e.t === "sub") { mins[e.p] = Math.max(0, 90 - e.m); mins[e.p2] = Math.min(mins[e.p2] ?? 90, e.m); } if ((e.t === "red" || e.t === "inj") && mins[e.p] != null) mins[e.p] = Math.min(mins[e.p], e.m); });
  for (const [id, mn] of Object.entries(mins)) { const p = st.players[id]; if (!p || p.v) continue;
    const s = m.S[p.club], mark = s ? s.mark : "mod", base = ageDrain(p.a) + (mark === "duro" ? 2.5 : mark === "leve" ? -1.5 : 0) + (s && s.post === "of" ? 1 : 0) - (p.p === "G" ? 6 : 0);
    p.cond = clamp(Math.round(cond(p) - base * mn / 90), 20, 100); if (mn > 0) p.lastPlayed = st.round; }
}
// moral de cada jogador dos clubes dos técnicos: joga e vai bem → sobe; encosta no banco → reclama
function moraleRound(st, r) {
  for (const cid of humanClubs(st)) { const c = st.clubs[cid]; if (!c) continue;
    const real = c.pids.map(id => st.players[id]).filter(p => !p.v && !p.base), fs = real.map(p => p.f).sort((a, b) => b - a), top = fs[Math.min(13, fs.length - 1)] || 0;
    for (const p of real) { let d = 0;
      if (p.afast) { p.afast--; if (!p.afast) delete p.afast; }
      if (p.lr === r) d += 1 + (p.lastR >= 7.5 ? 2 : p.lastR >= 6.5 ? 1 : p.lastR < 5.5 ? -1 : 0);
      else if (r - (p.lr ?? -1) > 3 && p.f >= top && !p.inj) d -= 3;
      else d += mor(p) < 65 ? 1 : 0;
      p.mor = clamp(mor(p) + d, 5, 100);
      if (p.mor < 30 && !p.unhappy) { p.unhappy = true; const M = mgrData(st, cid); if (M && M.news) M.news.unshift(`${p.n} está insatisfeito com a falta de oportunidades e pensa em sair.`); }
      if (p.mor >= 45 && p.unhappy) delete p.unhappy; } }
}
// ----- Nome da lesão conforme o lance e a gravidade -----
function injName(e) {
  const v = e.sev || 1;
  if (e.kind === "muscular") return v <= 1 ? "desconforto muscular" : v <= 3 ? "estiramento na coxa" : v <= 6 ? "lesão muscular de grau 2" : "lesão muscular grave";
  return v <= 1 ? "contusão" : v <= 3 ? "entorse no tornozelo" : v <= 6 ? "lesão no joelho" : "ruptura de ligamento";
}
// ----- Janela de transferências: começo da temporada (rodadas 1 a 7) e meio do ano (rodadas 19 a 24) -----
const WINDOWS = [[0, 6], [18, 23]];
// mercado aberto o ano todo: compra, venda e empréstimo a qualquer momento
function windowOpen(st) { return true; }
function windowInfo(st) {
  if (st.preseason) return { open: true, txt: `Período de transferências: semana ${st.preseason.week} de ${st.preseason.of}` };
  if (windowOpen(st)) return { open: true, txt: "Mercado aberto: dá para comprar, vender e emprestar a qualquer momento" };
  if (windowOpen(st)) { const w = WINDOWS.find(([a, b]) => st.round >= a && st.round <= b); return { open: true, txt: `Janela aberta até a rodada ${w[1] + 1}` }; }
  const nx = WINDOWS.find(([a]) => a > st.round); return { open: false, txt: nx ? `Janela fechada: reabre na rodada ${nx[0] + 1}` : "Janela fechada: reabre na próxima temporada" };
}
// ----- Pré-contrato: jogador no último ano de contrato assina agora e chega no fim da temporada, sem custo de transferência -----
function canPre(st, p) { return p && !p.v && p.club && p.club !== st.userClub && !isHuman(st, p.club) && p.ct <= st.season && !p.pre && !p.base; }
function preContract(st, pid, terms) {
  const p = st.players[pid]; if (!canPre(st, p)) return { ok: false, msg: "Esse jogador não pode assinar pré-contrato." };
  p.pre = { club: st.userClub, sal: terms.sal, years: terms.years };
  return { ok: true, msg: `${p.n} assinou pré-contrato: chega ao ${st.clubs[st.userClub].name} no fim da temporada.` };
}
// ----- Leilão de jogadores livres de destaque: vários clubes dão lances de luvas; o maior leva -----
function auctionable(st, p) { return p && !p.club && !p.v && !p.retired && p.f >= 68; }
function openAuctions(st) {
  st.auctions = st.auctions || {};
  st.free.map(id => st.players[id]).filter(p => auctionable(st, p) && !st.auctions[p.id]).sort((a, b) => b.f - a.f).slice(0, 10)
    .forEach(p => { st.auctions[p.id] = { ends: st.round + 2, bids: {}, min: Math.max(20, Math.round(Math.max(p.sal * 3, p.val * 0.2) / 10) * 10) }; });
}
function placeBid(st, pid, amount) {
  const A = st.auctions && st.auctions[pid], me = st.clubs[st.userClub]; if (!A) return { ok: false, msg: "Leilão encerrado." };
  const top = Math.max(A.min, ...Object.values(A.bids));
  if (amount <= top) return { ok: false, msg: `O lance precisa passar de R$ ${fmtMoney(top)}.` };
  if (me.money < amount) return { ok: false, msg: "Caixa insuficiente para esse lance." };
  A.bids[st.userClub] = amount; return { ok: true, msg: `Lance de R$ ${fmtMoney(amount)} registrado por ${st.players[pid].n}.` };
}
function auctionRound(st) {
  if (!st.auctions) return;
  for (const [pid, A] of Object.entries(st.auctions)) {
    const p = st.players[pid]; if (!p || p.club) { delete st.auctions[pid]; continue; }
    // clubes da IA interessados dão lances a cada rodada
    const cur = Math.max(A.min, ...Object.values(A.bids));
    const ai = Object.values(st.clubs).filter(c => !isHuman(st, c.id) && c.money > cur * 4 && Math.abs(DIV_BASE[c.div] + 6 - p.f) < 10 && c.pids.length < 34);
    if (ai.length && Math.random() < 0.7) { const c = pick(ai); A.bids[c.id] = Math.round(cur * rnd(1.08, 1.35) / 10) * 10; }
    if (st.round < A.ends) continue;
    const win = Object.entries(A.bids).sort((a, b) => b[1] - a[1]).find(([cid, v]) => st.clubs[cid] && st.clubs[cid].money >= v && st.clubs[cid].pids.length < 40);
    delete st.auctions[pid];
    if (!win) continue;
    const [cid, v] = win, c = st.clubs[cid]; c.money -= v; p.sal = playerSalary(p, c.div); p.ct = st.season + (p.a >= 31 ? 1 : 2); movePlayer(st, p.id, cid);
    const M = mgrData(st, cid); if (M && M.news) M.news.unshift(`Leilão: ${p.n} é do ${c.name} por luvas de R$ ${fmtMoney(v)}.`);
    Object.keys(A.bids).filter(x => x !== cid).forEach(x => { const N = mgrData(st, x); if (N && N.news) N.news.unshift(`Leilão: ${p.n} foi para o ${c.name} (lance de R$ ${fmtMoney(v)}).`); });
  }
}
// ----- Mercado da IA no fim da temporada: clube com vaga "a definir" compra de quem tem jogador sobrando -----
function aiMarket(st) {
  const market = { G: [], L: [], Z: [], M: [], F: [] };
  for (const c of Object.values(st.clubs)) {
    if (isHuman(st, c.id)) continue;
    const by = { G: [], L: [], Z: [], M: [], F: [] };
    c.pids.forEach(id => { const p = st.players[id]; if (p && !p.v && !p.base && !p.loan && !p.pre) by[p.p].push(p); });
    for (const pos of POS_ORDER) by[pos].sort((a, b) => b.f - a.f).slice(MIN_POS[pos]).forEach(p => market[pos].push(p));
    // garotos da base com 19+ anos que já têm força de profissional também podem ser negociados
    c.pids.forEach(id => { const p = st.players[id]; if (p && p.base && !p.v && p.a >= 19) market[p.p].push(p); });
  }
  for (const pos of POS_ORDER) market[pos].sort((a, b) => b.f - a.f);
  const buyers = shuffle(Object.values(st.clubs).filter(c => !isHuman(st, c.id)));
  for (const c of buyers) {
    for (const vid of [...c.pids]) { const v = st.players[vid]; if (!v || !v.v) continue;
      const lo = (DIV_BASE[c.div] || 60) - 8, hi = (DIV_BASE[c.div] || 60) + 8, M = market[v.p];
      const i = M.findIndex(p => p.club !== c.id && p.club && p.f <= hi && p.f >= lo && p.val <= c.money * 0.35);
      if (i < 0) continue;
      const p = M.splice(i, 1)[0], seller = st.clubs[p.club]; c.money -= p.val; seller.money += p.val;
      p.base = false; movePlayer(st, p.id, c.id); p.sal = playerSalary(p, c.div); p.ct = Math.max(p.ct, st.season + rint(1, 3));
    }
  }
}
// ----- Nova geração: quem se aposenta volta como garoto da base (mesmo nome), com força de base
// um pouco acima da média se foi craque, e potencial para crescer até perto do que já foi -----
function rebirth(st, p) {
  // volta para o clube que o revelou (no começo do jogo, o clube em que ele estava; depois, a base onde renasceu)
  const peak = Math.max(p.peak || 0, p.f), from = (p.orig && st.clubs[p.orig] ? p.orig : null) || p.club || p.lastClub;
  let c = from && st.clubs[from];
  if (!c) { const cands = Object.values(st.clubs).filter(x => x.pids.length < 40); c = pick(cands); }
  // tira do clube atual / da lista de livres
  if (p.club) { const o = st.clubs[p.club]; o.pids = o.pids.filter(x => x !== p.id); fillVacancies(st, o); if (p.club === st.userClub) { if (st.lineup) st.lineup = st.lineup.filter(x => x !== p.id); if (st.bench) st.bench = st.bench.filter(x => x !== p.id); } }
  else st.free = st.free.filter(x => x !== p.id);
  if (st.auctions) delete st.auctions[p.id];
  const M = mgrData(st, c.id), academy = M && M.inv ? (M.inv.base || 1) : 2;
  p.a = peak >= 85 ? 16 : peak >= 80 ? rint(16, 17) : peak >= 72 ? rint(17, 18) : rint(18, 19); // craque volta mais novo: mais tempo para crescer
  // começa como garoto de base: força baixa (no máximo 38, só para quem foi muito craque), mas com potencial alto
  p.f = clamp(Math.round(15 + (peak - 60) * 0.65 + rint(-2, 2)), 12, 38);
  p.pot = clamp(Math.round(peak + rint(-4, 6) + academy - 2), p.f + 20, 95); p.peak = p.f;
  p.club = c.id; p.base = true; p.ct = st.season + 3; p.sal = Math.max(1, Math.round(playerSalary(p, c.div) * 0.5));
  p.inj = 0; p.sus = 0; p.yc = 0; p.j = 0; p.g = 0; p.gc = 0; p.gt = 0;
  ["cond", "mor", "unhappy", "afast", "ycc", "ss", "susWhy", "rs", "rn", "mvp", "lastR", "lr", "pre", "loan", "injName", "retired", "lastClub"].forEach(k => delete p[k]);
  p.reb = (p.reb || 0) + 1; p.orig = c.id; p.num = freeNumber(st, c, p.p); c.pids.push(p.id);
  if (M && M.news) M.news.unshift(`🌱 Nova geração: ${p.n} (${p.a} anos, força ${p.f}) chega à base do ${c.name}.`);
  return c.id;
}
// ----- Aposentadoria pedida pelo jogador e rescisão de contrato -----
function remainingWages(st, p) { return p.sal * 12 * Math.max(0, p.ct - st.season) + Math.round(p.sal * 12 * Math.max(0, 1 - st.round / Math.max(1, st.totalRounds || 38))); }
function answerRetire(st, pid, accept) {
  const p = st.players[pid]; st.retireReq = (st.retireReq || []).filter(x => x !== pid);
  if (!p || p.club !== st.userClub) return { ok: false };
  if (!accept && Math.random() < 0.5) { p.mor = clamp(mor(p) - 10, 5, 100); const msg = `${p.n} aceitou adiar a aposentadoria e segue no elenco.`; st.news.unshift(msg); return { ok: true, msg, stays: true }; }
  const save = remainingWages(st, p), name = p.n;
  const msg = `${name} se aposentou${accept ? "" : " (não quis adiar)"}. O clube deixa de pagar R$ ${fmtMoney(save)} em salários até o fim do contrato.`;
  rebirth(st, p);
  st.news.unshift(msg); return { ok: true, msg };
}
function rescindCost(st, p) { return Math.round(remainingWages(st, p) * 0.5 / 10) * 10; }
function rescindPlayer(st, pid) {
  const p = st.players[pid], c = st.clubs[st.userClub]; if (!p || p.club !== c.id || p.v) return { ok: false, msg: "Jogador indisponível." };
  const fee = rescindCost(st, p); if (c.money < fee) return { ok: false, msg: `Caixa insuficiente: a multa é de R$ ${fmtMoney(fee)}.` };
  c.money -= fee; finAdd(st, "other", -fee); movePlayer(st, p.id, null);
  if (st.lineup) st.lineup = st.lineup.filter(x => x !== p.id); if (st.bench) st.bench = st.bench.filter(x => x !== p.id);
  const msg = `Contrato de ${p.n} rescindido: multa de R$ ${fmtMoney(fee)} (50% dos salários que faltavam).`; st.news.unshift(msg); return { ok: true, msg };
}
// decisão do técnico após uma expulsão
function punishPlayer(st, pid, kind) {
  const p = st.players[pid], c = p && st.clubs[p.club]; if (!p || p.club !== st.userClub) return { ok: false };
  st.discipline = (st.discipline || []).filter(x => x.pid !== pid);
  const F = { adv: [0, -3, "Advertido"], m10: [0.1, -8, "Multado em 10% do salário"], m20: [0.2, -14, "Multado em 20% do salário"], m40: [0.4, -22, "Multado em 40% do salário"], afast: [0, -12, "Afastado por 1 rodada"] }[kind];
  if (!F) return { ok: false };
  const fine = Math.round(p.sal * F[0]); if (fine) { c.money += fine; finAdd(st, "other", fine); }
  p.mor = clamp(mor(p) + F[1], 5, 100); if (kind === "afast") p.afast = 2;
  if (st.mood) st.mood.elenco = clamp(st.mood.elenco + (kind === "adv" ? 1 : kind === "m40" || kind === "afast" ? -2 : 0), 0, 100);
  if (st.board && (kind === "m20" || kind === "m40")) st.board.conf = clamp(st.board.conf + 1, 0, 100);
  const fk = k => k >= 1000 ? "R$ " + (k / 1000).toFixed(1).replace(".", ",") + " mi" : "R$ " + k + " mil";
  const msg = `${F[2]}: ${p.n}${fine ? ` (${fk(fine)} para o caixa)` : ""}.`; st.news.unshift(msg); return { ok: true, msg };
}
// recuperação entre uma rodada e outra: tira uma parte do cansaço (k) mais um tanto fixo (fl), pela idade.
// Jogo inteiro e nada mais: até 23 anos volta 100%, 24-28 ~99%, 29-31 ~98-99%, 32-33 ~98%, 34+ ~97%.
// Quem não jogou descansa: recupera bem mais (de 70% volta a 100% em uma ou duas rodadas).
function ageRecK(a) { return a <= 23 ? [0.85, 5] : a <= 28 ? [0.82, 2] : a <= 31 ? [0.78, 2] : a <= 33 ? [0.78, 2.5] : [0.75, 2.5]; }
function recoverRound(st) {
  for (const p of Object.values(st.players)) { if (p.v || p.cond == null || p.cond >= 100) continue;
    const M = p.club && mgrData(st, p.club), inv = M && M.inv, rest = p.lastPlayed !== st.lastRound;
    let [k, fl] = ageRecK(p.a); fl += inv ? ((inv.ct || 1) - 1) * 0.5 + ((inv.dm || 1) - 1) * 0.3 : 0.5;
    if (rest) { k = Math.min(0.95, k + 0.2); fl += 5; }
    const d = Math.max(0, (100 - p.cond) * (1 - k) - fl);
    p.cond = Math.round(100 - d); if (p.cond >= 100) delete p.cond; }
}
function bestLineup(st, clubId, formation) {
  const f = FORMATIONS[formation] || FORMATIONS["4-4-2"];
  const pls = st.clubs[clubId].pids.map(id => st.players[id]).filter(p => available(p) && !p.base).sort((a, b) => effF(b) - effF(a) || b.f - a.f);
  const used = new Set(), xi = [];
  for (const pos of POS_ORDER) pls.filter(p => p.p === pos && !used.has(p.id)).slice(0, f[pos]).forEach(p => { used.add(p.id); xi.push(p.id); });
  // completa com posição parecida (lateral <-> zagueiro) antes de qualquer outra
  for (const [pos, alt] of [["L", "Z"], ["Z", "L"]]) { const falta = f[pos] - xi.filter(id => st.players[id].p === pos).length; pls.filter(p => p.p === alt && !used.has(p.id)).slice(0, Math.max(0, falta)).forEach(p => { used.add(p.id); xi.push(p.id); }); }
  pls.filter(p => !used.has(p.id) && p.p !== "G").slice(0, 11 - xi.length).forEach(p => { used.add(p.id); xi.push(p.id); });
  return xi;
}
// usa a escalação do usuário; quem está lesionado/suspenso (ou posição vaga) é trocado pelo melhor
// disponível da mesma função, no mesmo lugar do campo. Goleiro só entra no lugar de goleiro.
const ROLE_ALT = { G: [], L: ["Z", "M"], Z: ["L", "M"], M: ["F", "L", "Z"], F: ["M"] };
function fillLineup(st, clubId) {
  const M = mgrData(st, clubId), club = st.clubs[clubId], P = id => st.players[id];
  const tac = {}, changes = [], slots = [];
  const ok = id => P(id) && P(id).club === clubId && available(P(id)) && !P(id).base;
  let xi = M.lineup.filter(ok);
  xi.forEach(id => { if (M.tactic && M.tactic[id]) tac[id] = M.tactic[id]; });
  M.lineup.filter(id => !xi.includes(id) && P(id)).forEach(id => { const q = M.tactic && M.tactic[id]; slots.push({ out: id, q, r: q ? roleAt(q.x, q.y) : P(id).p }); });
  (M.vac || []).forEach(v => { if (!slots.some(s => s.out === v.p)) slots.push({ out: v.p, q: { x: v.x, y: v.y }, r: roleAt(v.x, v.y) }); });
  const pool = () => club.pids.map(P).filter(p => ok(p.id) && !xi.includes(p.id)).sort((a, b) => effF(b) - effF(a));
  for (const s of slots) {
    if (xi.length >= 11) break;
    const pl = pool(); let r = pl.find(p => p.p === s.r);
    for (const alt of ROLE_ALT[s.r] || []) if (!r) r = pl.find(p => p.p === alt);
    if (!r && s.r !== "G") r = pl.find(p => p.p !== "G");
    if (!r) continue;
    xi.push(r.id); if (s.q) tac[r.id] = { x: s.q.x, y: s.q.y }; changes.push({ out: s.out, in: r.id });
  }
  const hasG = () => xi.some(id => P(id).p === "G");
  while (xi.length < 11) { const pl = pool(), r = (!hasG() && pl.find(p => p.p === "G")) || pl.find(p => p.p !== "G"); if (!r) break; xi.push(r.id); changes.push({ out: null, in: r.id }); }
  return { on: xi.slice(0, 11), tac, changes };
}
function getLineup(st, clubId) {
  const M = mgrData(st, clubId);
  if (!M || !M.lineup) return bestLineup(st, clubId, M ? M.formation : "4-4-2");
  return fillLineup(st, clubId).on;
}
function teamStrength(st, xi, formation, posture = "eq", missing = 0) {
  const f = FORMATIONS[formation] || FORMATIONS["4-4-2"];
  const by = { G: [], L: [], Z: [], M: [], F: [] }, tb = { att: 0, mid: 0, def: 0 };
  xi.forEach(id => { const p = st.players[id]; if (!p) return; by[p.p].push(effF(p)); (p.tr || []).forEach(t => { const k = TRAIT_LINE[t]; if (k) tb[k] += 0.45; }); });
  let penalty = 0;
  for (const pos of ["G", "M", "F"]) { const extra = by[pos].length - f[pos]; if (extra > 0) penalty += extra; }
  const defExtra = by.L.length + by.Z.length - f.L - f.Z; if (defExtra > 0) penalty += defExtra;
  else penalty += Math.abs(by.L.length - f.L) * 0.4; // zagueiro improvisado na lateral (ou o contrário)
  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 30;
  const g = by.G.length ? Math.max(...by.G) : 30, defs = [...by.L, ...by.Z];
  let def = avg(defs) * 0.75 + g * 0.25 + tb.def, mid = avg(by.M) + tb.mid, att = avg(by.F) * 0.6 + mid * 0.3 + (by.L.length ? avg(by.L) : 30) * 0.1 + tb.att;
  const bal = (f.F - 2) * 1.2 + (posture === "of" ? 3 : posture === "def" ? -3 : 0), pen = penalty * 1.5 + missing * 4;
  return { att: att + bal - pen, def: def - bal - pen, mid: mid - pen, all: (def + mid + att) / 3 - pen };
}
// ----- Posicionamento livre (campinho) -----
// x: 0 (esquerda) a 100 (direita); y: 0 (ataque) a 100 (próprio gol)
function roleAt(x, y) { if (y >= 86) return "G"; if (y >= 62) return (x < 24 || x > 76) ? "L" : "Z"; if (y >= 34) return "M"; return "F"; }
function rolesFromPos(pos, ids) { const r = {}; ids.forEach(id => { const p = pos[id]; r[id] = p ? roleAt(p.x, p.y) : null; }); return r; }
function formationName(roles) { const c = { L: 0, Z: 0, M: 0, F: 0 }; Object.values(roles).forEach(r => { if (c[r] != null) c[r]++; }); return `${c.L + c.Z}-${c.M}-${c.F}`; }
function defaultPositions(st, xi, formation) {
  const f = FORMATIONS[formation] || FORMATIONS["4-4-2"], P = id => st.players[id], pos = {};
  const left = [...xi], take = (pos_, n) => { const out = []; for (let i = 0; i < left.length && out.length < n; i++) if (P(left[i]).p === pos_) out.push(left.splice(i--, 1)[0]); return out; };
  const G = take("G", f.G), L = take("L", f.L), Z = take("Z", f.Z), M = take("M", f.M), F = take("F", f.F);
  const fill = (arr, n) => { while (arr.length < n && left.length) arr.push(left.shift()); };
  fill(G, f.G); fill(L, f.L); fill(Z, f.Z); fill(M, f.M); fill(F, f.F); while (left.length) M.push(left.shift());
  const row = (arr, y, x0 = 14, x1 = 86) => arr.forEach((id, i) => { pos[id] = { x: arr.length === 1 ? 50 : Math.round(x0 + (x1 - x0) * i / (arr.length - 1)), y }; });
  row(G, 93); row(Z, 76, Z.length === 1 ? 50 : 32, Z.length === 1 ? 50 : 68);
  L.forEach((id, i) => { pos[id] = { x: i % 2 === 0 ? 10 : 90, y: 70 }; });
  row(M, 50, 16, 84); row(F, 22, F.length === 3 ? 18 : 32, F.length === 3 ? 82 : 68);
  return pos;
}
// força pela função em campo (posição natural x função)
function fitFactor(nat, role) {
  if (nat === role) return 1; if (role === "G" || nat === "G") return 0.45;
  const near = { L: ["Z", "M"], Z: ["L"], M: ["L", "F", "Z"], F: ["M"] };
  return (near[role] || []).includes(nat) ? (nat === "Z" && role === "L" || nat === "L" && role === "Z" ? 0.93 : 0.88) : 0.75;
}
function teamStrengthRoles(st, ids, roles, posture = "eq", missing = 0) {
  const by = { G: [], L: [], Z: [], M: [], F: [] }, tb = { att: 0, mid: 0, def: 0 };
  ids.forEach(id => { const p = st.players[id], r = roles[id]; if (!p || !r) return; by[r].push(effF(p) * fitFactor(p.p, r)); (p.tr || []).forEach(t => { const k = TRAIT_LINE[t]; if (k) tb[k] += 0.45; }); });
  const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 30;
  const g = by.G.length ? Math.max(...by.G) : 25, defs = [...by.L, ...by.Z], nD = defs.length, nM = by.M.length, nF = by.F.length;
  // linhas com gente de menos ou de mais pesam
  const lineAdj = n => (n - 4) * 1.6;
  let def = avg(defs) * 0.75 + g * 0.25 + tb.def + lineAdj(nD) * 0.8, mid = avg(by.M) + tb.mid + (nM - 4) * 1.2;
  let att = avg(by.F) * 0.6 + mid * 0.3 + (by.L.length ? avg(by.L) : 30) * 0.1 + tb.att + (nF - 2) * 1.6;
  if (!by.G.length) def -= 12;
  const bal = posture === "of" ? 3 : posture === "def" ? -3 : 0, pen = missing * 4;
  return { att: att + bal - pen, def: def - bal - pen, mid: mid - pen, all: (def + mid + att) / 3 - pen };
}
// GOAL_EXP controla o peso da diferença de força; DAY_FORM é o "dia" de cada time (zebras acontecem)
let GOAL_EXP = 2.2, DAY_FORM = 0.25, GOAL_BASE = 1.13, GOAL_SOFT = 1.5;
function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function expGoals(sh, sa, home) {
  const ratio = (sh.att * 0.6 + sh.mid * 0.4) / (sa.def * 0.6 + sa.mid * 0.4);
  const L = Math.log(ratio), eff = Math.exp(L * GOAL_EXP / (1 + Math.abs(L) * GOAL_SOFT)); // diferença grande é "amortecida": o mais forte é favorito, mas não imbatível
  return clamp(GOAL_BASE * eff * (home ? 1.12 : 0.92), 0.25, 4.5);
}
function setGoalModel(o) { if (o.exp != null) GOAL_EXP = o.exp; if (o.form != null) DAY_FORM = o.form; if (o.base != null) GOAL_BASE = o.base; if (o.soft != null) GOAL_SOFT = o.soft; }
function pickWeighted(st, ids, w) {
  const arr = ids.map(id => st.players[id]); let tot = 0; arr.forEach(p => tot += w(p));
  let r = Math.random() * tot; for (const p of arr) { r -= w(p); if (r <= 0) return p; } return arr[arr.length - 1];
}
const SCORE_W = { G: 0.02, L: 0.5, Z: 0.65, M: 1.8, F: 4.2 }, CARD_W = { G: 0.2, L: 1.3, Z: 1.8, M: 1.3, F: 0.7 };
const TRAIT_LINE = { "Velocidade": "att", "Drible": "att", "Finalização": "att", "Cruzamento": "att", "Passe": "mid", "Armação": "mid", "Chute de longe": "mid", "Desarme": "def", "Marcação": "def", "Cabeceio": "def", "Saída do gol": "def", "Reflexo": "def" };
function scoreW(p) { let w = SCORE_W[p.p] * (p.f / 60); const t = p.tr || []; if (t.includes("Finalização")) w *= 1.5; if (t.includes("Cabeceio")) w *= 1.25; if (t.includes("Chute de longe")) w *= 1.3; return w; }

function autoBench(st, clubId, xi) {
  const pool = st.clubs[clubId].pids.map(id => st.players[id]).filter(p => available(p) && !p.base && !xi.includes(p.id)).sort((a, b) => (a.v ? 1 : 0) - (b.v ? 1 : 0) || b.f - a.f);
  const out = [], take = p => { if (p && !out.includes(p.id) && out.length < BENCH_SIZE) out.push(p.id); };
  take(pool.find(p => p.p === "G")); ["L", "Z", "M", "F"].forEach(pos => take(pool.find(p => p.p === pos && !out.includes(p.id))));
  pool.filter(p => p.p !== "G").forEach(take);
  return out;
}
// ----- Partida minuto a minuto -----
// cada competição tem sua contagem de cartões e suspensões
function compOf(key) {
  if (!key) return "A"; if (isContKey(key)) return contBase(key); if (isRegKey(key)) return String(key).replace(/_(KO|G)$/, "");
  const k = String(key).replace(/_(KO|F|PO|RPO|C2)$/, "");
  return ({ C2: "C", CF: "C", DKO: "D", DPO: "D", BPO: "B", APO: "A" })[k] || k;
}
function loadCards(st, clubIds, comp) {
  for (const cid of clubIds) { const c = st.clubs[cid]; if (!c) continue;
    for (const id of c.pids) { const p = st.players[id]; if (!p) continue; const ss = p.ss && p.ss[comp];
      p.sus = ss ? ss[0] : 0; if (ss && ss[1]) p.susWhy = ss[1]; else delete p.susWhy; p.yc = (p.ycc && p.ycc[comp]) || 0; } }
}
function saveCards(st, pids, comp) {
  for (const id of pids) { const p = st.players[id]; if (!p) continue;
    if (p.yc) (p.ycc = p.ycc || {})[comp] = p.yc; else if (p.ycc) { delete p.ycc[comp]; if (!Object.keys(p.ycc).length) delete p.ycc; }
    if (p.sus) (p.ss = p.ss || {})[comp] = [p.sus, p.susWhy || ""]; else if (p.ss) { delete p.ss[comp]; if (!Object.keys(p.ss).length) delete p.ss; } }
}
function susList(p) { return p.ss ? Object.entries(p.ss).map(([k, v]) => ({ comp: k, n: v[0], why: v[1] })) : []; }
function createMatch(st, h, a, ko, comp) {
  comp = comp || "A"; loadCards(st, [h, a], comp);
  const side = id => {
    const M = mgrData(st, id), user = !!M, form = user ? M.formation : "4-4-2", on = getLineup(st, id);
    let bench = user && M.bench ? M.bench.filter(pid => !on.includes(pid) && st.players[pid] && st.players[pid].club === id && available(st.players[pid])) : null;
    if (!bench || !bench.length) bench = autoBench(st, id, on);
    let pos = null;
    if (user) { pos = {}; const fl = M.lineup ? fillLineup(st, id).tac : {}, def = defaultPositions(st, on, form); on.forEach(pid => { pos[pid] = fl[pid] || (M.tactic && M.tactic[pid]) || def[pid]; }); }
    return { id, user, me: id === st.userClub, on, bench, form, pos, post: user ? M.posture : "eq", sty: user ? (M.style || "eq") : null, side: user ? (M.side || "todos") : null, mark: user ? (M.marking || "mod") : (Math.random() < 0.2 ? "duro" : "mod"), subs: MAX_SUBS, out: 0, yel: {} };
  };
  const blank = () => ({ posse: 0, fin: 0, alvo: 0, esc: 0, falta: 0, amar: 0, verm: 0 });
  const m = { h, a, ko: ko || null, stats: { [h]: blank(), [a]: blank() }, min: 0, hg: 0, ag: 0, ev: [], S: { [h]: side(h), [a]: side(a) }, played: [], needSub: null, done: false };
  m.played = [...m.S[h].on, ...m.S[a].on];
  if (!m.S[h].sty) m.S[h].sty = aiStyle(st, h, a); if (!m.S[a].sty) m.S[a].sty = aiStyle(st, a, h);
  m.unavail = [h, a].flatMap(id => st.clubs[id].pids.filter(pid => st.players[pid].sus > 0));
  m.comp = comp; recalc(st, m); return m;
}
// cansaço durante o jogo: depois dos 55 minutos em campo o veterano rende menos; até 23 anos quase não cai.
// Quem entrou no segundo tempo está com as pernas novas.
function ageFade(a) { return a <= 23 ? 0.15 : a <= 28 ? 0.5 : a <= 31 ? 1 : a <= 33 ? 1.6 : 2.3; }
function matchFade(st, m, s, cid) {
  if (!m.min || m.min < 56 || !s.on.length) return 0; const inAt = {};
  m.ev.forEach(e => { if (e.t === "sub" && e.c === cid) inAt[e.p] = e.m; });
  let sum = 0; s.on.forEach(id => { const p = st.players[id]; if (!p) return; const played = m.min - (inAt[id] || 0); sum += ageFade(p.a) * Math.min(1.4, Math.max(0, played - 55) / 35) * (p.p === "G" ? 0.3 : 1) * (1.15 - cond(p) / 100 * 0.3); });
  return Math.round(sum / s.on.length * 100) / 100;
}
function recalc(st, m) {
  const sh = m.S[m.h], sa = m.S[m.a];
  const str = s => s.pos ? teamStrengthRoles(st, s.on, rolesFromPos(s.pos, s.on), s.post, s.out) : teamStrength(st, s.on, s.form, s.post, s.out);
  const th = str(sh), ta = str(sa);
  th.def += MARK_FX[sh.mark || "mod"].def; ta.def += MARK_FX[sa.mark || "mod"].def;
  const moral = s => { const M = s.user && mgrData(st, s.id); return M && M.mood ? (M.mood.elenco - 55) / 25 + ((M.inv && M.inv.tec) || 1) * 0.35 - 0.35 : 0; }; [[th, sh], [ta, sa]].forEach(([t, s]) => { const b = moral(s); t.att += b; t.def += b; t.mid += b; });
  [[th, sh, m.h], [ta, sa, m.a]].forEach(([t, s, cid]) => { const cap = s.capSet && s.on.includes(s.capSet) ? s.capSet : captainOf(st, cid, s.on); s.cap = cap; if (cap) { const b = 0.6 + ((st.players[cap].tr || []).includes("Liderança") ? 0.6 : 0); t.att += b; t.def += b; t.mid += b; } });
  [[th, sh], [ta, sa]].forEach(([t, s]) => { const M = s.user && mgrData(st, s.id); if (M && M.mode === "presidente" && M.coachP) { const b = (M.coachP.q - 3) * 0.6; t.att += b; t.def += b; t.mid += b; } else if (M && M.mode === "presidente") { t.att -= 1.5; t.def -= 1.5; t.mid -= 1.5; } });
  [[th, sh, m.h], [ta, sa, m.a]].forEach(([t, s, cid]) => { const f = matchFade(st, m, s, cid); t.att -= f; t.def -= f; t.mid -= f; s.fade = f; });
  [[th, sh], [ta, sa]].forEach(([t, s]) => { const f = sideFx(st, s); t.att += f.att; t.mid += f.mid; t.def += f.def; });
  [[th, sh], [ta, sa]].forEach(([t, s]) => { const f = styleFx(st, s, s.sty); t.att += f.att; t.def += f.def; t.mid += f.mid; s.sfx = f; });
  m.th = th; m.ta = ta;
  const refl = s => s.on.some(id => st.players[id].p === "G" && (st.players[id].tr || []).includes("Reflexo")) ? 0.95 : 1;
  if (m.fh == null) { m.fh = Math.exp(gauss() * DAY_FORM - DAY_FORM * DAY_FORM / 2); m.fa = Math.exp(gauss() * DAY_FORM - DAY_FORM * DAY_FORM / 2); }
  const vsH = styleVs(sh.sty, sa.sty) * (sh.sty === "contra" && sa.post === "of" ? 1.08 : 1), vsA = styleVs(sa.sty, sh.sty) * (sa.sty === "contra" && sh.post === "of" ? 1.08 : 1);
  m.lh = expGoals(th, ta, true) / 90 * refl(sa) * m.fh * vsH; m.la = expGoals(ta, th, false) / 90 * refl(sh) * m.fa * vsA;
}
function doSub(st, m, clubId, outId, inId) {
  const s = m.S[clubId]; if (s.subs <= 0 || !s.on.includes(outId) || !s.bench.includes(inId)) return false;
  s.on[s.on.indexOf(outId)] = inId; s.bench = s.bench.filter(x => x !== inId); s.subs--;
  if (s.pos) { s.pos[inId] = s.pos[outId]; delete s.pos[outId]; }
  if (!m.played.includes(inId)) m.played.push(inId);
  m.ev.push({ t: "sub", m: m.min, c: clubId, p: inId, p2: outId }); recalc(st, m); return true;
}
function autoSub(st, m, clubId, outId) {
  const s = m.S[clubId], pos = st.players[outId].p;
  const inId = s.bench.find(id => st.players[id].p === pos) || s.bench.find(id => st.players[id].p !== "G");
  if (inId && s.subs > 0) return doSub(st, m, clubId, outId, inId);
  s.on = s.on.filter(x => x !== outId); s.out++; if (s.pos) delete s.pos[outId]; recalc(st, m); return false;
}
function stepMinute(st, m, live) {
  if (m.done) return; m.min++; if (m.min === 60 || m.min === 70 || m.min === 80 || m.min === 100) recalc(st, m);
  { const mh = m.th ? m.th.mid : 60, ma = m.ta ? m.ta.mid : 60, ph = (m.S[m.h].post === "of" ? 0.03 : m.S[m.h].post === "def" ? -0.03 : 0) - (m.S[m.a].post === "of" ? 0.03 : m.S[m.a].post === "def" ? -0.03 : 0) + ((m.S[m.h].sfx || {}).pos || 0) - ((m.S[m.a].sfx || {}).pos || 0);
    let p = clamp(0.5 + (mh - ma) / 80 + ph + 0.02 + rnd(-0.06, 0.06), 0.25, 0.75); m.stats[m.h].posse += p; m.stats[m.a].posse += 1 - p; }
  for (const id of [m.h, m.a]) {
    const s = m.S[id], lam = id === m.h ? m.lh : m.la, mk = MARK_FX[s.mark || "mod"], opk = MARK_FX[m.S[id === m.h ? m.a : m.h].mark || "mod"];
    if (Math.random() < lam) {
      const r = Math.random(), oid = id === m.h ? m.a : m.h;
      if (r < 0.03 && m.S[oid].on.length) { // gol contra
        const p = pickWeighted(st, m.S[oid].on, x => ({ G: 0.3, L: 1, Z: 2, M: 0.6, F: 0.2 })[x.p]);
        id === m.h ? m.hg++ : m.ag++; m.ev.push({ t: "goal", og: true, m: m.min, c: id, p: p.id }); m.stats[id].fin++; m.stats[id].alvo++;
      } else if (r < 0.12) { // pênalti
        const tk = penTaker(st, m, id), ok = Math.random() < clamp(0.74 + (tk.f - 72) / 220 + ((tk.tr || []).includes("Pênalti") ? 0.08 : 0), 0.6, 0.92);
        if (ok) { id === m.h ? m.hg++ : m.ag++; m.ev.push({ t: "goal", pen: true, m: m.min, c: id, p: tk.id }); m.stats[id].fin++; m.stats[id].alvo++; }
        else { m.ev.push({ t: "chance", sub: "penmiss", m: m.min, c: id, p: tk.id }); m.stats[id].fin++; }
      } else if (r < 0.18) { // gol de falta: quem bate é o cobrador escolhido
        const tk = fkTaker(st, m, id);
        id === m.h ? m.hg++ : m.ag++; m.ev.push({ t: "goal", fk: true, m: m.min, c: id, p: tk.id }); m.stats[id].fin++; m.stats[id].alvo++;
      } else {
        const p = pickWeighted(st, s.on, scoreW);
        id === m.h ? m.hg++ : m.ag++; m.ev.push({ t: "goal", m: m.min, c: id, p: p.id }); m.stats[id].fin++; m.stats[id].alvo++;
      }
    } else if (Math.random() < lam * 1.6) {
      const fkc = Math.random() < 0.14, sub = fkc ? pick(["fksave", "fkoff", "fkwall"]) : pick(["save", "save", "off", "off", "head", "post"]);
      m.ev.push({ t: "chance", sub, m: m.min, c: id, p: fkc ? fkTaker(st, m, id).id : pickWeighted(st, s.on, x => SCORE_W[x.p] + 0.3).id }); m.stats[id].fin++; if (sub === "save") m.stats[id].alvo++;
    }
    if (Math.random() < lam * 5) { m.stats[id].fin++; if (Math.random() < 0.3) m.stats[id].alvo++; }
    if (Math.random() < lam * 2 + 0.03) { m.stats[id].esc++; if (Math.random() < 0.15) m.ev.push({ t: "corner", m: m.min, c: id }); }
    const fk = (s.sfx && s.sfx.foul) || 1;
    if (Math.random() < 0.11 * mk.card * fk) m.stats[id].falta++;
    if (Math.random() < 0.0115 * mk.card * fk) {
      const p = pickWeighted(st, s.on, x => CARD_W[x.p]);
      m.stats[id].falta++;
      if (s.yel[p.id] && Math.random() < 0.3) { m.stats[id].verm++; m.stats[id].amar++; m.ev.push({ t: "red", m: m.min, c: id, p: p.id, second: true }); s.on = s.on.filter(x => x !== p.id); s.out++; if (s.pos) delete s.pos[p.id]; recalc(st, m); }
      else if (!s.yel[p.id]) { s.yel[p.id] = 1; m.stats[id].amar++; m.ev.push({ t: "yellow", m: m.min, c: id, p: p.id }); }
    }
    if (Math.random() < 0.00032 * mk.red && s.on.length > 8) { const p = pickWeighted(st, s.on, x => CARD_W[x.p]); m.stats[id].verm++; m.stats[id].falta++;
      const r = Math.random(), why = r < 0.45 ? "falta dura" : r < 0.65 ? "carrinho por trás" : r < 0.8 ? "impediu chance clara de gol" : r < 0.92 ? "cotovelada" : "agressão";
      const sev = { "falta dura": 1, "impediu chance clara de gol": 1, "carrinho por trás": 1, "cotovelada": rint(1, 2), "agressão": 2 }[why];
      m.ev.push({ t: "red", m: m.min, c: id, p: p.id, why, sev }); s.on = s.on.filter(x => x !== p.id); s.out++; if (s.pos) delete s.pos[p.id]; recalc(st, m); }
    // lesões: nascem de um lance — entrada forte do adversário (mais comum quando ele marca duro) ou problema muscular
    { const oid = id === m.h ? m.a : m.h, os = m.S[oid], grass = id === m.h && st.clubs[id].stad ? 1 - 0.18 * (st.clubs[id].stad.grama || 0) : 1;
      const contact = Math.random() < 0.0015 * opk.inj * grass && os.on.length;
      const tired = s.on.reduce((a, x) => a + Math.max(0, 75 - cond(st.players[x])), 0) / Math.max(1, s.on.length);
      const muscle = !contact && Math.random() < 0.00035 * grass * (1 + tired / 12);
      if (contact || muscle) {
        const p = contact ? pickWeighted(st, s.on, x => ({ G: 0.2, L: 1, Z: 0.8, M: 1.2, F: 1.5 })[x.p] * (1 + Math.max(0, 70 - cond(x)) / 60)) : pickWeighted(st, s.on, x => (1 + Math.max(0, x.a - 29) * 0.15) * (1 + Math.max(0, 75 - cond(x)) / 25));
        const by = contact ? pickWeighted(st, os.on, x => CARD_W[x.p]) : null;
        if (by) { m.stats[oid].falta++; }
        if (contact && Math.random() < 0.4) m.ev.push({ t: "knock", m: m.min, c: id, p: p.id, by: by.id }); // só a pancada: segue em campo
        else {
          const r = Math.random(), sev = r < 0.45 ? 1 : r < 0.75 ? rint(2, 3) : r < 0.94 ? rint(4, 6) : rint(8, 14);
          m.ev.push({ t: "inj", m: m.min, c: id, p: p.id, by: by ? by.id : null, sev, kind: contact ? "contato" : "muscular" });
          if (s.me && live) { m.needSub = p.id; } else autoSub(st, m, id, p.id);
        }
        if (by && Math.random() < 0.25 * MARK_FX[os.mark || "mod"].card) { // a entrada forte pode render cartão
          if (os.yel[by.id]) { m.stats[oid].verm++; m.stats[oid].amar++; m.ev.push({ t: "red", m: m.min, c: oid, p: by.id, second: true }); os.on = os.on.filter(x => x !== by.id); os.out++; if (os.pos) delete os.pos[by.id]; recalc(st, m); }
          else { os.yel[by.id] = 1; m.stats[oid].amar++; m.ev.push({ t: "yellow", m: m.min, c: oid, p: by.id }); }
        }
      }
    }
    // substituições da IA no 2º tempo
    if (!s.user && (m.min === 62 || m.min === 74 || m.min === 82) && s.subs > 1 && Math.random() < 0.8) {
      const cand = s.on.filter(x => st.players[x].p !== "G"); const outId = pick(cand);
      const inId = s.bench.find(x => st.players[x].p === st.players[outId].p); if (inId) doSub(st, m, id, outId, inId);
    }
    if (s.user && !(s.me && live) && (m.min === 65 || m.min === 78)) { // simulação rápida: troca o mais fraco de linha
      const outId = [...s.on].filter(x => st.players[x].p !== "G").sort((x, y) => st.players[x].f - st.players[y].f)[0];
      const inId = outId && s.bench.find(x => st.players[x].p === st.players[outId].p && st.players[x].f >= st.players[outId].f - 3); if (inId) doSub(st, m, id, outId, inId);
    }
  }
  if (m.add == null) m.add = rint(1, 5);
  if (!m.etStart && m.min >= 90 + m.add) {
    if (needET(m)) { m.etStart = m.min; m.ev.push({ t: "et", m: m.min }); }
    else finishMatch(st, m);
  } else if (m.etStart && m.min >= m.etStart + 31) finishMatch(st, m);
}
function needET(m) {
  if (!m.ko || !m.ko.decisive || !m.ko.et) return false;
  const th = m.hg + (m.ko.agg ? m.ko.agg[0] : 0), ta = m.ag + (m.ko.agg ? m.ko.agg[1] : 0); return th === ta;
}
// minuto para exibir: 90+3, prorrogação 91'..120'
function dispMin(m, raw) {
  if (m && m.etStart && raw > m.etStart) { const x = 90 + raw - m.etStart; return x > 120 ? "120+" + (x - 120) : String(x); }
  if (raw > 90) return "90+" + (raw - 90);
  return String(raw);
}
// cobrador: o escolhido pelo técnico (se estiver em campo), senão quem tem "Pênalti" ou o melhor atacante/meia
function penTaker(st, m, id) {
  const s = m.S[id], M = mgrData(st, id), on = s.on.map(x => st.players[x]);
  if (s.penSet && s.on.includes(s.penSet)) return st.players[s.penSet];
  if (M && M.penTaker && s.on.includes(M.penTaker)) return st.players[M.penTaker];
  return on.filter(p => p.p !== "G").sort((a, b) => ((b.tr || []).includes("Pênalti") ? 8 : 0) + b.f + (b.p === "F" ? 2 : 0) - (((a.tr || []).includes("Pênalti") ? 8 : 0) + a.f + (a.p === "F" ? 2 : 0)))[0] || on[0];
}
// cobrador de falta: o escolhido (se estiver em campo) ou quem chuta melhor de longe
function fkTaker(st, m, id) {
  const s = m.S[id], M = mgrData(st, id), on = s.on.map(x => st.players[x]);
  if (s.fkSet && s.on.includes(s.fkSet)) return st.players[s.fkSet];
  if (M && M.fkTaker && s.on.includes(M.fkTaker)) return st.players[M.fkTaker];
  const sc = p => ((p.tr || []).includes("Chute de longe") ? 8 : 0) + ((p.tr || []).includes("Armação") ? 3 : 0) + p.f + (p.p === "M" ? 2 : 0);
  return on.filter(p => p.p !== "G").sort((a, b) => sc(b) - sc(a))[0] || on[0];
}
function captainOf(st, id, on) {
  const M = mgrData(st, id); if (M && M.captain && on.includes(M.captain)) return M.captain;
  return [...on].sort((a, b) => st.players[b].a * 0.6 + st.players[b].f * 0.4 - (st.players[a].a * 0.6 + st.players[a].f * 0.4))[0];
}
// notas de 0 a 10 por jogador e melhor em campo
function rateMatch(st, m) {
  const R = {}, ids = new Set(m.played);
  for (const id of ids) { const p = st.players[id]; if (!p) continue; const c = p.club;
    const gf = c === m.h ? m.hg : m.ag, ga = c === m.h ? m.ag : m.hg;
    let r = 6 + (effF(p) - 72) / 40 + (gf > ga ? 0.4 : gf < ga ? -0.4 : 0) + gauss() * 0.35;
    if (["G", "Z", "L"].includes(p.p)) r += ga === 0 ? 0.5 : -0.25 * Math.min(ga, 4);
    R[id] = r; }
  const oppOf = c => c === m.h ? m.a : m.h;
  for (const e of m.ev) {
    if (e.t === "goal" && !e.og && R[e.p] != null) R[e.p] += e.pen ? 0.8 : 1.1;
    if (e.t === "goal" && e.og && R[e.p] != null) R[e.p] -= 1;
    if (e.t === "yellow" && R[e.p] != null) R[e.p] -= 0.3;
    if (e.t === "red" && R[e.p] != null) R[e.p] -= 1.5;
    if (e.t === "chance" && R[e.p] != null) R[e.p] += e.sub === "penmiss" ? -0.8 : 0.1;
    if (e.t === "chance" && (e.sub === "save" || e.sub === "penmiss")) { const g = m.S[oppOf(e.c)] && m.S[oppOf(e.c)].on.find(x => st.players[x] && st.players[x].p === "G"); if (g && R[g] != null) R[g] += e.sub === "penmiss" ? 0.6 : 0.15; }
  }
  for (const id in R) R[id] = Math.round(clamp(R[id], 3, 10) * 10) / 10;
  m.ratings = R; let best = null; for (const id in R) if (!best || R[id] > R[best]) best = id; m.mvp = best ? +best : null;
}
function finishMatch(st, m) {
  m.done = true; m.winner = m.hg > m.ag ? m.h : m.ag > m.hg ? m.a : null;
  rateMatch(st, m);
  if (m.ko && !m.ko.decisive) { m.winner = null; return; }
  if (m.ko) { const th = m.hg + m.ko.agg[0], ta = m.ag + m.ko.agg[1]; m.winner = th > ta ? m.h : ta > th ? m.a : null; if (!m.winner && m.ko.tb === "better") m.winner = m.ko.better; }
  if (m.ko && !m.winner) {
    // o técnico humano escolhe a ordem dos batedores antes: a disputa espera a tela de pênaltis
    if (m.holdPens && !m.psoGo) { m.done = false; m.awaitPens = true; return; }
    m.awaitPens = false; shootout(st, m);
  }
}
// ordem dos batedores: a escolhida pelo técnico ou, no automático, o cobrador oficial e depois os melhores
function penOrder(st, m, id) {
  const s = m.S[id], M = mgrData(st, id), P = x => st.players[x];
  if (s.pso && s.pso.length) { const o = s.pso.filter(x => s.on.includes(x)); s.on.forEach(x => { if (!o.includes(x)) o.push(x); }); return o; }
  const main = s.penSet || (M && M.penTaker);
  const sc = x => { const p = P(x); return (x === main ? 1000 : 0) + p.f + ((p.tr || []).includes("Pênalti") ? 15 : 0) + ({ F: 4, M: 2, L: 0, Z: 0, G: -60 })[p.p] + cond(p) / 20; };
  return [...s.on].sort((a, b) => sc(b) - sc(a));
}
function kickOdds(st, tk, gk) {
  const tr = (tk.tr || []).includes("Pênalti") ? 0.07 : 0, gt = gk && (gk.tr || []).includes("Pênalti") ? 0.06 : 0;
  return clamp(0.75 + (tk.f - 70) / 260 + tr - gt - (gk ? (gk.f - 70) / 700 : 0) - (100 - cond(tk)) / 600, 0.55, 0.92);
}
function shootout(st, m) {
  const ids = [m.h, m.a], ord = ids.map(id => penOrder(st, m, id)), gk = ids.map(id => st.players[m.S[id].on.find(x => st.players[x].p === "G")]);
  const sc = [0, 0], n = [0, 0], list = [];
  const kick = t => { const o = ord[t], tk = st.players[o[n[t] % o.length]]; n[t]++; const ok = Math.random() < kickOdds(st, tk, gk[1 - t]); if (ok) sc[t]++; list.push({ c: ids[t], p: tk.id, ok, s: [sc[0], sc[1]] }); };
  for (let r = 0; r < 5; r++) for (let t = 0; t < 2; t++) {
    kick(t);
    const left = [5 - n[0], 5 - n[1]];
    if (sc[0] > sc[1] + left[1] || sc[1] > sc[0] + left[0]) { r = 5; break; }
  }
  while (sc[0] === sc[1]) { kick(0); kick(1); }
  m.pso = list; m.pen = [sc[0], sc[1]]; m.winner = sc[0] > sc[1] ? m.h : m.a;
}
function matchReport(m) {
  const H = m.S[m.h], A = m.S[m.a], r = x => Math.round(x * 10) / 10;
  return { sty: [H.sty, A.sty], duel: { mid: [r(m.th.mid), r(m.ta.mid)], hAtt: [r(m.th.att), r(m.ta.def)], aAtt: [r(m.ta.att), r(m.th.def)] }, vs: [styleVs(H.sty, A.sty), styleVs(A.sty, H.sty)] };
}
function quickMatch(st, h, a, ko, comp) { const m = createMatch(st, h, a, ko, comp); while (!m.done) { stepMinute(st, m, false); if (m.min === 45 && !m.statsHT) m.statsHT = JSON.parse(JSON.stringify(m.stats)); } return m; }
// compatibilidade com o motor antigo
function simulateMatch(st, h, a) { return quickMatch(st, h, a, false); }

function packResult(st, m, light) {
  if (light) { const r = { h: m.h, a: m.a, hg: m.hg, ag: m.ag }; if (m.pen) r.pen = m.pen; return r; }
  const r = { h: m.h, a: m.a, hg: m.hg, ag: m.ag, ev: m.ev.filter(e => e.t === "goal" || e.t === "red").map(e => ({ t: e.t, m: e.m, c: e.c, n: st.players[e.p] ? st.players[e.p].n : "?" })) };
  if (m.pen) r.pen = m.pen;
  return r;
}
function applyMatch(st, fx, m) {
  const cup = CUP_KEYS.has(fx.key) || isContKey(fx.key) || String(fx.key).startsWith("NT_");
  // suspensões cumpridas neste jogo
  m.unavail.forEach(pid => { const p = st.players[pid]; if (p && p.sus > 0) { p.sus--; if (!p.sus) delete p.susWhy; } });
  m.played.forEach(id => { const p = st.players[id]; if (!p) return; p.j++; p.lr = st.round; const r = m.ratings && m.ratings[id]; if (r != null) { p.rs = (p.rs || 0) + r; p.rn = (p.rn || 0) + 1; p.lastR = r; } });
  if (m.mvp && st.players[m.mvp]) st.players[m.mvp].mvp = (st.players[m.mvp].mvp || 0) + 1;
  for (const e of m.ev) {
    const p = st.players[e.p]; if (!p) continue;
    if (e.t === "goal" && !e.og) { cup ? p.gc++ : p.g++; p.gt++; }
    if (e.t === "yellow") { p.yc++; if (p.yc >= 3) { p.sus = 1; p.yc = 0; p.susWhy = "3y"; } }
    if (e.t === "red") { p.sus = e.second ? 1 : (e.sev || 1); p.susWhy = e.second ? "2y" : "red";
      const M = !String(fx.key).startsWith("NT_") && mgrData(st, p.club); if (M) (M.discipline = M.discipline || []).push({ pid: p.id, why: e.second ? "dois amarelos" : e.why || "expulsão", opp: st.clubs[p.club === m.h ? m.a : m.h].name }); }
    if (e.t === "inj") p.injName = injName(e);
    if (e.t === "inj") p.inj = Math.max(p.inj, (() => { const base = e.sev || rint(1, 6), M = mgrData(st, p.club); return M && M.inv ? Math.max(1, Math.round(base * (1.15 - M.inv.dm * 0.12))) : base; })());
  }
  saveCards(st, [...st.clubs[m.h].pids, ...st.clubs[m.a].pids], m.comp || compOf(fx.key));
  drainMatch(st, m);
  const home = st.clubs[m.h], away = st.clubs[m.a];
  home.money += gateIncome(st, home, away.id, fx.kind === "K");
  if (fx.kind === "L" && CONT_LEAGUE.has(fx.key)) [home, away].forEach(c => { const pz = CONT_MATCH[fx.key] + (m.winner === c.id ? CONT_MATCH[fx.key] : 0); c.money += pz; finAddC(st, c.id, "tv", pz); });

}
function weeklyWages(st, club) { return Math.round(club.pids.reduce((s, id) => { const p = st.players[id]; return s + p.sal * (p.loan ? p.loan.share : 1) * (p.base || p.v ? 0.3 : 1); }, 0) / 4); }

// ----- Diretoria -----
function grpOf(st, id) { const c = st.clubs[id], g = st.groups && st.groups[c.div]; return g && g.length > 1 ? g.find(x => x.includes(id)) || null : null; }
function expectedPos(st, clubId) {
  const c = st.clubs[clubId], ids = grpOf(st, clubId) || st.divisions[c.div];
  const order = [...ids].sort((x, y) => clubPower(st, y) - clubPower(st, x));
  return order.indexOf(clubId) + 1;
}
function clubPower(st, id) { const xi = bestLineup(st, id, "4-4-2"); return teamStrength(st, xi, "4-4-2").all + st.clubs[id].rep * 0.5; }
function userPos(st) {
  const c = st.clubs[st.userClub];
  const t = table(st, c.div, grpOf(st, c.id));
  return t.findIndex(x => x.id === c.id) + 1;
}
function boardAfter(st, delta) { st.board.conf = clamp(st.board.conf + delta, 0, 100); }
function boardReview(st) {
  if (!st.userClub || st.fired) return;
  const c = st.clubs[st.userClub], n = (grpOf(st, c.id) || st.divisions[c.div]).length;
  if (st.round >= 8) {
    const gap = userPos(st) - st.expected;
    if (gap > n * 0.3) boardAfter(st, -2); else if (gap < -n * 0.15) boardAfter(st, 1);
  }
  if (st.board.conf <= 0) {
    st.fired = true;
    if (isPresidente(st)) { st.gameOver = `O conselho do ${c.name} aprovou o seu afastamento da presidência (aprovação chegou a 0%).`; st.news.unshift(st.gameOver); return; }
    st.news.unshift(`${st.coach} foi demitido do ${c.name}.`);
    st.pendingJobs = jobOffers(st, c, false);
  }
}
function jobOffers(st, cur, promotion) {
  const di = divRank(cur.div);
  let pool = Object.values(st.clubs).filter(c => c.id !== cur.id && c.cc === cur.cc && !isHuman(st, c.id));
  pool = promotion ? pool.filter(c => divRank(c.div) <= di && (divRank(c.div) < di || c.rep > cur.rep))
                   : pool.filter(c => divRank(c.div) >= di && divRank(c.div) <= di + 1.2 && c.rep <= cur.rep);
  return shuffle(pool).slice(0, 3).map(c => c.id);
}
function takeJob(st, clubId) {
  const old = st.clubs[st.userClub];
  st.career.push({ club: old.name, until: st.season, round: st.round });
  old.inv = st.inv; st.inv = null;
  st.userClub = clubId; st.lineup = null; st.bench = null; st.formation = "4-4-2"; st.posture = "eq"; st.offer = null; st.fired = false; st.pendingJobs = null; st.resigned = false;
  st.board = { conf: 55 }; st.expected = expectedPos(st, clubId);
  initUserClub(st); st.works = [];
  st.news.unshift(`${st.coach} é o novo técnico do ${st.clubs[clubId].name}.`);
}

// ----- Modos carreira: Técnico, Presidente e Meu clube; patrocínio -----
const CAREER = { tecnico: "Técnico", presidente: "Presidente", meuclube: "Meu clube" };
const isPresidente = st => st.mode === "presidente";
const isCareer = st => !!CAREER[st.mode];
// perfis de técnico que o presidente contrata (sem nomes inventados: é o perfil de trabalho)
const COACH_KIND = {
  ofensivo: { name: "Ofensivo", style: "pressao", formation: "4-3-3", posture: "of", desc: "Marca em cima e ataca muito. A torcida gosta; sofre mais gols." },
  equilibrado: { name: "Equilibrado", style: "eq", formation: "4-4-2", posture: "eq", desc: "Sem muito risco. Bom para manter o time na média." },
  toque: { name: "Toque de bola", style: "posse", formation: "4-3-3", posture: "eq", desc: "Gosta de ficar com a bola. Rende com meio-campo técnico." },
  reativo: { name: "Reativo", style: "contra", formation: "4-4-2", posture: "eq", desc: "Fecha e sai em velocidade. Bom contra times maiores." },
  retranqueiro: { name: "Retranqueiro", style: "retranca", formation: "5-3-2", posture: "def", desc: "Prioriza não tomar gol. Bom para fugir do rebaixamento." },
  formador: { name: "Formador da base", style: "eq", formation: "4-3-3", posture: "eq", desc: "Dá chance aos jovens: os garotos evoluem mais rápido.", youth: true },
};
function coachWage(st, c, q) { return Math.max(5, Math.round(((st.tv && st.tv[c.div]) || 50) * 0.04 * q * q / 3)); }
function coachMarket(st) {
  const c = st.clubs[st.userClub], top = 2 + Math.min(3, Math.max(0, Math.round((c.rep + 2) / 2.5))), kinds = shuffle(Object.keys(COACH_KIND));
  return kinds.slice(0, 4).map((k, i) => { const q = clamp(top - (i % 3) + (Math.random() < 0.3 ? 1 : 0), 1, 5); return { kind: k, q, wage: coachWage(st, c, q) }; });
}
function hireCoach(st, o) {
  const c = st.clubs[st.userClub], cur = st.coachP;
  const fine = cur ? Math.round(cur.wage * Math.max(0, 38 - st.round) * 0.5) : 0;
  if (fine && c.money < fine) return { ok: false, msg: `Caixa insuficiente para a multa do técnico atual (R$ ${fmtMoney(fine)}).` };
  c.money -= fine; if (fine) finAdd(st, "other", -fine);
  const K = COACH_KIND[o.kind]; st.coachP = { kind: o.kind, q: o.q, wage: o.wage, since: st.season };
  st.formation = K.formation; st.posture = K.posture; st.style = K.style; st.marking = "mod"; st.lineup = null; st.bench = null; st.tactic = null;
  if (cur) boardAfter(st, -1);
  const msg = `Novo técnico contratado: perfil ${K.name}, ${"★".repeat(o.q)}. Salário de R$ ${fmtMoney(o.wage)} por rodada${fine ? `; multa de R$ ${fmtMoney(fine)} ao anterior` : ""}.`;
  st.news.unshift(msg); return { ok: true, msg };
}
// técnico: a diretoria libera uma verba para contratações a cada temporada
function setBudget(st) {
  boardTrim(st);
  const c = st.clubs[st.userClub], prev = (st._mh || []).length >= 4 ? cashFlow(st) : null, inc = ((st.tv && st.tv[c.div]) || 0) * 1.3 + ((st.sponsor && st.sponsor.perRound) || 0), gap = Math.max(0, prev != null ? -prev : weeklyWages(st, c) - inc) * 38;
  st.tBudget = Math.max(0, Math.round((c.money - gap) * 0.3 / 10) * 10); st._mh = [];
}
// fluxo de caixa real por rodada (média das últimas rodadas; no começo, folha contra cota de TV)
function cashFlow(st) {
  const c = st.clubs[st.userClub], h = st._mh || [];
  return h.length >= 4 ? (h[h.length - 1] - h[0]) / (h.length - 1) : ((st.tv && st.tv[c.div]) || 0) - weeklyWages(st, c);
}
// a diretoria não aprova contratação que deixe a folha impagável
function wageCheck(st, sal) {
  if (!isTecnico(st) || !sal) return null;
  const c = st.clubs[st.userClub], flow = cashFlow(st) - sal / 4, left = Math.max(8, 38 - st.round);
  if (flow < 0 && c.money + flow * left < 0) return { ok: false, msg: `A diretoria não aprova: com mais R$ ${fmtMoney(sal)} de salário a folha fica maior do que o clube arrecada e o caixa acaba antes do fim da temporada.` };
  return null;
}
// técnico pede à diretoria para pôr (ou tirar) um jogador à venda
function listForSale(st, pid, on) {
  const p = st.players[pid]; if (!p || p.club !== st.userClub || p.v || p.loan) return { ok: false, msg: "Não é possível." };
  p.sale = !!on; p.saleTries = 0; p.saleNote = on ? (windowOpen(st) ? "A diretoria vai oferecer a outros clubes." : "Aguardando a janela de transferências.") : null;
  return { ok: true, msg: on ? `Pedido feito: a diretoria vai procurar comprador para ${p.n}${windowOpen(st) ? "" : " quando a janela abrir"}.` : `${p.n} saiu da lista de venda.` };
}
function boardSell(st, p, mult, why) {
  const c = st.clubs[st.userClub], price = Math.round(p.val * mult);
  const buyers = Object.values(st.clubs).filter(b => b.id !== c.id && !isHuman(st, b.id) && b.money > price * 1.1 + p.sal * 3 && b.pids.length < 38);
  if (!buyers.length) return false;
  // compradores do nível do jogador (time grande não compra reserva fraco)
  const avg = b => { const l = b.pids.map(id => st.players[id]).filter(x => x && !x.v && !x.base); return l.length ? l.reduce((s, x) => s + x.f, 0) / l.length : 50; };
  const fit = buyers.filter(b => avg(b) <= p.f + 6), pool = fit.length ? fit : [];
  if (!pool.length) return false;
  const same = pool.filter(b => b.cc === c.cc), b = pick(same.length ? same : pool);
  b.money -= price; c.money += price; finAdd(st, "other", price); movePlayer(st, p.id, b.id); p.sale = false; p.saleNote = null; p.saleTries = 0; p.sal = playerSalary(p, b.div);
  st.tBudget = (st.tBudget || 0) + Math.round(price * (why ? 0 : 0.5));
  st.news.unshift(`💼 A diretoria vendeu ${p.n} ao ${b.name} por R$ ${fmtMoney(price)}${why ? ` — ${why}` : " (pedido do técnico; metade entra na verba de contratações)"}.`);
  st._lastSale = st.round; return true;
}
// ----- Departamento técnico: o técnico pede um perfil e a diretoria procura e compra -----
// pedido: { id, pos, tr: [qualidades, basta uma], foot: ""|"Destro"|"Canhoto", ageMax, fMin, since, status, tries, note }
function scoutAdd(st, q) {
  if (!isTecnico(st)) return { ok: false, msg: "Só no modo técnico." };
  if (!q || !TRAITS[q.pos]) return { ok: false, msg: "Escolha a posição." };
  st.scout = st.scout || []; if (st.scout.filter(r => r.status === "open").length >= 3) return { ok: false, msg: "Máximo de 3 pedidos abertos." };
  const r = { id: Date.now() % 1e9 + Math.floor(Math.random() * 1000), urg: +q.urg || 0, pos: q.pos, tr: (q.tr || []).filter(t => TRAITS[q.pos].includes(t)), foot: q.foot || "", ageMax: +q.ageMax || 40, fMin: +q.fMin || 0, since: st.round, season: st.season, status: "open", tries: 0, note: "" };
  st.scout.unshift(r); return { ok: true, msg: `Pedido enviado à diretoria: ${POS_LONG[r.pos]}${r.fMin ? `, força ${r.fMin}+` : ""}.`, r };
}
function scoutCancel(st, id) { const r = (st.scout || []).find(x => x.id === id); if (r && r.status === "open") { r.status = "cancel"; r.note = "Cancelado pelo técnico."; } }
// quanto o jogador combina com o pedido; strict = tudo que o técnico pediu
function scoutFit(r, p, strict) {
  const tr = !r.tr.length || (p.tr || []).some(t => r.tr.includes(t)), ft = !r.foot || footOf(p) === r.foot || footOf(p) === "Ambidestro";
  const ag = p.a <= r.ageMax + (strict ? 0 : 2), fo = p.f >= r.fMin - (strict ? 0 : 3);
  if (strict && !(tr && ft && ag && fo)) return -1; if (!strict && !(ag && fo)) return -1;
  return p.f * 2 + (tr ? 12 : 0) + (ft ? 6 : 0) - Math.max(0, p.a - 27) * 1.5 ;
}
function boardOfferDue(st) { if (isTecnico(st) && !st.mgrs && st.offer && st.round >= st.offer.until) boardDecideOffer(st, null); }
function boardScout(st) {
  boardOfferDue(st);
  if (!isTecnico(st) || st.mgrs || !st.scout) return;
  const me = st.clubs[st.userClub], open = st.scout.filter(r => r.status === "open"); if (!open.length) return;
  if (!windowOpen(st)) { open.forEach(r => r.note = "Aguardando a janela de transferências abrir."); return; }
  if (st.finCrisis) { open.forEach(r => r.note = "Diretoria segurou as compras: contas no limite."); return; }
  for (const r of open) {
    r.tries++; const strict = r.tries <= [3, 2, 1][r.urg || 0], di = divRank(me.div), cap = (st.tBudget || 0) * [1, 1.15, 1.4][r.urg || 0];
    const pool = Object.values(st.players).filter(p => p.club && p.club !== me.id && !p.v && !p.base && !p.loan && p.p === r.pos && !isHuman(st, p.club) && divRank(st.clubs[p.club].div) >= di - 1);
    const cand = pool.map(p => { const f = scoutFit(r, p, strict); return { p, s: f < 0 ? -1 : f + (st.clubs[p.club].cc === me.cc ? 5 : 0), cost: askPrice(st, p), sal: Math.max(p.sal, playerSalary(p, me.div)) }; })
      .filter(x => x.s >= 0 && x.cost <= cap && x.cost <= me.money * (r.urg === 2 ? 0.75 : 0.6) && !wageCheck(st, x.sal)).sort((a, b) => b.s - a.s);
    if (!cand.length) { r.note = strict ? `Procurando (${r.tries}ª rodada): ninguém com esse perfil cabe na verba de R$ ${fmtMoney(st.tBudget || 0)}.` : `Ampliou a busca (sem exigir pé/qualidade), mas nada cabe na verba de R$ ${fmtMoney(st.tBudget || 0)}.`; if (r.tries >= 8) { r.status = "fail"; r.note = "A diretoria não encontrou ninguém dentro das condições do clube."; } continue; }
    if (r.urg >= 1 && r.tries % 2 === 0 && st.news) st.news.unshift(`📣 O técnico cobrou a diretoria: contratação ${r.urg === 2 ? "MUITO urgente" : "urgente"} de ${POS_LONG[r.pos].toLowerCase()}.`);
    if (Math.random() < [0.35, 0.15, 0][r.urg || 0]) { r.note = `Negociando com ${cand.length > 1 ? "alguns jogadores" : "um jogador"}...`; continue; }
    const x = cand[Math.floor(Math.random() * Math.min(3, cand.length))], from = st.clubs[x.p.club].name;
    if (x.cost > (st.tBudget || 0)) st.tBudget = x.cost; // pedido urgente: a diretoria completa a verba
    const res = executeBuy(st, x.p.id, x.cost, false, { years: 2, sal: x.sal });
    if (res.ok) { r.status = "done"; r.got = x.p.id; r.note = `Contratado: ${x.p.n} (${from}), força ${x.p.f}, ${x.p.a} anos, por R$ ${fmtMoney(x.cost)}${strict ? "" : " — perfil parecido, mesma posição"}.`; st.news.unshift(`💼 Departamento técnico: a diretoria contratou ${x.p.n}, ${POS_LONG[r.pos].toLowerCase()}, do ${from} por R$ ${fmtMoney(x.cost)}.`); }
    else r.note = res.msg;
  }
}
// técnico: a diretoria cuida das contas a cada rodada
function boardFinance(st) {
  if (!isTecnico(st) || st.mgrs) return;
  const c = st.clubs[st.userClub]; (st._mh = st._mh || []).push(c.money); if (st._mh.length > 8) st._mh.shift();
  const real = () => c.pids.filter(id => !st.players[id].v && !st.players[id].base).length;
  const flow = cashFlow(st), left = Math.max(6, 38 - st.round), win = windowOpen(st);
  // 1) jogadores que o técnico pôs à venda
  c.pids.map(id => st.players[id]).filter(p => p.sale).forEach(p => {
    if (!win) { const nx = WINDOWS.find(([a]) => a > st.round); p.saleNote = `Aguardando a janela${nx ? ` (abre na rodada ${nx[0] + 1})` : " da próxima temporada"}.`; return; }
    if (real() <= 16) { p.saleNote = "A diretoria segurou: o elenco ficaria curto demais."; return; }
    p.saleTries = (p.saleTries || 0) + 1; const mult = Math.max(0.45, 0.95 - p.saleTries * 0.1);
    if (Math.random() < 0.75 && boardSell(st, p, mult)) return;
    p.saleNote = `Oferecido a outros clubes por ${Math.round(mult * 100)}% do valor; ainda sem interessados.`;
  });
  // 2) responsabilidade financeira: caixa no vermelho ou que acaba antes do fim da temporada
  const crisis = c.money < 0 || (flow < 0 && c.money + flow * Math.min(left, 12) < 0);
  st.finCrisis = crisis;
  if (!crisis) return;
  if (st.tBudget > 0) { st.tBudget = 0; st.news.unshift(`💼 A diretoria congelou a verba de contratações: a folha (R$ ${fmtMoney(weeklyWages(st, c))} por rodada) está maior do que o clube arrecada.`); }
  if (!win) { if (c.money < 0 && st.round % 4 === 0) st.news.unshift("💼 Caixa no vermelho: a diretoria vai vender jogadores na próxima janela de transferências."); return; }
  if (st._lastSale != null && st.round - st._lastSale < 2) return;
  for (let k = 0; k < 2; k++) { const p = boardPick(st); if (!p || real() <= 18 || !boardSell(st, p, 0.8, "para equilibrar as contas do clube")) break; if (c.money > 0 && cashFlow(st) >= 0) break; }
}
// quem a diretoria vende: primeiro os que o técnico pôs à venda, depois o maior salário fora dos titulares e do banco
function boardProtected(st) {
  const c = st.clubs[st.userClub], s = new Set([...(st.lineup || []), ...(st.bench || [])]);
  if (s.size < 14) c.pids.map(id => st.players[id]).filter(p => !p.v && !p.base).sort((a, b) => effF(b) - effF(a)).slice(0, 14).forEach(p => s.add(p.id));
  return s;
}
function boardPick(st) {
  const c = st.clubs[st.userClub], prot = boardProtected(st), cand = c.pids.map(id => st.players[id]).filter(p => !p.v && !p.base && !p.loan);
  return cand.filter(p => p.sale).sort((a, b) => b.sal - a.sal)[0] || cand.filter(p => !prot.has(p.id)).sort((a, b) => b.sal - a.sal)[0] || null;
}
// começo de temporada (técnico): se a folha passa muito da receita, a diretoria enxuga o elenco antes de começar
function boardTrim(st) {
  if (!isTecnico(st) || st.mgrs) return; const c = st.clubs[st.userClub], inc = ((st.tv && st.tv[c.div]) || 0) + ((st.sponsor && st.sponsor.perRound) || 0);
  const real = () => c.pids.filter(id => !st.players[id].v && !st.players[id].base).length, sold = [];
  for (let i = 0; i < 6 && weeklyWages(st, c) > inc * 1.25 && c.money < (weeklyWages(st, c) - inc) * 38 && real() > 20; i++) {
    const p = boardPick(st); if (!p) break; const n = p.n; if (!boardSell(st, p, 0.85, "para a folha caber no orçamento da temporada")) break; sold.push(n);
  }
  if (sold.length) st.news.unshift(`💼 A diretoria enxugou a folha antes da temporada: ${sold.length} venda(s). Folha agora: R$ ${fmtMoney(weeklyWages(st, c))} por rodada.`);
}
function budgetCheck(st, amount) {
  if (!isTecnico(st) || !amount) return null;
  if ((st.tBudget || 0) < amount) return { ok: false, msg: `A diretoria liberou só R$ ${fmtMoney(st.tBudget || 0)} para contratações nesta temporada.` };
  return null;
}
function budgetSpend(st, amount) { if (isTecnico(st)) st.tBudget = Math.max(0, (st.tBudget || 0) - amount); }
function budgetGain(st, amount) { if (isTecnico(st)) st.tBudget = (st.tBudget || 0) + Math.round(amount * 0.5); }
// técnico: sorteio de 3 clubes da divisão mais baixa do Brasil
// (a Série D e boa parte da C ainda não têm elencos reais nos dados: vale a divisão mais baixa com elencos de verdade)
function realCount(st, id) { return st.clubs[id].pids.filter(p => !st.players[p].v).length; }
function careerDraw(st, cc) {
  const L = cc && cc !== "BRA" ? leaguesOf(cc).filter(k => st.divisions[k] && st.divisions[k].length) : DIVS;
  for (const d of [...L].reverse()) { const ok = (st.divisions[d] || []).filter(id => !isHuman(st, id) && realCount(st, id) >= 16); if (ok.length >= 3) return shuffle(ok).slice(0, 3); }
  return shuffle([...st.divisions[L[L.length - 1]]]).slice(0, 3);
}
// pedir demissão (técnico) ou renunciar (presidente)
function resign(st) {
  const c = st.clubs[st.userClub];
  if (isPresidente(st)) { st.fired = true; st.gameOver = `Você renunciou à presidência do ${c.name}.`; st.news.unshift(st.gameOver); return { ok: true, msg: st.gameOver }; }
  st.fired = true; st.resigned = true; st.news.unshift(`${st.coach} pediu demissão do ${c.name}.`);
  const near = jobOffers(st, c, false), up = coachRep(st) >= 6 ? jobOffers(st, c, true).slice(0, 1) : [];
  st.pendingJobs = [...new Set([...up, ...near])].slice(0, 3);
  return { ok: true, msg: `Você pediu demissão do ${c.name}.` };
}
// técnico: a diretoria investe sozinha no começo da temporada quando o caixa permite
function boardWorks(st) {
  if (!isTecnico(st)) return; const c = st.clubs[st.userClub], opts = [];
  ["ct", "base", "med", "sede", "loja"].forEach(k => { if (INV[k]) opts.push(["inv", k]); }); ["arq", "cob", "luz"].forEach(k => { if (STAD[k]) opts.push(["stad", k]); });
  const ok = opts.map(([g, k]) => [g, k, upInfo(st, g, k)]).filter(([g, k, U]) => U.lvl < U.max && U.cost * 3 < c.money - Math.max(0, -cashFlow(st)) * 38).sort((a, b) => a[2].cost - b[2].cost);
  if (!ok.length) return; const [g, k, U] = ok[0];
  st._board = true; const r = requestUpgrade(st, g, k); st._board = false;
  if (r.ok) st.news.unshift(`A diretoria decidiu investir: ${U.name} vai para o nível ${U.lvl + 1}.`);
}
// estaduais e regionais refeitos (o Meu clube pode mudar de estado antes de começar)
function regReset(st) {
  (st.regs || []).forEach(d => { [d.lg, d.ko].forEach(k => { if (!k) return; delete st.fixtures[k]; delete st.results[k]; delete st.lgOffset[k]; delete st.groups[k]; delete st.ko[k]; }); });
  st.lgSlots = {}; regSetup(st);
}
// patrocínio: valores pela popularidade do clube e pela divisão
function sponsorOffers(st) {
  const c = st.clubs[st.userClub], pop = popularity(st, c), B = Math.max(4, Math.round(((st.tv && st.tv[c.div]) || 60) * 0.06 * (0.5 + pop / 60)));
  const who = shuffle(["Banco digital", "Rede de supermercados", "Operadora de celular", "Fabricante de material esportivo", "Montadora de carros", "Companhia aérea", "Plano de saúde"]);
  return [
    { id: "fixo", who: who[0], perRound: B, desc: "Valor fixo por rodada, sem surpresa." },
    { id: "bonus", who: who[1], perRound: Math.round(B * 0.55), perWin: Math.round(B * 1.6), desc: "Menos por rodada, mais um bônus a cada vitória." },
    { id: "luvas", who: who[2], upfront: Math.round(B * 16), perRound: Math.round(B * 0.4), desc: "Dinheiro grande na assinatura e pouco por rodada." },
  ];
}
function chooseSponsor(st, id) {
  const o = (st.sponsorOffers || []).find(x => x.id === id); if (!o) return { ok: false, msg: "Proposta indisponível." };
  const c = st.clubs[st.userClub]; st.sponsor = Object.assign({ season: st.season }, o); st.sponsorOffers = null;
  if (o.upfront) { c.money += o.upfront; finAdd(st, "other", o.upfront); }
  const msg = `Patrocínio fechado com ${o.who} para ${st.season}.`; st.news.unshift(msg); return { ok: true, msg };
}
function sponsorRound(st) {
  const s = st.sponsor, c = st.clubs[st.userClub]; if (!s || s.season !== st.season || !c) return;
  let v = s.perRound || 0; if (s.perWin) v += s.perWin * (st._winsRound || 0); st._winsRound = 0;
  if (v) { c.money += v; finAdd(st, "other", v); }
}
function sponsorSeason(st) { // começo de temporada (só jogo de um técnico)
  if (st.mgrs || !st.userClub) return;
  st.sponsorOffers = sponsorOffers(st);
  if (isTecnico(st)) { const best = st.sponsorOffers.reduce((a, b) => ((b.perRound || 0) * 38 + (b.upfront || 0) > (a.perRound || 0) * 38 + (a.upfront || 0) ? b : a)); chooseSponsor(st, best.id); st.news[0] += " (escolha da diretoria)"; }
}
// presidente: salário do técnico por rodada, mandato e eleição
function presidentRound(st) {
  if (!isPresidente(st)) return; const c = st.clubs[st.userClub];
  if (st.coachP) { c.money -= st.coachP.wage; finAdd(st, "wages", st.coachP.wage); }
  if (c.money < 0 && st.round % 2 === 0) boardAfter(st, -1);
}
function presidentElection(st) {
  if (!isPresidente(st) || !st.mandate) return null;
  if (st.season < st.mandate.until) return null;
  const ok = st.board.conf >= 45;
  if (ok) { st.mandate.until += 3; st.board.conf = Math.min(100, st.board.conf + 10); }
  else { st.fired = true; st.gameOver = `Você perdeu a eleição no ${st.clubs[st.userClub].name}: a aprovação do conselho ficou em ${st.board.conf}%.`; }
  return { ok, conf: st.board.conf, until: st.mandate.until };
}
// Meu clube: o clube criado ocupa o lugar de um clube que existe (mesma divisão e calendário)
function ownClubSetup(st, o) {
  const c = st.clubs[o.replace];
  const clean = s => String(s || "").replace(/[<>"]/g, "").trim();
  c.name = clean(o.name).slice(0, 28) || "Meu Clube"; c.short = (clean(o.short) || c.name).normalize("NFD").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "MEU";
  c.c1 = o.c1; c.c2 = o.c2; c.pat = o.pat | 0; if (o.uf) c.uf = o.uf; c.own = true; delete c.logo;
  c.rep = { modesto: -1, medio: 0, rico: 1 }[o.budget] ?? 0;
  const tier = o.budget || "medio"; c.money = Math.max(({ modesto: 20000, medio: 40000, rico: 100000 })[tier], Math.round(initialMoney(c.div, 0) * ({ modesto: 0.7, medio: 1.3, rico: 3 })[tier]));
  c.cap = Math.min(c.cap || 8000, ({ modesto: 6000, medio: 12000, rico: 25000 })[o.budget || "medio"]);
  delete c.stad; delete c.tk; delete c.sp; delete c.socios; delete c.inv; c.comfort = 0; stadOf(c);
  if (o.squad === "escolher") {
    [...c.pids].forEach(pid => { const p = st.players[pid]; if (!p.v) movePlayer(st, pid, null); });
  }
  Object.values(st.players).forEach(p => { if (p.orig === c.id && p.club !== c.id) p.orig = p.club || null; });
  return c;
}
// jogadores que o "Meu clube" pode contratar ao montar o elenco: livres + de clubes da mesma divisão ou abaixo
function ownPool(st) {
  const me = st.clubs[st.userClub], di = divRank(me.div);
  return Object.values(st.players).filter(p => !p.v && !p.base && p.club !== me.id && (!p.club ? true : st.clubs[p.club] && st.clubs[p.club].cc === me.cc && divRank(st.clubs[p.club].div) >= di - 1.5 && !isHuman(st, p.club)));
}
function ownPrice(st, p) { return p.club ? Math.round(p.val * 1.15) : p.sal * 2; }
function ownSign(st, pid) {
  const p = st.players[pid], me = st.clubs[st.userClub]; if (!p || p.club === me.id) return { ok: false, msg: "Jogador indisponível." };
  const price = ownPrice(st, p); if (me.money < price) return { ok: false, msg: "Dinheiro insuficiente." };
  if (proIds(st, me.id).length >= 32) return { ok: false, msg: "Elenco cheio para começar (máx. 32)." };
  const from = p.club && st.clubs[p.club]; me.money -= price; if (from) from.money += price;
  movePlayer(st, pid, me.id); p.ct = Math.max(p.ct || 0, st.season + 2); delete p.loan; if (from) fillVacancies(st, from);
  return { ok: true, msg: `${p.n} contratado por R$ ${fmtMoney(price)}.` };
}
function ownRelease(st, pid) { const p = st.players[pid], me = st.clubs[st.userClub]; if (!p || p.club !== me.id) return; const back = p.lastBuy || 0; movePlayer(st, pid, null); me.money += back; }
function ownAuto(st) { // 1º garante o mínimo (16, com 2 goleiros) com os mais baratos; 2º completa com o melhor custo-benefício
  const me = st.clubs[st.userClub], have = { G: 0, L: 0, Z: 0, M: 0, F: 0 }; let n = 0;
  proIds(st, me.id).forEach(id => { const p = st.players[id]; if (!p.v) have[p.p]++; });
  const fill = (need, sorter, reserve) => { for (const pos of POS_ORDER) { const pool = ownPool(st).filter(x => x.p === pos && x.f >= Math.min(58, DIV_BASE[me.div] - 8)).sort(sorter);
    for (const p of pool) { if (have[pos] >= need[pos]) break; if (me.money - ownPrice(st, p) < reserve) continue; if (ownSign(st, p.id).ok) { have[pos]++; n++; } } } };
  fill({ G: 2, L: 3, Z: 3, M: 5, F: 3 }, (a, b) => ownPrice(st, a) - ownPrice(st, b), 0);
  fill({ G: 3, L: 4, Z: 4, M: 6, F: 4 }, (a, b) => b.f / Math.max(1, ownPrice(st, b)) - a.f / Math.max(1, ownPrice(st, a)), initialMoney(me.div, 0) * 0.3);
  return n;
}

// ----- Propostas por jogadores do usuário -----
// período de transferências entre temporadas: só negociação, avançando de 7 em 7 dias
function preseasonWeek(st) {
  const P = st.preseason; if (!P) return null;
  if (st.offer && isTecnico(st)) boardDecideOffer(st, null); // técnico não opinou durante a semana: a diretoria decide
  if (P.week === 2) aiMarket(st);
  if (!st.offer) { maybeOffer(st); if (!st.offer && Math.random() < 0.5) maybeOffer(st); }
  if (isTecnico(st)) { boardFinance(st); boardScout(st); }
  st.news.unshift(`🗓️ Semana ${P.week} de ${P.of} do período de transferências.`);
  P.week++; if (P.week > P.of) { st.preseason = null; st.news.unshift(`⚽ Fim do período de transferências: começa a temporada ${st.season}!`); return "start"; }
  return "week";
}
function maybeOffer(st) {
  if (st.offer && st.round > st.offer.until) { st.news.unshift(`A proposta do ${st.clubs[st.offer.club].name} por ${st.players[st.offer.pid]?.n || "jogador"} expirou.`); st.offer = null; }
  if (!st.userClub || st.fired || st.offer || !windowOpen(st) || Math.random() > 0.2) return;
  const me = st.clubs[st.userClub];
  const mine = me.pids.map(id => st.players[id]).filter(p => !p.v && !p.base && p.f >= 50).sort((a, b) => b.val - a.val).slice(0, 10);
  if (!mine.length) return;
  const p = pick(mine), di = divRank(me.div) + (p.f >= DIV_BASE[me.div] + 8 ? 0.8 : 0);
  const bidders = Object.values(st.clubs).filter(c => c.id !== me.id && !isHuman(st, c.id) && divRank(c.div) <= di && c.money > p.val * 1.2);
  if (!bidders.length) return;
  const b = pick(bidders); st.offer = { pid: p.id, club: b.id, amount: Math.round(p.val * rnd(0.9, 1.5) / 10) * 10, until: st.round + 2 };
}
// modo técnico: quem decide uma proposta é a diretoria; o técnico só dá a opinião
// op: "key" (peça indispensável), "count" (conto com ele), "free" (a decisão é com vocês), null (não opinou)
const OFFER_OPS = { key: "Para o técnico, ele é peça indispensável.", count: "O técnico disse que conta com ele no elenco.", free: "O técnico deixou a decisão com a diretoria." };
function boardDecideOffer(st, op) {
  const o = st.offer; if (!o) return null; const p = st.players[o.pid], me = st.clubs[st.userClub], buyer = st.clubs[o.club];
  if (!p || p.club !== me.id) { st.offer = null; return "Proposta não está mais válida."; }
  const ratio = o.amount / Math.max(1, p.val), conf = (st.board && st.board.conf) || 50;
  let pr = ratio >= 1.3 ? 0.85 : ratio >= 1.1 ? 0.6 : ratio >= 0.95 ? 0.4 : 0.2;
  const w = 0.6 + conf / 250; pr += ({ key: -0.5, count: -0.22, free: 0.12 }[op] || 0) * w;
  if (st.finCrisis) pr += 0.3; else if (cashFlow(st) < 0) pr += 0.08;
  if (!op && (st.lineup || []).includes(p.id)) pr -= 0.1;
  const sell = Math.random() < clamp(pr, 0.03, 0.97), said = op ? ` ${OFFER_OPS[op]}` : "";
  if (sell) {
    st.offer = null; buyer.money -= o.amount; me.money += o.amount; budgetGain(st, o.amount); movePlayer(st, p.id, buyer.id); p.sale = false;
    const why = st.finCrisis ? "para aliviar as contas" : ratio >= 1.1 ? "a proposta ficou acima do valor de mercado" : "a diretoria achou o negócio bom para o clube";
    const msg = `💼 A diretoria vendeu ${p.n} ao ${buyer.name} por R$ ${fmtMoney(o.amount)} — ${why}.${said}${op === "key" ? " A decisão foi contra a sua opinião." : ""} Metade do valor entra na verba de contratações.`;
    st.news.unshift(msg); return msg;
  }
  st.offer = null;
  const msg = `💼 A diretoria recusou a proposta do ${buyer.name} por ${p.n}.${said}${op === "key" || op === "count" ? " Sua opinião pesou na decisão." : ""}`;
  st.news.unshift(msg); return msg;
}
function answerOffer(st, accept) {
  const o = st.offer; if (!o) return null; st.offer = null;
  const p = st.players[o.pid], buyer = st.clubs[o.club], me = st.clubs[st.userClub];
  if (!accept || !p || p.club !== me.id) return accept ? "Proposta não está mais válida." : `Você recusou a proposta do ${buyer.name}.`;
  buyer.money -= o.amount; me.money += o.amount; budgetGain(st, o.amount); movePlayer(st, p.id, buyer.id);
  const msg = `${p.n} vendido ao ${buyer.name} por R$ ${fmtMoney(o.amount)}.`; st.news.unshift(msg); return msg;
}

// ----- Classificação -----
function table(st, div, ids) {
  const set = ids || st.divisions[div] || (st.groups[div] || []).flat(); const t = {};
  set.forEach(id => t[id] = { id, P: 0, J: 0, V: 0, E: 0, D: 0, GP: 0, GC: 0, SG: 0, last: [] });
  (st.results[div] || []).forEach(round => round.forEach(m => {
    if (!t[m.h] || !t[m.a]) return; const H = t[m.h], A = t[m.a];
    H.J++; A.J++; H.GP += m.hg; H.GC += m.ag; A.GP += m.ag; A.GC += m.hg;
    if (m.hg > m.ag) { H.V++; A.D++; H.P += 3; H.last.push("V"); A.last.push("D"); }
    else if (m.hg < m.ag) { A.V++; H.D++; A.P += 3; H.last.push("D"); A.last.push("V"); }
    else { H.E++; A.E++; H.P++; A.P++; H.last.push("E"); A.last.push("E"); }
  }));
  return Object.values(t).map(x => (x.SG = x.GP - x.GC, x.last = x.last.slice(-5), x))
    .sort((x, y) => y.P - x.P || y.V - x.V || y.SG - x.SG || y.GP - x.GP || st.clubs[x.id].name.localeCompare(st.clubs[y.id].name));
}
// ----- Gestão do clube: base, estádio, investimentos e ambiente -----
const INV = {
  ct: { name: "Centro de treinamento", desc: "Mais campos, academia e alojamento: os jogadores do profissional evoluem mais rápido.", cost: [0, 4000, 9000, 18000, 35000], rounds: [0, 4, 6, 8, 10] },
  base: { name: "Academia de talentos", desc: "Escola, alojamento e campos da base: os jovens evoluem mais rápido.", cost: [0, 2500, 6000, 12000, 25000], rounds: [0, 4, 6, 8, 10] },
  dm: { name: "Recuperação e departamento médico", desc: "Fisioterapia, crioterapia e exames: os lesionados voltam mais cedo.", cost: [0, 2000, 5000, 10000, 20000], rounds: [0, 3, 4, 6, 8] },
  tec: { name: "Tecnologia e análise de desempenho", desc: "GPS, vídeo e dados: o time rende um pouco mais em campo e os jovens evoluem melhor.", cost: [0, 2500, 6000, 12000, 24000], rounds: [0, 3, 4, 6, 8] },
  cap: { name: "Captação e olheiros", desc: "Revela o potencial dos jovens (seus e de outros clubes).", cost: [0, 1500, 4000, 8000, 15000], rounds: [0, 3, 4, 5, 6] },
  sede: { name: "Sede e clube social", desc: "Piscinas, quadras e área de lazer para os sócios: atrai e segura sócios-torcedores.", cost: [0, 3000, 7000, 14000, 26000], rounds: [0, 4, 6, 8, 10] },
  loja: { name: "Loja oficial e museu", desc: "Produtos do clube e visitas ao museu: renda extra a cada rodada.", cost: [0, 1500, 4000, 9000, 18000], rounds: [0, 3, 4, 5, 6] },
};
const FAC_KEYS = ["ct", "base", "dm", "tec", "cap", "sede", "loja"];
// estádio: o nível de "cad" é o conforto (c.comfort); o resto fica em c.stad
const STAD = {
  arq: { name: "Arquibancadas", desc: "Um novo anel de arquibancada: mais lugares para a torcida.", max: 4, cost: [8000, 14000, 22000, 34000], rounds: [8, 10, 12, 14], seats: [6000, 8000, 10000, 12000] },
  cob: { name: "Cobertura", desc: "Protege do sol e da chuva: mais público e torcida mais satisfeita.", max: 2, cost: [10000, 20000], rounds: [8, 10] },
  cad: { name: "Cadeiras e conforto", desc: "Cadeiras nas cores do clube: o ingresso vale mais e atrai público.", max: 4, cost: [3000, 7000, 15000, 30000], rounds: [5, 6, 7, 8] },
  cam: { name: "Camarotes", desc: "Áreas VIP com vidro: renda extra garantida em todo jogo em casa.", max: 3, cost: [5000, 10000, 18000], rounds: [6, 7, 8] },
  luz: { name: "Iluminação", desc: "Torres de refletores e depois anel de LED: jogos à noite mais atraentes.", max: 2, cost: [2500, 6000], rounds: [3, 5] },
  telao: { name: "Telões", desc: "Placar eletrônico e replays: mais espetáculo para o torcedor.", max: 2, cost: [2000, 4500], rounds: [3, 4] },
  bar: { name: "Bares e lojinhas", desc: "Quiosques no entorno: cada torcedor gasta mais no estádio.", max: 3, cost: [1500, 3500, 7000], rounds: [3, 4, 5] },
  grama: { name: "Gramado", desc: "Gramado híbrido e irrigação: menos lesões nos jogos em casa.", max: 2, cost: [2000, 5000], rounds: [3, 4] },
  est: { name: "Estacionamento e acessos", desc: "Mais vagas e acessos: fica mais fácil ir ao jogo, o público aumenta.", max: 2, cost: [2500, 6000], rounds: [4, 5] },
};
const STAD_KEYS = Object.keys(STAD);
const TICKET = { A: 120, B: 50, C: 28, D: 15 }; // R$ por ingresso, preço de referência
const SOCIO = { A: 45, B: 30, C: 20, D: 12 };   // R$ por mês, mensalidade de referência
const isTecnico = st => st.mode === "tecnico"; // no modo carreira de técnico, a diretoria decide (futuro)
function initialCap(div, rep) { const d = eqDiv(div), k = Math.min(1.6, Math.sqrt(econ(div))); return Math.round((({ A: 32000, B: 18000, C: 10000, D: 5000 })[d] * k + Math.max(0, rep) * ({ A: 4000, B: 2500, C: 1500, D: 600 })[d]) / 500) * 500; }
function costScale(c) { return ({ A: 1, B: 0.45, C: 0.22, D: 0.1 })[eqDiv(c.div)] * econ(c.div); }
function refTicket(c) { return Math.round(TICKET[eqDiv(c.div)] * econ(c.div)); }
function refSocio(c) { return Math.round(SOCIO[eqDiv(c.div)] * econ(c.div)); }
function fanbase(c) { return Math.round(Math.pow(Math.max(c.rep, -2) + 4, 2) * 50000 * ({ A: 1, B: 0.6, C: 0.35, D: 0.18 })[eqDiv(c.div)] * (c.cc && c.cc !== "BRA" ? Math.sqrt(econ(c.div)) : 1)); }
function initStad(c) {
  const a = eqDiv(c.div) === "A", b = eqDiv(c.div) === "B", r = c.rep;
  return { arq: 0, cob: a ? (r >= 6 ? 2 : r >= 2 ? 1 : 0) : 0, cam: a ? (r >= 5 ? 2 : r >= 1 ? 1 : 0) : 0, luz: a || b ? 1 : 0, telao: a ? (r >= 5 ? 2 : 1) : b ? 1 : 0, bar: a ? (r >= 5 ? 2 : 1) : b ? 1 : 0, grama: a && r >= 4 ? 1 : 0, est: a && r >= 3 ? 1 : 0 };
}
function initInv(c) {
  const a = eqDiv(c.div) === "A", r = c.rep, big = a && r >= 5, mid = a || (eqDiv(c.div) === "B" && r >= 2);
  return big ? { ct: 4, base: 4, dm: 3, tec: 3, cap: 3, sede: 3, loja: 3 } : mid ? { ct: 2, base: 2, dm: 2, tec: 2, cap: 1, sede: 2, loja: 2 } : { ct: 1, base: 1, dm: 1, tec: 1, cap: 1, sede: 1, loja: 1 };
}
function stadOf(c) { if (!c.stad) c.stad = initStad(c); return c.stad; }
function stadLevel(c, k) { return k === "cad" ? c.comfort || 0 : stadOf(c)[k] || 0; }
function youthPot(p) { let h = hash("pot" + p.n + p.a); h = (h ^ (h >>> 13)) >>> 0; return clamp(p.f + 4 + (h % 17) + Math.max(0, 21 - p.a) * 2, p.f, 92); }
function setupClubMgmt(st) {
  Object.values(st.clubs).forEach(c => {
    if (!c.cap) c.cap = initialCap(c.div, c.rep);
    if (!c.stad) { c.stad = initStad(c); if (!c.comfort) c.comfort = eqDiv(c.div) === "A" ? (c.rep >= 5 ? 2 : 1) : 0; }
    if (c.comfort == null) c.comfort = 0;
  });
  Object.values(st.players).forEach(p => { if (p.base == null) p.base = !p.v && p.a <= 19 && !!p.club; if (p.base && !p.pot) p.pot = youthPot(p); });
  st.inv = st.inv || { ct: 1, base: 1, dm: 1, cap: 1 };
  FAC_KEYS.forEach(k => { if (!st.inv[k]) st.inv[k] = 1; });
  st.mood = st.mood || { torcida: 60, elenco: 60, comissao: 60 };
  st.works = st.works || [];
  st.lastGate = st.lastGate || null;
  st.mode = st.mode || "normal";
}
// quando o técnico começa num clube: estrutura, preços e sócios desse clube
function initUserClub(st) {
  const c = st.clubs[st.userClub];
  st.inv = c.inv || initInv(c); c.inv = st.inv;
  stadOf(c); if (!c.tk) c.tk = refTicket(c); if (!c.sp) c.sp = refSocio(c);
  if (c.socios == null) c.socios = Math.round(fanbase(c) * socioRate(st, c, true));
  st.fin = st.fin || null;
}
function proIds(st, clubId) { return st.clubs[clubId].pids.filter(id => !st.players[id].base); }
function baseIds(st, clubId) { return st.clubs[clubId].pids.filter(id => st.players[id].base); }
// ----- Público e renda dos jogos em casa -----
function gateCalc(st, club, oppId, cupBoost, noRand) {
  const S = stadOf(club), mine = club.id === st.userClub, ref = refTicket(club), price = mine ? (club.tk || ref) : ref;
  const opp = st.clubs[oppId], big = opp ? Math.max(0, opp.rep) * 0.025 + (divRank(opp.div) < divRank(club.div) ? 0.08 : 0) : 0.03;
  let o = 0.40 + club.rep * 0.03 + big + club.comfort * 0.025 + S.cob * 0.035 + S.est * 0.03 + S.luz * 0.012 + S.telao * 0.012 + (cupBoost ? 0.05 : 0);
  if (mine && st.mood) o += (st.mood.torcida - 55) / 140;
  o *= clamp(Math.pow(ref / Math.max(1, price), 0.9), 0.15, 1.6);
  o = clamp(o + (noRand ? 0 : rnd(-0.05, 0.05)), 0.06, 1);
  const fans = Math.round(club.cap * o), soc = mine ? Math.min(Math.round(fans * 0.6), Math.round((club.socios || 0) * 0.2)) : 0; // sócios presentes pagam meia
  const tix = (fans - soc * 0.5) * price * (1 + club.comfort * 0.05) * (cupBoost ? 1.2 : 1);
  const bar = fans * [3, 7, 12, 18][S.bar] * Math.sqrt(econ(club.div));
  const cam = S.cam * ({ A: 350, B: 120, C: 45, D: 15 })[eqDiv(club.div)] * 1000 * econ(club.div);
  return { fans, soc, price, occ: o, tix: Math.round(tix / 1000), bar: Math.round(bar / 1000), cam: Math.round(cam / 1000), k: Math.round((tix + bar + cam) / 1000) };
}
// ----- Saúde do orçamento -----
// receita estimada por rodada: cota de TV + metade de um jogo em casa + (clube de técnico) sócios e loja
function roundIncome(st, c) { const tv = (st.tv && st.tv[c.div]) || 0, g = gateCalc(st, c, null, false, true).k * 0.5; return tv + g + (isHuman(st, c.id) ? socioRevenue(c) + lojaRevenue(st, c) : 0); }
// orçamento em risco: folha acima de 90% da receita ou caixa para menos de 6 rodadas de salário
function budgetRisk(st, clubId) { const c = st.clubs[clubId]; if (!c) return false; const w = weeklyWages(st, c); return w > roundIncome(st, c) * 0.9 || c.money < w * 6; }
// salário que pesa: só marca quando o orçamento está em risco e o jogador leva 7% ou mais da folha
function heavySalary(st, p, risk) { if (!p || p.v || !p.club) return false; const c = st.clubs[p.club]; if (risk === undefined) risk = budgetRisk(st, c.id); if (!risk) return false; const w = weeklyWages(st, c); return w > 0 && p.sal * (p.loan ? p.loan.share : 1) * (p.base ? 0.3 : 1) / 4 >= w * 0.07; }
const OLD_AGE = 32;
// pé preferido (a fonte de dados não traz essa informação: é estimado de forma fixa para cada jogador, como as características)
function footOf(p) { if (p.pe) return p.pe; let h = hash("pe" + p.n); h = (h ^ (h >>> 11)) >>> 0; const r = h % 100; return r < 6 ? "Ambidestro" : r < 28 ? "Canhoto" : "Destro"; }
function gateIncome(st, club, oppId, cupBoost) {
  { const i = mgrIdx(st, club.id); if (st.mgrs && i >= 0 && i !== st.cur) return withMgr(st, i, () => gateIncome(st, club, oppId, cupBoost)); }
  const g = gateCalc(st, club, oppId, cupBoost);
  if (club.id === st.userClub) { st.lastGate = { fans: g.fans, cap: club.cap, k: g.k, soc: g.soc, tix: g.tix, bar: g.bar, cam: g.cam, price: g.price }; finAdd(st, "gate", g.k); }
  return g.k;
}
function finAdd(st, key, v) { st.finCur = st.finCur || { gate: 0, tv: 0, soc: 0, loja: 0, wages: 0, works: 0 }; st.finCur[key] = (st.finCur[key] || 0) + v; }
// ----- Sócio-torcedor -----
function socioRate(st, c, initial) {
  const I = st.inv || {}, S = stadOf(c);
  let r = 0.0042 + ((I.sede || 1) - 1) * 0.0022 + (c.comfort || 0) * 0.0008 + S.cob * 0.0012 + S.est * 0.0006;
  if (!initial && st.mood) r += (st.mood.torcida - 55) / 3500;
  if (!initial) { const pos = userPos(st), n = (grpOf(st, c.id) || st.divisions[c.div]).length; if (st.round >= 5) r += (0.5 - pos / n) * 0.004; }
  const price = initial ? refSocio(c) : c.sp || refSocio(c);
  return Math.max(0.0005, r * clamp(Math.pow(refSocio(c) / Math.max(1, price), 1.4), 0.12, 2.2));
}
function socioTarget(st, c) { return Math.round(fanbase(c) * socioRate(st, c)); }
function socioRevenue(c) { return Math.round((c.socios || 0) * (c.sp || refSocio(c)) / 1000 / 4); } // por rodada (~semana)
function lojaRevenue(st, c) { return Math.round(fanbase(c) * 0.00002 * ((st.inv && st.inv.loja) || 1) * Math.sqrt(econ(c.div))); }
function popularity(st, c) {
  const base = 15 + (Math.max(-2, c.rep) + 2) * 4.5 + (DIV_BASE[c.div] - 46) * 0.4;
  return clamp(Math.round(c.id === st.userClub && st.mood ? base + (st.mood.torcida - 55) * 0.35 + ((c.socios || 0) / Math.max(1, fanbase(c)) - 0.01) * 600 : base), 1, 100);
}
function setPrices(st, tk, sp) {
  const c = st.clubs[st.userClub];
  if (isTecnico(st)) return { ok: false, msg: "No modo técnico, a diretoria define os preços." };
  if (tk != null) c.tk = clamp(Math.round(tk), 1, refTicket(c) * 6);
  if (sp != null) c.sp = clamp(Math.round(sp), 1, refSocio(c) * 6);
  return { ok: true };
}
// ----- Obras: estádio e instalações -----
function upInfo(st, grp, key) {
  const c = st.clubs[st.userClub];
  if (grp === "inv") { const I = INV[key], lvl = st.inv[key] || 1; return { name: I.name, desc: I.desc, lvl, max: 5, cost: lvl < 5 ? Math.max(50, Math.round(I.cost[lvl] * costScale(c) / 10) * 10) : 0, rounds: I.rounds[lvl] || 0 }; }
  const S = STAD[key], lvl = stadLevel(c, key);
  return { name: S.name, desc: S.desc, lvl, max: S.max, cost: lvl < S.max ? Math.max(50, Math.round(S.cost[lvl] * costScale(c) / 10) * 10) : 0, rounds: S.rounds[lvl] || 0, seats: key === "arq" && lvl < S.max ? Math.round(S.seats[lvl] * Math.min(1.6, Math.sqrt(econ(c.div))) / 500) * 500 : 0 };
}
function requestUpgrade(st, grp, key) {
  const c = st.clubs[st.userClub], U = upInfo(st, grp, key), wk = grp + ":" + key;
  if (U.lvl >= U.max) return { ok: false, msg: "Já está no nível máximo." };
  if ((st.works || []).some(w => w.key === wk || w.key === key)) return { ok: false, msg: "Já existe uma obra em andamento nessa área." };
  if (isTecnico(st) && !st._board) return { ok: false, msg: "No modo técnico, obras e melhorias são decisão do presidente e da diretoria." };
  if (c.money < U.cost) return { ok: false, msg: `Caixa insuficiente: a obra custa R$ ${fmtMoney(U.cost)}.` };
  c.money -= U.cost; finAdd(st, "works", U.cost);
  st.works.push({ key: wk, grp, k: key, level: U.lvl + 1, left: U.rounds, seats: U.seats || 0 });
  return { ok: true, msg: `Obra iniciada: ${U.name} nível ${U.lvl + 1}, por R$ ${fmtMoney(U.cost)}. Fica pronta em ${U.rounds} rodadas.` };
}
function requestInvestment(st, key) { return requestUpgrade(st, "inv", key); }
function requestStadium(st, kind) { return requestUpgrade(st, "stad", kind === "ampliar" ? "arq" : kind === "modernizar" ? "cad" : kind); }
function workCost(st, kind) { return upInfo(st, "stad", kind === "ampliar" ? "arq" : kind === "modernizar" ? "cad" : kind).cost; }
function finishWork(st, me, w) {
  const grp = w.grp || (INV[w.key] ? "inv" : "stad"), k = w.k || (w.key === "ampliar" ? "arq" : w.key === "modernizar" ? "cad" : w.key);
  if (grp === "inv") { st.inv[k] = w.level || (st.inv[k] || 1) + 1; st.news.unshift(`Obra concluída: ${INV[k].name} agora está no nível ${st.inv[k]}.`); if (k === "sede") st.mood.torcida = clamp(st.mood.torcida + 3, 0, 100); return; }
  const lvl = w.level || stadLevel(me, k) + 1;
  if (k === "cad") me.comfort = lvl; else stadOf(me)[k] = lvl;
  if (k === "arq") { const add = w.seats || STAD.arq.seats[Math.min(lvl - 1, 3)]; me.cap += add; st.news.unshift(`Arquibancada nova inaugurada: +${add.toLocaleString("pt-BR")} lugares, o estádio agora tem ${me.cap.toLocaleString("pt-BR")}.`); }
  else st.news.unshift(`Obra concluída no estádio: ${STAD[k].name} nível ${lvl}.`);
  st.mood.torcida = clamp(st.mood.torcida + (k === "arq" || k === "cob" ? 6 : 3), 0, 100);
}
function promoteYouth(st, pid) {
  const p = st.players[pid]; if (!p || p.club !== st.userClub || !p.base) return { ok: false, msg: "Jogador inválido." };
  p.base = false; removeOneVacancy(st, st.clubs[st.userClub], p.p);
  return { ok: true, msg: `${p.n} foi promovido ao elenco profissional.` };
}
function signYouth(st, pid) {
  const p = st.players[pid], me = st.clubs[st.userClub];
  if (!p || p.club === me.id || p.a > 20 || p.v) return { ok: false, msg: "Jogador indisponível para a base." };
  const price = Math.round(p.val * 1.2);
  if (me.money < price) return { ok: false, msg: "Dinheiro insuficiente." };
  if (isTecnico(st) && st.board.conf < 20) return { ok: false, msg: "A diretoria recusou o pedido." };
  const seller = p.club && st.clubs[p.club];
  if (seller) { seller.money += price; }
  me.money -= price; movePlayer(st, pid, me.id); p.base = true; p.pot = p.pot || youthPot(p); p.ct = Math.max(p.ct, st.season + 2);
  fillVacancies(st, seller || me);
  return { ok: true, msg: `${p.n} chegou para a base por R$ ${fmtMoney(price)}.` };
}
function potVisible(st, p) { return p.club === st.userClub ? st.inv.cap >= 2 : st.inv.cap >= 3; }
// chamado a cada rodada encerrada
function evoRound(st, r) { // evolução dos jogadores (a cada 4 rodadas)
  if (r % 4 === 3) Object.values(st.clubs).forEach(c => {
    const M = mgrData(st, c.id), mine = !!(M && M.inv), ct = mine ? M.inv.ct : 2, bl = mine ? M.inv.base : 2, tec = mine ? M.inv.tec || 1 : 2, com = mine && M.mood ? M.mood.comissao : 60;
    // quanto mais novo, mais rápido evolui; e evolui mais quem joga (base conta como jogos das categorias de base)
    const facil = (0.85 + (com - 50) / 400 + (tec - 1) * 0.03) * (M && M.coachP && COACH_KIND[M.coachP.kind] && COACH_KIND[M.coachP.kind].youth ? 1.25 : 1), played = Math.max(1, st.round * 0.6);
    c.pids.forEach(id => { const p = st.players[id]; if (p.v || p.a > 27) return;
      if (p.pot == null) p.pot = p.a <= 23 ? youthPot(p) : p.f + rint(0, 2);
      if (p.pot < p.f) p.pot = p.f;
      if (p.f >= p.pot) return;
      const rate = p.a <= 16 ? 0.032 : p.a <= 18 ? 0.03 : p.a <= 20 ? 0.026 : p.a <= 22 ? 0.02 : p.a <= 24 ? 0.013 : 0.006;
      const play = p.base ? 0.6 + bl * 0.05 : 0.45 + 0.55 * Math.min(1, (p.j || 0) / played);
      const g = (p.pot - p.f) * rate * play * (facil + (p.base ? bl : ct) * 0.05);
      const inc = Math.floor(g) + (Math.random() < g - Math.floor(g) ? 1 : 0) + (p.a <= 22 && p.pot - p.f > 2 && Math.random() < 0.25 ? 1 : 0);
      if (inc > 0) { p.f = Math.min(p.pot, p.f + inc); p.val = playerValue(p, c.div); } });
  });
}
function clubRound(st, r) {
  const me = st.clubs[st.userClub];
  if (!me.tk) initUserClub(st);
  // obras
  st.works.forEach(w => w.left--);
  st.works.filter(w => w.left <= 0).forEach(w => finishWork(st, me, w));
  st.works = st.works.filter(w => w.left > 0);
  // sócios-torcedores e loja
  const before = me.socios || 0, target = socioTarget(st, me);
  me.socios = Math.max(0, Math.round(before + (target - before) * 0.12 + rnd(-0.004, 0.004) * before));
  st.socioDelta = me.socios - before;
  const soc = socioRevenue(me), loja = lojaRevenue(st, me); me.money += soc + loja; finAdd(st, "soc", soc); finAdd(st, "loja", loja);
  // evolução (a cada 4 rodadas)
  // ambiente
  const last = (st.roundResults || []);
  last.forEach(x => {
    const t = x === "V" ? [3, 2, 2] : x === "D" ? [-4, -2, -2] : [0, 0, 0];
    st.mood.torcida += t[0]; st.mood.elenco += t[1]; st.mood.comissao += t[2];
  });
  st.roundResults = [];
  const rel = (me.tk || refTicket(me)) / refTicket(me), rs = (me.sp || refSocio(me)) / refSocio(me);
  st.mood.torcida += clamp((1 - rel) * 1.6, -2, 0.8) + clamp((1 - rs) * 0.8, -1, 0.4);
  if (me.money < 0) { st.mood.elenco -= 3; st.mood.comissao -= 2; }
  st.mood.comissao += (st.inv.ct + st.inv.dm + (st.inv.tec || 1) - 3) * 0.1;
  for (const k in st.mood) st.mood[k] = clamp(st.mood[k] + (60 - st.mood[k]) * 0.03, 0, 100);
}
// ----- Negociação com o jogador: salário, anos de contrato e motivos de recusa -----
function facScore(st, c) {
  const MD = mgrData(st, c.id); if (MD && MD.inv) { const I = MD.inv, S = stadOf(c); return (I.ct + (I.tec || 1) + I.dm - 3) * 2.2 + (c.comfort + S.cob + S.arq * 0.5) * 1.4 + (I.base - 1) * 0.6; }
  return Math.max(0, c.rep) * 1.6 + (econ(c.div) >= 2 ? 10 : 0) + (eqDiv(c.div) === "A" ? 3 : 0);
}
function popScore(st, c) { return popularity(st, c) / 4; }
function playerAsk(st, p, toId) {
  const to = st.clubs[toId], from = p.club ? st.clubs[p.club] : null;
  const EU = ["ENG", "ESP", "GER", "ITA", "FRA"], gapE = from && EU.includes(from.cc) && !EU.includes(to.cc) && p.a <= 30 ? 10 : 0;
  const gapL = from ? (DIV_BASE[from.div] - DIV_BASE[to.div]) * 1.5 + gapE : 0, gapF = from ? (facScore(st, from) - facScore(st, to)) * 0.6 : 0, gapP = from ? popScore(st, from) - popScore(st, to) : 0;
  const gap = gapL + gapF + gapP;
  const base = Math.max(playerSalary(p, to.div), p.sal * (gap > 0 ? 1 : 0.8));
  const ask = Math.max(5, Math.round(base * (1.1 + Math.max(0, gap) * 0.03) / 5) * 5);
  return { ask, gap, gapL, gapF, gapP, gapE, years: p.a >= 31 ? 2 : p.a <= 23 ? 3 : 2 };
}
function playerTerms(st, pid, toId, sal, years) {
  const p = st.players[pid], to = st.clubs[toId], A = playerAsk(st, p, toId);
  st.neg = st.neg || {}; const N = st.neg[pid] && st.neg[pid].round === st.round ? st.neg[pid] : (st.neg[pid] = { round: st.round, tries: 0 });
  if (N.tries >= 4) return { ok: false, final: true, reason: `${p.n} cansou de negociar. Tente de novo na próxima rodada.`, ask: A.ask };
  N.tries++;
  const worst = [["nível", A.gapL], ["estrutura", A.gapF], ["popularidade", A.gapP]].sort((a, b) => b[1] - a[1])[0][0];
  const why = { "nível": A.gapE ? "quer continuar jogando na Europa, onde tem mais visibilidade" : `não quer jogar num campeonato mais fraco (${divFull(to.div)})`, "estrutura": "achou a estrutura do clube fraca (CT, tecnologia, departamento médico e estádio)", "popularidade": "acha o clube pouco popular e com pouca projeção" }[worst];
  if (A.gap > 18 && sal < A.ask * 1.5) return { ok: false, kind: worst, reason: `${p.n} ${why}. Só aceitaria com um salário bem acima: R$ ${fmtMoney(Math.round(A.ask * 1.5))}/mês.`, ask: Math.round(A.ask * 1.5 / 5) * 5 };
  if (p.a >= 30 && years < A.years) return { ok: false, kind: "anos", reason: `${p.n} quer segurança: pede pelo menos ${A.years} anos de contrato.`, ask: A.ask, years: A.years };
  if (p.a <= 23 && years > 4) return { ok: false, kind: "anos", reason: `${p.n} não quer se prender tanto tempo: aceita no máximo 4 anos.`, ask: A.ask, years: 4 };
  if (sal < A.ask * 0.97) {
    const close = sal >= A.ask * 0.85;
    return { ok: false, kind: "salário", reason: close ? `${p.n} achou o salário um pouco baixo e pede R$ ${fmtMoney(A.ask)}/mês.` : `${p.n} recusou: o salário ficou bem abaixo do que ele pede (R$ ${fmtMoney(A.ask)}/mês)${A.gap > 6 ? ", e ele também " + why : ""}.`, ask: A.ask };
  }
  return { ok: true, ask: A.ask };
}
// propostas por jogadores da base: a diretoria decide
function maybeBaseOffer(st) {
  if (!st.userClub || Math.random() > 0.07) return;
  const me = st.clubs[st.userClub], youth = baseIds(st, me.id).map(id => st.players[id]).filter(p => p.f >= 45);
  if (!youth.length) return;
  const p = pick(youth), buyers = Object.values(st.clubs).filter(c => c.id !== me.id && !isHuman(st, c.id) && divRank(c.div) <= divRank(me.div) && c.money > p.val * 1.5);
  if (!buyers.length) return;
  const b = pick(buyers), amount = Math.round(p.val * rnd(0.9, 1.8) / 10) * 10, accept = amount >= p.val * 1.35 && Math.random() < 0.7;
  if (accept) { b.money -= amount; me.money += amount; movePlayer(st, p.id, b.id); p.base = false; st.news.unshift(`A diretoria vendeu ${p.n}, da base, ao ${b.name} por R$ ${fmtMoney(amount)}.`); st.mood.torcida -= 2; }
  else st.news.unshift(`A diretoria recusou proposta de R$ ${fmtMoney(amount)} do ${b.name} por ${p.n}, da base.`);
}
function seasonYouth(st) {
  Object.values(st.clubs).forEach(c => c.pids.forEach(id => { const p = st.players[id];
    if (!p.base) return;
    if (p.a >= 21) { p.base = false; const M = mgrData(st, c.id); if (M && M.news) M.news.unshift(`${p.n} completou 21 anos e subiu automaticamente ao profissional.`); }
    else if (!isHuman(st, c.id) && p.f >= DIV_BASE[c.div] + 4) p.base = false; // clubes da IA promovem quem está pronto
  }));
}

// ----- Negociações: proposta de compra e empréstimo -----
function isKey(st, p) {
  if (!p.club) return false;
  const top = proIds(st, p.club).map(id => st.players[id]).filter(x => !x.v).sort((a, b) => b.f - a.f).slice(0, 11).map(x => x.id);
  return top.includes(p.id);
}
function askPrice(st, p) { return Math.round(p.val * 1.1 * (isKey(st, p) ? 1.25 : 1) * (p.base ? 1.1 : 1) / 10) * 10; }
// resposta do clube a uma oferta (valor em mil R$)
function evalOffer(st, pid, amount) {
  const p = st.players[pid], ask = askPrice(st, p);
  if (amount >= ask) return { status: "accepted", ask };
  if (amount >= ask * 0.8) return { status: "counter", counter: Math.round((ask + amount) / 2 / 10) * 10, ask };
  return { status: "refused", ask };
}
function executeBuy(st, pid, amount, toBase, terms) {
  const p = st.players[pid], me = st.clubs[st.userClub], seller = st.clubs[p && p.club];
  if (p && p.club && !toBase && !windowOpen(st)) return { ok: false, msg: windowInfo(st).txt + "." };
  if (!p || !seller || p.club === me.id) return { ok: false, msg: "Jogador indisponível." };
  if (me.money < amount) return { ok: false, msg: "Dinheiro insuficiente." };
  { const b = budgetCheck(st, amount) || wageCheck(st, (terms && terms.sal) || p.sal); if (b) return b; }
  if (proIds(st, me.id).length >= 40 && !toBase) return { ok: false, msg: "Elenco cheio (máx. 40)." };
  me.money -= amount; seller.money += amount; const wasBase = p.base; budgetSpend(st, amount);
  movePlayer(st, pid, me.id); p.base = !!toBase && p.a <= 20; if (p.base) p.pot = p.pot || youthPot(p);
  p.ct = terms ? st.season + terms.years : Math.max(p.ct, st.season + 2); delete p.loan;
  if (terms) p.sal = terms.sal;
  fillVacancies(st, seller);
  return { ok: true, msg: `${p.n} contratado ${p.base ? "para a base " : ""}por R$ ${fmtMoney(amount)}${wasBase ? " (vindo da base do " + seller.name + ")" : ""}.` };
}
// empréstimo até o fim da temporada; share = parte do salário que você paga (0.5, 0.75 ou 1)
function evalLoan(st, pid, share) {
  const p = st.players[pid];
  if (p.base) return { ok: false, msg: "Jogadores da base não são emprestados por esse clube." };
  if (p.loan) return { ok: false, msg: "Esse jogador já está emprestado." };
  if (isKey(st, p)) return share >= 1 && Math.random() < 0.2 ? { ok: true } : { ok: false, msg: `O ${st.clubs[p.club].name} não empresta um titular.` };
  return Math.random() < 0.35 + share * 0.45 ? { ok: true } : { ok: false, msg: `O ${st.clubs[p.club].name} recusou. Tente pagando uma parte maior do salário.` };
}
function executeLoan(st, pid, share) {
  const p = st.players[pid], from = p.club, me = st.clubs[st.userClub];
  if (!windowOpen(st)) return { ok: false, msg: windowInfo(st).txt + "." };
  if (proIds(st, me.id).length >= 40) return { ok: false, msg: "Elenco cheio (máx. 40)." };
  movePlayer(st, pid, me.id); p.base = false; p.loan = { from, share, until: st.season };
  fillVacancies(st, st.clubs[from]);
  return { ok: true, msg: `${p.n} chegou por empréstimo do ${st.clubs[from].name} até o fim de ${st.season} (você paga ${Math.round(share * 100)}% do salário).` };
}
function returnLoans(st) {
  const back = {};
  Object.values(st.players).forEach(p => {
    if (!p.loan || !p.club) return; const from = st.clubs[p.loan.from];
    if (from) { if (isHuman(st, p.club)) (back[p.club] = back[p.club] || []).push(p.n); movePlayer(st, p.id, from.id); }
    delete p.loan;
  });
  return back;
}

// ----- Mercado -----
function buyPlayer(st, pid, terms) {
  const p = st.players[pid], buyer = st.clubs[st.userClub];
  if (!p || p.club === buyer.id || p.v) return { ok: false, msg: "Jogador indisponível." };
  if (buyer.pids.length >= 40) return { ok: false, msg: "Elenco cheio (máx. 40)." };
  if (!p.club) { // jogador livre: paga só luvas
    const sal = terms ? terms.sal : p.sal, fee = sal * 2; if (buyer.money < fee) return { ok: false, msg: "Dinheiro insuficiente para as luvas." };
    { const b = budgetCheck(st, fee) || wageCheck(st, sal); if (b) return b; } budgetSpend(st, fee);
    buyer.money -= fee; p.ct = st.season + (terms ? terms.years : 2); p.sal = sal; movePlayer(st, pid, buyer.id);
    return { ok: true, msg: `${p.n} assinou com o ${buyer.name} (luvas de R$ ${fmtMoney(fee)}).` };
  }
  const price = Math.round(p.val * 1.1);
  if (buyer.money < price) return { ok: false, msg: "Dinheiro insuficiente." };
  const seller = st.clubs[p.club];
  if (seller.pids.filter(id => st.players[id].p === p.p && !st.players[id].v).length <= MIN_POS[p.p] - 1 && Math.random() < 0.5) return { ok: false, msg: `${seller.name} recusou a proposta.` };
  buyer.money -= price; seller.money += price; p.ct = Math.max(p.ct, st.season + 2); movePlayer(st, pid, buyer.id);
  return { ok: true, msg: `${p.n} contratado por R$ ${fmtMoney(price)}.` };
}
function sellPlayer(st, pid) {
  const p = st.players[pid], seller = st.clubs[st.userClub];
  if (!p || p.club !== seller.id || p.v) return { ok: false, msg: "Não é possível vender." };
  if (p.loan) return { ok: false, msg: "Jogador emprestado não pode ser vendido." };
  if (seller.pids.filter(id => !st.players[id].v).length <= 16) return { ok: false, msg: "Elenco muito curto para vender." };
  const di = divRank(seller.div);
  const targets = Object.values(st.clubs).filter(c => c.id !== seller.id && divRank(c.div) <= di + 0.5 && c.money > p.val);
  if (!targets.length) return { ok: false, msg: "Nenhum clube interessado." };
  const buyer = pick(targets), price = Math.round(p.val * 0.85);
  buyer.money -= price; seller.money += price; budgetGain(st, price); movePlayer(st, pid, buyer.id);
  return { ok: true, msg: `${p.n} vendido ao ${buyer.name} por R$ ${fmtMoney(price)}.` };
}
function renewCost(p) { return { sal: Math.round(p.sal * (p.a >= 32 ? 1.05 : 1.15)), fee: p.sal * 2 }; }
function renewPlayer(st, pid, years) {
  const p = st.players[pid], c = st.clubs[st.userClub]; if (!p || p.club !== c.id) return { ok: false, msg: "Jogador inválido." };
  const { sal, fee } = renewCost(p); if (c.money < fee) return { ok: false, msg: "Dinheiro insuficiente para as luvas." };
  if (p.a >= 34 && years > 1) return { ok: false, msg: `${p.n} só aceita renovar por 1 temporada.` };
  c.money -= fee; p.sal = sal; p.ct = Math.max(p.ct, st.season) + years;
  return { ok: true, msg: `${p.n} renovou até ${p.ct}.` };
}
function fmtMoney(k) {
  const v = k * 1000, s = v < 0 ? "-" : "", a = Math.abs(v);
  if (a >= 1e9) return s + (a / 1e9).toFixed(2).replace(".", ",") + " bi";
  if (a >= 1e6) return s + (a / 1e6).toFixed(1).replace(".", ",") + " mi";
  return s + Math.round(a / 1000) + " mil";
}

// ----- Saves antigos -----
function migrate(st) {
  if (st.v < 2) migrateV2(st);
  if (st.v < 3) {
    st.v = 3; st.bench = null;
    Object.values(st.players).forEach(p => { if (p.p === "D") p.p = LATERAIS.has(p.n) ? "L" : "Z"; if (!p.tr) p.tr = p.v ? [] : assignTraits(p); });
    Object.values(st.clubs).forEach(c => { balanceDefense(st, c); fillVacancies(st, c); });
    st.lineup = null;
  }
  if (st.v < 4) {
    st.v = 4; const T = typeof NUMBERS !== "undefined" ? NUMBERS : {};
    Object.values(st.clubs).forEach(c => assignNumbers(st, c, T[c.id]));
    st.free.forEach(id => { const p = st.players[id]; if (p && !p.num) p.num = PREF_NUM[p.p][0]; });
  }
  if (st.v < 5) {
    st.v = 5; st.legacy = true; st.lgOffset = { A: 0, B: 0, C: 0, D: 0 }; st.ko = {}; st.played = {}; st.roundNews = [];
    st.groups = { C: [[...st.divisions.C]], D: st.dGroups || [[...st.divisions.D]] }; delete st.cup;
  }
  if (st.v < 6) { st.v = 6; setupClubMgmt(st); Object.values(st.clubs).forEach(c => fillVacancies(st, c)); st.lineup = null; st.bench = null; }
  if (st.v < 7) { st.v = 7; const T = typeof NUMBERS !== "undefined" ? NUMBERS : {}; Object.values(st.clubs).forEach(c => { if (T[c.id]) assignNumbers(st, c, T[c.id]); }); }
  if (st.v < 8) { st.v = 8; if (st.legacy) upgradeLegacy(st); }
  if (st.v < 9) migrateV9(st);
  if (st.v < 10) { st.v = 10; setupClubMgmt(st); if (st.userClub) { const c = st.clubs[st.userClub]; c.inv = st.inv; FAC_KEYS.forEach(k => { if (!st.inv[k]) st.inv[k] = 1; }); stadOf(c); c.tk = Math.round(refTicket(c) * ({ 0: 0.7, 1: 1, 2: 1.35 })[st.tickets ?? 1]); c.sp = refSocio(c); if (c.socios == null) c.socios = Math.round(fanbase(c) * socioRate(st, c, true)); } }
  Object.values(st.players).forEach(p => { if (p.orig === undefined) p.orig = p.club && !p.v ? p.club : null; });
  if (!st.nt && NTL.length) ntSeason(st);
  if (st.v < 12) { st.v = 12; Object.values(st.players).forEach(p => { if (p.club && (p.sus || p.yc)) { const c = compOf(st.clubs[p.club] ? st.clubs[p.club].div : "A"); if (p.sus) (p.ss = {})[c] = [p.sus, p.susWhy || ""]; if (p.yc) (p.ycc = {})[c] = p.yc; } }); }
  if (st.v < 15) { st.v = 15; Object.values(st.clubs).forEach(c => fillVacancies(st, c)); if (st.lineup) { st.lineup = st.lineup.filter(id => st.players[id]); st.bench = (st.bench || []).filter(id => st.players[id]); } }
  if (st.v < 14) { st.v = 14; // elencos reais novos (Séries B, C e D que estavam "a definir")
    const F = typeof BR_FILL !== "undefined" ? BR_FILL : {};
    for (const [id, sq] of Object.entries(F)) { const c = st.clubs[id]; if (!c || isHuman(st, id)) continue;
      if (c.pids.filter(pid => !st.players[pid].v).length >= 12) continue;
      const have = new Set(Object.values(st.players).filter(p => p.club && !p.v).map(p => p.n));
      replaceSquad(st, id, parseSquad(sq).filter(p => !have.has(p.n))); assignNumbers(st, c, null, true); }
  }
  if (st.v < 13) { st.v = 13; if (!st.regs && st.round === 0) { st.lgSlots = {}; regSetup(st); st.totalRounds = Math.max(...Object.keys(st.fixtures).map(k => lastIndex(st, k))) + 3; } }
  regNames(st);
  if (st.v < 11) { st.v = 11; if (!st.cont && st.round === 0 && st.ko) { contSetup(st, true); st.totalRounds = Math.max(st.totalRounds || 0, ...Object.keys(st.fixtures).map(k => lastIndex(st, k))) + 3; } }
  return st;
}
function upgradeLegacy(st) {
  const r = st.round, skip = [];
  if (r > lastIndex(st, "B")) skip.push("BPO");
  if (r > lastIndex(st, "C")) skip.push("CF");
  if (r > lastIndex(st, "D")) skip.push("DKO", "DPO");
  if (!st.ko.CDB) {
    if (r <= 4) { setupCopa(st, true); st.ko.CDB.phases.forEach(p => { p.rounds = p.rounds.map(x => x + r); }); }
    else skip.push("CDB");
  }
  st.skip = skip; st.legacy = false;
}
// v9: chegam as ligas estrangeiras e os elencos que faltavam no Brasil
function migrateV9(st) {
  st.v = 9; const D = { WORLD_CLUBS: typeof WORLD_CLUBS !== "undefined" ? WORLD_CLUBS : {}, BR_FILL: typeof BR_FILL !== "undefined" ? BR_FILL : {} };
  Object.keys(LG).forEach(k => { st.divisions[k] = st.divisions[k] || []; });
  Object.values(st.clubs).forEach(c => { c.cc = c.cc || "BRA"; });
  // elencos brasileiros que estavam vazios
  for (const [id, sq] of Object.entries(D.BR_FILL)) {
    const c = st.clubs[id]; if (!c || c.pids.some(pid => !st.players[pid].v)) continue;
    replaceSquad(st, id, parseSquad(sq)); assignNumbers(st, c, null, true);
  }
  const seen = new Set(Object.values(st.players).map(p => p.n + "|" + p.a));
  st._addClub = (row, div) => {
    const [id, name, short, uf, c1, c2, rep, squad] = row;
    const club = { id, name, short, uf, c1, c2, rep, div, cc: LG[div].c, pids: [] };
    st.clubs[id] = club; st.divisions[div].push(id);
    let list = parseSquad(squad).filter(p => { const key = p.n + "|" + p.a; if (p.n.includes(" ") && seen.has(key)) return false; seen.add(key); return true; });
    while (list.length > MAX_SQUAD) { const victim = [...list].sort((x, y) => x.a - y.a).find(x => list.filter(y => y.p === x.p).length > MIN_POS[x.p] + 1); if (!victim) break; list.splice(list.indexOf(victim), 1); }
    list.forEach(p => addPlayer(st, club, p)); balanceDefense(st, club); fillVacancies(st, club); assignNumbers(st, club, null, true);
    club.money = initialMoney(div, rep);
  };
  addWorld(st, D); delete st._addClub;
  setupClubMgmt(st); Object.values(st.clubs).forEach(c => fillVacancies(st, c));
  // ligas de fora começam agora, se ainda houver calendário; senão, na próxima temporada
  const left = lastIndex(st, "A") - st.round + 1;
  if (left >= 12) { setupWorld(st, st.round, left - 4); st.totalRounds = Math.max(st.totalRounds || 0, ...Object.keys(st.fixtures).map(k => lastIndex(st, k)) ) + 3; }
}
function migrateV2(st) {
  st.v = 2; st.free = st.free || []; st.board = st.board || { conf: 60 }; st.posture = "eq"; st.career = []; st.offer = null;
  Object.values(st.players).forEach(p => { p.inj = 0; p.sus = 0; p.yc = 0; p.gc = 0; if (p.ct == null) p.ct = st.season + (p.v ? 5 : hash(p.n) % 4); });
  st.results && DIVS.forEach(d => st.results[d].forEach(r => r.forEach(m => m.ev && m.ev.forEach(e => e.t = e.t || "goal"))));
  st.expected = expectedPos(st, st.userClub);
}

if (typeof module !== "undefined") module.exports = { preseasonWeek, boardDecideOffer, footOf, scoutAdd, scoutCancel, boardScout, careerStats, seasonRecord, listForSale, cashFlow, wageCheck, shootout, penOrder, fillLineup, fkTaker, resign, regReset, boardWorks, CAREER, COACH_KIND, isPresidente, isCareer, coachMarket, hireCoach, setBudget, careerDraw, sponsorOffers, chooseSponsor, sponsorSeason, presidentElection, ownClubSetup, ownPool, ownPrice, ownSign, ownAuto, regSetup, regHooks, regChampions, isRegKey, lgRoundNo, regInfo, regNames, UF_ADJ, ntDayPlan, ntBreakDue, ntDay, ntEvents, ntOfferRound, ntClubId, ntInject, ntEject, NT_KEYS, ntKeyName, setNTUser: (u) => { NT_USER = u || {}; }, setNTPre: (k, m) => { NT_PRE[k] = m; }, footOf, NT_NAME, NT_CONF, ntSetup, ntSeason, ntEndSeason, ntTable, ntSquad, ntAutoSquad, ntPool, ntStrength, ntRanks, acceptNT, answerNTRenew, declineNT, leaveNT, setNTSquad, ntGoal, reachedTxt, coachRep, aiMarket, rebirth, injName, windowOpen, windowInfo, canPre, preContract, openAuctions, placeBid, auctionRound, auctionable, answerRetire, rescindPlayer, rescindCost, remainingWages, mor, punishPlayer, moraleRound, rateMatch, dispMin, penTaker, captainOf, needET, compOf, loadCards, saveCards, susList, cond, condFactor, effF, seedPower, shuffle, setGoalModel, roundIncome, budgetRisk, heavySalary, OLD_AGE, MKEYS, mgrCount, useMgr, withMgr, forEachMgr, mgrIdx, isHuman, mgrData, humanClubs, addManager, CONT, CONT_NAME, isContKey, contBase, contChampions, contSetup, ccOf, swissRounds, STAD, STAD_KEYS, FAC_KEYS, upInfo, requestUpgrade, gateCalc, refTicket, refSocio, fanbase, socioTarget, socioRevenue, lojaRevenue, popularity, setPrices, initUserClub, playerAsk, playerTerms, stadLevel, stadOf, LG, COUNTRY, REGIONS, WORLD_KEYS, leaguesOf, divFull, divRank, eqDiv, grpOf, worldKeys, isWorldKey, worldChampion, baseKey, isKey, askPrice, evalOffer, executeBuy, evalLoan, executeLoan, returnLoans, INV, TICKET, proIds, baseIds, requestInvestment, requestStadium, workCost, promoteYouth, signYouth, potVisible, youthPot, MARKINGS, STYLES, STYLE_INFO, STYLE_VS, styleVs, aiStyle, matchReport, COMP_NAME, fixturesForRound, pendingUserFixtures, playFixture, finishRound, fxLabel, koOpts, userKOStatus, koWinners, lastIndex, roleAt, rolesFromPos, formationName, defaultPositions, teamStrengthRoles, POS_ORDER, POS_LONG, TRAITS, BENCH_SIZE, autoBench, DIVS, DIV_NAME, FORMATIONS, POSTURES, POS_NAME, MAX_SUBS, newState, playRound, createMatch, stepMinute, doSub, autoSub, recalc, quickMatch, simulateMatch, userFixture, table, zones, scorers, seasonOver, endSeason, buyPlayer, sellPlayer, renewPlayer, renewCost, answerOffer, takeJob, getLineup, bestLineup, teamStrength, replaceSquad, parseImport, fmtMoney, weeklyWages, expectedPos, userPos, migrate, available };
