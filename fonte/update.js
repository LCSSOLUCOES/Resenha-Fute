// ---------- Aviso de versão nova (no site, quem está com o jogo aberto recebe a atualização) ----------
const APP_VER = "__APP_VER__";
function checkUpdate() {
  if (!/^https?:/.test(location.protocol) || /claude|anthropic|claudeusercontent/.test(location.host)) return;
  fetch(location.pathname + "?v=" + Date.now(), { cache: "no-store" }).then(r => r.ok ? r.text() : "").then(t => {
    const m = /const APP_VER = "(\d+)"/.exec(t); if (!m || m[1] === APP_VER || $("updbar")) return;
    document.body.insertAdjacentHTML("beforeend", `<div id="updbar"><span>⚡ Tem versão nova do Resenha Fute.</span><button class="gold sm" id="updgo">Atualizar agora</button></div>`);
    $("updgo").onclick = () => { try { if (st && !ON) save(true); } catch (e) {} setTimeout(() => location.reload(), 600); };
  }).catch(() => {});
}
setTimeout(() => { if ($("hver")) $("hver").textContent = "· v" + APP_VER.slice(-5); }, 0); setTimeout(checkUpdate, 8000); setInterval(checkUpdate, 5 * 60 * 1000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkUpdate(); });
