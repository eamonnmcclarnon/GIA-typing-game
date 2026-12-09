// ============================================================================
// GIA Micro Lab — Super Typer Adventure 3D: Three.js World & Character Engine
// ============================================================================

const TILE_3D = 2.0;
const MAP_COLS = 24;
const MAP_ROWS = 14;
const PLAYER_RADIUS_3D = 0.52;
const PLAYER_SPEED_3D = 9.6;

let threeCtx = {
  renderer: null,
  scene: null,
  camera: null,
  worldGroup: null,
  heroGroup: null,
  heroInner: null,
  heroMaterials: [],
  heroGlowRing: null,
  heroGlowLight: null,
  leftFoot: null,
  rightFoot: null,
  compassGroup: null,
  targetRing: null,
  portalGroup: null,
  portalOuterRing: null,
  portalInnerRing: null,
  portalCore: null,
  waterMeshes: [],
  waterTexture: null,
  gateObjects: [], // [0..5] -> array of { group, barrier, beacon, bridge, x, z }
  gemMeshes: [],   // array of { id, mesh, ring, x, z }
  particles: [],   // array of { mesh, vx, vy, vz, life, maxLife, gravity }
  cameraShake: 0,
  raycaster: null,
  groundPlane: null
};

let worldState = {
  spawn: { x: 2, z: 2 },
  portal: { r: 1, c: 1, x: 2, z: 2 },
  gates: [],
  gems: [],
  player: { x: 2, z: 2, yaw: 0, targetYaw: 0, walkPhase: 0, moving: false, glowPulse: 0 },
  moveTarget: null
};

const keysHeld = { up: false, down: false, left: false, right: false };

function clearMovementKeys() {
  keysHeld.up = false;
  keysHeld.down = false;
  keysHeld.left = false;
  keysHeld.right = false;
  worldState.moveTarget = null;
}

function setVirtualKey(dir, isDown) {
  if (activeMode !== 'explore') return;
  keysHeld[dir] = isDown;
  if (isDown) worldState.moveTarget = null;
}

function initThreeEngine() {
  const container = document.getElementById('adventure-3d-container');
  if (!container || !window.THREE) return;

  const width = container.clientWidth || 880;
  const height = container.clientHeight || 300;

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;

  container.innerHTML = '';
  renderer.domElement.className = 'w-full h-full block cursor-pointer';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7dd3fc);
  scene.fog = new THREE.Fog(0xbae6fd, 24, 58);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
  camera.position.set(10, 13, 18);

  // Warm classroom-friendly 3D lighting
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x475569, 0.85);
  hemiLight.position.set(0, 30, 0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.9);
  dirLight.position.set(18, 28, 20);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 1024;
  dirLight.shadow.mapSize.height = 1024;
  dirLight.shadow.camera.near = 2;
  dirLight.shadow.camera.far = 90;
  const d = 32;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  scene.add(dirLight);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // Tap/click destination ring on ground
  const ringGeo = new THREE.RingGeometry(0.32, 0.5, 24);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 });
  const targetRing = new THREE.Mesh(ringGeo, ringMat);
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.position.y = 0.08;
  targetRing.visible = false;
  scene.add(targetRing);

  threeCtx.renderer = renderer;
  threeCtx.scene = scene;
  threeCtx.camera = camera;
  threeCtx.worldGroup = worldGroup;
  threeCtx.targetRing = targetRing;
  threeCtx.raycaster = new THREE.Raycaster();
  threeCtx.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  // Build Hero + Compass
  rebuildHeroMesh();

  // Pointer click/tap-to-walk via 3D raycast
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (activeMode !== 'explore') return;
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    threeCtx.raycaster.setFromCamera(ndc, threeCtx.camera);
    const hit = new THREE.Vector3();
    if (threeCtx.raycaster.ray.intersectPlane(threeCtx.groundPlane, hit)) {
      worldState.moveTarget = { x: hit.x, z: hit.z };
    }
  });

  // Responsive resize
  if (window.ResizeObserver) {
    const ro = new ResizeObserver(() => resizeThreeViewport());
    ro.observe(container);
  }
  window.addEventListener('resize', resizeThreeViewport);
}

function resizeThreeViewport() {
  const container = document.getElementById('adventure-3d-container');
  if (!container || !threeCtx.renderer || !threeCtx.camera) return;
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (w > 0 && h > 0) {
    threeCtx.camera.aspect = w / h;
    threeCtx.camera.updateProjectionMatrix();
    threeCtx.renderer.setSize(w, h);
  }
}

function rebuildHeroMesh() {
  if (!threeCtx.scene) return;
  if (threeCtx.heroGroup) {
    threeCtx.scene.remove(threeCtx.heroGroup);
  }

  const heroCfg = getCurrentCharacter();
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);

  const tunicMat = new THREE.MeshStandardMaterial({ color: heroCfg.tunic, roughness: 0.55 });
  const headMat = new THREE.MeshStandardMaterial({ color: heroCfg.head, roughness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({ color: heroCfg.accent, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

  // Feet
  const footGeo = new THREE.BoxGeometry(0.24, 0.18, 0.32);
  const footMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  const leftFoot = new THREE.Mesh(footGeo, footMat);
  leftFoot.position.set(-0.2, 0.09, 0);
  leftFoot.castShadow = true;
  const rightFoot = new THREE.Mesh(footGeo, footMat);
  rightFoot.position.set(0.2, 0.09, 0);
  rightFoot.castShadow = true;
  inner.add(leftFoot, rightFoot);

  // Tunic Body
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.65, 10), tunicMat);
  body.position.y = 0.5;
  body.castShadow = true;
  inner.add(body);

  // Head
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.62, 0.64), headMat);
  head.position.y = 1.12;
  head.castShadow = true;
  inner.add(head);

  // Cute Eyes (facing +Z)
  const eyeGeo = new THREE.SphereGeometry(0.075, 8, 8);
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.16, 1.16, 0.31);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.16, 1.16, 0.31);
  inner.add(leftEye, rightEye);

  // Character-specific cute low-poly details
  if (heroCfg.style === 'fox' || heroCfg.style === 'cat') {
    const earGeo = new THREE.ConeGeometry(0.15, 0.32, 4);
    const lEar = new THREE.Mesh(earGeo, headMat);
    lEar.position.set(-0.22, 1.56, 0);
    const rEar = new THREE.Mesh(earGeo, headMat);
    rEar.position.set(0.22, 1.56, 0);
    inner.add(lEar, rEar);
    if (heroCfg.style === 'fox') {
      const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.2), accentMat);
      snout.position.set(0, 1.03, 0.36);
      inner.add(snout);
    }
  } else if (heroCfg.style === 'dog') {
    const earGeo = new THREE.BoxGeometry(0.16, 0.36, 0.24);
    const lEar = new THREE.Mesh(earGeo, accentMat);
    lEar.position.set(-0.38, 1.1, 0);
    const rEar = new THREE.Mesh(earGeo, accentMat);
    rEar.position.set(0.38, 1.1, 0);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.2), accentMat);
    snout.position.set(0, 1.02, 0.36);
    inner.add(lEar, rEar, snout);
  } else if (heroCfg.style === 'panda') {
    const earGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const lEar = new THREE.Mesh(earGeo, accentMat);
    lEar.position.set(-0.28, 1.46, 0);
    const rEar = new THREE.Mesh(earGeo, accentMat);
    rEar.position.set(0.28, 1.46, 0);
    const patchGeo = new THREE.BoxGeometry(0.18, 0.16, 0.04);
    const lPatch = new THREE.Mesh(patchGeo, accentMat);
    lPatch.position.set(-0.16, 1.16, 0.32);
    const rPatch = new THREE.Mesh(patchGeo, accentMat);
    rPatch.position.set(0.16, 1.16, 0.32);
    inner.add(lEar, rEar, lPatch, rPatch);
  } else if (heroCfg.style === 'unicorn') {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.44, 6), accentMat);
    horn.position.set(0, 1.6, 0.14);
    horn.rotation.x = 0.25;
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.3), new THREE.MeshStandardMaterial({ color: 0xf472b6 }));
    mane.position.set(0, 1.25, -0.34);
    inner.add(horn, mane);
  } else if (heroCfg.style === 'dino') {
    const crestGeo = new THREE.BoxGeometry(0.14, 0.18, 0.18);
    for (let i = 0; i < 3; i++) {
      const sp = new THREE.Mesh(crestGeo, accentMat);
      sp.position.set(0, 1.46 - i * 0.22, -0.15 - i * 0.2);
      inner.add(sp);
    }
  } else if (heroCfg.style === 'robot') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.08), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7 }));
    visor.position.set(0, 1.16, 0.32);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 6), accentMat);
    ant.position.set(0, 1.56, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b }));
    bulb.position.set(0, 1.72, 0);
    inner.add(visor, ant, bulb);
  } else if (heroCfg.style === 'owl') {
    // GIA Micro Lab Owl with crisp glasses & beak!
    const tuftGeo = new THREE.ConeGeometry(0.12, 0.26, 4);
    const lTuft = new THREE.Mesh(tuftGeo, headMat);
    lTuft.position.set(-0.24, 1.52, 0.05);
    const rTuft = new THREE.Mesh(tuftGeo, headMat);
    rTuft.position.set(0.24, 1.52, 0.05);
    const glassGeo = new THREE.RingGeometry(0.08, 0.13, 12);
    const lGlass = new THREE.Mesh(glassGeo, whiteMat);
    lGlass.position.set(-0.16, 1.16, 0.34);
    const rGlass = new THREE.Mesh(glassGeo, whiteMat);
    rGlass.position.set(0.16, 1.16, 0.34);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 4), accentMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.03, 0.38);
    inner.add(lTuft, rTuft, lGlass, rGlass, beak);
  }

  // Quest Compass Arrow orbiting near ground pointing to objective
  const compassGroup = new THREE.Group();
  const arrowMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.42, 4),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xd97706, roughness: 0.3 })
  );
  arrowMesh.rotation.x = Math.PI / 2;
  arrowMesh.position.set(0, 0.35, 1.15);
  compassGroup.add(arrowMesh);
  root.add(compassGroup);

  // Golden Magic Glow Ring & Light under hero when typing
  const heroGlowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.78, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0 })
  );
  heroGlowRing.rotation.x = -Math.PI / 2;
  heroGlowRing.position.y = 0.07;
  root.add(heroGlowRing);

  const heroGlowLight = new THREE.PointLight(0xfde047, 0, 5.5);
  heroGlowLight.position.set(0, 1.1, 0);
  root.add(heroGlowLight);

  root.position.set(worldState.player.x, 0, worldState.player.z);
  threeCtx.scene.add(root);

  const heroMats = [];
  const seenMats = new Set();
  inner.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!seenMats.has(m) && m.emissive) {
          seenMats.add(m);
          heroMats.push({
            mat: m,
            baseEmissive: m.emissive.clone(),
            baseIntensity: m.emissiveIntensity !== undefined ? m.emissiveIntensity : 1
          });
        }
      });
    }
  });

  threeCtx.heroGroup = root;
  threeCtx.heroInner = inner;
  threeCtx.heroMaterials = heroMats;
  threeCtx.heroGlowRing = heroGlowRing;
  threeCtx.heroGlowLight = heroGlowLight;
  threeCtx.leftFoot = leftFoot;
  threeCtx.rightFoot = rightFoot;
  threeCtx.compassGroup = compassGroup;
}

function buildWallProp(propType, propColor) {
  const g = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: propColor, roughness: 0.65 });

  if (propType === 'tree') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    trunk.position.y = 0.35;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.1, 6), mainMat);
    c1.position.y = 1.05;
    c1.castShadow = true;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.85, 6), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
    c2.position.y = 1.65;
    c2.castShadow = true;
    g.add(trunk, c1, c2);
  } else if (propType === 'crystal') {
    const mat = new THREE.MeshStandardMaterial({ color: propColor, emissive: 0x312e81, roughness: 0.2, metalness: 0.3 });
    const c1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), mat);
    c1.scale.set(0.7, 1.6, 0.7);
    c1.position.y = 0.7;
    c1.rotation.z = 0.15;
    c1.castShadow = true;
    g.add(c1);
  } else if (propType === 'coral') {
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.9, 6), mainMat);
    c1.position.set(-0.2, 0.45, 0);
    c1.rotation.z = 0.2;
    const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.7, 6), new THREE.MeshStandardMaterial({ color: 0xfb923c }));
    c2.position.set(0.22, 0.35, 0.1);
    c2.rotation.z = -0.25;
    g.add(c1, c2);
  } else if (propType === 'volcano') {
    const rock = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.1, 6), mainMat);
    rock.position.y = 0.55;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 6), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c }));
    tip.position.y = 1.05;
    g.add(rock, tip);
  } else if (propType === 'candy') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xfde68a }));
    base.position.y = 0.25;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.48, 8, 8), mainMat);
    top.position.y = 0.6;
    g.add(base, top);
  } else if (propType === 'hay') {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.9, 8), mainMat);
    bale.rotation.z = Math.PI / 2;
    bale.position.y = 0.45;
    g.add(bale);
  } else if (propType === 'turret') {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 1.0, 8), mainMat);
    tower.position.y = 0.5;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0x4c1d95 }));
    roof.position.y = 1.35;
    g.add(tower, roof);
  } else {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.7), mainMat);
    col.position.y = 0.5;
    g.add(col);
  }
  return g;
}

function createLiquidTexture(th) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const baseHex = '#' + th.water.toString(16).padStart(6, '0');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  if (th.propType === 'volcano') {
    // Molten lava: glowing magma bands, dark crust patches & hot bubbles
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    for (let y = 16; y < size; y += 32) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const wy = y + Math.sin((x / size) * Math.PI * 2 + y) * 7;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(124, 45, 18, 0.45)';
    const crusts = [[22, 26, 12], [86, 54, 15], [44, 96, 13], [104, 108, 10]];
    for (const [cx, cy, r] of crusts) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
    const bubbles = [[16, 48, 4], [64, 20, 5], [96, 82, 4], [40, 72, 3]];
    for (const [bx, by, r] of bubbles) {
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (th.propType === 'crystal') {
    // Deep space void: soft nebula clouds & twinkling stars
    const grad1 = ctx.createRadialGradient(36, 40, 4, 36, 40, 48);
    grad1.addColorStop(0, 'rgba(139, 92, 246, 0.55)');
    grad1.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = grad1;
    ctx.fillRect(0, 0, size, size);

    const grad2 = ctx.createRadialGradient(96, 92, 4, 96, 92, 44);
    grad2.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
    grad2.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad2;
    ctx.fillRect(0, 0, size, size);

    const stars = [
      [14, 18, 2.2], [52, 12, 1.5], [104, 24, 2.0], [28, 66, 1.6],
      [78, 46, 2.4], [116, 74, 1.5], [42, 108, 2.1], [88, 114, 1.8],
      [64, 84, 1.4], [12, 96, 1.8]
    ];
    for (const [sx, sy, r] of stars) {
      ctx.fillStyle = r > 2 ? '#fef08a' : '#e0f2fe';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (th.propType === 'candy') {
    // Glossy frosting: creamy wave swirls & colorful sprinkles
    ctx.strokeStyle = 'rgba(255, 228, 230, 0.65)';
    ctx.lineWidth = 5;
    for (let y = 20; y < size; y += 32) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const wy = y + Math.sin((x / size) * Math.PI * 2) * 6;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    const sprinkles = [
      [20, 22, '#fef08a', 0.4], [74, 18, '#38bdf8', -0.5], [106, 44, '#4ade80', 0.8],
      [34, 64, '#ffffff', -0.3], [88, 72, '#fef08a', 0.6], [18, 104, '#38bdf8', 0.2],
      [62, 106, '#4ade80', -0.7], [108, 102, '#ffffff', 0.5]
    ];
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    for (const [sx, sy, col, ang] of sprinkles) {
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.moveTo(sx - Math.cos(ang) * 5, sy - Math.sin(ang) * 5);
      ctx.lineTo(sx + Math.cos(ang) * 5, sy + Math.sin(ang) * 5);
      ctx.stroke();
    }
  } else {
    // Stylized water: seamless tiled caustic bands, wave crests & foam highlights
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    for (let y = 12; y < size; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= size; x += 8) {
        ctx.lineTo(x, y + Math.sin((x / size) * Math.PI * 2) * 5);
      }
      ctx.lineTo(size, y + 10);
      for (let x = size; x >= 0; x -= 8) {
        ctx.lineTo(x, y + 10 + Math.sin((x / size) * Math.PI * 2) * 5);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.58)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let y = 24; y < size; y += 32) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 8) {
        const wy = y + Math.sin((x / size) * Math.PI * 2 + (y * 0.1)) * 4;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Subtle specular foam sparkles
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    const foams = [[24, 18, 3], [84, 34, 2.5], [46, 78, 3], [104, 96, 2.5]];
    for (const [fx, fy, r] of foams) {
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 1);
  tex.needsUpdate = true;
  return tex;
}

function initLevelWorld(resetPlayerToSpawn = true) {
  const mission = getCurrentMission();
  const grid = mission.map;
  const th = mission.theme;

  worldState.gates = Array.from({ length: 6 }, () => []);
  worldState.gems = [];
  worldState.moveTarget = null;

  // Clear previous 3D meshes
  if (threeCtx.worldGroup) {
    while (threeCtx.worldGroup.children.length > 0) {
      threeCtx.worldGroup.remove(threeCtx.worldGroup.children[0]);
    }
  }
  threeCtx.waterMeshes = [];
  if (threeCtx.waterTexture) {
    threeCtx.waterTexture.dispose();
    threeCtx.waterTexture = null;
  }
  threeCtx.gateObjects = Array.from({ length: 6 }, () => []);
  threeCtx.gemMeshes = [];
  threeCtx.particles.forEach(p => threeCtx.scene && threeCtx.scene.remove(p.mesh));
  threeCtx.particles = [];

  if (threeCtx.scene) {
    threeCtx.scene.background = new THREE.Color(th.sky);
    threeCtx.scene.fog = new THREE.Fog(th.fog, 24, 58);
  }

  // Shared geometries & materials for crisp 60fps performance
  const floorGeo = new THREE.BoxGeometry(TILE_3D, 0.4, TILE_3D);
  const pathGeo = new THREE.BoxGeometry(TILE_3D - 0.16, 0.08, TILE_3D - 0.16);
  const wallGeo = new THREE.BoxGeometry(TILE_3D, 1.35, TILE_3D);
  const waterGeo = new THREE.BoxGeometry(TILE_3D, 0.28, TILE_3D);

  const floorMatA = new THREE.MeshStandardMaterial({ color: th.floorA, roughness: 0.85 });
  const floorMatB = new THREE.MeshStandardMaterial({ color: th.floorB, roughness: 0.85 });
  const pathMat = new THREE.MeshStandardMaterial({ color: th.path, roughness: 0.75 });
  const wallMat = new THREE.MeshStandardMaterial({ color: th.wall, roughness: 0.7 });
  const wallTopMat = new THREE.MeshStandardMaterial({ color: th.wallTop, roughness: 0.6 });
  const liquidTex = createLiquidTexture(th);
  threeCtx.waterTexture = liquidTex;
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: liquidTex,
    bumpMap: liquidTex,
    bumpScale: 0.08,
    emissive: th.propType === 'volcano' ? 0x9a3412 : (th.propType === 'crystal' ? 0x312e81 : 0x000000),
    emissiveIntensity: th.propType === 'volcano' ? 0.45 : (th.propType === 'crystal' ? 0.35 : 0),
    roughness: th.propType === 'candy' ? 0.14 : 0.22,
    metalness: th.propType === 'volcano' ? 0.1 : 0.2,
    transparent: true,
    opacity: th.propType === 'volcano' || th.propType === 'crystal' ? 0.96 : 0.9
  });

  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 });
  const gemGeo = new THREE.OctahedronGeometry(0.42, 0);
  const gemMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0891b2, roughness: 0.15, metalness: 0.35 });

  let gemId = 0;

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const ch = grid[r][c];
      const wx = c * TILE_3D;
      const wz = r * TILE_3D;

      if (ch === '~') {
        const wMesh = new THREE.Mesh(waterGeo, waterMat);
        wMesh.position.set(wx, -0.22, wz);
        wMesh.receiveShadow = true;
        wMesh.userData = { baseY: -0.22, phase: r * 0.7 + c * 0.5 };
        threeCtx.worldGroup.add(wMesh);
        threeCtx.waterMeshes.push(wMesh);
        continue;
      }

      // Base floor tile
      const fMesh = new THREE.Mesh(floorGeo, (r + c) % 2 === 0 ? floorMatA : floorMatB);
      fMesh.position.set(wx, -0.2, wz);
      fMesh.receiveShadow = true;
      threeCtx.worldGroup.add(fMesh);

      if (ch === ',' || ch === 'S' || ch === 'P') {
        const pMesh = new THREE.Mesh(pathGeo, pathMat);
        pMesh.position.set(wx, 0.04, wz);
        pMesh.receiveShadow = true;
        threeCtx.worldGroup.add(pMesh);
      }

      if (ch === '#') {
        const wallMesh = new THREE.Mesh(wallGeo, [wallMat, wallMat, wallTopMat, wallMat, wallMat, wallMat]);
        wallMesh.position.set(wx, 0.67, wz);
        wallMesh.castShadow = true;
        wallMesh.receiveShadow = true;
        threeCtx.worldGroup.add(wallMesh);

        // Occasional 3D decorative prop on top of walls
        if ((r * 7 + c * 13) % 5 === 0) {
          const prop = buildWallProp(th.propType, th.propColor);
          prop.position.set(wx, 1.32, wz);
          threeCtx.worldGroup.add(prop);
        }
      } else if (ch === 'S') {
        worldState.spawn = { x: wx, z: wz };
      } else if (ch === 'P') {
        worldState.portal = { r, c, x: wx, z: wz };
        buildPortalMesh(wx, wz);
      } else if (ch === 'G') {
        const id = gemId++;
        worldState.gems.push({ id, r, c, x: wx, z: wz });
        const gemMesh = new THREE.Mesh(gemGeo, gemMat);
        gemMesh.position.set(wx, 0.9, wz);
        gemMesh.castShadow = true;
        const glowRing = new THREE.Mesh(
          new THREE.RingGeometry(0.35, 0.55, 16),
          new THREE.MeshBasicMaterial({ color: 0x67e8f9, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
        );
        glowRing.rotation.x = -Math.PI / 2;
        glowRing.position.set(wx, 0.06, wz);
        threeCtx.worldGroup.add(gemMesh, glowRing);
        threeCtx.gemMeshes.push({ id, mesh: gemMesh, ring: glowRing, x: wx, z: wz });
      } else if (ch >= '0' && ch <= '5') {
        const gateIdx = parseInt(ch, 10);
        worldState.gates[gateIdx].push({ r, c, x: wx, z: wz });

        const gGroup = new THREE.Group();
        gGroup.position.set(wx, 0, wz);

        // Bridge slab (visible once cleared)
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(TILE_3D - 0.08, 0.14, TILE_3D - 0.08), bridgeMat);
        bridge.position.y = 0.05;
        bridge.receiveShadow = true;
        gGroup.add(bridge);

        // Locked Gate Barrier
        const barrierMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.2 });
        const barrier = new THREE.Mesh(new THREE.BoxGeometry(TILE_3D - 0.25, 1.5, TILE_3D - 0.25), barrierMat);
        barrier.position.y = 0.78;
        barrier.castShadow = true;
        gGroup.add(barrier);

        // Floating Golden Beacon Diamond (shown when active target)
        const beacon = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.38, 0),
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, roughness: 0.2 })
        );
        beacon.position.y = 2.25;
        gGroup.add(beacon);

        threeCtx.worldGroup.add(gGroup);
        threeCtx.gateObjects[gateIdx].push({
          group: gGroup,
          barrier,
          beacon,
          bridge,
          x: wx,
          z: wz,
          sinkState: 'closed',
          sinkProgress: 0,
          dustTimer: 0
        });
      }
    }
  }

  // Position player
  if (resetPlayerToSpawn) {
    if (gameState.sentenceIndex > 0 && gameState.sentenceIndex < 6) {
      const prevGateTiles = worldState.gates[gameState.sentenceIndex - 1];
      if (prevGateTiles && prevGateTiles.length > 0) {
        worldState.player.x = prevGateTiles[0].x;
        worldState.player.z = prevGateTiles[0].z;
      } else {
        worldState.player.x = worldState.spawn.x;
        worldState.player.z = worldState.spawn.z;
      }
    } else if (gameState.sentenceIndex >= 6) {
      const lastGateTiles = worldState.gates[5];
      if (lastGateTiles && lastGateTiles.length > 0) {
        worldState.player.x = lastGateTiles[0].x;
        worldState.player.z = lastGateTiles[0].z;
      } else {
        worldState.player.x = worldState.spawn.x;
        worldState.player.z = worldState.spawn.z;
      }
    } else {
      worldState.player.x = worldState.spawn.x;
      worldState.player.z = worldState.spawn.z;
    }
    worldState.player.moving = false;
  }

  if (threeCtx.heroGroup) {
    threeCtx.heroGroup.position.set(worldState.player.x, 0, worldState.player.z);
  }
  if (threeCtx.camera) {
    threeCtx.camera.position.set(worldState.player.x, 12.5, worldState.player.z + 11.5);
    threeCtx.camera.lookAt(worldState.player.x, 0.4, worldState.player.z);
  }

  syncWorldVisualStates();
  updateExploreBanner();
}

function buildPortalMesh(wx, wz) {
  const pGroup = new THREE.Group();
  pGroup.position.set(wx, 0, wz);

  const ped = new THREE.Mesh(
    new THREE.CylinderGeometry(0.85, 0.95, 0.25, 16),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  ped.position.y = 0.12;
  pGroup.add(ped);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.1, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, roughness: 0.2 })
  );
  outerRing.position.y = 1.25;
  pGroup.add(outerRing);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.07, 8, 20),
    new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, roughness: 0.2 })
  );
  innerRing.position.y = 1.25;
  pGroup.add(innerRing);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, transparent: true, opacity: 0.85 })
  );
  core.position.y = 1.25;
  pGroup.add(core);

  threeCtx.worldGroup.add(pGroup);
  threeCtx.portalGroup = pGroup;
  threeCtx.portalOuterRing = outerRing;
  threeCtx.portalInnerRing = innerRing;
  threeCtx.portalCore = core;
}

function triggerGateRumble(gateIdx) {
  const gates = threeCtx.gateObjects[gateIdx] || [];
  gates.forEach(gObj => {
    gObj.sinkState = 'sinking';
    gObj.sinkProgress = 0;
    gObj.dustTimer = 0;
    gObj.barrier.visible = true;
    gObj.barrier.position.set(0, 0.78, 0);
    gObj.beacon.visible = false;
  });
  if (gates.length > 0) {
    threeCtx.cameraShake = 0.22;
  }
}

function syncWorldVisualStates() {
  const mission = getCurrentMission();
  const collected = gameState.collectedGems[String(mission.id)] || [];

  // Update Gems visibility
  threeCtx.gemMeshes.forEach(gm => {
    const isCollected = collected.includes(gm.id);
    gm.mesh.visible = !isCollected;
    gm.ring.visible = !isCollected;
  });

  // Update Gates visual appearance
  for (let i = 0; i < 6; i++) {
    const isCleared = i < gameState.sentenceIndex;
    const isCurrent = i === gameState.sentenceIndex;
    (threeCtx.gateObjects[i] || []).forEach(gObj => {
      if (isCleared) {
        gObj.beacon.visible = false;
        if (gObj.sinkState !== 'sinking') {
          gObj.sinkState = 'open';
          gObj.barrier.visible = false;
          gObj.barrier.position.set(0, -0.82, 0);
        }
      } else {
        gObj.sinkState = 'closed';
        gObj.sinkProgress = 0;
        gObj.barrier.visible = true;
        gObj.barrier.position.set(0, 0.78, 0);
        gObj.beacon.visible = isCurrent;
        gObj.barrier.material.color.setHex(isCurrent ? 0xf59e0b : 0x475569);
        gObj.barrier.material.emissive.setHex(isCurrent ? 0x92400e : 0x000000);
      }
    });
  }

  // Update Portal appearance
  const unlocked = gameState.sentenceIndex >= mission.sentences.length;
  if (threeCtx.portalOuterRing && threeCtx.portalInnerRing && threeCtx.portalCore) {
    threeCtx.portalOuterRing.material.color.setHex(unlocked ? 0x38bdf8 : 0x64748b);
    threeCtx.portalOuterRing.material.emissive.setHex(unlocked ? 0x0284c7 : 0x000000);
    threeCtx.portalInnerRing.visible = unlocked;
    threeCtx.portalCore.visible = unlocked;
  }
}

function isTileSolid(r, c) {
  if (r < 0 || r >= MAP_ROWS || c < 0 || c >= MAP_COLS) return true;
  const ch = getCurrentMission().map[r][c];
  if (ch === '#' || ch === '~') return true;
  if (ch >= '0' && ch <= '5') {
    const gateIdx = parseInt(ch, 10);
    if (gateIdx >= gameState.sentenceIndex) return true;
  }
  return false;
}

function collidesAt(px, pz) {
  const minC = Math.floor((px - PLAYER_RADIUS_3D + TILE_3D / 2) / TILE_3D);
  const maxC = Math.floor((px + PLAYER_RADIUS_3D + TILE_3D / 2) / TILE_3D);
  const minR = Math.floor((pz - PLAYER_RADIUS_3D + TILE_3D / 2) / TILE_3D);
  const maxR = Math.floor((pz + PLAYER_RADIUS_3D + TILE_3D / 2) / TILE_3D);
  for (let r = minR; r <= maxR; r++) {
    for (let c = minC; c <= maxC; c++) {
      if (isTileSolid(r, c)) return true;
    }
  }
  return false;
}

function movePlayerWithCornerNudge(dx, dz) {
  const p = worldState.player;
  if (dx !== 0) {
    if (!collidesAt(p.x + dx, p.z)) {
      p.x += dx;
    } else {
      for (let nudge = 0.08; nudge <= 0.65; nudge += 0.08) {
        if (!collidesAt(p.x + dx, p.z - nudge)) { p.z -= 0.07; break; }
        if (!collidesAt(p.x + dx, p.z + nudge)) { p.z += 0.07; break; }
      }
    }
  }
  if (dz !== 0) {
    if (!collidesAt(p.x, p.z + dz)) {
      p.z += dz;
    } else {
      for (let nudge = 0.08; nudge <= 0.65; nudge += 0.08) {
        if (!collidesAt(p.x - nudge, p.z + dz)) { p.x -= 0.07; break; }
        if (!collidesAt(p.x + nudge, p.z + dz)) { p.x += 0.07; break; }
      }
    }
  }
}

function getActiveObjectiveCenter() {
  const mission = getCurrentMission();
  if (gameState.sentenceIndex < mission.sentences.length) {
    const tiles = worldState.gates[gameState.sentenceIndex];
    if (tiles && tiles.length > 0) {
      let sx = 0, sz = 0;
      tiles.forEach(t => { sx += t.x; sz += t.z; });
      return { x: sx / tiles.length, z: sz / tiles.length, isPortal: false, tiles };
    }
  }
  return { x: worldState.portal.x, z: worldState.portal.z, isPortal: true, tiles: [worldState.portal] };
}

function spawnParticles3D(x, y, z, hexColor, count = 14, speed = 5.5) {
  if (!threeCtx.scene) return;
  const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const mat = new THREE.MeshStandardMaterial({ color: hexColor, emissive: hexColor, emissiveIntensity: 0.4 });
  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    threeCtx.scene.add(mesh);
    const angle = Math.random() * Math.PI * 2;
    const spd = speed * (0.4 + Math.random() * 0.8);
    threeCtx.particles.push({
      mesh,
      vx: Math.cos(angle) * spd,
      vy: 3.5 + Math.random() * 4.0,
      vz: Math.sin(angle) * spd,
      life: 0.55 + Math.random() * 0.35,
      maxLife: 0.9,
      gravity: 14
    });
  }
}

function spawnKeySparkToObjective() {
  if (!threeCtx.scene) return;
  const obj = getActiveObjectiveCenter();
  const p = worldState.player;
  p.glowPulse = 1.0; // golden glow pulse on keypress
  p.targetYaw = Math.atan2(obj.x - p.x, obj.z - p.z);

  const colors = [0xfde047, 0x38bdf8, 0x4ade80, 0xf472b6];
  const hex = colors[gameState.charIndex % colors.length];
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 8),
    new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.7 })
  );
  mesh.position.set(p.x, 1.1, p.z);
  threeCtx.scene.add(mesh);

  const dx = obj.x - p.x;
  const dz = obj.z - p.z;
  const travel = 0.28;
  threeCtx.particles.push({
    mesh,
    vx: dx / travel,
    vy: 2.2,
    vz: dz / travel,
    life: travel,
    maxLife: travel,
    gravity: 10
  });
}

let lastFrameTime = performance.now();

function gameLoop(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  updateWorld3D(dt, now);
  if (threeCtx.renderer && threeCtx.scene && threeCtx.camera) {
    threeCtx.renderer.render(threeCtx.scene, threeCtx.camera);
  }
  requestAnimationFrame(gameLoop);
}

function updateWorld3D(dt, now) {
  const p = worldState.player;
  const tSec = now / 1000;
  p.moving = false;

  if (activeMode === 'explore') {
    let vx = 0, vz = 0;
    if (keysHeld.left) vx -= 1;
    if (keysHeld.right) vx += 1;
    if (keysHeld.up) vz -= 1;
    if (keysHeld.down) vz += 1;

    if (vx === 0 && vz === 0 && worldState.moveTarget) {
      const tdx = worldState.moveTarget.x - p.x;
      const tdz = worldState.moveTarget.z - p.z;
      const tdist = Math.hypot(tdx, tdz);
      if (tdist > 0.35) {
        vx = tdx / tdist;
        vz = tdz / tdist;
      } else {
        worldState.moveTarget = null;
      }
    }

    if (vx !== 0 || vz !== 0) {
      const len = Math.hypot(vx, vz) || 1;
      vx /= len;
      vz /= len;
      p.targetYaw = Math.atan2(vx, vz);

      const prevX = p.x;
      const prevZ = p.z;
      movePlayerWithCornerNudge(vx * PLAYER_SPEED_3D * dt, vz * PLAYER_SPEED_3D * dt);

      if (Math.hypot(p.x - prevX, p.z - prevZ) > 0.005) {
        p.moving = true;
        p.walkPhase += dt * 15;
      } else if (worldState.moveTarget) {
        worldState.moveTarget = null;
      }
    }

    // Check collectible gems
    const mission = getCurrentMission();
    const mKey = String(mission.id);
    const collected = gameState.collectedGems[mKey] || [];
    for (const g of worldState.gems) {
      if (!collected.includes(g.id)) {
        if (Math.hypot(p.x - g.x, p.z - g.z) < 1.25) {
          collected.push(g.id);
          gameState.collectedGems[mKey] = collected;
          gameState.stars += 1;
          playSound('gem');
          spawnParticles3D(g.x, 0.9, g.z, 0x22d3ee, 16, 6.0);
          syncWorldVisualStates();
          saveProgress();
          updateStatsDisplay();
          updateGemCounter();
          syncScoreToTeacher();
          showToastBanner('💎', '+1 ⭐ Secret Gem Found!', 'bg-cyan-600');
        }
      }
    }

    // Check active gate or portal trigger
    if (Date.now() > exploreCooldownUntil) {
      const obj = getActiveObjectiveCenter();
      if (!obj.isPortal) {
        const nearGate = obj.tiles.some(t => Math.hypot(p.x - t.x, p.z - t.z) < 1.9);
        if (nearGate) {
          enterTypingEncounter();
        }
      } else {
        if (Math.hypot(p.x - obj.x, p.z - obj.z) < 1.35) {
          triggerPortalVictory();
        }
      }
    }
  }

  // Update Hero 3D Transform & Walk Animation
  if (threeCtx.heroGroup && threeCtx.heroInner) {
    // Smooth shortest-angle yaw interpolation
    let diff = p.targetYaw - p.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.yaw += diff * Math.min(1, dt * 14);

    // Golden glow pulse on keypress (keeps hero solid and firmly on the ground)
    if (p.glowPulse > 0) {
      p.glowPulse = Math.max(0, p.glowPulse - dt * 3.2);
    }
    const glow = p.glowPulse > 0 ? Math.sin(p.glowPulse * Math.PI) : 0;
    const goldColor = new THREE.Color(0xfde047);
    if (threeCtx.heroMaterials && threeCtx.heroMaterials.length > 0) {
      for (const entry of threeCtx.heroMaterials) {
        if (glow > 0.001) {
          entry.mat.emissive.copy(entry.baseEmissive).lerp(goldColor, glow * 0.75);
          entry.mat.emissiveIntensity = entry.baseIntensity + glow * 0.65;
        } else {
          entry.mat.emissive.copy(entry.baseEmissive);
          entry.mat.emissiveIntensity = entry.baseIntensity;
        }
      }
    }
    if (threeCtx.heroGlowRing) {
      threeCtx.heroGlowRing.material.opacity = glow * 0.85;
      const ringScale = 1 + glow * 0.45;
      threeCtx.heroGlowRing.scale.set(ringScale, ringScale, 1);
    }
    if (threeCtx.heroGlowLight) {
      threeCtx.heroGlowLight.intensity = glow * 2.2;
    }

    const walkBob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 0.16 : 0;
    threeCtx.heroGroup.position.set(p.x, 0, p.z);
    threeCtx.heroInner.position.y = walkBob;
    threeCtx.heroInner.rotation.y = p.yaw;

    if (threeCtx.leftFoot && threeCtx.rightFoot) {
      const stride = p.moving ? Math.sin(p.walkPhase) * 0.22 : 0;
      threeCtx.leftFoot.position.z = stride;
      threeCtx.rightFoot.position.z = -stride;
    }

    // Update 3D Quest Compass Arrow
    if (threeCtx.compassGroup) {
      const obj = getActiveObjectiveCenter();
      const dx = obj.x - p.x;
      const dz = obj.z - p.z;
      const dist = Math.hypot(dx, dz);
      threeCtx.compassGroup.visible = dist > 2.1;
      threeCtx.compassGroup.rotation.y = Math.atan2(dx, dz);
    }
  }

  // Update Tap Target Ring
  if (threeCtx.targetRing) {
    if (worldState.moveTarget && activeMode === 'explore') {
      threeCtx.targetRing.visible = true;
      threeCtx.targetRing.position.set(worldState.moveTarget.x, 0.08, worldState.moveTarget.z);
      const s = 1 + Math.sin(tSec * 8) * 0.18;
      threeCtx.targetRing.scale.set(s, s, 1);
    } else {
      threeCtx.targetRing.visible = false;
    }
  }

  // Animate Water ripples & scrolling liquid texture
  if (threeCtx.waterTexture) {
    threeCtx.waterTexture.offset.x = (threeCtx.waterTexture.offset.x + dt * 0.14) % 1;
    threeCtx.waterTexture.offset.y = (threeCtx.waterTexture.offset.y + dt * 0.06) % 1;
  }
  for (const wm of threeCtx.waterMeshes) {
    wm.position.y = wm.userData.baseY + Math.sin(tSec * 2.5 + wm.userData.phase) * 0.05;
  }

  // Animate Gems
  for (const gm of threeCtx.gemMeshes) {
    if (gm.mesh.visible) {
      gm.mesh.rotation.y = tSec * 2.2 + gm.id;
      gm.mesh.position.y = 0.85 + Math.sin(tSec * 3.5 + gm.id) * 0.16;
    }
  }

  // Animate Active Gate Beacon
  const activeGateObjs = threeCtx.gateObjects[gameState.sentenceIndex] || [];
  for (const gObj of activeGateObjs) {
    if (gObj.beacon.visible) {
      gObj.beacon.rotation.y = tSec * 2.6;
      gObj.beacon.position.y = 2.25 + Math.sin(tSec * 4.5) * 0.2;
    }
  }

  // Animate Gates Rumbling Down Into Ground
  for (let i = 0; i < threeCtx.gateObjects.length; i++) {
    const gateList = threeCtx.gateObjects[i] || [];
    for (const gObj of gateList) {
      if (gObj.sinkState !== 'sinking') continue;
      gObj.sinkProgress += dt / 1.05;
      if (gObj.sinkProgress >= 1) {
        gObj.sinkState = 'open';
        gObj.sinkProgress = 1;
        gObj.barrier.visible = false;
        gObj.barrier.position.set(0, -0.82, 0);
      } else {
        // Ease-in heavy mechanical descent with horizontal rumble jitter
        const ease = gObj.sinkProgress * gObj.sinkProgress * (3 - 2 * gObj.sinkProgress);
        const y = 0.78 - ease * 1.6;
        const rumble = (1 - gObj.sinkProgress * 0.6) * 0.11;
        gObj.barrier.position.set(
          (Math.random() - 0.5) * 2 * rumble,
          y,
          (Math.random() - 0.5) * 2 * rumble
        );

        // Puff stone dust around the base as it grinds into the ground
        gObj.dustTimer += dt;
        if (gObj.dustTimer >= 0.1) {
          gObj.dustTimer = 0;
          spawnParticles3D(
            gObj.x + (Math.random() - 0.5) * 1.1,
            0.16,
            gObj.z + (Math.random() - 0.5) * 1.1,
            0xd6d3d1,
            3,
            2.4
          );
        }
      }
    }
  }

  // Animate Portal
  if (threeCtx.portalOuterRing && threeCtx.portalInnerRing) {
    const unlocked = gameState.sentenceIndex >= getCurrentMission().sentences.length;
    const speed = unlocked ? 2.6 : 0.4;
    threeCtx.portalOuterRing.rotation.z = tSec * speed;
    threeCtx.portalOuterRing.rotation.y = Math.sin(tSec) * 0.35;
    threeCtx.portalInnerRing.rotation.z = -tSec * speed * 1.4;
    threeCtx.portalInnerRing.rotation.x = tSec * 1.2;
  }

  // Smooth Camera Follow (with subtle gate-rumble shake)
  if (threeCtx.camera) {
    const targetCamX = p.x;
    const targetCamY = activeMode === 'typing' ? 10.5 : 12.5;
    const targetCamZ = p.z + (activeMode === 'typing' ? 9.5 : 11.5);
    threeCtx.camera.position.x += (targetCamX - threeCtx.camera.position.x) * Math.min(1, dt * 6);
    threeCtx.camera.position.y += (targetCamY - threeCtx.camera.position.y) * Math.min(1, dt * 5);
    threeCtx.camera.position.z += (targetCamZ - threeCtx.camera.position.z) * Math.min(1, dt * 6);

    let shakeX = 0, shakeY = 0;
    if (threeCtx.cameraShake > 0.005) {
      shakeX = (Math.random() - 0.5) * 2 * threeCtx.cameraShake;
      shakeY = (Math.random() - 0.5) * 2 * threeCtx.cameraShake * 0.6;
      threeCtx.cameraShake = Math.max(0, threeCtx.cameraShake - dt * 0.24);
    } else {
      threeCtx.cameraShake = 0;
    }

    threeCtx.camera.lookAt(
      threeCtx.camera.position.x + shakeX,
      0.4 + shakeY,
      threeCtx.camera.position.z - (activeMode === 'typing' ? 9.0 : 10.8)
    );
  }

  // Update 3D Particles
  for (let i = threeCtx.particles.length - 1; i >= 0; i--) {
    const pt = threeCtx.particles[i];
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    pt.vy -= pt.gravity * dt;
    pt.mesh.rotation.x += 5 * dt;
    pt.mesh.rotation.y += 5 * dt;
    pt.life -= dt;
    const scale = Math.max(0.01, pt.life / pt.maxLife);
    pt.mesh.scale.setScalar(scale);
    if (pt.life <= 0) {
      threeCtx.scene.remove(pt.mesh);
      threeCtx.particles.splice(i, 1);
    }
  }
}
