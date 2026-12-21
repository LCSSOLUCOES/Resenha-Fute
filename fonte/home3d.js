
// ---------- Animação da tela inicial: estádio à noite (three.js) ----------
var HOME3D = { on: false };
function homeScene() {
  const box = $("harena"); if (!box || HOME3D.r) { HOME3D.on = true; if (HOME3D.loop) HOME3D.loop(); return; }
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" }); } catch (e) { box.classList.add("nogl"); return; }
  const small = Math.min(innerWidth, innerHeight) < 600;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  renderer.shadowMap.enabled = !small; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  box.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050d14); scene.fog = new THREE.FogExp2(0x040a10, 0.0042);
  const cam = new THREE.PerspectiveCamera(38, 1, 0.5, 900);
  const W = 105, H = 68;
  // ---- gramado com faixas e marcações desenhadas numa textura ----
  const tc = document.createElement("canvas"); tc.width = 2048; tc.height = 1326; const g = tc.getContext("2d");
  const sx = tc.width / (W + 10), sy = tc.height / (H + 10), X = x => (x + 5) * sx, Y = y => (y + 5) * sy;
  for (let i = 0; i < 22; i++) { g.fillStyle = i % 2 ? "#23772f" : "#1d6728"; g.fillRect(i * tc.width / 22, 0, tc.width / 22 + 1, tc.height); }
  const grad = g.createRadialGradient(tc.width / 2, tc.height / 2, 50, tc.width / 2, tc.height / 2, tc.width * 0.7); grad.addColorStop(0, "rgba(255,255,220,.10)"); grad.addColorStop(1, "rgba(0,0,0,.28)"); g.fillStyle = grad; g.fillRect(0, 0, tc.width, tc.height);
  g.strokeStyle = "rgba(255,255,255,.92)"; g.lineWidth = 0.14 * sx; g.lineJoin = "round";
  g.strokeRect(X(0), Y(0), W * sx, H * sy); g.beginPath(); g.moveTo(X(W / 2), Y(0)); g.lineTo(X(W / 2), Y(H)); g.stroke();
  g.beginPath(); g.ellipse(X(W / 2), Y(H / 2), 9.15 * sx, 9.15 * sy, 0, 0, Math.PI * 2); g.stroke();
  [0, 1].forEach(s => { const x0 = s ? W : 0, d = s ? -1 : 1;
    g.strokeRect(Math.min(X(x0), X(x0 + d * 16.5)), Y(H / 2 - 20.16), 16.5 * sx, 40.32 * sy);
    g.strokeRect(Math.min(X(x0), X(x0 + d * 5.5)), Y(H / 2 - 9.16), 5.5 * sx, 18.32 * sy);
    g.beginPath(); g.ellipse(X(x0 + d * 11), Y(H / 2), 9.15 * sx, 9.15 * sy, 0, s ? Math.PI - 0.93 : -0.93, s ? Math.PI + 0.93 : 0.93); g.stroke();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(X(x0 + d * 11), Y(H / 2), 0.25 * sx, 0, 7); g.fill(); });
  g.beginPath(); g.arc(X(W / 2), Y(H / 2), 0.3 * sx, 0, 7); g.fill();
  const tex = new THREE.CanvasTexture(tc); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(W + 10, H + 10), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0 }));
  pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(W + 40, H + 40), new THREE.MeshStandardMaterial({ color: 0x14361d, roughness: 1 })); apron.rotation.x = -Math.PI / 2; apron.position.y = -0.02; scene.add(apron);
  // ---- gols ----
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.2 });
  const netMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.28 });
  const nets = [];
  [-1, 1].forEach(s => {
    const gx = s * W / 2, grp = new THREE.Group(); grp.position.set(gx, 0, 0); scene.add(grp);
    const post = (h, x, y, z, rx, rz) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, h, 12), white); m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; m.castShadow = true; grp.add(m); };
    post(2.44, 0, 1.22, -3.66); post(2.44, 0, 1.22, 3.66); post(7.32, 0, 2.44, 0, Math.PI / 2);
    const net = new THREE.Mesh(new THREE.BoxGeometry(2, 2.44, 7.32, 6, 8, 22), netMat); net.position.set(s * 1, 1.22, 0); grp.add(net); nets.push({ net, s, base: net.geometry.attributes.position.array.slice() });
  });
  // ---- arquibancadas (anéis) com torcida em pontos ----
  const standMat = new THREE.MeshStandardMaterial({ color: 0x0a1018, roughness: 1 }), roofMat = new THREE.MeshStandardMaterial({ color: 0x1b2633, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide });
  const crowdPos = [], crowdCol = [], palette = [[1, 0.83, 0.23], [0.95, 0.95, 0.95], [0.18, 0.62, 0.32], [0.9, 0.2, 0.2], [0.2, 0.35, 0.9]];
  // estádio: uma tigela elíptica com degraus, e a torcida espalhada nela
  const prof = []; for (let k = 0; k <= 14; k++) { const r = 1 + k * 0.034, y = 0.6 + k * 1.75; prof.push(new THREE.Vector2(r, y), new THREE.Vector2(r + 0.034, y)); }
  prof.push(new THREE.Vector2(1.5, 26.4), new THREE.Vector2(1.5, 0));
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), standMat); bowl.scale.set(64, 1, 47); bowl.material.side = THREE.DoubleSide; scene.add(bowl);
  const N = small ? 14000 : 34000;
  for (let n = 0; n < N; n++) {
    const t = Math.random() * Math.PI * 2, kf = Math.random() * 14, k = Math.floor(kf), fr = kf - k, r = 1 + k * 0.034 + 0.006 + fr * 0.028, y = 0.6 + k * 1.75 + 0.55 + fr * 0.9 + Math.random() * 0.35;
    crowdPos.push(Math.cos(t) * r * 64, y, Math.sin(t) * r * 47);
    const pp = Math.random() < 0.5 ? palette[0] : palette[(Math.random() * palette.length) | 0], dim = 0.3 + Math.random() * 0.55; crowdCol.push(pp[0] * dim, pp[1] * dim, pp[2] * dim);
  }
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(crowdPos, 3)); cg.setAttribute("color", new THREE.Float32BufferAttribute(crowdCol, 3));
  const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill(); return new THREE.CanvasTexture(c); })();
  const crowd = new THREE.Points(cg, new THREE.PointsMaterial({ size: small ? 0.75 : 0.62, vertexColors: true, sizeAttenuation: true, map: dot, alphaTest: 0.5, transparent: false })); scene.add(crowd);
  const baseCol = Float32Array.from(crowdCol);
  // teto em volta
  const roof = new THREE.Mesh(new THREE.RingGeometry(1.42, 1.62, 96), roofMat); roof.rotation.x = -Math.PI / 2; roof.scale.set(64, 47, 1); roof.position.y = 30; scene.add(roof);
  // ---- refletores ----
  const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), rg = x.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, "rgba(255,255,240,1)"); rg.addColorStop(0.18, "rgba(255,250,215,.85)"); rg.addColorStop(0.45, "rgba(255,240,190,.22)"); rg.addColorStop(1, "rgba(255,240,190,0)"); x.fillStyle = rg; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; })();
  const towers = [[-82, -58], [82, -58], [-82, 58], [82, 58]];
  towers.forEach(([x, z], i) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1, 46, 8), new THREE.MeshStandardMaterial({ color: 0x2a3440, metalness: 0.6, roughness: 0.4 })); pole.position.set(x, 23, z); scene.add(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 1), new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff2c4, emissiveIntensity: 2.2 })); panel.position.set(x, 47, z); panel.lookAt(0, 0, 0); scene.add(panel);
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff3cf, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); spr.scale.set(34, 34, 1); spr.position.set(x, 47, z); scene.add(spr);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(30, 70, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    cone.position.set(x * 0.55, 23, z * 0.55); cone.lookAt(x, 47, z); cone.rotateX(Math.PI / 2); scene.add(cone);
    const L = new THREE.SpotLight(0xfff1d6, 0.95, 260, 0.6, 0.6, 1.2); L.position.set(x, 47, z); L.target.position.set(x * 0.15, 0, z * 0.15); L.castShadow = !small && i < 2; L.shadow.mapSize.set(1024, 1024); scene.add(L); scene.add(L.target);
  });
  // luzes ao longo da cobertura (o "anel" de refletores do estádio)
  for (let i = 0; i < 64; i++) { const t = i / 64 * Math.PI * 2, big = i % 4 === 0; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff4d2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: big ? 0.95 : 0.6 }));
    sp.position.set(Math.cos(t) * 1.44 * 64, 29.5, Math.sin(t) * 1.44 * 47); sp.scale.setScalar(big ? 16 : 7); scene.add(sp); }
  scene.add(new THREE.HemisphereLight(0x8fa8ff, 0x0a2010, 0.22));
  // ---- bola ----
  const bc = document.createElement("canvas"); bc.width = 256; bc.height = 128; const b = bc.getContext("2d"); b.fillStyle = "#f4f4f4"; b.fillRect(0, 0, 256, 128); b.fillStyle = "#151515";
  for (let i = 0; i < 12; i++) { const cx = (i % 6) * 44 + (i > 5 ? 22 : 0) + 10, cy = i > 5 ? 92 : 36; b.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 - Math.PI / 2; b.lineTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11); } b.fill(); }
  const ballT = new THREE.CanvasTexture(bc); ballT.encoding = THREE.sRGBEncoding;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 20), new THREE.MeshStandardMaterial({ map: ballT, roughness: 0.45 })); ball.castShadow = true; scene.add(ball);
  const trail = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff4c8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); s.scale.set(1.2, 1.2, 1); scene.add(s); trail.push(s); }
  // ---- flashes de câmera e confete ----
  const flashes = []; for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); s.scale.set(2.6, 2.6, 1); scene.add(s); flashes.push({ s, t: 9 }); }
  const NC = small ? 300 : 700, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.35, 0.18), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: false }), NC);
  const cdat = []; const cc = [0xffd43b, 0xffffff, 0x2f9a52, 0x3b82f6]; const dummy = new THREE.Object3D();
  for (let i = 0; i < NC; i++) { conf.setColorAt(i, new THREE.Color(cc[i % 4])); cdat.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: Math.random() * 6, w: 2 + Math.random() * 4, live: false }); }
  conf.instanceColor.needsUpdate = true; conf.frustumCulled = false; scene.add(conf);
  const burst = (x, z) => cdat.forEach(c => { c.live = true; c.p.set(x + (Math.random() - 0.5) * 16, 18 + Math.random() * 14, z + (Math.random() - 0.5) * 26); c.v.set((Math.random() - 0.5) * 3, -2 - Math.random() * 2.5, (Math.random() - 0.5) * 3); });
  // ---- jogada: cruzamento, cabeceio... aqui um chute de fora da área no ângulo ----
  const CYCLE = 9.5, goalX = W / 2;
  const shot = t => { // t 0..1
    const p0 = new THREE.Vector3(goalX - 24, 0.34, 9), p2 = new THREE.Vector3(goalX + 0.6, 2.15, -3.1), p1 = new THREE.Vector3(goalX - 12, 6.5, 12);
    const a = (1 - t) * (1 - t), bb = 2 * (1 - t) * t, c = t * t; return new THREE.Vector3(a * p0.x + bb * p1.x + c * p2.x, a * p0.y + bb * p1.y + c * p2.y, a * p0.z + bb * p1.z + c * p2.z);
  };
  const resize = () => { const w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 0.9 ? 62 : 40;
    if (w > 820) cam.setViewOffset(w, h, -w * 0.2, 0, w, h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); };
  addEventListener("resize", resize); resize();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clock = new THREE.Clock(); let T = reduce ? 6.2 : 0, scored = false;
  const frame = () => {
    if (!HOME3D.on) { HOME3D.raf = null; return; }
    HOME3D.raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta()); if (!reduce) T += dt;
    const ct = T % CYCLE, cyc = Math.floor(T / CYCLE);
    // câmera: atrás do chutador, olhando para o gol; deriva devagar e acompanha a bola no chute
    const drift = Math.sin(T * 0.11) * 7, lift = Math.sin(T * 0.07) * 1.5;
    cam.position.set(goalX - 31 + Math.sin(T * 0.05) * 3, 5.2 + lift, 17 + drift * 0.7);
    const bf = ct > 2.6 && ct < 5.4 ? 0.35 : 0, tgt = new THREE.Vector3(goalX - 2, 6.2, -1);
    HOME3D.f = (HOME3D.f || 0) + (bf - (HOME3D.f || 0)) * Math.min(1, dt * 2); tgt.lerp(ball.position, HOME3D.f); cam.lookAt(tgt);
    // bola
    const st0 = 2.6, dur = 1.35;
    if (ct < st0) { ball.position.set(goalX - 24 - (st0 - ct) * 3, 0.34, 9 + (st0 - ct) * 0.6); ball.rotation.z -= dt * 6; trail.forEach(s => s.material.opacity *= 0.9); scored = false; }
    else if (ct < st0 + dur) { const t = (ct - st0) / dur, p = shot(t); ball.position.copy(p); ball.rotation.x += dt * 18; ball.rotation.y += dt * 9;
      trail.unshift(trail.pop()); trail[0].position.copy(p); trail[0].material.opacity = 0.55; trail.forEach((s, i) => { s.material.opacity *= 0.93; s.scale.setScalar(1.2 - i * 0.03); }); }
    else { const k = Math.min(1, (ct - st0 - dur) / 0.5), p = shot(1); ball.position.set(p.x + 1.2 * k, Math.max(0.34, p.y - 1.8 * k * k), p.z + 0.4 * k); trail.forEach(s => s.material.opacity *= 0.88);
      if (!scored) { scored = true; burst(goalX - 4, 0); flashes.forEach(F => { if (Math.random() < 0.8) F.t = -Math.random() * 1.2; }); } }
    // rede balança depois do gol
    nets.forEach(N => { if (N.s !== 1) return; const pos = N.net.geometry.attributes.position, a = pos.array, e = ct > st0 + dur ? Math.max(0, 1 - (ct - st0 - dur) / 1.6) : 0;
      for (let i = 0; i < a.length; i += 3) { const bx = N.base[i], by = N.base[i + 1], bz = N.base[i + 2], dz = bz + 3.1, dy = by - 0.95, d = Math.exp(-(dz * dz + dy * dy) / 3); a[i] = bx + (bx > 0 ? d * e * 1.1 * Math.sin((ct - st0 - dur) * 14) : 0); }
      pos.needsUpdate = true; });
    // torcida pulsando e flashes
    const col = cg.attributes.color.array, jump = scored ? 1 : 0;
    if ((cyc + (ct * 10 | 0)) % 2 === 0) for (let i = 0; i < col.length; i += 3) { const w = 0.82 + 0.18 * Math.sin(T * (3 + jump * 6) + i * 0.013) + jump * 0.25; col[i] = baseCol[i] * w; col[i + 1] = baseCol[i + 1] * w; col[i + 2] = baseCol[i + 2] * w; }
    cg.attributes.color.needsUpdate = true;
    flashes.forEach(F => { F.t += dt; if (F.t > 6 && Math.random() < 0.004) F.t = 0; if (F.t >= 0 && F.t < 0.12) { if (F.t < dt * 1.5) { const k = (crowdPos.length / 3 * Math.random()) | 0; F.s.position.set(crowdPos[k * 3], crowdPos[k * 3 + 1] + 0.6, crowdPos[k * 3 + 2]); } F.s.material.opacity = 1 - F.t / 0.12; } else F.s.material.opacity = 0; });
    // confete
    let any = false; cdat.forEach((c, i) => { if (c.live) { any = true; c.p.addScaledVector(c.v, dt); c.v.x += Math.sin(T * c.w + i) * dt * 0.8; c.r += dt * c.w; if (c.p.y < 0.1) c.live = false; dummy.position.copy(c.p); dummy.rotation.set(c.r, c.r * 0.7, c.r * 0.3); dummy.scale.setScalar(1); } else { dummy.position.set(0, -50, 0); dummy.scale.setScalar(0.0001); } dummy.updateMatrix(); conf.setMatrixAt(i, dummy.matrix); });
    conf.instanceMatrix.needsUpdate = true;
    renderer.render(scene, cam);
  };
  HOME3D.r = renderer; HOME3D.on = true; HOME3D.loop = () => { if (!HOME3D.raf) { clock.getDelta(); frame(); } }; HOME3D.seek = t => { T = t; };
  HOME3D.loop();
}
function homeSceneStop() { if (HOME3D) HOME3D.on = false; }
window.__seek = t => HOME3D.seek && HOME3D.seek(t);
