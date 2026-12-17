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
  petGroup: null,
  petInner: null,
  petParts: null,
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
  housePortals: [],
  houseStations: { mirror: null, shop: null, frontDoor: null },
  houseHostNpc: null,
  houseFurnitureGroup: null,
  houseDisplayGroup: null,
  houseDisplays: [],
  houseDisplaySparkles: [],
  houseFarmCropsGroup: null,
  houseFarmSlotPads: [],
  houseFarmSparkles: [],
  houseFarmRainbowHalos: [],
  housePondShadows: [],
  housePondCenter: null,
  housePondBobber: null,
  houseSeasonalLights: [],
  houseSnowflakes: [],
  houseTreeStar: null,
  houseTrophyPlaques: [],
  houseSlotPads: [],
  houseCarpetMesh: null,
  houseCarpetBorderMesh: null,
  challengerMesh: null,
  challengerShockwave: null,
  challengerJump: 0,
  cutscene: null,
  raycaster: null,
  groundPlane: null
};

let worldState = {
  spawn: { x: 2, z: 2 },
  portal: { r: 1, c: 1, x: 2, z: 2 },
  gates: [],
  gems: [],
  player: { x: 2, z: 2, yaw: 0, targetYaw: 0, walkPhase: 0, moving: false, glowPulse: 0 },
  pet: { x: 1, z: 3, yaw: 0, hopPhase: 0, style: '' },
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.88;

  container.innerHTML = '';
  renderer.domElement.className = 'w-full h-full block cursor-pointer';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7dd3fc);
  scene.fog = new THREE.Fog(0xbae6fd, 24, 58);

  const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
  camera.position.set(10, 13, 18);

  // Balanced warm 3D lighting (prevents washed-out highlights while keeping colors vibrant)
  const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.56);
  hemiLight.position.set(0, 30, 0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff7ed, 0.72);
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
  rebuildPetMesh();

  // Pointer click/tap-to-walk via 3D raycast (or place furniture in Decorate Mode / click 3D Farm Plots / Pond Fish Shadows)
  const farmBedPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.36);
  const pondWaterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.16);

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (typeof currentZone === 'undefined' || currentZone !== 'house') return;
    const isLiveFarm = (typeof activeMode !== 'undefined' && activeMode === 'farming' && typeof farmingState !== 'undefined' && farmingState.phase === 'idle');
    const isLiveFish = (typeof activeMode !== 'undefined' && activeMode === 'fishing' && typeof fishingState !== 'undefined' && fishingState.phase === 'idle');
    if (!isLiveFarm && !isLiveFish) {
      renderer.domElement.style.cursor = '';
      return;
    }
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    threeCtx.raycaster.setFromCamera(ndc, threeCtx.camera);
    const hit = new THREE.Vector3();
    if (isLiveFarm) {
      if (threeCtx.raycaster.ray.intersectPlane(farmBedPlane, hit)) {
        const overPad = (threeCtx.houseFarmSlotPads || []).some(pad => Math.hypot(hit.x - pad.x, hit.z - pad.z) < 0.72);
        renderer.domElement.style.cursor = overPad ? 'pointer' : '';
      }
    } else if (isLiveFish) {
      if (threeCtx.raycaster.ray.intersectPlane(pondWaterPlane, hit)) {
        const pc = threeCtx.housePondCenter;
        let overPond = false;
        if (pc) {
          const ndx = (hit.x - pc.x) / 2.55;
          const ndz = (hit.z - pc.z) / 1.68;
          overPond = (ndx * ndx + ndz * ndz) <= 1.05;
        }
        const overShadow = (threeCtx.housePondShadows || []).some(sh => Math.hypot(hit.x - sh.wx, hit.z - sh.wz) < 0.78);
        renderer.domElement.style.cursor = (overShadow || overPond) ? 'pointer' : '';
      }
    }
  });

  renderer.domElement.addEventListener('pointerdown', (e) => {
    const isLiveFarm = (typeof activeMode !== 'undefined' && activeMode === 'farming' && typeof farmingState !== 'undefined' && farmingState.phase === 'idle' && typeof currentZone !== 'undefined' && currentZone === 'house');
    const isLiveFish = (typeof activeMode !== 'undefined' && activeMode === 'fishing' && typeof fishingState !== 'undefined' && fishingState.phase === 'idle' && typeof currentZone !== 'undefined' && currentZone === 'house');
    if (activeMode !== 'explore' && !isLiveFarm && !isLiveFish) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    threeCtx.raycaster.setFromCamera(ndc, threeCtx.camera);

    if (isLiveFarm) {
      const fHit = new THREE.Vector3();
      if (threeCtx.raycaster.ray.intersectPlane(farmBedPlane, fHit)) {
        let closestIdx = -1;
        let closestDist = 0.78;
        for (const pad of (threeCtx.houseFarmSlotPads || [])) {
          const d = Math.hypot(fHit.x - pad.x, fHit.z - pad.z);
          if (d < closestDist) {
            closestDist = d;
            closestIdx = pad.plotIdx;
          }
        }
        if (closestIdx >= 0 && typeof startFarmPlotAction === 'function') {
          startFarmPlotAction(closestIdx);
          return;
        }
      }
      // Clicked outside the 3D farm bed -> exit Farm Mode cleanly and walk there!
      if (typeof closeFarmingModal === 'function') closeFarmingModal();
    } else if (isLiveFish) {
      const pHit = new THREE.Vector3();
      if (threeCtx.raycaster.ray.intersectPlane(pondWaterPlane, pHit)) {
        const shadows = threeCtx.housePondShadows || [];
        let closestIdx = -1;
        let closestDist = 0.85;
        for (let i = 0; i < shadows.length; i++) {
          const sh = shadows[i];
          const d = Math.hypot(pHit.x - sh.wx, pHit.z - sh.wz);
          if (d < closestDist) {
            closestDist = d;
            closestIdx = i;
          }
        }
        // If clicked anywhere inside the pond water, cast toward the nearest fish shadow!
        if (closestIdx < 0 && threeCtx.housePondCenter && shadows.length > 0) {
          const pc = threeCtx.housePondCenter;
          const ndx = (pHit.x - pc.x) / 2.55;
          const ndz = (pHit.z - pc.z) / 1.68;
          if ((ndx * ndx + ndz * ndz) <= 1.05) {
            let bestD = Infinity;
            for (let i = 0; i < shadows.length; i++) {
              const d = Math.hypot(pHit.x - shadows[i].wx, pHit.z - shadows[i].wz);
              if (d < bestD) { bestD = d; closestIdx = i; }
            }
          }
        }
        if (closestIdx >= 0 && typeof startFishingCast === 'function') {
          startFishingCast(closestIdx);
          return;
        }
      }
      // Clicked outside the pond -> exit Fishing Mode cleanly and walk there!
      if (typeof closeFishingModal === 'function') closeFishingModal();
    }

    const hit = new THREE.Vector3();
    if (threeCtx.raycaster.ray.intersectPlane(threeCtx.groundPlane, hit)) {
      if (typeof currentZone !== 'undefined' && currentZone === 'house' && typeof decorateMode !== 'undefined' && decorateMode) {
        let closestSlot = null;
        let closestDist = 1.65;
        for (const pad of threeCtx.houseSlotPads) {
          const d = Math.hypot(hit.x - pad.x, hit.z - pad.z);
          if (d < closestDist) {
            closestDist = d;
            closestSlot = pad.slotId;
          }
        }
        if (closestSlot && typeof handleHouseSlotClick === 'function') {
          handleHouseSlotClick(closestSlot);
          return;
        }
        // Clicked elsewhere on the floor to walk -> cancel Decorate Mode cleanly
        if (typeof cancelDecorateMode === 'function') cancelDecorateMode();
      }
      worldState.moveTarget = { x: hit.x, z: hit.z };
      if (typeof dismissNavHint === 'function') dismissNavHint();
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

function buildCharacterModelGroup(heroCfg, bodyColorId) {
  const bodyCfg = (typeof BODY_COLORS !== 'undefined' && bodyColorId)
    ? BODY_COLORS.find(b => b.id === bodyColorId)
    : null;
  const bodyColorHex = bodyCfg ? bodyCfg.hex : (heroCfg.tunic || 0x10b981);
  const inner = new THREE.Group();

  const tunicMat = new THREE.MeshStandardMaterial({ color: bodyColorHex, roughness: 0.55 });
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

  // Festive Santa Suit Trim (white fur hem, collar, black belt & golden buckle!)
  if (bodyColorId === 'santa_suit') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    const buckleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35, metalness: 0.7, roughness: 0.2 });
    const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.47, 0.11, 12), furMat);
    hem.position.y = 0.22;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.065, 8, 14), furMat);
    collar.rotation.x = Math.PI / 2; collar.position.y = 0.8;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.58, 0.12), furMat);
    stripe.position.set(0, 0.5, 0.35);
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.41, 0.11, 12), beltMat);
    belt.position.y = 0.44;
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.08), buckleMat);
    buckle.position.set(0, 0.44, 0.4);
    inner.add(hem, collar, stripe, belt, buckle);
  }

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
  } else if (heroCfg.style === 'snowman') {
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 });
    const carrot = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.34, 6), accentMat);
    carrot.rotation.x = Math.PI / 2;
    carrot.position.set(0, 1.08, 0.44);
    const lCheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), cheekMat);
    lCheek.position.set(-0.22, 1.04, 0.32);
    const rCheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), cheekMat);
    rCheek.position.set(0.22, 1.04, 0.32);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14), hatMat);
    brim.position.y = 1.46;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 14), bandMat);
    band.position.y = 1.53;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.34, 14), hatMat);
    top.position.y = 1.72; top.castShadow = true;
    inner.add(carrot, lCheek, rCheek, brim, band, top);
  }

  return { inner, leftFoot, rightFoot, tunicMat };
}

function rebuildHeroMesh() {
  if (!threeCtx.scene) return;
  if (threeCtx.heroGroup) {
    threeCtx.scene.remove(threeCtx.heroGroup);
  }

  const heroCfg = getCurrentCharacter();
  const bodyColorId = (typeof gameState !== 'undefined' && gameState.equippedBodyColor) ? gameState.equippedBodyColor : 'emerald';
  const root = new THREE.Group();
  const built = buildCharacterModelGroup(heroCfg, bodyColorId);
  const inner = built.inner;
  const leftFoot = built.leftFoot;
  const rightFoot = built.rightFoot;
  root.add(inner);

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

function buildPetMesh3D(petCfg) {
  const root = new THREE.Group();
  const inner = new THREE.Group();
  root.add(inner);

  const mainMat = new THREE.MeshStandardMaterial({ color: petCfg.bodyHex, roughness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({ color: petCfg.accentHex, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });
  const parts = { tail: null, leftWing: null, rightWing: null, body: null };

  if (petCfg.style === 'slime') {
    const slimeMat = new THREE.MeshStandardMaterial({
      color: petCfg.bodyHex,
      emissive: petCfg.accentHex,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.88,
      roughness: 0.12
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), slimeMat);
    body.scale.set(1.12, 0.84, 1.08);
    body.position.y = 0.24;
    body.castShadow = true;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), eyeMat);
    eyeL.position.set(-0.1, 0.28, 0.25);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 6), eyeMat);
    eyeR.position.set(0.1, 0.28, 0.25);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    star.position.set(0, 0.56, 0);
    inner.add(body, eyeL, eyeR, star);
    parts.body = body;
  } else if (petCfg.style === 'dragon') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mainMat);
    body.scale.set(0.95, 0.85, 1.25);
    body.position.set(0, 0.56, 0); body.castShadow = true;
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), accentMat);
    belly.position.set(0, 0.5, 0.12);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.28), mainMat);
    head.position.set(0, 0.72, 0.22); head.castShadow = true;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), accentMat);
    hornL.position.set(-0.08, 0.88, 0.18); hornL.rotation.z = 0.25;
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), accentMat);
    hornR.position.set(0.08, 0.88, 0.18); hornR.rotation.z = -0.25;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eyeL.position.set(-0.09, 0.75, 0.36);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), eyeMat);
    eyeR.position.set(0.09, 0.75, 0.36);
    const wingGeo = new THREE.BoxGeometry(0.32, 0.04, 0.2);
    const wingMat = new THREE.MeshStandardMaterial({ color: petCfg.accentHex, emissive: 0xca8a04, emissiveIntensity: 0.2, roughness: 0.35 });
    const lWing = new THREE.Mesh(wingGeo, wingMat);
    lWing.position.set(-0.26, 0.66, -0.02);
    const rWing = new THREE.Mesh(wingGeo, wingMat);
    rWing.position.set(0.26, 0.66, -0.02);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 6), mainMat);
    tail.rotation.x = -Math.PI / 2.2;
    tail.position.set(0, 0.52, -0.34);
    inner.add(body, belly, head, hornL, hornR, eyeL, eyeR, lWing, rWing, tail);
    parts.leftWing = lWing;
    parts.rightWing = rWing;
    parts.tail = tail;
  } else if (petCfg.style === 'duckling') {
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), mainMat);
    body.scale.set(0.95, 0.88, 1.12);
    body.position.y = 0.22; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), mainMat);
    head.position.set(0, 0.42, 0.12); head.castShadow = true;
    const bill = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.14), accentMat);
    bill.position.set(0, 0.4, 0.29);
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eyeL.position.set(-0.08, 0.46, 0.24);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), eyeMat);
    eyeR.position.set(0.08, 0.46, 0.24);
    const wingGeo = new THREE.BoxGeometry(0.06, 0.12, 0.18);
    const lWing = new THREE.Mesh(wingGeo, mainMat);
    lWing.position.set(-0.22, 0.24, 0);
    const rWing = new THREE.Mesh(wingGeo, mainMat);
    rWing.position.set(0.22, 0.24, 0);
    const footGeo = new THREE.BoxGeometry(0.08, 0.04, 0.12);
    const fL = new THREE.Mesh(footGeo, accentMat); fL.position.set(-0.08, 0.02, 0.04);
    const fR = new THREE.Mesh(footGeo, accentMat); fR.position.set(0.08, 0.02, 0.04);
    inner.add(body, head, bill, eyeL, eyeR, lWing, rWing, fL, fR);
    parts.leftWing = lWing;
    parts.rightWing = rWing;
  } else {
    // Tiny quadrupeds: Corgi Pup, Calico Kitty, Snow Bunny
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.44), mainMat);
    body.position.set(0, 0.2, 0); body.castShadow = true;
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.12), accentMat);
    chest.position.set(0, 0.18, 0.21);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.26, 0.28), mainMat);
    head.position.set(0, 0.36, 0.22); head.castShadow = true;
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), eyeMat);
    eyeL.position.set(-0.08, 0.4, 0.36);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 6), eyeMat);
    eyeR.position.set(0.08, 0.4, 0.36);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), petCfg.style === 'bunny' ? accentMat : eyeMat);
    nose.position.set(0, 0.34, 0.37);

    // 4 tiny paws
    const pawGeo = new THREE.BoxGeometry(0.09, 0.12, 0.09);
    [[-0.1, 0.14], [0.1, 0.14], [-0.1, -0.14], [0.1, -0.14]].forEach(([px, pz]) => {
      const paw = new THREE.Mesh(pawGeo, petCfg.style === 'corgi' ? accentMat : mainMat);
      paw.position.set(px, 0.06, pz);
      inner.add(paw);
    });

    if (petCfg.style === 'bunny') {
      const earGeo = new THREE.BoxGeometry(0.07, 0.28, 0.06);
      const eL = new THREE.Mesh(earGeo, mainMat); eL.position.set(-0.08, 0.6, 0.2); eL.rotation.z = 0.12;
      const eR = new THREE.Mesh(earGeo, mainMat); eR.position.set(0.08, 0.6, 0.2); eR.rotation.z = -0.12;
      const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), mainMat);
      tail.position.set(0, 0.22, -0.25);
      inner.add(eL, eR, tail);
      parts.tail = tail;
    } else {
      const earGeo = new THREE.ConeGeometry(0.075, 0.16, 4);
      const eL = new THREE.Mesh(earGeo, petCfg.style === 'calico' ? accentMat : mainMat);
      eL.position.set(-0.1, 0.55, 0.22);
      const eR = new THREE.Mesh(earGeo, mainMat);
      eR.position.set(0.1, 0.55, 0.22);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.24, 6), accentMat);
      tail.position.set(0, 0.28, -0.26); tail.rotation.x = -0.7;
      inner.add(eL, eR, tail);
      parts.tail = tail;
    }
    inner.add(body, chest, head, eyeL, eyeR, nose);
  }

  return { root, inner, parts };
}

function snapPetToPlayer() {
  if (!worldState.player) return;
  const yaw = worldState.player.yaw || 0;
  worldState.pet.x = worldState.player.x - Math.sin(yaw) * 1.15 - Math.cos(yaw) * 0.55;
  worldState.pet.z = worldState.player.z - Math.cos(yaw) * 1.15 + Math.sin(yaw) * 0.55;
  worldState.pet.yaw = yaw;
  if (threeCtx.petGroup) {
    threeCtx.petGroup.position.set(worldState.pet.x, 0, worldState.pet.z);
  }
  if (threeCtx.petInner) {
    threeCtx.petInner.rotation.y = yaw;
  }
}

function rebuildPetMesh() {
  if (!threeCtx.scene) return;
  if (threeCtx.petGroup) {
    threeCtx.scene.remove(threeCtx.petGroup);
    threeCtx.petGroup = null;
    threeCtx.petInner = null;
    threeCtx.petParts = null;
  }
  const petId = (typeof gameState !== 'undefined') ? gameState.equippedPet : null;
  if (!petId || typeof PETS_CATALOG === 'undefined') return;
  const petCfg = PETS_CATALOG.find(p => p.id === petId);
  if (!petCfg) return;

  const built = buildPetMesh3D(petCfg);
  threeCtx.petGroup = built.root;
  threeCtx.petInner = built.inner;
  threeCtx.petParts = built.parts;
  worldState.pet.style = petCfg.style;
  threeCtx.scene.add(built.root);
  snapPetToPlayer();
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

function createFloatingLabelSprite(text, bgColor = '#1e293b', borderColor = '#fde047') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');

  // Rounded pill background
  const r = 20;
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(r, 6);
  ctx.lineTo(256 - r, 6);
  ctx.quadraticCurveTo(250, 6, 250, r);
  ctx.lineTo(250, 58 - r);
  ctx.quadraticCurveTo(250, 58, 256 - r, 58);
  ctx.lineTo(r, 58);
  ctx.quadraticCurveTo(6, 58, 6, 58 - r);
  ctx.lineTo(6, r);
  ctx.quadraticCurveTo(6, 6, r, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 33);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.4, 0.6, 1);
  return sprite;
}

function buildFurnitureMesh(itemId) {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
  const lightWood = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.65 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });

  if (itemId === 'bed_basic') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.28, 2.0), woodMat);
    frame.position.y = 0.22; frame.castShadow = true;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.16), woodMat);
    headboard.position.set(0, 0.52, -0.92); headboard.castShadow = true;
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 1.8), whiteMat);
    mattress.position.set(0, 0.44, 0.02);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 1.15), new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.75 }));
    blanket.position.set(0, 0.46, 0.34);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.16, 0.38), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.6 }));
    pillow.position.set(0, 0.6, -0.58);
    g.add(frame, headboard, mattress, blanket, pillow);
  } else if (itemId === 'table_basic') {
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 1.15), lightWood);
    top.position.y = 0.78; top.castShadow = true;
    g.add(top);
    const legGeo = new THREE.BoxGeometry(0.14, 0.78, 0.14);
    [[-0.64, -0.44], [0.64, -0.44], [-0.64, 0.44], [0.64, 0.44]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lx, 0.39, lz); leg.castShadow = true;
      g.add(leg);
    });
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.3), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));
    book.position.set(0.2, 0.89, 0.05); book.rotation.y = 0.25;
    g.add(book);
  } else if (itemId === 'rug_star') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.05, 24), new THREE.MeshStandardMaterial({ color: 0x6366f1, roughness: 0.9 }));
    base.position.y = 0.025;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.05, 5), new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.8 }));
    inner.position.y = 0.04;
    g.add(base, inner);
  } else if (itemId === 'plant_pot') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.55, 12), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 }));
    pot.position.y = 0.28; pot.castShadow = true;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
    soil.position.y = 0.55;
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
    const bush1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), leafMat);
    bush1.position.set(0, 0.95, 0); bush1.castShadow = true;
    const bush2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.55 }));
    bush2.position.set(0.22, 1.22, 0.12);
    g.add(pot, soil, bush1, bush2);
  } else if (itemId === 'lamp_floor') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.1, 14), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.4 }));
    base.position.y = 0.05;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.45, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.5 }));
    pole.position.y = 0.78;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.52, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.55, side: THREE.DoubleSide }));
    shade.position.y = 1.55;
    g.add(base, pole, shade);
  } else if (itemId === 'bookshelf') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.7, 0.55), woodMat);
    body.position.y = 0.85; body.castShadow = true;
    g.add(body);
    const colors = [0xef4444, 0x3b82f6, 0x22c55e, 0xf59e0b, 0xa855f7, 0xec4899];
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 5; b++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.34, 0.42),
          new THREE.MeshStandardMaterial({ color: colors[(row * 5 + b) % colors.length], roughness: 0.5 })
        );
        bk.position.set(-0.48 + b * 0.24, 0.38 + row * 0.48, 0.12);
        g.add(bk);
      }
    }
  } else if (itemId === 'beanbag') {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 10), new THREE.MeshStandardMaterial({ color: 0x8b5cf6, roughness: 0.8 }));
    bag.scale.set(1.1, 0.72, 1.1);
    bag.position.y = 0.46; bag.castShadow = true;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), new THREE.MeshStandardMaterial({ color: 0xa78bfa, roughness: 0.8 }));
    top.position.set(0, 0.78, -0.25);
    g.add(bag, top);
  } else if (itemId === 'trophy_case') {
    const ped = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }));
    ped.position.y = 0.48; ped.castShadow = true;
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.3, metalness: 0.65, roughness: 0.2 });
    const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.14, 12), goldMat);
    cupBase.position.y = 1.02;
    const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.28, 10), goldMat);
    cupStem.position.y = 1.2;
    const cupBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.14, 0.38, 14), goldMat);
    cupBowl.position.y = 1.48;
    g.add(ped, cupBase, cupStem, cupBowl);
  } else if (itemId === 'aquarium') {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.68, 0.8), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
    stand.position.y = 0.34; stand.castShadow = true;
    const tank = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.78, 0.72), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.35, transparent: true, opacity: 0.75, roughness: 0.1 }));
    tank.position.y = 1.08;
    const fish1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.3 }));
    fish1.position.set(-0.25, 1.12, 0.05);
    const fish2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.08), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xca8a04, emissiveIntensity: 0.3 }));
    fish2.position.set(0.3, 0.98, -0.05);
    g.add(stand, tank, fish1, fish2);
  } else if (itemId === 'arcade_cab') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.75, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.4 }));
    cab.position.y = 0.88; cab.castShadow = true;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.62, 0.08), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 0.75 }));
    screen.position.set(0, 1.25, 0.44);
    const marquee = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.12), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.6 }));
    marquee.position.set(0, 1.66, 0.44);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.14, 0.42), new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.4 }));
    deck.position.set(0, 0.86, 0.56);
    g.add(cab, screen, marquee, deck);
  } else if (itemId === 'xmas_tree') {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    const pineA = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
    const pineB = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45, metalness: 0.5, roughness: 0.2 });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.92, 0.06, 18), redMat);
    skirt.position.y = 0.03;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
    trunk.position.y = 0.28; trunk.castShadow = true;
    g.add(skirt, trunk);
    const tiers = [
      { y: 0.82, r: 0.88, h: 0.9 },
      { y: 1.36, r: 0.68, h: 0.78 },
      { y: 1.82, r: 0.48, h: 0.64 }
    ];
    const orbCols = [0xef4444, 0xfacc15, 0x38bdf8, 0xf472b6];
    tiers.forEach((tier, idx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 10), idx % 2 === 0 ? pineA : pineB);
      cone.position.y = tier.y; cone.castShadow = true;
      g.add(cone);
      for (let o = 0; o < 4; o++) {
        const a = (o / 4) * Math.PI * 2 + idx * 0.8;
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.07, 6, 6),
          new THREE.MeshBasicMaterial({ color: orbCols[(idx + o) % orbCols.length] })
        );
        orb.position.set(Math.cos(a) * tier.r * 0.8, tier.y - tier.h * 0.25, Math.sin(a) * tier.r * 0.8);
        g.add(orb);
      }
    });
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
    star.scale.set(1, 1.2, 0.45); star.position.y = 2.28;
    const gift = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.32), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }));
    gift.position.set(0.38, 0.16, 0.34); gift.rotation.y = 0.3;
    const gift2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.28), redMat);
    gift2.position.set(-0.36, 0.14, 0.36); gift2.rotation.y = -0.25;
    g.add(star, gift, gift2);
  } else if (itemId === 'candy_cane') {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 16), whiteMat);
    base.position.y = 0.07; base.castShadow = true;
    g.add(base);
    for (let i = 0; i < 7; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 10), i % 2 === 0 ? whiteMat : redMat);
      seg.position.set(-0.1, 0.22 + i * 0.2, 0);
      seg.castShadow = true;
      g.add(seg);
    }
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.11, 10, 14, Math.PI), redMat);
    hook.position.set(0.16, 1.52, 0);
    const hookTip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 10), whiteMat);
    hookTip.position.set(0.42, 1.42, 0);
    const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.1), greenMat);
    bowL.position.set(-0.22, 1.12, 0.12); bowL.rotation.z = 0.3;
    const bowR = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.1), greenMat);
    bowR.position.set(0.02, 1.12, 0.12); bowR.rotation.z = -0.3;
    const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), goldMat);
    bowKnot.position.set(-0.1, 1.12, 0.14);
    g.add(hook, hookTip, bowL, bowR, bowKnot);
  } else if (itemId === 'taco_stand') {
    const redMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
    const shellMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.25, roughness: 0.4 });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.78, 0.76), lightWood);
    counter.position.y = 0.39; counter.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, 0.84), whiteMat);
    top.position.y = 0.82;
    // Striped festive posts & awning
    [-0.66, 0.66].forEach(px => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), woodMat);
      post.position.set(px, 1.32, -0.26); post.castShadow = true;
      g.add(post);
    });
    const stripeCols = [redMat, whiteMat, greenMat, whiteMat, redMat];
    stripeCols.forEach((mat, idx) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.9), mat);
      strip.position.set(-0.64 + idx * 0.32, 1.8, 0.02);
      strip.rotation.x = 0.18;
      g.add(strip);
    });
    // Giant crispy golden Taco centerpiece sign on top of the awning!
    const tacoShell = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 16, 1, false, 0, Math.PI), shellMat);
    tacoShell.rotation.z = Math.PI / 2;
    tacoShell.position.set(0, 2.02, 0.04);
    const lettuce = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.58), greenMat);
    lettuce.position.set(0, 2.16, 0.04);
    const tomato = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), redMat);
    tomato.position.set(0, 2.24, -0.1);
    const tomato2 = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), redMat);
    tomato2.position.set(0, 2.24, 0.14);
    // Mini taco plate + salsa bowl on counter
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.04, 12), whiteMat);
    plate.position.set(-0.32, 0.89, 0.08);
    const miniTaco = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 10, 1, false, 0, Math.PI), shellMat);
    miniTaco.rotation.z = Math.PI / 2; miniTaco.position.set(-0.32, 0.93, 0.08);
    const salsa = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.1, 10), redMat);
    salsa.position.set(0.36, 0.92, 0.06);
    g.add(counter, top, tacoShell, lettuce, tomato, tomato2, plate, miniTaco, salsa);
  } else if (itemId === 'cactus_pot') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.28, 0.48, 12), new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.75 }));
    pot.position.y = 0.24; pot.castShadow = true;
    const cacMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.92, 10), cacMat);
    trunk.position.y = 0.88; trunk.castShadow = true;
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.42, 8), cacMat);
    armL.position.set(-0.24, 0.92, 0); armL.rotation.z = 0.55;
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.36, 8), cacMat);
    armR.position.set(0.24, 1.02, 0); armR.rotation.z = -0.5;
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.35 }));
    bloom.position.set(0, 1.38, 0);
    g.add(pot, trunk, armL, armR, bloom);
  } else if (itemId === 'pet_bed') {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.16, 10, 20), new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.85 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.16; rim.castShadow = true;
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.14, 18), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 }));
    cushion.position.y = 0.09;
    const toy = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 }));
    toy.position.set(0.18, 0.24, 0.1);
    g.add(rim, cushion, toy);
  } else if (itemId === 'globe_stand') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.12, 14), woodMat);
    base.position.y = 0.06;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.72, 8), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.6, roughness: 0.3 }));
    post.position.y = 0.46;
    const ocean = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 }));
    ocean.position.y = 1.15; ocean.castShadow = true;
    const land1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }));
    land1.position.set(0.24, 1.24, 0.22);
    const land2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.7 }));
    land2.position.set(-0.22, 1.08, 0.26);
    g.add(base, post, ocean, land1, land2);
  } else if (itemId === 'easel_art') {
    const legGeo = new THREE.BoxGeometry(0.08, 1.65, 0.08);
    const l1 = new THREE.Mesh(legGeo, lightWood); l1.position.set(-0.32, 0.84, 0.1); l1.rotation.z = -0.14; l1.rotation.x = -0.1;
    const l2 = new THREE.Mesh(legGeo, lightWood); l2.position.set(0.32, 0.84, 0.1); l2.rotation.z = 0.14; l2.rotation.x = -0.1;
    const l3 = new THREE.Mesh(legGeo, lightWood); l3.position.set(0, 0.82, -0.35); l3.rotation.x = 0.28;
    const canvas = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.08), whiteMat);
    canvas.position.set(0, 1.12, 0.12); canvas.rotation.x = -0.12; canvas.castShadow = true;
    const skyPaint = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.32, 0.09), new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.6 }));
    skyPaint.position.set(0, 1.26, 0.12); skyPaint.rotation.x = -0.12;
    const sunPaint = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.3 }));
    sunPaint.position.set(0.2, 1.26, 0.16);
    const hillPaint = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.26, 0.09), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }));
    hillPaint.position.set(0, 0.98, 0.14); hillPaint.rotation.x = -0.12;
    g.add(l1, l2, l3, canvas, skyPaint, sunPaint, hillPaint);
  } else if (itemId === 'sofa_cozy') {
    const sofaMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.78 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.38, 0.88), sofaMat);
    seat.position.set(0, 0.3, 0.05); seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.68, 0.24), sofaMat);
    back.position.set(0, 0.72, -0.32); back.castShadow = true;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.92), sofaMat);
    armL.position.set(-0.78, 0.44, 0.04);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.92), sofaMat);
    armR.position.set(0.78, 0.44, 0.04);
    const pillowMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.75 });
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.14), pillowMat);
    p1.position.set(-0.46, 0.6, -0.12); p1.rotation.z = 0.18;
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.14), pillowMat);
    p2.position.set(0.46, 0.6, -0.12); p2.rotation.z = -0.18;
    g.add(seat, back, armL, armR, p1, p2);
  } else if (itemId === 'cat_tree') {
    const plushMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.95 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 1.05), plushMat);
    base.position.y = 0.07; base.castShadow = true;
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.85, 10), ropeMat);
    post1.position.set(-0.22, 0.52, 0);
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16), plushMat);
    mid.position.set(-0.22, 0.98, 0);
    const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.68, 10), ropeMat);
    post2.position.set(0.2, 1.28, -0.1);
    const topBed = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.4, 0.22, 16), plushMat);
    topBed.position.set(0.2, 1.66, -0.1); topBed.castShadow = true;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.5 }));
    ball.position.set(0.45, 1.28, 0.15);
    g.add(base, post1, mid, post2, topBed, ball);
  } else if (itemId === 'tv_retro') {
    const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.52, 0.68), woodMat);
    consoleMesh.position.y = 0.26; consoleMesh.castShadow = true;
    const tvBox = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.78, 0.56), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 }));
    tvBox.position.y = 0.91; tvBox.castShadow = true;
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.56, 0.06), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6 }));
    screen.position.set(-0.04, 0.92, 0.28);
    const antMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6 });
    const ant1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 6), antMat);
    ant1.position.set(-0.18, 1.48, 0); ant1.rotation.z = 0.45;
    const ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 6), antMat);
    ant2.position.set(0.18, 1.48, 0); ant2.rotation.z = -0.45;
    g.add(consoleMesh, tvBox, screen, ant1, ant2);
  } else if (itemId === 'cocoa_bar') {
    const counter = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.72), woodMat);
    counter.position.y = 0.42; counter.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.8), whiteMat);
    top.position.y = 0.88;
    const machine = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.42), new THREE.MeshStandardMaterial({ color: 0xe11d48, metalness: 0.35, roughness: 0.3 }));
    machine.position.set(-0.38, 1.18, -0.05); machine.castShadow = true;
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 }));
    mug.position.set(0.2, 1.03, 0.12);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.82 }));
    jar.position.set(0.52, 1.08, -0.08);
    g.add(counter, top, machine, mug, jar);
  } else if (itemId === 'piano_mini') {
    const pianoMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.28, metalness: 0.15 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 0.55), pianoMat);
    body.position.set(0, 0.68, -0.15); body.castShadow = true;
    const keyBed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.16, 0.38), pianoMat);
    keyBed.position.set(0, 0.72, 0.22);
    const whiteKeys = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.28), whiteMat);
    whiteKeys.position.set(0, 0.82, 0.24);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.44, 0.36), woodMat);
    bench.position.set(0, 0.22, 0.68); bench.castShadow = true;
    g.add(body, keyBed, whiteKeys, bench);
  } else if (itemId === 'telescope') {
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.65, roughness: 0.25 });
    const legGeo = new THREE.CylinderGeometry(0.035, 0.045, 1.15, 6);
    const leg1 = new THREE.Mesh(legGeo, woodMat); leg1.position.set(-0.25, 0.56, 0.2); leg1.rotation.set(0.25, 0, -0.25);
    const leg2 = new THREE.Mesh(legGeo, woodMat); leg2.position.set(0.25, 0.56, 0.2); leg2.rotation.set(0.25, 0, 0.25);
    const leg3 = new THREE.Mesh(legGeo, woodMat); leg3.position.set(0, 0.56, -0.28); leg3.rotation.x = -0.32;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 1.25, 12), brassMat);
    tube.position.set(0, 1.25, 0.06); tube.rotation.x = Math.PI / 3; tube.castShadow = true;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 }));
    lens.position.set(0, 1.56, 0.6); lens.rotation.x = Math.PI / 3;
    g.add(leg1, leg2, leg3, tube, lens);
  }
  return g;
}

function getHouseDataRef() {
  if (typeof getActiveHouseData === 'function') return getActiveHouseData();
  return (typeof gameState !== 'undefined' && gameState) ? gameState : {};
}

function buildHostAvatarMesh(headId, bodyColorId, hostName) {
  const heroCfg = (typeof CHARACTERS !== 'undefined' ? CHARACTERS.find(c => c.id === headId) : null)
    || (typeof CHARACTERS !== 'undefined' ? CHARACTERS[0] : { style: 'fox', head: 0xf97316, accent: 0xfff7ed, tunic: 0x10b981, icon: '🦊' });

  const root = new THREE.Group();
  const built = buildCharacterModelGroup(heroCfg, bodyColorId);
  const inner = built.inner;
  root.add(inner);

  // Waving right arm matching their equipped tunic/outfit!
  const waveArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.16), built.tunicMat);
  waveArm.position.set(0.42, 0.76, 0.05);
  waveArm.rotation.z = -0.65;
  inner.add(waveArm);

  const label = createFloatingLabelSprite(`👋 ${hostName}`, '#0f766e', '#5eead4');
  label.position.set(0, 2.35, 0);
  root.add(label);

  return { root, inner, waveArm };
}

function rebuildHouseFurniture() {
  if (!threeCtx.houseFurnitureGroup) return;
  while (threeCtx.houseFurnitureGroup.children.length > 0) {
    threeCtx.houseFurnitureGroup.remove(threeCtx.houseFurnitureGroup.children[0]);
  }
  const hData = getHouseDataRef();
  const layout = (hData && hData.houseLayout) ? hData.houseLayout : {};
  const rotations = (hData && hData.houseLayoutRotations) ? hData.houseLayoutRotations : {};
  const dims = getHouseDims(hData ? hData.houseLevel : 0);
  const activeSlots = getActiveHouseSlots(dims.level);
  const carpetHalfW = (Math.max(4.6, dims.livingWidth - 1.6) * TILE_3D + 0.8) / 2;
  const carpetHalfD = (6.4 * TILE_3D) / 2;
  const carpetCx = dims.livingCenterCol * TILE_3D;
  const carpetCz = 4.5 * TILE_3D;

  for (const slot of activeSlots) {
    const itemId = layout[slot.id];
    if (!itemId) continue;
    const mesh = buildFurnitureMesh(itemId);
    const sx = slot.col * TILE_3D;
    const sz = slot.row * TILE_3D;
    const onCarpet = Math.abs(sx - carpetCx) <= carpetHalfW + 0.9 && Math.abs(sz - carpetCz) <= carpetHalfD + 0.9;
    // Sit cleanly above carpet (y=0.050) + GIA logo (y=0.068) or above wood floor (y=0.0) so nothing ever clips!
    const baseY = onCarpet ? 0.074 : 0.008;
    mesh.position.set(sx, baseY, sz);
    const rotStep = ((Number(rotations[slot.id]) || 0) % 4 + 4) % 4;
    mesh.rotation.y = rotStep * (Math.PI / 2);
    threeCtx.houseFurnitureGroup.add(mesh);
  }
}

function createDioramaFallbackTexture(emoji) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.font = '150px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 128, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  tex.needsUpdate = true;
  return tex;
}

function buildDioramaCutoutSprite(kind, item, loader) {
  const isLegendary = item.rarity === 'legendary';
  const folder = kind === 'fish' ? 'fish' : 'plants';
  const dataKey = `${kind}:${item.id}`;
  const embeddedUri = (typeof window !== 'undefined' && window.DISPLAY_ART_DATA && window.DISPLAY_ART_DATA[dataKey])
    ? window.DISPLAY_ART_DATA[dataKey]
    : null;
  const imgUrl = embeddedUri || `./${folder}/cutouts/${item.id}.png`;

  const fallbackTex = createDioramaFallbackTexture(item.icon || (kind === 'fish' ? '🐠' : '🌿'));
  const mat = new THREE.SpriteMaterial({
    map: fallbackTex,
    transparent: true,
    alphaTest: 0.08,
    depthWrite: true
  });
  const sprite = new THREE.Sprite(mat);
  const sz = kind === 'fish' ? (isLegendary ? 1.0 : 0.94) : (isLegendary ? 1.18 : 1.12);
  sprite.scale.set(sz, sz, 1);

  const img = new Image();
  img.onload = () => {
    const tex = new THREE.Texture(img);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    mat.map = tex;
    mat.needsUpdate = true;
  };
  img.onerror = () => {
    // Fallback to emoji texture if image cannot load
  };
  img.src = imgUrl;

  return sprite;
}

function rebuildHouseDisplays() {
  if (!threeCtx.houseDisplayGroup) return;
  while (threeCtx.houseDisplayGroup.children.length > 0) {
    threeCtx.houseDisplayGroup.remove(threeCtx.houseDisplayGroup.children[0]);
  }
  threeCtx.houseDisplays = [];
  threeCtx.houseDisplaySparkles = [];

  const hData = getHouseDataRef();
  const dims = getHouseDims(hData ? hData.houseLevel : 0);
  const fishId = (hData && hData.displayedFish) ? hData.displayedFish : null;
  const plantId = (hData && hData.displayedPlant) ? hData.displayedPlant : null;
  const fishObj = (fishId && typeof FISH_CATALOG !== 'undefined') ? FISH_CATALOG.find(f => f.id === fishId) : null;
  const plantObj = (plantId && typeof PLANT_CATALOG !== 'undefined') ? PLANT_CATALOG.find(p => p.id === plantId) : null;

  const configs = [
    {
      kind: 'fish',
      item: fishObj,
      x: 7.75 * TILE_3D,
      z: 6.35 * TILE_3D,
      rotY: 0.48,
      pedestalCol: 0x0f766e,
      stepDx: 1.85,
      stepDz: 0.6
    },
    {
      kind: 'plant',
      item: plantObj,
      x: (dims.rightWallCol - 0.75) * TILE_3D,
      z: 6.35 * TILE_3D,
      rotY: -0.48,
      pedestalCol: 0x78350f,
      stepDx: -1.85,
      stepDz: 0.6
    }
  ];

  const loader = new THREE.TextureLoader();
  const sparkleGeo = new THREE.OctahedronGeometry(0.075, 0);

  configs.forEach((cfg, cIdx) => {
    const g = new THREE.Group();
    g.position.set(cfg.x, 0.01, cfg.z);
    g.rotation.y = cfg.rotY;

    const rarity = cfg.item ? cfg.item.rarity : 'none';
    const isRare = rarity === 'rare';
    const isLegendary = rarity === 'legendary';
    const trimHex = isLegendary ? 0xe879f9 : (isRare ? 0xfacc15 : (rarity === 'uncommon' ? 0x34d399 : 0x92400e));

    // Sturdy showcase pedestal
    const ped = new THREE.Mesh(
      new THREE.BoxGeometry(1.24, 0.78, 0.86),
      new THREE.MeshStandardMaterial({ color: cfg.pedestalCol, roughness: 0.68 })
    );
    ped.position.y = 0.39; ped.castShadow = true; ped.receiveShadow = true;
    const pedTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.1, 0.96),
      new THREE.MeshStandardMaterial({
        color: isRare || isLegendary ? trimHex : 0x78350f,
        emissive: isRare || isLegendary ? trimHex : 0x000000,
        emissiveIntensity: isLegendary ? 0.45 : (isRare ? 0.3 : 0),
        roughness: 0.4
      })
    );
    pedTop.position.y = 0.82;
    g.add(ped, pedTop);

    // 3D Showcase Container (Open-top Crystal Glass Tank or Ceramic Planter Pot) + 2.5D Cutout Illustration!
    const artGroup = new THREE.Group();
    artGroup.position.set(0, 0.88, 0);
    let modelHolder = null;

    if (cfg.kind === 'fish') {
      const sand = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.76), new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.9 }));
      sand.position.y = 0.04;
      const water = new THREE.Mesh(
        new THREE.BoxGeometry(1.12, 0.92, 0.76),
        new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.12,
          transparent: true,
          opacity: 0.2,
          roughness: 0.06,
          depthWrite: false
        })
      );
      water.position.y = 0.5;
      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(1.16, 0.04, 0.8),
        new THREE.MeshStandardMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.16,
          roughness: 0.05,
          depthWrite: false
        })
      );
      lid.position.y = 0.97;
      artGroup.add(sand, water, lid);

      if (cfg.item) {
        modelHolder = buildDioramaCutoutSprite('fish', cfg.item, loader);
        modelHolder.position.set(0, 0.52, 0);
        artGroup.add(modelHolder);
      }
    } else {
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.44, 0.32, 0.4, 16),
        new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.65 })
      );
      pot.position.y = 0.2; pot.castShadow = true;
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 }));
      soil.position.y = 0.39;
      artGroup.add(pot, soil);

      if (cfg.item) {
        modelHolder = buildDioramaCutoutSprite('plant', cfg.item, loader);
        modelHolder.position.set(0, 0.82, 0);
        artGroup.add(modelHolder);
      }
    }

    g.add(artGroup);

    // Continually radiating sparkle particles & glow light for Rare (Gold) & Legendary (Hologram Rainbow)!
    let rainbowLight = null;
    if (isRare || isLegendary) {
      const goldPalette = [0xfef08a, 0xfacc15, 0xf59e0b, 0xfffbeb];
      const count = isLegendary ? 16 : 11;
      for (let s = 0; s < count; s++) {
        const spMat = new THREE.MeshBasicMaterial({
          color: isLegendary ? 0xffffff : goldPalette[s % goldPalette.length],
          transparent: true,
          opacity: 0.95,
          depthWrite: false
        });
        const spMesh = new THREE.Mesh(sparkleGeo, spMat);
        spMesh.position.set(0, 1.2, 0);
        g.add(spMesh);
        threeCtx.houseDisplaySparkles.push({
          mesh: spMesh,
          phase: s / count + Math.random() * 0.15,
          speed: (isLegendary ? 0.58 : 0.48) + Math.random() * 0.2,
          angle: (s / count) * Math.PI * 2 + Math.random() * 0.6,
          swirl: (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.random() * 1.0),
          maxHeight: isLegendary ? 1.55 : 1.15,
          maxRadius: isLegendary ? 0.85 : 0.68,
          baseScale: (isLegendary ? 1.15 : 0.95) * (0.75 + Math.random() * 0.5),
          isRainbow: isLegendary,
          hueOffset: s / count
        });
      }
      const pLight = new THREE.PointLight(trimHex, isLegendary ? 2.1 : 1.4, 5.2);
      pLight.position.set(0, 1.55, 0.45);
      g.add(pLight);
      if (isLegendary) rainbowLight = pLight;
    }

    threeCtx.houseDisplayGroup.add(g);
    threeCtx.houseDisplays.push({
      kind: cfg.kind,
      x: cfg.x,
      z: cfg.z,
      stepDx: cfg.stepDx,
      stepDz: cfg.stepDz,
      artGroup,
      modelHolder,
      modelBaseY: cfg.kind === 'fish' ? 0.52 : 0.82,
      baseY: 0.88,
      scale: 1.0,
      rainbowLight,
      pedTopMat: isLegendary ? pedTop.material : null,
      offset: cIdx * 0.35
    });
  });
}

function rebuildGardenFarmCrops() {
  if (!threeCtx.houseFarmCropsGroup) return;
  while (threeCtx.houseFarmCropsGroup.children.length > 0) {
    threeCtx.houseFarmCropsGroup.remove(threeCtx.houseFarmCropsGroup.children[0]);
  }
  threeCtx.houseFarmSparkles = [];
  threeCtx.houseFarmRainbowHalos = [];
  threeCtx.houseFarmSlotPads = [];
  const hData = getHouseDataRef();
  const plots = (hData && Array.isArray(hData.farmPlots)) ? hData.farmPlots : [];
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const darkLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
  const sparkleGeo = new THREE.OctahedronGeometry(0.085, 0);
  const fx = 4.75 * TILE_3D;
  const fz = 2.25 * TILE_3D;
  const padGeo = new THREE.RingGeometry(0.28, 0.42, 22);

  for (let i = 0; i < 9; i++) {
    const plot = plots[i] || { plantId: null, stage: 0 };
    const rowIdx = Math.floor(i / 3) - 1;
    const colIdx = (i % 3) - 1;
    const cx = colIdx * 1.1;
    const cz = rowIdx * 0.95;

    // Interactive 3D click pad (shown & pulsed when in live Farm Mode!)
    const padCol = !plot.stage ? 0x84cc16 : (plot.stage === 1 ? 0x38bdf8 : 0xfacc15);
    const padMat = new THREE.MeshBasicMaterial({
      color: padCol,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3
    });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(cx, 0.415, cz);
    padMesh.visible = false;
    threeCtx.houseFarmCropsGroup.add(padMesh);
    threeCtx.houseFarmSlotPads.push({ plotIdx: i, x: fx + cx, z: fz + cz, mesh: padMesh, stage: plot.stage || 0 });

    if (!plot || !plot.plantId || !plot.stage) continue;
    const plant = (typeof PLANT_CATALOG !== 'undefined') ? PLANT_CATALOG.find(p => p.id === plot.plantId) : null;

    if (plot.stage === 1) {
      const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 5), leafMat);
      sprout.position.set(cx, 0.5, cz);
      threeCtx.houseFarmCropsGroup.add(sprout);
    } else if (plot.stage >= 2) {
      const rarity = plant ? plant.rarity : 'common';
      const isSpecial = rarity !== 'common';
      const glowCol = rarity === 'legendary'
        ? 0xe879f9
        : rarity === 'rare'
          ? 0xfacc15
          : rarity === 'uncommon'
            ? 0xe2e8f0
            : 0x86efac;

      // Multi-layered leafy plant (no big sphere orb!)
      const plantGroup = new THREE.Group();
      plantGroup.position.set(cx, 0.36, cz);

      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), darkLeafMat);
      bush.position.y = 0.2;
      bush.scale.set(1.15, 0.82, 1.15);
      bush.castShadow = true;
      plantGroup.add(bush);

      // 4 radiating angled leaves around the base
      for (let l = 0; l < 4; l++) {
        const ang = (l / 4) * Math.PI * 2 + 0.4;
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), leafMat);
        leaf.position.set(Math.cos(ang) * 0.16, 0.22, Math.sin(ang) * 0.16);
        leaf.rotation.z = -Math.cos(ang) * 0.85;
        leaf.rotation.x = Math.sin(ang) * 0.85;
        plantGroup.add(leaf);
      }

      // Small pointed mystery blossom/bud nestled inside the leaves
      const budMat = new THREE.MeshStandardMaterial({
        color: isSpecial ? glowCol : 0xbbf7d0,
        emissive: glowCol,
        emissiveIntensity: rarity === 'legendary' ? 1.25 : (rarity === 'rare' ? 0.95 : (rarity === 'uncommon' ? 0.65 : 0.15)),
        roughness: 0.25
      });
      const bud = new THREE.Mesh(new THREE.OctahedronGeometry(isSpecial ? 0.13 : 0.09, 0), budMat);
      bud.scale.set(0.85, 1.25, 0.85);
      bud.position.y = 0.42;
      plantGroup.add(bud);

      threeCtx.houseFarmCropsGroup.add(plantGroup);

      // Cleanly elevated halo ring above the soil ridge (ridge top is y=0.36) so it never clips
      const haloMat = new THREE.MeshBasicMaterial({
        color: glowCol,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: rarity === 'legendary' ? 0.9 : (rarity === 'rare' ? 0.85 : (rarity === 'uncommon' ? 0.78 : 0.42)),
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      });
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.36, 22), haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(cx, 0.40, cz);
      threeCtx.houseFarmCropsGroup.add(halo);

      // Continually radiating sparkle particles: none for Common, Silver for Uncommon, Gold for Rare, Hologram Rainbow for Legendary
      if (isSpecial) {
        const isRainbow = rarity === 'legendary';
        const palette = rarity === 'rare'
          ? [0xfef08a, 0xfacc15, 0xf59e0b, 0xfffbeb]
          : [0xffffff, 0xe2e8f0, 0xcbd5e1, 0xf1f5f9];
        const count = isRainbow ? 18 : (rarity === 'rare' ? 13 : 9);
        const maxH = isRainbow ? 2.15 : (rarity === 'rare' ? 1.65 : 1.25);
        const maxR = isRainbow ? 0.68 : (rarity === 'rare' ? 0.54 : 0.44);

        for (let s = 0; s < count; s++) {
          const spMat = new THREE.MeshBasicMaterial({
            color: isRainbow ? 0xffffff : palette[s % palette.length],
            transparent: true,
            opacity: 0.95,
            depthWrite: false
          });
          const spMesh = new THREE.Mesh(sparkleGeo, spMat);
          spMesh.position.set(cx, 0.55, cz);
          threeCtx.houseFarmCropsGroup.add(spMesh);

          threeCtx.houseFarmSparkles.push({
            mesh: spMesh,
            cx,
            cz,
            phase: s / count + Math.random() * 0.12,
            speed: (isRainbow ? 0.62 : (rarity === 'rare' ? 0.52 : 0.46)) + Math.random() * 0.22,
            angle: (s / count) * Math.PI * 2 + Math.random() * 0.7,
            swirl: (Math.random() > 0.5 ? 1 : -1) * (0.9 + Math.random() * 1.1),
            maxHeight: maxH * (0.75 + Math.random() * 0.4),
            maxRadius: maxR * (0.7 + Math.random() * 0.5),
            baseScale: (isRainbow ? 1.2 : (rarity === 'rare' ? 1.05 : 0.9)) * (0.7 + Math.random() * 0.55),
            isRainbow,
            hueOffset: s / count
          });
        }

        if (rarity === 'rare' || isRainbow) {
          const light = new THREE.PointLight(glowCol, isRainbow ? 2.2 : 1.5, 4.8);
          light.position.set(cx, 1.15, cz);
          threeCtx.houseFarmCropsGroup.add(light);
          if (isRainbow) {
            threeCtx.houseFarmRainbowHalos.push({ haloMat, budMat, light, offset: i * 0.17 });
          }
        }
      }
    }
  }
}

function spawnFarmPlotBurst(plotIdx, hexColor = 0x4ade80, count = 18) {
  if (typeof spawnParticles3D !== 'function' || plotIdx < 0 || plotIdx > 8) return;
  const fx = 4.75 * TILE_3D;
  const fz = 2.25 * TILE_3D;
  const rowIdx = Math.floor(plotIdx / 3) - 1;
  const colIdx = (plotIdx % 3) - 1;
  spawnParticles3D(fx + colIdx * 1.1, 0.75, fz + rowIdx * 0.95, hexColor, count, 4.8);
}

function setPondFishingHook(shadowIdx, active, rarity = 'common') {
  const bob = threeCtx.housePondBobber;
  const shadows = threeCtx.housePondShadows || [];
  shadows.forEach(s => { s.hooked = false; });
  if (!bob) return;
  if (!active) {
    if (bob.shadowIdx >= 0 && shadows[bob.shadowIdx]) {
      shadows[bob.shadowIdx].phase += Math.PI * 0.85;
    }
    bob.active = false;
    bob.shadowIdx = -1;
    bob.group.visible = false;
    bob.line.visible = false;
    return;
  }
  const sh = shadows[shadowIdx] || shadows[0];
  if (!sh) return;
  sh.hooked = true;
  bob.active = true;
  bob.shadowIdx = sh.idx;
  bob.rarity = rarity || 'common';
  bob.wx = sh.wx;
  bob.wz = sh.wz;
  bob.group.position.set(sh.wx, 0.19, sh.wz);
  bob.ring.material.color.setHex(
    rarity === 'legendary' ? 0xe879f9 : (rarity === 'rare' ? 0xfacc15 : 0x7dd3fc)
  );
  bob.group.visible = true;
  bob.line.visible = true;
  spawnParticles3D(sh.wx, 0.22, sh.wz, 0xbae6fd, 12, 3.6);
}

function spawnPondSplash(shadowIdx, colorHex = 0x38bdf8, count = 18) {
  const shadows = threeCtx.housePondShadows || [];
  const bob = threeCtx.housePondBobber;
  const sh = (shadowIdx >= 0 && shadows[shadowIdx]) ? shadows[shadowIdx] : null;
  const wx = sh ? sh.wx : (bob ? bob.wx : (threeCtx.housePondCenter ? threeCtx.housePondCenter.x : 0));
  const wz = sh ? sh.wz : (bob ? bob.wz : (threeCtx.housePondCenter ? threeCtx.housePondCenter.z : 0));
  spawnParticles3D(wx, 0.28, wz, colorHex, count, 4.8);
}

function teleportPlayerToHouseStation(stationKey) {
  if (typeof currentZone === 'undefined' || currentZone !== 'house') return;
  const p = worldState.player;
  let tx = null;
  let tz = null;
  let facingYaw = Math.PI; // default: facing north toward station

  if (stationKey === 'mirror' && threeCtx.houseStations.mirror) {
    tx = threeCtx.houseStations.mirror.x;
    tz = threeCtx.houseStations.mirror.z + 2.25;
    facingYaw = Math.PI;
  } else if (stationKey === 'shop' && threeCtx.houseStations.shop) {
    tx = threeCtx.houseStations.shop.x;
    tz = threeCtx.houseStations.shop.z + 2.25;
    facingYaw = Math.PI;
  } else if (stationKey === 'farm' && threeCtx.houseStations.farm) {
    tx = threeCtx.houseStations.farm.x;
    tz = threeCtx.houseStations.farm.z + 2.25;
    facingYaw = Math.PI;
  } else if (stationKey === 'pond' && threeCtx.houseStations.pond) {
    tx = threeCtx.houseStations.pond.x;
    tz = threeCtx.houseStations.pond.z - 2.25;
    facingYaw = 0;
  } else if (stationKey === 'frontDoor' && threeCtx.houseStations.frontDoor) {
    tx = threeCtx.houseStations.frontDoor.x;
    tz = threeCtx.houseStations.frontDoor.z - 1.65;
    facingYaw = 0;
  } else if (stationKey === 'decorate') {
    const hData = getHouseDataRef();
    const dims = getHouseDims(hData ? hData.houseLevel : 0);
    tx = dims.livingCenterCol * TILE_3D;
    tz = 4.8 * TILE_3D;
    facingYaw = 0;
  }

  if (tx === null || tz === null) return;
  const movedDist = Math.hypot(p.x - tx, p.z - tz);
  p.x = tx;
  p.z = tz;
  p.moving = false;
  p.yaw = facingYaw;
  p.targetYaw = facingYaw;
  worldState.moveTarget = null;

  if (threeCtx.heroGroup) {
    threeCtx.heroGroup.position.set(p.x, 0, p.z);
    threeCtx.heroGroup.rotation.y = 0;
  }
  if (threeCtx.heroInner) {
    threeCtx.heroInner.rotation.y = facingYaw;
  }
  snapPetToPlayer();
  if (threeCtx.camera) {
    threeCtx.camera.position.set(p.x, 10.8, p.z + 9.6);
    threeCtx.camera.lookAt(p.x, 0.6, p.z - 0.2);
  }
  if (movedDist > 0.6 && typeof spawnParticles3D === 'function') {
    spawnParticles3D(p.x, 0.7, p.z, 0x38bdf8, 12, 4.2);
  }
}

function updateHouseCarpetColor() {
  if (!threeCtx.houseCarpetMesh) return;
  const cfg = (typeof getCurrentCarpetColor === 'function') ? getCurrentCarpetColor() : CARPET_COLORS[0];
  threeCtx.houseCarpetMesh.material.color.setHex(cfg.hex);
  if (threeCtx.houseCarpetBorderMesh) {
    threeCtx.houseCarpetBorderMesh.material.color.setHex(cfg.borderHex);
  }
}

function buildChallengerMesh3D(missionId) {
  const ch = (typeof WORLD_CHALLENGERS !== 'undefined')
    ? (WORLD_CHALLENGERS.find(c => c.missionId === missionId) || WORLD_CHALLENGERS[0])
    : { trophyColor: 0x818cf8 };

  const root = new THREE.Group();
  const bodyColors = [0x4ade80, 0x92400e, 0x7c3aed, 0x16a34a, 0xf8fafc, 0x64748b, 0x9333ea, 0xf8fafc, 0x4338ca];
  const headColors = [0x86efac, 0xb45309, 0xa855f7, 0x22c55e, 0xfde68a, 0x94a3b8, 0xc084fc, 0xfef3c7, 0x78350f];
  const accentCol = ch.trophyColor || 0xfacc15;

  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColors[missionId] || 0x4ade80, roughness: 0.45 });
  const headMat = new THREE.MeshStandardMaterial({ color: headColors[missionId] || 0x86efac, roughness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentCol, emissive: accentCol, emissiveIntensity: 0.35, roughness: 0.3 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });

  // Oversized imposing yet friendly 3D body (1.6x hero size)
  const feetMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
  const lFoot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.54), feetMat);
  lFoot.position.set(-0.34, 0.14, 0); lFoot.castShadow = true;
  const rFoot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.54), feetMat);
  rFoot.position.set(0.34, 0.14, 0); rFoot.castShadow = true;

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.72, 1.05, 12), bodyMat);
  torso.position.y = 0.8; torso.castShadow = true;

  // Expressive arms raised slightly in a friendly challenge pose
  const armGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.7, 8);
  const lArm = new THREE.Mesh(armGeo, bodyMat);
  lArm.position.set(-0.76, 1.05, 0.1); lArm.rotation.z = 0.65; lArm.castShadow = true;
  const rArm = new THREE.Mesh(armGeo, bodyMat);
  rArm.position.set(0.76, 1.05, 0.1); rArm.rotation.z = -0.65; rArm.castShadow = true;

  // Big expressive head
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.96, 0.98), headMat);
  head.position.y = 1.78; head.castShadow = true;

  // Glowing friendly eyes (facing +Z)
  const eyeGeo = new THREE.SphereGeometry(0.13, 10, 10);
  const lEye = new THREE.Mesh(eyeGeo, eyeMat); lEye.position.set(-0.25, 1.84, 0.48);
  const rEye = new THREE.Mesh(eyeGeo, eyeMat); rEye.position.set(0.25, 1.84, 0.48);
  const shineGeo = new THREE.SphereGeometry(0.045, 6, 6);
  const lShine = new THREE.Mesh(shineGeo, whiteMat); lShine.position.set(-0.21, 1.88, 0.58);
  const rShine = new THREE.Mesh(shineGeo, whiteMat); rShine.position.set(0.29, 1.88, 0.58);

  // Golden champion belt / emblem
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.68, 0.18, 12), accentMat);
  belt.position.y = 0.72;

  root.add(lFoot, rFoot, torso, lArm, rArm, head, lEye, rEye, lShine, rShine, belt);

  // World-themed signature 3D headgear / details!
  if (missionId === 0) { // Captain Zorp (Alien antennae)
    const antGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.55, 6);
    const a1 = new THREE.Mesh(antGeo, headMat); a1.position.set(-0.3, 2.5, 0); a1.rotation.z = 0.25;
    const a2 = new THREE.Mesh(antGeo, headMat); a2.position.set(0.3, 2.5, 0); a2.rotation.z = -0.25;
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), accentMat); b1.position.set(-0.38, 2.78, 0);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), accentMat); b2.position.set(0.38, 2.78, 0);
    root.add(a1, a2, b1, b2);
  } else if (missionId === 1) { // Professor Bananas (Round ears + grad cap)
    const earGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const e1 = new THREE.Mesh(earGeo, headMat); e1.position.set(-0.62, 1.82, 0);
    const e2 = new THREE.Mesh(earGeo, headMat); e2.position.set(0.62, 1.82, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 1.1), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    cap.position.set(0, 2.34, 0);
    root.add(e1, e2, cap);
  } else if (missionId === 2) { // Maestro Inkwell (Top hat)
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 14), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    brim.position.y = 2.3;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.65, 14), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    top.position.y = 2.66;
    root.add(brim, top);
  } else if (missionId === 3) { // Rexy the Reader (Dino spines & snout)
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.55), headMat);
    snout.position.set(0, 1.66, 0.66);
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 4), accentMat);
      sp.position.set(0, 2.42 - s * 0.12, 0.2 - s * 0.36);
      root.add(sp);
    }
    root.add(snout);
  } else if (missionId === 4) { // Chef Cupcake (Tall puffy chef toque)
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.25, 12), whiteMat);
    band.position.y = 2.38;
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.56, 0), whiteMat);
    puff.position.y = 2.75;
    root.add(band, puff);
  } else if (missionId === 5) { // Sparky-9000 (Glowing visor + bolt antenna)
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.28, 0.16), accentMat);
    visor.position.set(0, 1.84, 0.48);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 6), accentMat);
    pole.position.y = 2.52;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.7 }));
    tip.position.y = 2.86;
    root.add(visor, pole, tip);
  } else if (missionId === 6) { // Sir Puff the Dragon (Horns + wings)
    const hornGeo = new THREE.ConeGeometry(0.14, 0.48, 6);
    const h1 = new THREE.Mesh(hornGeo, accentMat); h1.position.set(-0.32, 2.48, -0.05); h1.rotation.z = 0.2;
    const h2 = new THREE.Mesh(hornGeo, accentMat); h2.position.set(0.32, 2.48, -0.05); h2.rotation.z = -0.2;
    const wingGeo = new THREE.BoxGeometry(0.95, 0.65, 0.1);
    const w1 = new THREE.Mesh(wingGeo, accentMat); w1.position.set(-0.98, 1.25, -0.45); w1.rotation.y = -0.35;
    const w2 = new THREE.Mesh(wingGeo, accentMat); w2.position.set(0.98, 1.25, -0.45); w2.rotation.y = 0.35;
    root.add(h1, h2, w1, w2);
  } else if (missionId === 7) { // Barnaby Rooster (Red comb + yellow beak)
    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.68), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    comb.position.set(0, 2.44, 0.08);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 4), accentMat);
    beak.rotation.x = Math.PI / 2; beak.position.set(0, 1.68, 0.66);
    root.add(comb, beak);
  } else { // Archmage Hoot (Pointed wizard hat)
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.1, 14), accentMat);
    brim.position.y = 2.3;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.15, 12), new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.4 }));
    cone.position.y = 2.9;
    root.add(brim, cone);
  }

  // Glowing Champion Aura Ring on ground under the Challenger
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.32, 28),
    new THREE.MeshBasicMaterial({ color: accentCol, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.08;
  root.add(aura);

  return root;
}

function clearChallengerCutscene() {
  if (threeCtx.challengerMesh && threeCtx.worldGroup) {
    threeCtx.worldGroup.remove(threeCtx.challengerMesh);
  }
  if (threeCtx.challengerShockwave && threeCtx.worldGroup) {
    threeCtx.worldGroup.remove(threeCtx.challengerShockwave);
  }
  threeCtx.challengerMesh = null;
  threeCtx.challengerShockwave = null;
  threeCtx.challengerJump = 0;
  threeCtx.cutscene = null;
  const banner = document.getElementById('cutscene-banner');
  if (banner) banner.classList.add('hidden');
}

function triggerChallengerMistakeReaction() {
  threeCtx.cameraShake = 0.34;
  threeCtx.challengerJump = 1.0;
  if (threeCtx.challengerMesh) {
    const pos = threeCtx.challengerMesh.position;
    spawnParticles3D(pos.x, 0.4, pos.z, 0xfb7185, 10, 4.8);
  }
}

function startChallengerCutscene(missionId, onDone) {
  clearChallengerCutscene();
  if (!threeCtx.worldGroup) {
    if (typeof onDone === 'function') onDone();
    return;
  }

  const ch = (typeof WORLD_CHALLENGERS !== 'undefined')
    ? (WORLD_CHALLENGERS.find(c => c.missionId === missionId) || WORLD_CHALLENGERS[0])
    : { name: 'Challenger', icon: '🏆', trophyColor: 0xfacc15 };

  const px = worldState.portal.x;
  const pz = worldState.portal.z;
  const hero = worldState.player;

  // Turn hero to face the portal
  hero.targetYaw = Math.atan2(px - hero.x, pz - hero.z);

  const cMesh = buildChallengerMesh3D(missionId);
  cMesh.position.set(px, 15, pz);
  cMesh.rotation.y = Math.atan2(hero.x - px, hero.z - pz);
  threeCtx.worldGroup.add(cMesh);
  threeCtx.challengerMesh = cMesh;

  // Expanding impact shockwave ring
  const swRing = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 1.15, 32),
    new THREE.MeshBasicMaterial({ color: ch.trophyColor || 0xfde047, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
  );
  swRing.rotation.x = -Math.PI / 2;
  swRing.position.set(px, 0.14, pz);
  swRing.visible = false;
  threeCtx.worldGroup.add(swRing);
  threeCtx.challengerShockwave = swRing;

  // Show dramatic cutscene title banner
  const banner = document.getElementById('cutscene-banner');
  if (banner) {
    document.getElementById('cutscene-icon').textContent = ch.icon;
    document.getElementById('cutscene-title').textContent = `${ch.name.toUpperCase()} HAS ARRIVED!`;
    document.getElementById('cutscene-sub').textContent = `Get ready for a Friendly Typing Challenge for the ${ch.trophyIcon} ${ch.trophyName}!`;
    banner.classList.remove('hidden');
  }

  threeCtx.cutscene = {
    active: true,
    elapsed: 0,
    duration: 2.25,
    landed: false,
    x: px,
    z: pz,
    color: ch.trophyColor || 0xfde047,
    faceYaw: Math.atan2(hero.x - px, hero.z - pz),
    onDone
  };
}

function buildSantaChallengerMesh3D() {
  const root = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const furMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xfed7aa, roughness: 0.55 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.4, metalness: 0.65, roughness: 0.2 });

  // Big black boots
  const bootGeo = new THREE.BoxGeometry(0.46, 0.34, 0.62);
  const lBoot = new THREE.Mesh(bootGeo, blackMat);
  lBoot.position.set(-0.38, 0.17, 0.05); lBoot.castShadow = true;
  const rBoot = new THREE.Mesh(bootGeo, blackMat);
  rBoot.position.set(0.38, 0.17, 0.05); rBoot.castShadow = true;

  // Big jolly Santa coat & round belly
  const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.92, 1.25, 16), redMat);
  coat.position.y = 0.92; coat.castShadow = true;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.84, 14, 14), redMat);
  belly.position.set(0, 0.88, 0.16); belly.scale.set(1.0, 0.88, 0.92); belly.castShadow = true;

  // Fluffy white coat hem & front stripe
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.97, 0.18, 16), furMat);
  hem.position.y = 0.36;
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.18), furMat);
  frontTrim.position.set(0, 0.92, 0.82);

  // Classic Santa belt & gold buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.87, 0.89, 0.2, 16), blackMat);
  belt.position.set(0, 0.82, 0.08);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.12), goldMat);
  buckle.position.set(0, 0.82, 0.94);

  // Jolly raised arms with white cuffs & mittens
  const armGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.82, 10);
  const lArm = new THREE.Mesh(armGeo, redMat);
  lArm.position.set(-0.98, 1.25, 0.1); lArm.rotation.z = 0.72; lArm.castShadow = true;
  const rArm = new THREE.Mesh(armGeo, redMat);
  rArm.position.set(0.98, 1.25, 0.1); rArm.rotation.z = -0.72; rArm.castShadow = true;
  const lMitten = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), blackMat);
  lMitten.position.set(-1.32, 1.54, 0.12);
  const rMitten = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), blackMat);
  rMitten.position.set(1.32, 1.54, 0.12);

  // Rosy head, big fluffy beard, mustache & twinkling eyes
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 14), skinMat);
  head.position.y = 1.98; head.castShadow = true;

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.54, 0.85, 10), furMat);
  beard.rotation.x = Math.PI;
  beard.position.set(0, 1.56, 0.28);
  const beardPoof = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), furMat);
  beardPoof.position.set(0, 1.72, 0.34); beardPoof.scale.set(1.25, 0.75, 0.8);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), cheekMat);
  nose.position.set(0, 1.96, 0.54);
  const lCheek = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), cheekMat);
  lCheek.position.set(-0.28, 1.92, 0.46);
  const rCheek = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), cheekMat);
  rCheek.position.set(0.28, 1.92, 0.46);

  const eyeGeo = new THREE.SphereGeometry(0.08, 8, 8);
  const lEye = new THREE.Mesh(eyeGeo, blackMat);
  lEye.position.set(-0.2, 2.08, 0.48);
  const rEye = new THREE.Mesh(eyeGeo, blackMat);
  rEye.position.set(0.2, 2.08, 0.48);

  // Iconic Santa Hat with fluffy brim & pom-pom
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.13, 8, 18), furMat);
  hatBrim.rotation.x = Math.PI / 2; hatBrim.position.y = 2.34;
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.05, 12), redMat);
  hatCone.position.set(0.08, 2.86, -0.04); hatCone.rotation.z = -0.22; hatCone.castShadow = true;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), furMat);
  pom.position.set(0.22, 3.36, -0.06);

  // Festive red-and-gold aura ring at Giant Santa's feet
  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(1.15, 1.55, 28),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.08;

  const santaLight = new THREE.PointLight(0xfef08a, 1.8, 9);
  santaLight.position.set(0, 2.2, 1.1);

  root.add(
    lBoot, rBoot, coat, belly, hem, frontTrim, belt, buckle,
    lArm, rArm, lMitten, rMitten,
    head, beard, beardPoof, nose, lCheek, rCheek, lEye, rEye,
    hatBrim, hatCone, pom, auraRing, santaLight
  );
  root.scale.setScalar(1.22);
  return root;
}

function startSantaChallengerCutscene(tx, tz, onDone) {
  clearChallengerCutscene();
  if (!threeCtx.worldGroup || typeof SANTA_CHALLENGER === 'undefined') {
    if (onDone) onDone();
    return;
  }

  const ch = SANTA_CHALLENGER;
  const hero = worldState.player;
  const mesh = buildSantaChallengerMesh3D();
  mesh.position.set(tx, 15, tz);
  mesh.rotation.y = Math.atan2(hero.x - tx, hero.z - tz);
  threeCtx.worldGroup.add(mesh);
  threeCtx.challengerMesh = mesh;

  const swRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 1.25, 32),
    new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide, transparent: true, opacity: 0.95 })
  );
  swRing.rotation.x = -Math.PI / 2;
  swRing.position.set(tx, 0.14, tz);
  swRing.visible = false;
  threeCtx.worldGroup.add(swRing);
  threeCtx.challengerShockwave = swRing;

  const banner = document.getElementById('cutscene-banner');
  if (banner) {
    document.getElementById('cutscene-icon').textContent = ch.icon;
    document.getElementById('cutscene-title').textContent = `${ch.name.toUpperCase()} HAS ARRIVED!`;
    document.getElementById('cutscene-sub').textContent = `Ho ho ho! Beat Santa's one-time Holiday Challenge for a 🎄 Christmas Tree & 🎅 Santa Suit!`;
    banner.classList.remove('hidden');
  }

  threeCtx.cutscene = {
    active: true,
    elapsed: 0,
    duration: 2.25,
    landed: false,
    x: tx,
    z: tz,
    color: 0xdc2626,
    faceYaw: Math.atan2(hero.x - tx, hero.z - tz),
    onDone
  };
}

function initHouseWorld() {
  clearChallengerCutscene();
  const hData = getHouseDataRef();
  const visiting = (typeof isVisitingNeighbor === 'function' && isVisitingNeighbor());
  const dims = getHouseDims(hData ? hData.houseLevel : 0);
  const activeSlots = getActiveHouseSlots(dims.level);

  worldState.gates = [];
  worldState.gems = [];
  worldState.moveTarget = null;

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
  threeCtx.gateObjects = [];
  threeCtx.gemMeshes = [];
  threeCtx.housePortals = [];
  threeCtx.houseTrophyPlaques = [];
  threeCtx.houseSlotPads = [];
  threeCtx.houseFarmSlotPads = [];
  threeCtx.houseFarmSparkles = [];
  threeCtx.houseFarmRainbowHalos = [];
  threeCtx.housePondShadows = [];
  threeCtx.housePondCenter = null;
  threeCtx.housePondBobber = null;
  threeCtx.houseSeasonalLights = [];
  threeCtx.houseSnowflakes = [];
  threeCtx.houseTreeStar = null;
  threeCtx.houseStations = { mirror: null, shop: null, farm: null, pond: null, santaTree: null, frontDoor: null };
  threeCtx.houseHostNpc = null;
  threeCtx.houseCarpetMesh = null;
  threeCtx.houseCarpetBorderMesh = null;
  threeCtx.portalOuterRing = null;
  threeCtx.portalInnerRing = null;
  threeCtx.portalCore = null;
  threeCtx.particles.forEach(p => threeCtx.scene && threeCtx.scene.remove(p.mesh));
  threeCtx.particles = [];

  const isChristmas = (typeof isSeasonalEvent === 'function' && isSeasonalEvent('christmas'));

  if (threeCtx.scene) {
    threeCtx.scene.background = new THREE.Color(isChristmas ? 0x93c5fd : 0xbae6fd);
    threeCtx.scene.fog = new THREE.Fog(isChristmas ? 0xdbeafe : 0xe0f2fe, 36, 86);
  }

  // Lawn surrounding the house (snowy blanket during Christmas!)
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(180, 140),
    new THREE.MeshStandardMaterial({ color: isChristmas ? 0xeef6ff : 0x22c55e, roughness: 0.94 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set((dims.cols / 2) * TILE_3D, -0.36, (dims.rows / 2) * TILE_3D);
  lawn.receiveShadow = true;
  threeCtx.worldGroup.add(lawn);

  const floorGeo = new THREE.BoxGeometry(TILE_3D, 0.4, TILE_3D);
  const wallGeo = new THREE.BoxGeometry(TILE_3D, 2.0, TILE_3D);
  const innerWallGeo = new THREE.BoxGeometry(TILE_3D * 0.72, 1.9, TILE_3D);

  // Room-specific floor materials
  const woodA = new THREE.MeshStandardMaterial({ color: isChristmas ? 0xd9b38c : 0xe7c59c, roughness: 0.72 });
  const woodB = new THREE.MeshStandardMaterial({ color: isChristmas ? 0xcca177 : 0xdcb586, roughness: 0.72 });
  const grassA = new THREE.MeshStandardMaterial({ color: isChristmas ? 0xf8fafc : 0x4ade80, roughness: 0.88 });
  const grassB = new THREE.MeshStandardMaterial({ color: isChristmas ? 0xe2e8f0 : 0x22c55e, roughness: 0.88 });
  const pathStoneMat = new THREE.MeshStandardMaterial({ color: isChristmas ? 0xcbd5e1 : 0xd6d3d1, roughness: 0.8 });
  const portalA = new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.65 });
  const portalB = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.65 });

  // Warm cottage walls + roof trim (snow-capped during Christmas!) + wooden garden fence
  const extWallMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.8 });
  const roofColors = [0xc2410c, 0xb45309, 0x9f1239, 0xca8a04];
  const roofTrimMat = new THREE.MeshStandardMaterial({ color: isChristmas ? 0xf8fafc : (roofColors[dims.level] || 0xc2410c), roughness: isChristmas ? 0.85 : 0.55 });
  const innerWallMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 });
  const innerTrimMat = new THREE.MeshStandardMaterial({ color: isChristmas ? 0xb91c1c : (dims.level >= 2 ? 0xd97706 : 0xb45309), roughness: 0.55 });
  const fenceWoodMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 });
  const fencePostGeo = new THREE.BoxGeometry(0.28, 0.95, 0.28);
  const fenceRailXGeo = new THREE.BoxGeometry(TILE_3D, 0.16, 0.14);
  const fenceRailZGeo = new THREE.BoxGeometry(0.14, 0.16, TILE_3D);

  for (let r = 0; r < dims.rows; r++) {
    for (let c = 0; c < dims.cols; c++) {
      const wx = c * TILE_3D;
      const wz = r * TILE_3D;
      const isGardenArea = c < 7;
      const isPerimeter = (r === 0 || r === dims.rows - 1 || c === 0 || c === dims.cols - 1);
      const isInteriorWall = (c === 7 || c === dims.rightWallCol) && (r < 4 || r > 5);

      let fMat = (r + c) % 2 === 0 ? woodA : woodB;
      if (isGardenArea) fMat = (r + c) % 2 === 0 ? grassA : grassB;
      else if (c > dims.rightWallCol) fMat = (r + c) % 2 === 0 ? portalA : portalB;

      const fMesh = new THREE.Mesh(floorGeo, fMat);
      fMesh.position.set(wx, -0.2, wz);
      fMesh.receiveShadow = true;
      threeCtx.worldGroup.add(fMesh);

      // Cute stepping stones from Garden doorway into the garden
      if (isGardenArea && !isPerimeter && ((r === 4 || r === 5) && c >= 4 && c <= 6)) {
        const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.06, 8), pathStoneMat);
        stone.position.set(wx, 0.02, wz);
        stone.receiveShadow = true;
        threeCtx.worldGroup.add(stone);
      }

      if (isPerimeter) {
        if (isGardenArea) {
          // Open-air white picket garden fence instead of solid house walls!
          const post = new THREE.Mesh(fencePostGeo, fenceWoodMat);
          post.position.set(wx, 0.48, wz);
          post.castShadow = true;
          threeCtx.worldGroup.add(post);
          if (r === 0 || r === dims.rows - 1) {
            const railTop = new THREE.Mesh(fenceRailXGeo, fenceWoodMat);
            railTop.position.set(wx, 0.72, wz);
            const railBot = new THREE.Mesh(fenceRailXGeo, fenceWoodMat);
            railBot.position.set(wx, 0.34, wz);
            threeCtx.worldGroup.add(railTop, railBot);
          }
          if (c === 0) {
            const railTop = new THREE.Mesh(fenceRailZGeo, fenceWoodMat);
            railTop.position.set(wx, 0.72, wz);
            const railBot = new THREE.Mesh(fenceRailZGeo, fenceWoodMat);
            railBot.position.set(wx, 0.34, wz);
            threeCtx.worldGroup.add(railTop, railBot);
          }
        } else {
          const wMesh = new THREE.Mesh(wallGeo, [extWallMat, extWallMat, roofTrimMat, extWallMat, extWallMat, extWallMat]);
          wMesh.position.set(wx, 1.0, wz);
          wMesh.castShadow = true;
          wMesh.receiveShadow = true;
          threeCtx.worldGroup.add(wMesh);
        }
      } else if (isInteriorWall) {
        const iwMesh = new THREE.Mesh(innerWallGeo, [innerWallMat, innerWallMat, innerTrimMat, innerWallMat, innerWallMat, innerWallMat]);
        iwMesh.position.set(wx, 0.95, wz);
        iwMesh.castShadow = true;
        iwMesh.receiveShadow = true;
        threeCtx.worldGroup.add(iwMesh);
      }
    }
  }

  // Doorway Archway Beams, Wooden Door Jamb Posts & Floating Room Signs (natural 2-tile doorway at rows 4..5)
  const archBeamMat = new THREE.MeshStandardMaterial({ color: dims.level >= 3 ? 0xd97706 : 0x92400e, roughness: 0.55 });
  const jambGeo = new THREE.BoxGeometry(0.75, 1.9, 0.36);
  [
    { col: 7,                 text: isChristmas ? '❄️ Winter Garden' : '🌻 Garden & Market', bg: isChristmas ? '#0369a1' : '#15803d', border: isChristmas ? '#bae6fd' : '#86efac' },
    { col: dims.rightWallCol, text: '🌀 World Portal',    bg: '#4338ca', border: '#fde047' }
  ].forEach(door => {
    const dx = door.col * TILE_3D;
    const dz = 4.5 * TILE_3D;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 2.2 * TILE_3D), archBeamMat);
    beam.position.set(dx, 1.84, dz);
    beam.castShadow = true;

    const postTop = new THREE.Mesh(jambGeo, archBeamMat);
    postTop.position.set(dx, 0.95, 3.62 * TILE_3D);
    postTop.castShadow = true;
    const postBot = new THREE.Mesh(jambGeo, archBeamMat);
    postBot.position.set(dx, 0.95, 5.38 * TILE_3D);
    postBot.castShadow = true;
    threeCtx.worldGroup.add(beam, postTop, postBot);

    const sign = createFloatingLabelSprite(door.text, door.bg, door.border);
    sign.position.set(dx, 2.6, dz);
    threeCtx.worldGroup.add(sign);
  });

  // Sunlit 3D Windows along Living Room North Wall (more windows as your house expands!)
  const winFrameMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const winGlassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x38bdf8, emissiveIntensity: 0.4, roughness: 0.1 });
  const windowColsByLevel = [
    [9.4],
    [9.4, 14.6],
    [9.4, 14.8, 17.4],
    [9.4, 12.6, 16.4, 19.2]
  ];
  const winCols = windowColsByLevel[dims.level] || [9];
  winCols.forEach(wCol => {
    const wg = new THREE.Group();
    wg.position.set(wCol * TILE_3D, 1.15, 0.56 * TILE_3D);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 0.14), winGlassMat);
    const frameH = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.12, 0.18), winFrameMat);
    const frameV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.25, 0.18), winFrameMat);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.32), winFrameMat);
    sill.position.y = -0.62;
    wg.add(pane, frameH, frameV, sill);
    threeCtx.worldGroup.add(wg);
  });

  // Cozy Brick Fireplace on Living Room North Wall
  {
    const fg = new THREE.Group();
    const fpCol = dims.level === 0 ? 12 : dims.livingCenterCol;
    fg.position.set(fpCol * TILE_3D, 0, 0.72 * TILE_3D);
    const brickMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 });
    const mantelMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 });
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.75, 0.85), brickMat);
    hearth.position.y = 0.88; hearth.castShadow = true;
    const mantel = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.18, 1.0), mantelMat);
    mantel.position.y = 1.8;
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 0.45), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 }));
    firebox.position.set(0, 0.48, 0.28);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.55, 6), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf59e0b, emissiveIntensity: 0.9 }));
    flame.position.set(0, 0.38, 0.32);
    fg.add(hearth, mantel, firebox, flame);
    threeCtx.worldGroup.add(fg);
  }

  // Front Door + Welcome Mat on Living Room South Wall
  {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.85, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    door.position.set(dims.livingCenterCol * TILE_3D, 0.92, (dims.rows - 1.48) * TILE_3D);
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.2 })
    );
    knob.position.set(dims.livingCenterCol * TILE_3D + 0.7, 0.9, (dims.rows - 1.56) * TILE_3D);
    const welcomeMat = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.05, 1.1),
      new THREE.MeshStandardMaterial({ color: isChristmas ? 0xb91c1c : 0xd97706, roughness: 0.9 })
    );
    welcomeMat.position.set(dims.livingCenterCol * TILE_3D, 0.03, (dims.rows - 2.05) * TILE_3D);
    threeCtx.worldGroup.add(door, knob, welcomeMat);
  }

  // Large Customizable Living Room Carpet (scales dynamically with Living Room width!)
  {
    const carpetCfg = (typeof getCurrentCarpetColor === 'function') ? getCurrentCarpetColor() : CARPET_COLORS[0];
    const carpetW = Math.max(4.6, dims.livingWidth - 1.6) * TILE_3D;
    const borderMesh = new THREE.Mesh(
      new THREE.BoxGeometry(carpetW + 0.8, 0.04, 6.4 * TILE_3D),
      new THREE.MeshStandardMaterial({ color: carpetCfg.borderHex, roughness: 0.88 })
    );
    borderMesh.position.set(dims.livingCenterCol * TILE_3D, 0.015, 4.5 * TILE_3D);
    borderMesh.receiveShadow = true;

    const carpetMesh = new THREE.Mesh(
      new THREE.BoxGeometry(carpetW, 0.05, 5.8 * TILE_3D),
      new THREE.MeshStandardMaterial({ color: carpetCfg.hex, roughness: 0.92 })
    );
    carpetMesh.position.set(dims.livingCenterCol * TILE_3D, 0.025, 4.5 * TILE_3D);
    carpetMesh.receiveShadow = true;

    threeCtx.worldGroup.add(borderMesh, carpetMesh);
    threeCtx.houseCarpetBorderMesh = borderMesh;
    threeCtx.houseCarpetMesh = carpetMesh;

    // GIA Micro Lab crest woven onto the center of the Living Room carpet (uses data URI so it works on file:// and HTTPS!)
    const logoImg = new Image();
    const logoTex = new THREE.Texture(logoImg);
    logoTex.encoding = THREE.sRGBEncoding;
    logoImg.onload = () => { logoTex.needsUpdate = true; };
    logoImg.src = (window.GIA_LOGO_DATA_URI || './logo.png');
    const logoW = Math.min(5.6, carpetW * 0.62);
    const logoH = logoW * (641 / 1024); // preserve exact 1024x641 aspect ratio
    const logoMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(logoW, logoH),
      new THREE.MeshStandardMaterial({
        map: logoTex,
        transparent: true,
        opacity: 0.92,
        roughness: 0.92,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2
      })
    );
    logoMesh.rotation.x = -Math.PI / 2;
    logoMesh.position.set(dims.livingCenterCol * TILE_3D, 0.068, 4.5 * TILE_3D);
    logoMesh.receiveShadow = true;
    threeCtx.worldGroup.add(logoMesh);
  }

  // RIGHT SIDE ROOM: One Grand Master Portal on a Stone Dais framed by 4 Glowing Crystal Pillars
  {
    const px = (dims.rightWallCol + 3.5) * TILE_3D;
    const pz = 4.5 * TILE_3D;
    const pGroup = new THREE.Group();
    pGroup.position.set(px, 0, pz);

    // Two-tiered stone dais
    const daisBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.35, 0.2, 24),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 })
    );
    daisBase.position.y = 0.1;
    daisBase.receiveShadow = true;

    const daisTop = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.7, 0.22, 24),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45 })
    );
    daisTop.position.y = 0.28;
    daisTop.receiveShadow = true;

    const glowMatRing = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.95, 32),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
    );
    glowMatRing.rotation.x = -Math.PI / 2;
    glowMatRing.position.y = 0.22;

    // Grand Portal Rings
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.14, 12, 32),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.6, roughness: 0.2 })
    );
    outerRing.position.y = 1.75;

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.09, 10, 26),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.55, roughness: 0.2 })
    );
    innerRing.position.y = 1.75;

    const core = new THREE.Mesh(
      new THREE.CircleGeometry(1.02, 28),
      new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
    );
    core.position.y = 1.75;

    const label = createFloatingLabelSprite('🌀 World Portal', '#312e81', '#fde047');
    label.scale.set(2.9, 0.72, 1);
    label.position.set(0, 3.45, 0);

    pGroup.add(daisBase, daisTop, glowMatRing, outerRing, innerRing, core, label);
    threeCtx.worldGroup.add(pGroup);
    threeCtx.housePortals.push({ isMaster: true, missionIndex: -1, group: pGroup, outerRing, innerRing, x: px, z: pz });

    // 4 Corner Crystal Pillars framing the Portal Sanctum
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const crystalMat = new THREE.MeshStandardMaterial({ color: 0x818cf8, emissive: 0x4f46e5, emissiveIntensity: 0.65, roughness: 0.2 });
    const pillarOffsets = [[-2.0, -2.4], [2.0, -2.4], [-2.0, 2.4], [2.0, 2.4]];
    for (const [ox, oz] of pillarOffsets) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.35, 8), pillarMat);
      col.position.set(px + ox * TILE_3D * 0.85, 0.68, pz + oz * TILE_3D * 0.85);
      col.castShadow = true;
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), crystalMat);
      crys.position.set(px + ox * TILE_3D * 0.85, 1.68, pz + oz * TILE_3D * 0.85);
      threeCtx.worldGroup.add(col, crys);
    }

    // 9 World Challenger Trophy Plaques mounted on the Portal Room North (5) & East (4) walls
    const earnedTrophies = (hData && Array.isArray(hData.worldTrophies)) ? hData.worldTrophies : [];
    const plaqueSlots = [
      // 5 along North Wall (facing south)
      { x: (dims.rightWallCol + 1.35) * TILE_3D, z: 0.56 * TILE_3D, rotY: 0 },
      { x: (dims.rightWallCol + 2.42) * TILE_3D, z: 0.56 * TILE_3D, rotY: 0 },
      { x: (dims.rightWallCol + 3.50) * TILE_3D, z: 0.56 * TILE_3D, rotY: 0 },
      { x: (dims.rightWallCol + 4.58) * TILE_3D, z: 0.56 * TILE_3D, rotY: 0 },
      { x: (dims.rightWallCol + 5.65) * TILE_3D, z: 0.56 * TILE_3D, rotY: 0 },
      // 4 along East Wall (facing west)
      { x: (dims.cols - 1.56) * TILE_3D, z: 2.05 * TILE_3D, rotY: -Math.PI / 2 },
      { x: (dims.cols - 1.56) * TILE_3D, z: 3.68 * TILE_3D, rotY: -Math.PI / 2 },
      { x: (dims.cols - 1.56) * TILE_3D, z: 5.32 * TILE_3D, rotY: -Math.PI / 2 },
      { x: (dims.cols - 1.56) * TILE_3D, z: 6.95 * TILE_3D, rotY: -Math.PI / 2 }
    ];

    const lockedFrameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
    const lockedBackMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const goldFrameMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.25, metalness: 0.6, roughness: 0.25 });

    if (typeof WORLD_CHALLENGERS !== 'undefined') {
      WORLD_CHALLENGERS.forEach((ch, idx) => {
        const slot = plaqueSlots[idx];
        if (!slot) return;
        const isEarned = earnedTrophies.includes(ch.missionId);
        const pg = new THREE.Group();
        pg.position.set(slot.x, 1.28, slot.z);
        pg.rotation.y = slot.rotY;

        const frame = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.92, 0.1), isEarned ? goldFrameMat : lockedFrameMat);
        pg.add(frame);

        if (isEarned) {
          const back = new THREE.Mesh(
            new THREE.BoxGeometry(0.86, 0.7, 0.12),
            new THREE.MeshStandardMaterial({ color: ch.trophyColor, emissive: ch.trophyColor, emissiveIntensity: 0.35, roughness: 0.3 })
          );
          pg.add(back);

          // Crisp icon emblem on plaque face
          const pc = document.createElement('canvas');
          pc.width = 64; pc.height = 64;
          const pctx = pc.getContext('2d');
          pctx.fillStyle = '#' + ch.trophyColor.toString(16).padStart(6, '0');
          pctx.fillRect(0, 0, 64, 64);
          pctx.font = '38px sans-serif';
          pctx.textAlign = 'center';
          pctx.textBaseline = 'middle';
          pctx.fillText(ch.trophyIcon, 32, 34);
          const pTex = new THREE.CanvasTexture(pc);
          const face = new THREE.Mesh(
            new THREE.PlaneGeometry(0.76, 0.62),
            new THREE.MeshBasicMaterial({ map: pTex })
          );
          face.position.z = 0.075;
          pg.add(face);
        } else {
          const back = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.7, 0.12), lockedBackMat);
          pg.add(back);
        }

        // Caption label (shown only when player approaches close to inspect the plaque!)
        const captionText = isEarned ? `${ch.trophyIcon} ${ch.trophyName}` : `🔒 World ${ch.missionId + 1} Plaque`;
        const caption = createFloatingLabelSprite(captionText, isEarned ? '#1e293b' : '#334155', isEarned ? '#facc15' : '#94a3b8');
        caption.scale.set(2.2, 0.54, 1);
        caption.position.set(0, 0.92, 0.25);
        caption.visible = false;
        pg.add(caption);

        threeCtx.worldGroup.add(pg);
        threeCtx.houseTrophyPlaques.push({
          group: pg,
          caption,
          x: slot.x,
          z: slot.z,
          baseY: 1.28,
          isEarned,
          scale: 1
        });
      });
    }
  }

  // MAIN HOUSE: Ornate 3D Mirror on the North-West wall inside the Living Room
  {
    const mx = 8.35 * TILE_3D;
    const mz = 0.82 * TILE_3D;
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, 0, mz);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.55, roughness: 0.25 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 2.05, 0.16), frameMat);
    frame.position.y = 1.12; frame.castShadow = true;
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.75, 0.19),
      new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.08 })
    );
    glass.position.y = 1.12;
    const matRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.92, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    matRing.rotation.x = -Math.PI / 2;
    matRing.position.set(0, 0.06, 0.95);

    const label = createFloatingLabelSprite('🪞 Mirror', '#0369a1', '#7dd3fc');
    label.position.set(0, 2.6, 0);

    mGroup.add(frame, glass, matRing, label);
    threeCtx.worldGroup.add(mGroup);
    threeCtx.houseStations.mirror = { x: mx, z: mz + 0.95, matRing };
  }

  // LEFT GARDEN: Peddler's Market Cart (Shop) at col 2.0, row 2.1
  {
    const sx = 2.0 * TILE_3D;
    const sz = 2.1 * TILE_3D;
    const sGroup = new THREE.Group();
    sGroup.position.set(sx, 0, sz);

    const woodDark = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 });
    const woodMed = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.65 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 });

    // Cart bed & wooden handles
    const cartBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.72, 1.25), woodMed);
    cartBody.position.y = 0.72; cartBody.castShadow = true;
    const handleL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.1), woodDark);
    handleL.position.set(1.45, 0.62, -0.45);
    const handleR = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.1), woodDark);
    handleR.position.set(1.45, 0.62, 0.45);

    // Two spoked-style cart wheels
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.16, 14);
    const wL = new THREE.Mesh(wheelGeo, wheelMat);
    wL.rotation.x = Math.PI / 2; wL.position.set(-0.65, 0.42, 0.68); wL.castShadow = true;
    const wR = new THREE.Mesh(wheelGeo, wheelMat);
    wR.rotation.x = Math.PI / 2; wR.position.set(0.65, 0.42, 0.68); wR.castShadow = true;

    // Striped peddler canopy awning
    const poleGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.35, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const pFL = new THREE.Mesh(poleGeo, poleMat); pFL.position.set(-1.0, 1.65, 0.5);
    const pFR = new THREE.Mesh(poleGeo, poleMat); pFR.position.set(1.0, 1.65, 0.5);
    const pBL = new THREE.Mesh(poleGeo, poleMat); pBL.position.set(-1.0, 1.65, -0.5);
    const pBR = new THREE.Mesh(poleGeo, poleMat); pBR.position.set(1.0, 1.65, -0.5);

    const awningRed = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 0.24, 1.55),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.5 })
    );
    awningRed.position.set(0, 2.35, 0); awningRed.rotation.x = 0.12; awningRed.castShadow = true;
    const awningStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.26, 1.57),
      new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.5 })
    );
    awningStripe.position.set(0, 2.36, 0); awningStripe.rotation.x = 0.12;

    // Goods & spinning star gem on the cart
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.5), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 }));
    crate.position.set(-0.65, 1.24, 0);
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.38, 10), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.3 }));
    jar.position.set(0.68, 1.25, 0);
    const starGem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
    );
    starGem.position.set(0, 1.45, 0.1);

    const matRing = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.0, 24),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    matRing.rotation.x = -Math.PI / 2;
    matRing.position.set(0, 0.05, 1.25);

    const label = createFloatingLabelSprite('🛒 Market', '#be123c', '#fde047');
    label.scale.set(2.4, 0.62, 1);
    label.position.set(0, 3.05, 0);

    sGroup.add(cartBody, handleL, handleR, wL, wR, pFL, pFR, pBL, pBR, awningRed, awningStripe, crate, jar, starGem, matRing, label);
    threeCtx.worldGroup.add(sGroup);
    threeCtx.houseStations.shop = { x: sx, z: sz + 1.25, starGem, matRing };
  }

  // LEFT GARDEN: Large Raised 3x3 Farm Plot at col 4.75, row 2.25
  {
    const fx = 4.75 * TILE_3D;
    const fz = 2.25 * TILE_3D;
    const fGroup = new THREE.Group();
    fGroup.position.set(fx, 0, fz);

    const borderMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
    const soilMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95 });
    const ridgeMat = new THREE.MeshStandardMaterial({ color: 0x452814, roughness: 0.95 });

    const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 3.4), borderMat);
    bedFrame.position.y = 0.14; bedFrame.receiveShadow = true;
    const soil = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.3, 3.05), soilMat);
    soil.position.y = 0.15; soil.receiveShadow = true;
    fGroup.add(bedFrame, soil);

    // 3 wide tilled soil rows
    for (let rowIdx = -1; rowIdx <= 1; rowIdx++) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 0.48), ridgeMat);
      ridge.position.set(0, 0.31, rowIdx * 0.95);
      fGroup.add(ridge);
    }

    const cropsGroup = new THREE.Group();
    fGroup.add(cropsGroup);
    threeCtx.houseFarmCropsGroup = cropsGroup;
    threeCtx.houseFarmCenter = { x: fx, z: fz };
    rebuildGardenFarmCrops();

    // Place label behind the north edge of the bed so it never covers the top row of plants
    const label = createFloatingLabelSprite('🌱 Farm Plot', '#166534', '#86efac');
    label.position.set(0, 1.85, -2.15);
    fGroup.add(label);

    threeCtx.worldGroup.add(fGroup);
    threeCtx.houseStations.farm = { x: fx, z: fz + 1.9 };
  }

  // LEFT GARDEN: Animated Fishing Pond + Wooden Dock (for future Fishing minigame) at col 3.1, row 6.9
  {
    const px = 3.1 * TILE_3D;
    const pz = 6.9 * TILE_3D;
    const pondGroup = new THREE.Group();
    pondGroup.position.set(px, 0, pz);

    const pondTex = createLiquidTexture({ water: 0x0ea5e9, propType: 'tree' });
    threeCtx.waterTexture = pondTex;

    const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: pondTex,
      bumpMap: pondTex,
      bumpScale: 0.06,
      roughness: 0.18,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92
    });

    const pondRim = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.14, 24), rimMat);
    pondRim.scale.set(1.25, 1, 0.82);
    pondRim.position.y = 0.05;
    pondRim.receiveShadow = true;

    const pondWater = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.16, 24), waterMat);
    pondWater.scale.set(1.25, 1, 0.82);
    pondWater.position.y = 0.06;
    pondWater.receiveShadow = true;

    // Cute lily pads
    const lilyMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
    const lily1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 12), lilyMat);
    lily1.position.set(-1.1, 0.16, 0.3);
    const lily2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12), lilyMat);
    lily2.position.set(0.95, 0.16, -0.45);
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 0.3 }));
    flower.position.set(-1.1, 0.22, 0.3);

    // Little wooden fishing dock on the north edge of the pond
    const dockMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 });
    const dock = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.25), dockMat);
    dock.position.set(0, 0.18, -1.65);
    dock.castShadow = true;

    const label = createFloatingLabelSprite('🎣 Fishing Pond', '#0369a1', '#7dd3fc');
    label.position.set(0, 1.75, 0);

    pondGroup.add(pondRim, pondWater, lily1, lily2, flower, dock, label);

    // 4 Swimming Fish Shadows (always gently swimming; clickable with pulsing water ripples in Fishing Mode!)
    threeCtx.housePondCenter = { x: px, z: pz };
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x082f49,
      transparent: true,
      opacity: 0.62,
      depthWrite: false
    });
    const shadowConfigs = [
      { rx: 1.45, rz: 0.85, speed: 0.42, phase: 0.2, scale: 0.95, dir: 1 },
      { rx: 1.05, rz: 0.65, speed: 0.55, phase: 2.1, scale: 0.78, dir: -1 },
      { rx: 1.65, rz: 0.95, speed: 0.34, phase: 4.0, scale: 1.12, dir: 1 },
      { rx: 0.85, rz: 0.52, speed: 0.48, phase: 5.3, scale: 0.88, dir: -1 }
    ];
    for (let i = 0; i < shadowConfigs.length; i++) {
      const cfg = shadowConfigs[i];
      const shGroup = new THREE.Group();

      // Sleek fish shadow body
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), shadowMat);
      body.scale.set(0.68, 0.14, 1.55);
      shGroup.add(body);

      // Tail fin that wags as it swims
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -0.24);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 3), shadowMat);
      tail.rotation.x = Math.PI / 2;
      tail.scale.set(1.0, 1.0, 0.16);
      tail.position.z = -0.09;
      tailPivot.add(tail);
      shGroup.add(tailPivot);

      // Subtle side fins
      const finL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 3), shadowMat);
      finL.rotation.z = Math.PI / 2;
      finL.scale.set(0.2, 1.0, 0.8);
      finL.position.set(-0.12, 0, 0.04);
      const finR = finL.clone();
      finR.rotation.z = -Math.PI / 2;
      finR.position.x = 0.12;
      shGroup.add(finL, finR);

      // Pulsing water ripple ring (shown in Live Fishing Mode so shadows are inviting & easy to click!)
      const rippleMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        depthWrite: false
      });
      const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.37, 24), rippleMat);
      rippleRing.rotation.x = -Math.PI / 2;
      rippleRing.position.y = 0.02;
      rippleRing.visible = false;
      shGroup.add(rippleRing);

      shGroup.scale.setScalar(cfg.scale);
      const initX = Math.cos(cfg.phase) * cfg.rx;
      const initZ = Math.sin(cfg.phase) * cfg.rz;
      shGroup.position.set(initX, 0.155, initZ);
      pondGroup.add(shGroup);

      threeCtx.housePondShadows.push({
        idx: i,
        group: shGroup,
        tailPivot,
        rippleRing,
        rx: cfg.rx,
        rz: cfg.rz,
        speed: cfg.speed,
        phase: cfg.phase,
        dir: cfg.dir,
        scale: cfg.scale,
        wx: px + initX,
        wz: pz + initZ,
        hooked: false
      });
    }

    // 3D Fishing Bobber + Expanding Splash Ring + Fishing Line (visible while reeling!)
    const bobberGroup = new THREE.Group();
    const bobRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
    );
    const bobWhite = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    const bobRing = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.25, 22),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    bobRing.rotation.x = -Math.PI / 2;
    bobRing.position.y = -0.02;
    bobberGroup.add(bobRed, bobWhite, bobRing);
    bobberGroup.visible = false;
    threeCtx.worldGroup.add(bobberGroup);

    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(px, 1.2, pz - 1.8),
      new THREE.Vector3(px, 0.2, pz)
    ]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 });
    const lineMesh = new THREE.Line(lineGeo, lineMat);
    lineMesh.visible = false;
    threeCtx.worldGroup.add(lineMesh);

    threeCtx.housePondBobber = {
      group: bobberGroup,
      ring: bobRing,
      line: lineMesh,
      active: false,
      shadowIdx: -1,
      rarity: 'common',
      wx: px,
      wz: pz
    };

    threeCtx.worldGroup.add(pondGroup);
    threeCtx.houseStations.pond = { x: px, z: pz - 1.85 };
  }

  // Furniture Placement Pads in the Main Living Room (scales with House Level!)
  const padGeo = new THREE.RingGeometry(0.65, 0.92, 24);
  for (const slot of activeSlots) {
    const px = slot.col * TILE_3D;
    const pz = slot.row * TILE_3D;
    const padMat = new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(px, 0.088, pz);
    pad.visible = false;
    threeCtx.worldGroup.add(pad);
    threeCtx.houseSlotPads.push({ slotId: slot.id, mesh: pad, x: px, z: pz });
  }

  // Placed Furniture Group
  const furnGroup = new THREE.Group();
  threeCtx.worldGroup.add(furnGroup);
  threeCtx.houseFurnitureGroup = furnGroup;
  rebuildHouseFurniture();

  // Fish & Plant Showcase Display Stands (1 caught fish + 1 harvested plant at a time!)
  const dispGroup = new THREE.Group();
  threeCtx.worldGroup.add(dispGroup);
  threeCtx.houseDisplayGroup = dispGroup;
  rebuildHouseDisplays();

  // Front Door on the Living Room South Wall (walk out to visit classmates' houses, or return home!)
  {
    const doorX = dims.livingCenterCol * TILE_3D;
    const doorWallZ = (dims.rows - 1) * TILE_3D;
    const doorGroup = new THREE.Group();
    doorGroup.position.set(doorX, 0, doorWallZ - 0.96);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 });
    const panelMat = new THREE.MeshStandardMaterial({ color: visiting ? 0x0f766e : 0xb45309, roughness: 0.55 });
    const knobMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.2 });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.95, 0.24), frameMat);
    frame.position.y = 0.98;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.78, 0.28), panelMat);
    panel.position.y = 0.92;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), knobMat);
    knob.position.set(0.48, 0.88, -0.18);

    // Cute welcome mat right inside the Front Door
    const matBase = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.05, 0.95),
      new THREE.MeshStandardMaterial({ color: visiting ? 0x14b8a6 : 0xd97706, roughness: 0.9 })
    );
    matBase.position.set(0, 0.03, -0.78);
    matBase.receiveShadow = true;

    const matInner = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.055, 0.68),
      new THREE.MeshStandardMaterial({ color: visiting ? 0xccfbf1 : 0xfef3c7, roughness: 0.9 })
    );
    matInner.position.set(0, 0.035, -0.78);

    const doorSign = createFloatingLabelSprite(
      visiting ? '🏠 Front Door (Go Home)' : '🚪 Visit Neighbors',
      visiting ? '#0f766e' : '#9a3412',
      visiting ? '#5eead4' : '#fde68a'
    );
    doorSign.position.set(0, 2.55, -0.2);

    doorGroup.add(frame, panel, knob, matBase, matInner, doorSign);
    threeCtx.worldGroup.add(doorGroup);
    threeCtx.houseStations.frontDoor = { x: doorX, z: doorWallZ - 1.7 };
  }

  // Seasonal Event 3D House Decorations
  if (isChristmas) {
    buildChristmasHouseDecor(dims);
  }

  // If visiting a classmate's house, spawn the Host NPC (+ their Pet!) warmly greeting you!
  if (visiting && hData) {
    const hostX = dims.livingCenterCol * TILE_3D + 0.55;
    const hostZ = 4.15 * TILE_3D;
    const hostNpc = buildHostAvatarMesh(hData.equippedHead || 'fox', hData.equippedBodyColor || 'emerald', hData.name || 'Neighbor');
    hostNpc.root.position.set(hostX, 0, hostZ);
    threeCtx.worldGroup.add(hostNpc.root);

    let hostPet = null;
    if (hData.equippedPet && typeof PETS_CATALOG !== 'undefined') {
      const petCfg = PETS_CATALOG.find(pc => pc.id === hData.equippedPet);
      if (petCfg && typeof buildPetMesh3D === 'function') {
        hostPet = buildPetMesh3D(petCfg);
        hostPet.root.position.set(hostX - 1.15, 0, hostZ + 0.35);
        threeCtx.worldGroup.add(hostPet.root);
      }
    }
    threeCtx.houseHostNpc = {
      root: hostNpc.root,
      inner: hostNpc.inner,
      waveArm: hostNpc.waveArm,
      pet: hostPet,
      x: hostX,
      z: hostZ
    };
  }

  // Spawn Hero: right inside the Front Door when visiting a neighbor, or center of Living Room at home!
  if (visiting && threeCtx.houseStations.frontDoor) {
    worldState.player.x = threeCtx.houseStations.frontDoor.x;
    worldState.player.z = threeCtx.houseStations.frontDoor.z - 1.55;
    worldState.player.yaw = Math.PI;
    worldState.player.targetYaw = Math.PI;
  } else {
    worldState.player.x = dims.livingCenterCol * TILE_3D;
    worldState.player.z = 4.5 * TILE_3D;
    worldState.player.yaw = 0;
    worldState.player.targetYaw = 0;
  }
  worldState.player.moving = false;

  if (threeCtx.heroGroup) {
    threeCtx.heroGroup.position.set(worldState.player.x, 0, worldState.player.z);
  }
  if (threeCtx.heroInner) {
    threeCtx.heroInner.rotation.y = worldState.player.yaw;
  }
  rebuildPetMesh();
  if (threeCtx.camera) {
    threeCtx.camera.position.set(worldState.player.x, 10.8, worldState.player.z + 9.6);
    threeCtx.camera.lookAt(worldState.player.x, 0.6, worldState.player.z - 0.2);
  }
}

function buildChristmasHouseDecor(dims) {
  const lightPalette = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8, 0xf472b6];
  const bulbGeo = new THREE.SphereGeometry(0.085, 8, 8);
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 });
  const darkPineMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.35, metalness: 0.55, roughness: 0.25 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });

  function addTwinkleBulb(parent, x, y, z, colorHex, phase) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    const bulb = new THREE.Mesh(bulbGeo, mat);
    bulb.position.set(x, y, z);
    parent.add(bulb);
    threeCtx.houseSeasonalLights.push({
      mesh: bulb,
      mat,
      baseColor: new THREE.Color(colorHex),
      phase
    });
  }

  function buildWreath() {
    const wg = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.11, 8, 18), darkPineMat);
    const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.1), redMat);
    bowL.position.set(-0.12, -0.36, 0.08); bowL.rotation.z = 0.3;
    const bowR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.1), redMat);
    bowR.position.set(0.12, -0.36, 0.08); bowR.rotation.z = -0.3;
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), redMat);
    bowCenter.position.set(0, -0.36, 0.1);
    wg.add(ring, bowL, bowR, bowCenter);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), i % 2 === 0 ? redMat : goldMat);
      berry.position.set(Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.1);
      wg.add(berry);
    }
    return wg;
  }

  function buildCandyCane(x, z, rotY = 0) {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8), i % 2 === 0 ? snowMat : redMat);
      seg.position.y = 0.11 + i * 0.22;
      seg.castShadow = true;
      cg.add(seg);
    }
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 8, 12, Math.PI), redMat);
    hook.position.set(0.22, 1.42, 0);
    cg.add(hook);
    threeCtx.worldGroup.add(cg);
  }

  // 1. INTERACTIVE CHRISTMAS TREE NEXT TO THE FIREPLACE (One-time Giant Santa Boss Event!)
  const hData = getHouseDataRef();
  const visiting = (typeof isVisitingNeighbor === 'function' && isVisitingNeighbor());
  const alreadyBeatSanta = visiting || (hData && Array.isArray(hData.completedEvents) && hData.completedEvents.includes('christmas_santa'));
  if (!alreadyBeatSanta) {
    const fpCol = dims.level === 0 ? 12 : dims.livingCenterCol;
    const tx = (fpCol + 1.55) * TILE_3D;
    const tz = 1.05 * TILE_3D;
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.06, 20), redMat);
    skirt.position.y = 0.03;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.65, 8), woodMat);
    trunk.position.y = 0.32; trunk.castShadow = true;
    tGroup.add(skirt, trunk);

    const tiers = [
      { y: 1.05, r: 1.08, h: 1.15 },
      { y: 1.72, r: 0.86, h: 1.0 },
      { y: 2.32, r: 0.64, h: 0.85 },
      { y: 2.82, r: 0.42, h: 0.65 }
    ];
    tiers.forEach((tier, idx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(tier.r, tier.h, 10), idx % 2 === 0 ? pineMat : darkPineMat);
      cone.position.y = tier.y; cone.castShadow = true;
      tGroup.add(cone);
      const count = 5 - Math.floor(idx / 2);
      for (let o = 0; o < count; o++) {
        const ang = (o / count) * Math.PI * 2 + idx * 0.7;
        const rad = tier.r * 0.82;
        addTwinkleBulb(tGroup, Math.cos(ang) * rad, tier.y - tier.h * 0.28, Math.sin(ang) * rad, lightPalette[(idx * 3 + o) % lightPalette.length], idx * 1.3 + o * 0.9);
      }
    });

    // Spinning glowing Golden Star topper
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
    star.scale.set(1, 1.2, 0.45);
    star.position.y = 3.35;
    tGroup.add(star);
    threeCtx.houseTreeStar = star;

    const treeLight = new THREE.PointLight(0xfde047, 1.6, 8.5);
    treeLight.position.set(0, 2.2, 0.5);
    tGroup.add(treeLight);

    // 3 Wrapped Christmas Presents under the tree
    const gifts = [
      { x: -0.52, z: 0.5,  w: 0.44, h: 0.36, col: 0xef4444, rib: 0xfacc15, rot: 0.25 },
      { x: 0.48,  z: 0.54, w: 0.4,  h: 0.44, col: 0x2563eb, rib: 0xf8fafc, rot: -0.35 },
      { x: -0.04, z: 0.74, w: 0.34, h: 0.3,  col: 0x16a34a, rib: 0xef4444, rot: 0.15 }
    ];
    gifts.forEach(g => {
      const gg = new THREE.Group();
      gg.position.set(g.x, g.h / 2 + 0.04, g.z);
      gg.rotation.y = g.rot;
      const box = new THREE.Mesh(new THREE.BoxGeometry(g.w, g.h, g.w), new THREE.MeshStandardMaterial({ color: g.col, roughness: 0.45 }));
      box.castShadow = true;
      const rMat = new THREE.MeshStandardMaterial({ color: g.rib, roughness: 0.3 });
      const rib1 = new THREE.Mesh(new THREE.BoxGeometry(g.w + 0.03, g.h + 0.03, 0.08), rMat);
      const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, g.h + 0.03, g.w + 0.03), rMat);
      const bow = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), rMat);
      bow.position.y = g.h / 2 + 0.05;
      gg.add(box, rib1, rib2, bow);
      tGroup.add(gg);
    });

    // Inviting golden floor ring + floating prompt
    const matRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.42, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.75, depthWrite: false })
    );
    matRing.rotation.x = -Math.PI / 2;
    matRing.position.set(0, 0.084, 0);
    tGroup.add(matRing);

    const treeSign = createFloatingLabelSprite('🎄 Festive Tree!', '#991b1b', '#fde047');
    treeSign.scale.set(2.3, 0.56, 1);
    treeSign.position.set(0, 3.95, 0);
    tGroup.add(treeSign);

    threeCtx.worldGroup.add(tGroup);
    threeCtx.houseStations.santaTree = {
      x: tx,
      z: tz + 0.85,
      treeX: tx,
      treeZ: tz,
      group: tGroup,
      ring: matRing,
      active: true
    };
  }

  // 2. FIREPLACE CHRISTMAS MAKEOVER (Stockings, Evergreen Garland, Wreath & Warm Glow)
  {
    const fpCol = dims.level === 0 ? 12 : dims.livingCenterCol;
    const fx = fpCol * TILE_3D;
    const fz = 0.72 * TILE_3D;
    const fpDecor = new THREE.Group();
    fpDecor.position.set(fx, 0, fz);

    // Garland across mantel
    const garland = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.55, 8), darkPineMat);
    garland.rotation.z = Math.PI / 2;
    garland.position.set(0, 1.92, 0.42);
    fpDecor.add(garland);

    for (let i = -2; i <= 2; i++) {
      addTwinkleBulb(fpDecor, i * 0.52, 1.96, 0.52, lightPalette[(i + 4) % lightPalette.length], i * 1.1);
    }

    // 3 Red Stockings with fluffy white cuffs hanging along the mantel
    [-0.72, 0, 0.72].forEach((sx, idx) => {
      const st = new THREE.Group();
      st.position.set(sx, 1.48, 0.52);
      st.rotation.z = (idx - 1) * 0.06;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.12), redMat);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.12), redMat);
      foot.position.set(0.08, -0.18, 0);
      const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.14), snowMat);
      cuff.position.y = 0.22;
      st.add(leg, foot, cuff);
      fpDecor.add(st);
    });

    // Wreath above the mantel + cozy firelight
    const fpWreath = buildWreath();
    fpWreath.position.set(0, 2.48, 0.35);
    fpDecor.add(fpWreath);

    const hearthLight = new THREE.PointLight(0xfb923c, 1.4, 7.5);
    hearthLight.position.set(0, 0.85, 0.95);
    fpDecor.add(hearthLight);

    threeCtx.worldGroup.add(fpDecor);
  }

  // 3. FRONT DOOR WREATH
  {
    const doorWreath = buildWreath();
    doorWreath.position.set(dims.livingCenterCol * TILE_3D, 1.25, (dims.rows - 1.62) * TILE_3D);
    doorWreath.rotation.y = Math.PI;
    threeCtx.worldGroup.add(doorWreath);
  }

  // 4. TWINKLING STRING LIGHTS ALONG LIVING ROOM NORTH WALL, DOORWAY ARCHES & GARDEN FENCE
  {
    const lightGroup = new THREE.Group();
    // Living Room North Wall roof line
    for (let c = 7.6; c <= dims.rightWallCol - 0.6; c += 0.95) {
      addTwinkleBulb(lightGroup, c * TILE_3D, 2.08, 0.52 * TILE_3D, lightPalette[Math.floor(c * 2) % lightPalette.length], c * 0.8);
    }
    // Both Doorway Archways (Evergreen Garland + Bulbs)
    [7, dims.rightWallCol].forEach((dCol, dIdx) => {
      const dx = dCol * TILE_3D;
      const gBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.15 * TILE_3D, 8), darkPineMat);
      gBeam.rotation.x = Math.PI / 2;
      gBeam.position.set(dx, 2.02, 4.5 * TILE_3D);
      lightGroup.add(gBeam);
      for (let zOff = -1.6; zOff <= 1.6; zOff += 0.64) {
        addTwinkleBulb(lightGroup, dx + (dIdx === 0 ? 0.36 : -0.36), 1.96, 4.5 * TILE_3D + zOff, lightPalette[Math.abs(Math.round(zOff * 3)) % lightPalette.length], zOff * 1.5 + dIdx);
      }
    });
    // Garden North & West Picket Fence Fairy Lights
    for (let c = 0.5; c <= 6.5; c += 1.0) {
      addTwinkleBulb(lightGroup, c * TILE_3D, 0.98, 0.08 * TILE_3D, lightPalette[Math.floor(c) % lightPalette.length], c * 1.2);
    }
    for (let r = 0.5; r <= dims.rows - 1.5; r += 1.1) {
      addTwinkleBulb(lightGroup, 0.08 * TILE_3D, 0.98, r * TILE_3D, lightPalette[Math.floor(r + 2) % lightPalette.length], r * 1.1);
    }
    threeCtx.worldGroup.add(lightGroup);
  }

  // 5. CUTE 3D SNOWMAN IN THE WINTER GARDEN (SE corner of Garden, completely clear of Pond/Farm/Market)
  {
    const smGroup = new THREE.Group();
    smGroup.position.set(5.9 * TILE_3D, 0, 7.65 * TILE_3D);
    smGroup.rotation.y = -0.55;

    const coalMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });

    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 12), snowMat);
    b1.position.y = 0.52; b1.castShadow = true;
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 12), snowMat);
    b2.position.y = 1.28; b2.castShadow = true;
    const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 12), snowMat);
    b3.position.y = 1.88; b3.castShadow = true;

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 8, 16), redMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.62;
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.06), redMat);
    scarfTail.position.set(0.22, 1.44, 0.2); scarfTail.rotation.z = 0.2;

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 6), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.88, 0.38);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), coalMat);
    eyeL.position.set(-0.11, 1.96, 0.25);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), coalMat);
    eyeR.position.set(0.11, 1.96, 0.25);

    const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), coalMat);
    btn1.position.set(0, 1.38, 0.4);
    const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), coalMat);
    btn2.position.set(0, 1.18, 0.41);

    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.06, 12), coalMat);
    hatBrim.position.y = 2.15;
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 12), redMat);
    hatBand.position.y = 2.22;
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.34, 12), coalMat);
    hatTop.position.y = 2.42;

    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.65, 6), woodMat);
    armL.position.set(-0.56, 1.4, 0); armL.rotation.z = 1.05;
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.65, 6), woodMat);
    armR.position.set(0.56, 1.4, 0); armR.rotation.z = -1.05;

    smGroup.add(b1, b2, b3, scarf, scarfTail, nose, eyeL, eyeR, btn1, btn2, hatBrim, hatBand, hatTop, armL, armR);
    threeCtx.worldGroup.add(smGroup);
  }

  // 6. FESTIVE CANDY CANES FLANKING GARDEN DOORWAY & MARKET
  buildCandyCane(6.45 * TILE_3D, 3.65 * TILE_3D, Math.PI);
  buildCandyCane(6.45 * TILE_3D, 5.35 * TILE_3D, 0);
  buildCandyCane(0.95 * TILE_3D, 2.25 * TILE_3D, 0.3);

  // 7. SNOW-DUSTED PINE TREES OUTSIDE THE COTTAGE ON THE SNOWY LAWN
  const outdoorTrees = [
    [-2.2, 1.5], [-2.5, 5.5], [-2.0, 8.5],
    [2.5, -2.0], [9.5, -2.2], [dims.rightWallCol + 1.5, -2.2],
    [dims.cols + 1.5, 2.0], [dims.cols + 1.8, 7.2]
  ];
  outdoorTrees.forEach(([tc, tr]) => {
    const pg = new THREE.Group();
    pg.position.set(tc * TILE_3D, -0.35, tr * TILE_3D);
    const trk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.9, 6), woodMat);
    trk.position.y = 0.45;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.8, 8), darkPineMat);
    c1.position.y = 1.65;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.98, 1.5, 8), pineMat);
    c2.position.y = 2.55;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.95, 8), snowMat);
    cap.position.y = 3.25;
    pg.add(trk, c1, c2, cap);
    threeCtx.worldGroup.add(pg);
  });

  // 8. GENTLE FALLING 3D SNOWFLAKES ACROSS THE HOUSE & GARDEN
  const snowGeo = new THREE.OctahedronGeometry(0.085, 0);
  const flakeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 });
  const totalW = (dims.cols + 4) * TILE_3D;
  const totalD = (dims.rows + 4) * TILE_3D;
  for (let i = 0; i < 110; i++) {
    const fm = new THREE.Mesh(snowGeo, flakeMat);
    const bx = (Math.random() * totalW) - 2 * TILE_3D;
    const bz = (Math.random() * totalD) - 2 * TILE_3D;
    const sy = 0.5 + Math.random() * 11.5;
    fm.position.set(bx, sy, bz);
    const sc = 0.65 + Math.random() * 0.75;
    fm.scale.setScalar(sc);
    threeCtx.worldGroup.add(fm);
    threeCtx.houseSnowflakes.push({
      mesh: fm,
      baseX: bx,
      baseZ: bz,
      y: sy,
      speed: 1.05 + Math.random() * 1.15,
      swaySpeed: 0.8 + Math.random() * 1.2,
      swayAmp: 0.45 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2
    });
  }
}

function initLevelWorld(resetPlayerToSpawn = true) {
  clearChallengerCutscene();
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
  snapPetToPlayer();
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
  if (typeof currentZone !== 'undefined' && currentZone === 'house') {
    const hData = getHouseDataRef();
    const dims = getHouseDims(hData ? hData.houseLevel : 0);
    if (r <= 0 || r >= dims.rows - 1 || c <= 0 || c >= dims.cols - 1) return true;
    if ((c === 7 || c === dims.rightWallCol) && (r < 4 || r > 5)) return true;
    return false;
  }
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
  const obj = (threeCtx.challengerMesh && typeof activeMode !== 'undefined' && activeMode === 'challenger')
    ? { x: threeCtx.challengerMesh.position.x, z: threeCtx.challengerMesh.position.z }
    : getActiveObjectiveCenter();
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

    if (typeof currentZone !== 'undefined' && currentZone === 'house') {
      // House proximity triggers (Mirror, Peddler's Cart, Farm Plot, Fishing Pond, World Portal)
      // Step player well outside trigger radius (+2.2 units) on visit so exiting never re-triggers!
      if (Date.now() > exploreCooldownUntil && (typeof decorateMode === 'undefined' || !decorateMode)) {
        const mir = threeCtx.houseStations.mirror;
        const shp = threeCtx.houseStations.shop;
        const frm = threeCtx.houseStations.farm;
        const pnd = threeCtx.houseStations.pond;
        const st  = threeCtx.houseStations.santaTree;
        const fdr = threeCtx.houseStations.frontDoor;
        const visiting = (typeof isVisitingNeighbor === 'function' && isVisitingNeighbor());

        if (fdr && Math.hypot(p.x - fdr.x, p.z - fdr.z) < 1.25) {
          clearMovementKeys();
          p.x = fdr.x;
          p.z = fdr.z - 1.65;
          if (threeCtx.heroGroup) threeCtx.heroGroup.position.set(p.x, 0, p.z);
          if (typeof openNeighborsModal === 'function') openNeighborsModal();
        } else if (!visiting && st && st.active && Math.hypot(p.x - st.x, p.z - st.z) < 1.45) {
          clearMovementKeys();
          st.active = false;
          if (st.group) st.group.visible = false;
          spawnParticles3D(st.treeX, 1.4, st.treeZ, 0xffffff, 26, 6.5);
          spawnParticles3D(st.treeX, 1.6, st.treeZ, 0xdc2626, 18, 6.0);
          spawnParticles3D(st.treeX, 1.8, st.treeZ, 0xfacc15, 18, 6.0);
          p.x = st.treeX;
          p.z = st.treeZ + 3.45;
          p.moving = false;
          p.yaw = Math.PI;
          p.targetYaw = Math.PI;
          worldState.moveTarget = null;
          if (threeCtx.heroGroup) threeCtx.heroGroup.position.set(p.x, 0, p.z);
          if (threeCtx.heroInner) threeCtx.heroInner.rotation.y = Math.PI;
          if (typeof triggerSantaBossEncounter === 'function') triggerSantaBossEncounter(st.treeX, st.treeZ);
        } else if (mir && Math.hypot(p.x - mir.x, p.z - mir.z) < 1.25) {
          clearMovementKeys();
          p.x = mir.x;
          p.z = mir.z + 2.25;
          if (threeCtx.heroGroup) threeCtx.heroGroup.position.set(p.x, 0, p.z);
          if (visiting) {
            exploreCooldownUntil = Date.now() + 900;
            if (typeof showVisitorReadOnlyNotice === 'function') showVisitorReadOnlyNotice('mirror');
          } else if (typeof openMirrorModal === 'function') openMirrorModal();
        } else if (shp && Math.hypot(p.x - shp.x, p.z - shp.z) < 1.3) {
          clearMovementKeys();
          p.x = shp.x;
          p.z = shp.z + 2.25;
          if (threeCtx.heroGroup) threeCtx.heroGroup.position.set(p.x, 0, p.z);
          if (visiting) {
            exploreCooldownUntil = Date.now() + 900;
            if (typeof showVisitorReadOnlyNotice === 'function') showVisitorReadOnlyNotice('market');
          } else if (typeof openShopModal === 'function') openShopModal();
        } else if (frm && Math.hypot(p.x - frm.x, p.z - frm.z) < 1.3) {
          clearMovementKeys();
          p.x = frm.x;
          p.z = frm.z + 2.25;
          if (threeCtx.heroGroup) threeCtx.heroGroup.position.set(p.x, 0, p.z);
          if (visiting) {
            exploreCooldownUntil = Date.now() + 900;
            if (typeof showVisitorReadOnlyNotice === 'function') showVisitorReadOnlyNotice('farm');
          } else if (typeof openFarmingModal === 'function') openFarmingModal();
        } else if (pnd && Math.hypot(p.x - pnd.x, p.z - pnd.z) < 1.3) {
          clearMovementKeys();
          p.x = pnd.x;
          p.z = pnd.z - 2.25;
          if (threeCtx.heroGroup) threeCtx.heroGroup.position.set(p.x, 0, p.z);
          if (visiting) {
            exploreCooldownUntil = Date.now() + 900;
            if (typeof showVisitorReadOnlyNotice === 'function') showVisitorReadOnlyNotice('pond');
          } else if (typeof openFishingModal === 'function') openFishingModal();
        } else {
          let triggeredDisplay = false;
          for (const dp of (threeCtx.houseDisplays || [])) {
            if (Math.hypot(p.x - dp.x, p.z - dp.z) < 1.35) {
              clearMovementKeys();
              p.x = dp.x + dp.stepDx;
              p.z = dp.z + dp.stepDz;
              if (threeCtx.heroGroup) threeCtx.heroGroup.position.set(p.x, 0, p.z);
              if (visiting) {
                exploreCooldownUntil = Date.now() + 800;
                if (typeof inspectNeighborDisplay === 'function') inspectNeighborDisplay(dp.kind);
              } else if (dp.kind === 'fish' && typeof openFishingModal === 'function') {
                openFishingModal(true);
              } else if (dp.kind === 'plant' && typeof openFarmingModal === 'function') {
                openFarmingModal(true);
              }
              triggeredDisplay = true;
              break;
            }
          }
          if (!triggeredDisplay && !visiting) {
            for (const hp of threeCtx.housePortals) {
              const triggerDist = hp.isMaster ? 1.85 : 1.15;
              if (Math.hypot(p.x - hp.x, p.z - hp.z) < triggerDist) {
                clearMovementKeys();
                if (hp.isMaster) {
                  p.x = hp.x - 2.9;
                  p.z = hp.z;
                  if (threeCtx.heroGroup) threeCtx.heroGroup.position.set(p.x, 0, p.z);
                  playSound('encounter');
                  if (typeof openMissionSelect === 'function') openMissionSelect();
                } else if (typeof enterWorldFromHouse === 'function') {
                  enterWorldFromHouse(hp.missionIndex);
                }
                break;
              }
            }
          }
        }
      }
    } else {
      // Check collectible gems
      const mission = getCurrentMission();
      const mKey = String(mission.id);
      const collected = gameState.collectedGems[mKey] || [];
      for (const g of worldState.gems) {
        if (!collected.includes(g.id)) {
          if (Math.hypot(p.x - g.x, p.z - g.z) < 1.25) {
            collected.push(g.id);
            gameState.collectedGems[mKey] = collected;
            gameState.stars += 2;
            playSound('gem');
            spawnParticles3D(g.x, 0.9, g.z, 0x22d3ee, 16, 6.0);
            syncWorldVisualStates();
            saveProgress();
            updateStatsDisplay();
            updateGemCounter();
            syncScoreToTeacher();
            showToastBanner('💎', '+2 ⭐ Secret Gem Found!', 'bg-cyan-600');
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

    // Passive Companion Pet Follow & Cute Idle/Move Animation
    if (threeCtx.petGroup && threeCtx.petInner) {
      const pet = worldState.pet;
      const dxP = p.x - pet.x;
      const dzP = p.z - pet.z;
      const distP = Math.hypot(dxP, dzP);
      let petMoving = false;

      if (distP > 9.5) {
        snapPetToPlayer();
      } else if (distP > 1.35) {
        petMoving = true;
        const speed = Math.min(PLAYER_SPEED_3D * 0.96, Math.max(3.6, (distP - 1.1) * 4.4));
        const step = Math.min(distP - 1.15, speed * dt);
        pet.x += (dxP / distP) * step;
        pet.z += (dzP / distP) * step;
        const desiredYaw = Math.atan2(dxP, dzP);
        let yDiff = desiredYaw - pet.yaw;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        pet.yaw += yDiff * Math.min(1, dt * 11);
        pet.hopPhase += dt * (pet.style === 'bunny' ? 14 : 11);
      }

      const isHover = pet.style === 'dragon';
      const isSlime = pet.style === 'slime';
      let petY = 0.06;
      if (isHover) {
        petY = 0.14 + Math.sin(tSec * 4.2) * 0.12;
      } else if (petMoving) {
        petY = 0.06 + Math.abs(Math.sin(pet.hopPhase)) * (pet.style === 'bunny' || isSlime ? 0.28 : 0.14);
      } else if (isSlime) {
        petY = 0.06 + Math.abs(Math.sin(tSec * 3.5)) * 0.08;
      }

      threeCtx.petGroup.position.set(pet.x, 0, pet.z);
      threeCtx.petInner.position.y = petY;
      threeCtx.petInner.rotation.y = pet.yaw;

      if (threeCtx.petParts) {
        if (threeCtx.petParts.tail) {
          threeCtx.petParts.tail.rotation.z = Math.sin(tSec * (petMoving ? 14 : 6)) * 0.35;
        }
        if (threeCtx.petParts.leftWing && threeCtx.petParts.rightWing) {
          const flap = Math.sin(tSec * (isHover ? 14 : (petMoving ? 15 : 4))) * (isHover ? 0.55 : 0.35);
          threeCtx.petParts.leftWing.rotation.z = flap;
          threeCtx.petParts.rightWing.rotation.z = -flap;
        }
        if (threeCtx.petParts.body && isSlime) {
          const sq = Math.sin(petMoving ? pet.hopPhase : tSec * 3.5) * 0.1;
          threeCtx.petParts.body.scale.set(1.12 - sq, 0.84 + sq * 1.4, 1.08 - sq);
        }
      }
    }

    // Update 3D Quest Compass Arrow (world mode only)
    if (threeCtx.compassGroup) {
      if (typeof currentZone !== 'undefined' && currentZone === 'house') {
        threeCtx.compassGroup.visible = false;
      } else {
        const obj = getActiveObjectiveCenter();
        const dx = obj.x - p.x;
        const dz = obj.z - p.z;
        const dist = Math.hypot(dx, dz);
        threeCtx.compassGroup.visible = dist > 2.1;
        threeCtx.compassGroup.rotation.y = Math.atan2(dx, dz);
      }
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

  // Animate House Portals, Shop Gem & Decorate Pads
  if (typeof currentZone !== 'undefined' && currentZone === 'house') {
    for (const hp of threeCtx.housePortals) {
      hp.outerRing.rotation.z = tSec * 1.6;
      hp.outerRing.rotation.y = Math.sin(tSec * 0.9) * 0.25;
      hp.innerRing.rotation.z = -tSec * 2.4;
      hp.innerRing.rotation.x = tSec * 1.1;
    }
    if (threeCtx.houseStations.shop && threeCtx.houseStations.shop.starGem) {
      threeCtx.houseStations.shop.starGem.rotation.y = tSec * 2.2;
      threeCtx.houseStations.shop.starGem.position.y = 1.28 + Math.sin(tSec * 3.5) * 0.1;
    }
    const isDeco = (typeof decorateMode !== 'undefined' && decorateMode);
    const isRotateTool = isDeco && typeof selectedDecorItem !== 'undefined' && selectedDecorItem === '__rotate__';
    const isClearTool = isDeco && typeof selectedDecorItem !== 'undefined' && selectedDecorItem === '';
    const layoutObj = (typeof gameState !== 'undefined' && gameState && gameState.houseLayout) ? gameState.houseLayout : {};
    for (const pad of threeCtx.houseSlotPads) {
      const hasItem = !!layoutObj[pad.id];
      const showPad = isDeco && ((isRotateTool || isClearTool) ? hasItem : true);
      pad.mesh.visible = showPad;
      if (showPad) {
        pad.mesh.material.color.setHex(isRotateTool ? 0x38bdf8 : (isClearTool ? 0xfb7185 : 0x10b981));
        const pulse = 1 + Math.sin(tSec * 5) * 0.1;
        pad.mesh.scale.set(pulse, pulse, 1);
      }
    }
    const isLiveFarm = (typeof activeMode !== 'undefined' && activeMode === 'farming' && typeof farmingState !== 'undefined' && farmingState.phase === 'idle');
    for (const fPad of (threeCtx.houseFarmSlotPads || [])) {
      fPad.mesh.visible = isLiveFarm;
      if (isLiveFarm) {
        const pulse = 1 + Math.sin(tSec * 4.5 + fPad.plotIdx * 0.6) * 0.12;
        fPad.mesh.scale.set(pulse, pulse, 1);
      }
    }

    // Animate Swimming Pond Fish Shadows & Live Fishing Bobber
    const isLiveFish = (typeof activeMode !== 'undefined' && activeMode === 'fishing' && typeof fishingState !== 'undefined' && fishingState.phase === 'idle');
    const pc = threeCtx.housePondCenter;
    for (const sh of (threeCtx.housePondShadows || [])) {
      if (sh.hooked && threeCtx.housePondBobber && threeCtx.housePondBobber.active) {
        // Hooked fish darts/tugs excitedly right under the bobber!
        const tugAng = tSec * 7.5 + sh.idx;
        const lx = (threeCtx.housePondBobber.wx - pc.x) + Math.cos(tugAng) * 0.22;
        const lz = (threeCtx.housePondBobber.wz - pc.z) + Math.sin(tugAng) * 0.18;
        sh.group.position.set(lx, 0.155, lz);
        sh.group.rotation.y = Math.atan2(-Math.sin(tugAng), Math.cos(tugAng));
        sh.tailPivot.rotation.y = Math.sin(tSec * 22) * 0.55;
        sh.rippleRing.visible = false;
      } else {
        // Calm figure-8 / elliptical swim around the pond
        sh.phase += dt * sh.speed * sh.dir;
        const lx = Math.cos(sh.phase) * sh.rx;
        const lz = Math.sin(sh.phase) * sh.rz;
        const vx = -Math.sin(sh.phase) * sh.rx * sh.dir;
        const vz = Math.cos(sh.phase) * sh.rz * sh.dir;
        sh.group.position.set(lx, 0.155, lz);
        sh.group.rotation.y = Math.atan2(vx, vz);
        sh.tailPivot.rotation.y = Math.sin(tSec * 7.5 + sh.idx * 1.7) * 0.35;
        if (pc) {
          sh.wx = pc.x + lx;
          sh.wz = pc.z + lz;
        }
        sh.rippleRing.visible = isLiveFish;
        if (isLiveFish) {
          const rPulse = 0.9 + ((tSec * 1.1 + sh.idx * 0.35) % 1) * 0.65;
          sh.rippleRing.scale.set(rPulse, rPulse, 1);
          sh.rippleRing.material.opacity = 0.85 * (1 - ((tSec * 1.1 + sh.idx * 0.35) % 1) * 0.75);
        }
      }
    }
    if (threeCtx.housePondBobber && threeCtx.housePondBobber.active) {
      const bob = threeCtx.housePondBobber;
      const dip = Math.sin(tSec * 9.5) * 0.045;
      bob.group.position.set(bob.wx, 0.18 + dip, bob.wz);
      const bPulse = 0.85 + ((tSec * 1.8) % 1) * 1.1;
      bob.ring.scale.set(bPulse, bPulse, 1);
      bob.ring.material.opacity = 0.85 * (1 - ((tSec * 1.8) % 1));
      const posAttr = bob.line.geometry.attributes.position;
      if (posAttr) {
        posAttr.setXYZ(0, p.x, 1.15, p.z + 0.25);
        posAttr.setXYZ(1, bob.wx, 0.22 + dip, bob.wz);
        posAttr.needsUpdate = true;
      }
    }

    // Animate Host NPC (gently bobbing, waving, and turning toward the visitor!)
    if (threeCtx.houseHostNpc) {
      const npc = threeCtx.houseHostNpc;
      npc.inner.position.y = Math.abs(Math.sin(tSec * 2.6)) * 0.09;
      if (npc.waveArm) {
        npc.waveArm.rotation.z = -0.65 + Math.sin(tSec * 5.2) * 0.35;
      }
      const targetYaw = Math.atan2(p.x - npc.x, p.z - npc.z);
      let dYaw = targetYaw - npc.inner.rotation.y;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      npc.inner.rotation.y += dYaw * Math.min(1, dt * 6);
      if (npc.pet && npc.pet.inner) {
        npc.pet.inner.position.y = Math.abs(Math.sin(tSec * 4.2 + 0.8)) * 0.14;
        npc.pet.inner.rotation.y = npc.inner.rotation.y;
      }
    }

    // Smoothly enlarge Portal Room Trophy Plaques when approached!
    for (const tp of threeCtx.houseTrophyPlaques) {
      const dist = Math.hypot(p.x - tp.x, p.z - tp.z);
      const isNear = dist < 2.8;
      const targetScale = isNear ? (tp.isEarned ? 1.65 : 1.35) : 1.0;
      tp.scale += (targetScale - tp.scale) * Math.min(1, dt * 10);
      tp.group.scale.setScalar(tp.scale);
      tp.group.position.y = tp.baseY + (tp.scale - 1) * 0.35;
      if (tp.caption) tp.caption.visible = isNear;
    }

    // Animate 3D Fish & Plant Display Showcases (gentle swim/spin, enlarge on approach & Rare/Legendary sparkles!)
    for (const dp of (threeCtx.houseDisplays || [])) {
      const dist = Math.hypot(p.x - dp.x, p.z - dp.z);
      const targetScale = dist < 2.9 ? 1.24 : 1.0;
      dp.scale += (targetScale - dp.scale) * Math.min(1, dt * 10);
      dp.artGroup.scale.setScalar(dp.scale);
      if (dp.modelHolder) {
        if (dp.kind === 'fish') {
          dp.modelHolder.position.x = Math.sin(tSec * 1.4) * 0.11;
          dp.modelHolder.position.y = dp.modelBaseY + Math.sin(tSec * 2.6) * 0.055;
          if (dp.modelHolder.material) dp.modelHolder.material.rotation = Math.sin(tSec * 1.7) * 0.06;
        } else {
          dp.modelHolder.position.y = dp.modelBaseY + Math.sin(tSec * 1.9) * 0.025;
          if (dp.modelHolder.material) dp.modelHolder.material.rotation = Math.sin(tSec * 1.5) * 0.04;
        }
      }
      if (dp.rainbowLight || dp.pedTopMat) {
        const h = (tSec * 0.35 + dp.offset) % 1;
        if (dp.rainbowLight) dp.rainbowLight.color.setHSL(h, 0.95, 0.65);
        if (dp.pedTopMat) {
          dp.pedTopMat.color.setHSL(h, 0.9, 0.6);
          dp.pedTopMat.emissive.setHSL(h, 0.95, 0.55);
        }
      }
    }
    for (const sp of (threeCtx.houseDisplaySparkles || [])) {
      const u = (sp.phase + tSec * sp.speed) % 1;
      const r = 0.25 + u * sp.maxRadius;
      const ang = sp.angle + u * sp.swirl;
      sp.mesh.position.set(
        Math.cos(ang) * r,
        0.95 + u * sp.maxHeight,
        Math.sin(ang) * r
      );
      const env = Math.sin(u * Math.PI);
      const twinkle = 0.72 + 0.28 * Math.sin(tSec * 10 + sp.phase * 25);
      const s = Math.max(0.001, env * twinkle * sp.baseScale);
      sp.mesh.scale.set(s * 0.75, s * 1.45, s * 0.75);
      sp.mesh.rotation.y = tSec * 3.2 + sp.phase * 10;
      sp.mesh.material.opacity = env * 0.95;
      if (sp.isRainbow) {
        sp.mesh.material.color.setHSL((sp.hueOffset + tSec * 0.55 + u * 0.45) % 1, 0.95, 0.68);
      }
    }

    // Continually radiating Farm Plot rarity sparkles (Silver / Gold / Hologram Rainbow)
    for (const sp of threeCtx.houseFarmSparkles) {
      const u = (sp.phase + tSec * sp.speed) % 1;
      const r = 0.08 + u * sp.maxRadius;
      const ang = sp.angle + u * sp.swirl;
      sp.mesh.position.set(
        sp.cx + Math.cos(ang) * r,
        0.52 + u * sp.maxHeight,
        sp.cz + Math.sin(ang) * r
      );
      const env = Math.sin(u * Math.PI);
      const twinkle = 0.72 + 0.28 * Math.sin(tSec * 10 + sp.phase * 25);
      const s = Math.max(0.001, env * twinkle * sp.baseScale);
      sp.mesh.scale.set(s * 0.75, s * 1.45, s * 0.75);
      sp.mesh.rotation.y = tSec * 3.2 + sp.phase * 10;
      sp.mesh.rotation.z = tSec * 2.1 + sp.phase * 6;
      sp.mesh.material.opacity = env * 0.95;
      if (sp.isRainbow) {
        sp.mesh.material.color.setHSL((sp.hueOffset + tSec * 0.55 + u * 0.45) % 1, 0.95, 0.68);
      }
    }
    for (const rh of threeCtx.houseFarmRainbowHalos) {
      const h = (tSec * 0.35 + rh.offset) % 1;
      rh.haloMat.color.setHSL(h, 0.95, 0.65);
      rh.budMat.color.setHSL((h + 0.15) % 1, 0.95, 0.7);
      rh.budMat.emissive.setHSL((h + 0.15) % 1, 0.95, 0.6);
      if (rh.light) rh.light.color.setHSL(h, 0.95, 0.65);
    }

    // Seasonal Event Animations (Christmas twinkling lights, spinning tree star & falling snow)
    if (threeCtx.houseTreeStar) {
      threeCtx.houseTreeStar.rotation.y = tSec * 1.8;
      const starPulse = 1 + Math.sin(tSec * 4) * 0.1;
      threeCtx.houseTreeStar.scale.set(starPulse, starPulse * 1.2, starPulse * 0.45);
    }
    for (const sl of threeCtx.houseSeasonalLights) {
      const pulse = 0.55 + 0.45 * Math.sin(tSec * 3.8 + sl.phase);
      sl.mat.color.copy(sl.baseColor).multiplyScalar(0.55 + pulse * 0.65);
      const s = 0.85 + pulse * 0.35;
      sl.mesh.scale.setScalar(s);
    }
    for (const sf of threeCtx.houseSnowflakes) {
      sf.y -= sf.speed * dt;
      if (sf.y < 0.08) sf.y = 11.8;
      sf.mesh.position.set(
        sf.baseX + Math.sin(tSec * sf.swaySpeed + sf.phase) * sf.swayAmp,
        sf.y,
        sf.baseZ + Math.cos(tSec * sf.swaySpeed * 0.8 + sf.phase) * sf.swayAmp * 0.6
      );
      sf.mesh.rotation.y = tSec * 1.4 + sf.phase;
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

  // Animate 3D Friendly Challenger Drop-In Cutscene
  if (threeCtx.cutscene && threeCtx.cutscene.active && threeCtx.challengerMesh) {
    const cs = threeCtx.cutscene;
    cs.elapsed += dt;
    const dropDur = 0.52;

    if (cs.elapsed < dropDur) {
      // Dramatic accelerating plummet from the sky with spin
      const t = cs.elapsed / dropDur;
      threeCtx.challengerMesh.position.y = 15 * (1 - t * t);
      threeCtx.challengerMesh.rotation.y = cs.faceYaw + (1 - t) * Math.PI * 3;
      threeCtx.challengerMesh.scale.set(0.88, 1.22, 0.88);
    } else {
      if (!cs.landed) {
        cs.landed = true;
        threeCtx.challengerMesh.position.y = 0;
        threeCtx.challengerMesh.rotation.y = cs.faceYaw;
        threeCtx.cameraShake = 0.42;
        if (typeof playSound === 'function') {
          playSound('rumble');
          playSound('fanfare');
        }
        // Massive 3-wave 3D landing particle explosion!
        spawnParticles3D(cs.x, 0.6, cs.z, cs.color, 26, 8.5);
        spawnParticles3D(cs.x, 1.0, cs.z, 0xfde047, 20, 7.0);
        spawnParticles3D(cs.x, 0.4, cs.z, 0xffffff, 14, 6.0);
        if (threeCtx.challengerShockwave) {
          threeCtx.challengerShockwave.visible = true;
          threeCtx.challengerShockwave.scale.set(0.6, 0.6, 1);
          threeCtx.challengerShockwave.material.opacity = 0.95;
        }
      }

      const after = cs.elapsed - dropDur;
      // Squash-and-stretch impact spring, then lively victory bounce!
      if (after < 0.35) {
        const st = after / 0.35;
        const squash = Math.sin(st * Math.PI);
        threeCtx.challengerMesh.scale.set(1 + squash * 0.32, 1 - squash * 0.3, 1 + squash * 0.32);
        threeCtx.challengerMesh.position.y = 0;
      } else {
        threeCtx.challengerMesh.scale.set(1, 1, 1);
        threeCtx.challengerMesh.position.y = Math.abs(Math.sin((after - 0.35) * 6.5)) * 0.32;
      }

      // Expand & fade ground shockwave ring
      if (threeCtx.challengerShockwave && threeCtx.challengerShockwave.visible) {
        const swT = Math.min(1, after / 0.75);
        const s = 0.6 + swT * 4.4;
        threeCtx.challengerShockwave.scale.set(s, s, 1);
        threeCtx.challengerShockwave.material.opacity = Math.max(0, 0.95 * (1 - swT));
        if (swT >= 1) threeCtx.challengerShockwave.visible = false;
      }
    }

    if (cs.elapsed >= cs.duration) {
      cs.active = false;
      const banner = document.getElementById('cutscene-banner');
      if (banner) banner.classList.add('hidden');
      const cb = cs.onDone;
      cs.onDone = null;
      if (typeof cb === 'function') cb();
    }
  } else if (threeCtx.challengerMesh) {
    if (threeCtx.challengerJump > 0) {
      threeCtx.challengerJump = Math.max(0, threeCtx.challengerJump - dt * 2.4);
      const jt = 1 - threeCtx.challengerJump; // 0 -> 1
      const arc = Math.sin(jt * Math.PI);
      threeCtx.challengerMesh.position.y = arc * 1.75;
      threeCtx.challengerMesh.scale.set(1 - arc * 0.14, 1 + arc * 0.22, 1 - arc * 0.14);
    } else {
      // Gentle idle bounce while standing on the portal during the challenge
      threeCtx.challengerMesh.scale.set(1, 1, 1);
      threeCtx.challengerMesh.position.y = Math.abs(Math.sin(tSec * 3.5)) * 0.16;
    }
  }

  // Smooth Camera Follow (with cutscene framing, pond focus in fishing mode, cozy house framing & subtle gate-rumble shake)
  if (threeCtx.camera) {
    const isHouse = (typeof currentZone !== 'undefined' && currentZone === 'house');
    const isCutscene = !!(threeCtx.cutscene && threeCtx.cutscene.active);
    const isFishingFocus = isHouse && typeof activeMode !== 'undefined' && activeMode === 'fishing' && !!threeCtx.housePondCenter;
    const isFarmingFocus = isHouse && typeof activeMode !== 'undefined' && activeMode === 'farming' && !!threeCtx.houseFarmCenter;
    const focusX = isFishingFocus
      ? threeCtx.housePondCenter.x
      : (isFarmingFocus ? threeCtx.houseFarmCenter.x : p.x);
    const focusZ = isFishingFocus
      ? (threeCtx.housePondCenter.z + 0.6)
      : (isFarmingFocus ? (threeCtx.houseFarmCenter.z + 0.6) : p.z);
    const targetCamX = isCutscene ? (p.x * 0.35 + threeCtx.cutscene.x * 0.65) : focusX;
    const targetCamY = isCutscene ? 8.2 : (isHouse ? 10.8 : (activeMode === 'typing' ? 10.5 : 12.5));
    const targetCamZ = isCutscene
      ? (p.z * 0.35 + threeCtx.cutscene.z * 0.65) + 8.6
      : focusZ + (isHouse ? 9.6 : (activeMode === 'typing' ? 9.5 : 11.5));
    threeCtx.camera.position.x += (targetCamX - threeCtx.camera.position.x) * Math.min(1, dt * 6);
    threeCtx.camera.position.y += (targetCamY - threeCtx.camera.position.y) * Math.min(1, dt * 5);
    threeCtx.camera.position.z += (targetCamZ - threeCtx.camera.position.z) * Math.min(1, dt * 6);

    let shakeX = 0, shakeY = 0;
    if (threeCtx.cameraShake > 0.005) {
      shakeX = (Math.random() - 0.5) * 2 * threeCtx.cameraShake;
      shakeY = (Math.random() - 0.5) * 2 * threeCtx.cameraShake * 0.6;
      threeCtx.cameraShake = Math.max(0, threeCtx.cameraShake - dt * 0.34);
    } else {
      threeCtx.cameraShake = 0;
    }

    const lookOffsetZ = isCutscene ? 8.2 : (isHouse ? 9.2 : (activeMode === 'typing' ? 9.0 : 10.8));
    threeCtx.camera.lookAt(
      threeCtx.camera.position.x + shakeX,
      (isCutscene ? 1.1 : (isHouse ? 0.6 : 0.4)) + shakeY,
      threeCtx.camera.position.z - lookOffsetZ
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
