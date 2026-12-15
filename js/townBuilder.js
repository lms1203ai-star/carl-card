// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
// 擬真紙黏土 3D 微縮聖誕小鎮建構模組（多節可調向高鐵、8 種拆箱玩具、獨立開關房屋與路燈、頂星雙擊後台入口）
import * as THREE from 'three';
import {
  createClayPalette,
  createPlumpStarGeometry,
  createRoundedBoxGeometry,
  createSoftCircleTexture,
  createStationSignTexture
} from './clayMaterials.js';

function tagObject(object, key, extra = {}) {
  const apply = (node) => {
    node.userData.hotspotKey = key;
    Object.assign(node.userData, extra);
  };
  apply(object);
  object.traverse(apply);
}

export function buildTown(scene, options = {}) {
  const root = new THREE.Group();
  root.name = 'BanqiaoWinterTown';
  scene.add(root);

  const pickables = [];
  const disposableGeometries = [];
  const disposableMaterials = [];
  const disposableTextures = [];

  const trackGeo = (g) => (disposableGeometries.push(g), g);
  const trackMat = (m) => (disposableMaterials.push(m), m);
  const trackTex = (t) => (disposableTextures.push(t), t);

  const { clay } = createClayPalette(trackMat, trackTex);

  const initialTrain = {
    carCount: Math.min(Math.max(Math.round(Number(options.train?.carCount ?? 4)), 2), 6),
    direction: options.train?.direction === 'ccw' ? 'ccw' : 'cw',
    speed: Math.min(Math.max(Number(options.train?.speed ?? 0.34), 0.08), 0.95)
  };
  const initialLightsOn = options.defaultLightsOn !== false;
  let treeBlinkMode = ['twinkle', 'chase', 'pulse', 'party'].includes(options.treeBlinkMode)
    ? options.treeBlinkMode
    : 'twinkle';
  let taipei101BlinkMode = ['twinkle', 'chase', 'pulse', 'party'].includes(options.taipei101BlinkMode)
    ? options.taipei101BlinkMode
    : 'chase';
  let treeBlinkTimer = 0;
  let taipei101BlinkTimer = 0;

  // 共用紙黏土基礎材質
  const snowMat = clay('#f2f6fc', { roughness: 0.93, bumpScale: 0.018 });
  const snowShadowMat = clay('#dce6f5', { roughness: 0.92, bumpScale: 0.016 });
  const rimDarkMat = clay('#2d3756', { roughness: 0.82 });
  const rimMidMat = clay('#4a5882', { roughness: 0.8 });
  const woodMat = clay('#6e4b3c', { roughness: 0.88, bumpScale: 0.028 });
  const darkIronMat = clay('#2f394c', { roughness: 0.62, metalness: 0.18 });
  const frameCreamMat = clay('#f6f1e8', { roughness: 0.86 });
  const goldClayMat = clay('#e8c674', { roughness: 0.52, metalness: 0.18 });
  const lampBulbSharedMat = clay('#fff8d6', {
    roughness: 0.35,
    noBump: true,
    emissive: '#ffd26a',
    emissiveIntensity: 1.45
  });
  const invisibleHitMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    })
  );

  // 共用柔光光暈貼圖
  const warmGlowTex = trackTex(
    createSoftCircleTexture(
      'rgba(255, 246, 204, 0.95)',
      'rgba(255, 214, 128, 0.35)',
      'rgba(255, 198, 96, 0)'
    )
  );
  const starGlowMat = trackMat(
    new THREE.SpriteMaterial({
      map: warmGlowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.9
    })
  );
  const sleighLampGlowMat = trackMat(
    new THREE.SpriteMaterial({
      map: warmGlowTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.72
    })
  );

  // =========================================================================
  // 1. 圓盤微縮底座與柔和起伏紙黏土雪地
  // =========================================================================
  const baseGroup = new THREE.Group();
  const baseOuter = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(7.72, 7.92, 0.54, 72)),
    rimDarkMat
  );
  baseOuter.position.y = -0.22;
  baseOuter.receiveShadow = true;
  baseGroup.add(baseOuter);

  const baseAccentRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(7.72, 0.095, 14, 80)),
    rimMidMat
  );
  baseAccentRing.rotation.x = Math.PI / 2;
  baseAccentRing.position.y = 0.04;
  baseGroup.add(baseAccentRing);

  const snowTerrainGeo = trackGeo(new THREE.CylinderGeometry(7.58, 7.66, 0.36, 72, 6));
  const posAttr = snowTerrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    if (y > 0.05) {
      const r = Math.hypot(x, z);
      const angle = Math.atan2(z, x);
      const plazaDip = Math.exp(-Math.pow((r - 3.35) / 0.85, 2)) * -0.07;
      const centerMound = Math.exp(-Math.pow(r / 2.2, 2)) * 0.14;
      const outerDrift =
        Math.exp(-Math.pow((r - 6.0) / 1.4, 2)) *
        (0.08 + 0.05 * Math.sin(angle * 4 + 0.6) + 0.03 * Math.cos(angle * 7));
      const edgeDrop = r > 7.1 ? -(r - 7.1) * 0.22 : 0;
      posAttr.setY(i, y + plazaDip + centerMound + outerDrift + edgeDrop);
    }
  }
  snowTerrainGeo.computeVertexNormals();
  const snowTerrain = new THREE.Mesh(snowTerrainGeo, snowMat);
  snowTerrain.position.y = 0.16;
  snowTerrain.receiveShadow = true;
  baseGroup.add(snowTerrain);

  const plazaRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.65, 4.05, 64)),
    snowShadowMat
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.y = 0.305;
  plazaRing.receiveShadow = true;
  baseGroup.add(plazaRing);

  root.add(baseGroup);

  // =========================================================================
  // 2. 中央蓬鬆紙黏土聖誕樹 + 獨立頂端星星（雙擊開啟隱藏後台）
  // =========================================================================
  const treeGroup = new THREE.Group();
  treeGroup.position.set(0, 0.32, 0);

  const trunk = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.44, 0.9, 16)),
    woodMat
  );
  trunk.position.y = 0.42;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  treeGroup.add(trunk);

  const pineMats = [
    clay('#2d6b69', { roughness: 0.88, bumpScale: 0.028 }),
    clay('#397b76', { roughness: 0.88, bumpScale: 0.028 }),
    clay('#4b8c85', { roughness: 0.89, bumpScale: 0.025 }),
    clay('#659e96', { roughness: 0.9, bumpScale: 0.022 })
  ];

  const innerCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.78, 4.25, 24)),
    pineMats[0]
  );
  innerCone.position.y = 2.68;
  innerCone.castShadow = true;
  innerCone.receiveShadow = true;
  treeGroup.add(innerCone);

  const puffGeo = trackGeo(new THREE.SphereGeometry(1, 18, 14));
  const puffTiers = [
    { y: 1.05, ringR: 1.65, count: 14, sx: 0.68, sy: 0.52, sz: 0.68, matIdx: 0 },
    { y: 1.72, ringR: 1.38, count: 12, sx: 0.62, sy: 0.48, sz: 0.62, matIdx: 1 },
    { y: 2.38, ringR: 1.1, count: 11, sx: 0.55, sy: 0.44, sz: 0.55, matIdx: 1 },
    { y: 3.0, ringR: 0.82, count: 9, sx: 0.48, sy: 0.4, sz: 0.48, matIdx: 2 },
    { y: 3.58, ringR: 0.56, count: 7, sx: 0.41, sy: 0.36, sz: 0.41, matIdx: 2 },
    { y: 4.12, ringR: 0.3, count: 5, sx: 0.34, sy: 0.32, sz: 0.34, matIdx: 3 }
  ];

  puffTiers.forEach((tier, tIdx) => {
    for (let i = 0; i < tier.count; i++) {
      const angle = (i / tier.count) * Math.PI * 2 + tIdx * 0.42;
      const wobble = 1 + Math.sin(i * 2.3 + tIdx) * 0.08;
      const puff = new THREE.Mesh(puffGeo, pineMats[tier.matIdx]);
      puff.position.set(
        Math.cos(angle) * tier.ringR,
        tier.y + Math.cos(i * 1.7 + tIdx) * 0.05,
        Math.sin(angle) * tier.ringR
      );
      puff.scale.set(tier.sx * wobble, tier.sy, tier.sz * wobble);
      puff.castShadow = true;
      puff.receiveShadow = true;
      treeGroup.add(puff);
    }
  });

  const treeTip = new THREE.Mesh(puffGeo, pineMats[3]);
  treeTip.position.set(0, 4.55, 0);
  treeTip.scale.set(0.38, 0.48, 0.38);
  treeTip.castShadow = true;
  treeGroup.add(treeTip);

  // 螺旋金色暖燈串與 36 顆外掛發光燈珠＋柔光光暈精靈（貼齊葉球表層外側，不被樹葉遮擋）
  const spiralPoints = [];
  const spiralTurns = 3.5;
  const spiralSteps = 84;
  for (let i = 0; i <= spiralSteps; i++) {
    const t = i / spiralSteps;
    const angle = t * Math.PI * 2 * spiralTurns;
    const y = 0.96 + t * 3.42;
    const r = THREE.MathUtils.lerp(2.38, 0.62, t);
    spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(spiralPoints);
  const garlandMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(garlandCurve, 108, 0.036, 8, false)),
    goldClayMat
  );
  treeGroup.add(garlandMesh);

  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.088, 12, 10));
  const treeBulbs = [];
  const partyPalette = ['#ffd26a', '#ff5e73', '#5eead4', '#60a5fa'];
  const totalBulbs = 36;
  for (let i = 0; i < totalBulbs; i++) {
    const t = (i + 1) / (totalBulbs + 1);
    const pt = garlandCurve.getPointAt(t);
    const radial = new THREE.Vector3(pt.x, 0, pt.z).normalize();

    const bulbMat = clay('#fff6cc', {
      roughness: 0.28,
      noBump: true,
      emissive: '#ffd26a',
      emissiveIntensity: 1.05
    });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.copy(pt).addScaledVector(radial, 0.06);
    treeGroup.add(bulb);

    const haloMat = trackMat(
      new THREE.SpriteMaterial({
        map: warmGlowTex,
        color: '#ffe08a',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.45
      })
    );
    const halo = new THREE.Sprite(haloMat);
    halo.position.copy(bulb.position).addScaledVector(radial, 0.04);
    halo.scale.set(0.42, 0.42, 1);
    treeGroup.add(halo);

    treeBulbs.push({ mesh: bulb, mat: bulbMat, halo, haloMat, idx: i });
  }

  const baubleGeo = trackGeo(new THREE.SphereGeometry(0.15, 14, 12));
  const baubleMats = [
    clay('#e6c26b', { roughness: 0.48, metalness: 0.14 }),
    clay('#d97a73', { roughness: 0.72 }),
    clay('#f4ece0', { roughness: 0.78 }),
    clay('#8ab6c9', { roughness: 0.72 })
  ];
  const baubleRows = [
    { y: 1.32, r: 2.2, n: 8 },
    { y: 2.08, r: 1.82, n: 7 },
    { y: 2.82, r: 1.42, n: 6 },
    { y: 3.52, r: 1.04, n: 4 }
  ];
  let baubleCounter = 0;
  baubleRows.forEach((row, rIdx) => {
    for (let i = 0; i < row.n; i++) {
      const a = (i / row.n) * Math.PI * 2 + rIdx * 0.65;
      const b = new THREE.Mesh(baubleGeo, baubleMats[baubleCounter % baubleMats.length]);
      baubleCounter += 1;
      b.position.set(Math.cos(a) * row.r, row.y, Math.sin(a) * row.r);
      b.castShadow = true;
      treeGroup.add(b);
    }
  });

  tagObject(treeGroup, 'tree');

  // 獨立頂端五角星群組（加裝透明加大觸控球，連點 2 下開啟後台）
  const starGroup = new THREE.Group();
  starGroup.position.set(0, 5.18, 0);

  const starMat = clay('#fff2ba', {
    roughness: 0.42,
    noBump: true,
    emissive: '#ffd86b',
    emissiveIntensity: 1.2
  });
  const starMesh = new THREE.Mesh(trackGeo(createPlumpStarGeometry(0.46, 0.22, 0.12)), starMat);
  starGroup.add(starMesh);

  const starHitSphere = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.76, 12, 10)),
    invisibleHitMat
  );
  starGroup.add(starHitSphere);

  const starHalo = new THREE.Sprite(starGlowMat);
  starHalo.scale.set(2.9, 2.9, 1);
  starGroup.add(starHalo);

  const starLight = new THREE.PointLight('#ffe094', 2.4, 12, 1.6);
  starLight.position.set(0, 0.12, 0);
  starGroup.add(starLight);

  tagObject(starGroup, 'tree-star');
  treeGroup.add(starGroup);

  root.add(treeGroup);
  // 頂星優先放入 pickables，確保點觸樹頂時優先命中星星
  pickables.push(starGroup, treeGroup);

  let starPulseTimer = 0;
  let treeShakeTimer = 0;

  // =========================================================================
  // 3. 7 棟紙黏土小屋（每棟獨立窗燈材質，點擊單棟切換亮燈／暗燈）
  // =========================================================================
  const sharedChimneyGeo = trackGeo(createRoundedBoxGeometry(0.28, 0.56, 0.28, 0.05, 4));
  const sharedChimneySnowGeo = trackGeo(createRoundedBoxGeometry(0.35, 0.14, 0.35, 0.05, 4));
  const sharedDoorGeo = trackGeo(createRoundedBoxGeometry(0.34, 0.56, 0.08, 0.05, 4));
  const sharedWinFrameGeo = trackGeo(createRoundedBoxGeometry(0.42, 0.42, 0.08, 0.04, 3));
  const sharedWinGlassGeo = trackGeo(new THREE.BoxGeometry(0.33, 0.33, 0.06));
  const sharedMullionVGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.35, 0.095));
  const sharedMullionHGeo = trackGeo(new THREE.BoxGeometry(0.35, 0.036, 0.095));
  const sharedSillGeo = trackGeo(createRoundedBoxGeometry(0.48, 0.07, 0.12, 0.025, 3));

  const houseControllers = [];
  const taipei101Floors = [];
  let taipei101Lit = initialLightsOn;

  function applyHouseLightVisual(ctrl) {
    if (ctrl.isTaipei101) {
      taipei101Lit = ctrl.isLit;
      taipei101Floors.forEach((f) => {
        if (ctrl.isLit) {
          f.mat.color.set('#fff2bf');
          f.mat.emissive.set('#ffbd52');
          f.mat.emissiveIntensity = 1.1;
          f.glowMat.color.set('#ffd97a');
          f.glowMat.opacity = 0.34;
          f.glow.scale.set(1.2, 0.55, 1);
          f.glow.visible = true;
        } else {
          f.mat.color.set('#374663');
          f.mat.emissive.set('#000000');
          f.mat.emissiveIntensity = 0;
          f.glow.visible = false;
        }
      });
      return;
    }
    if (ctrl.isLit) {
      ctrl.winMat.color.set('#fff2bf');
      ctrl.winMat.emissive.set('#ffbd52');
      ctrl.winMat.emissiveIntensity = 1.15;
    } else {
      ctrl.winMat.color.set('#374663');
      ctrl.winMat.emissive.set('#000000');
      ctrl.winMat.emissiveIntensity = 0;
    }
  }

  function createWindowUnit(winMat) {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(sharedWinFrameGeo, frameCreamMat);
    const glass = new THREE.Mesh(sharedWinGlassGeo, winMat);
    glass.position.z = 0.015;
    const mv = new THREE.Mesh(sharedMullionVGeo, frameCreamMat);
    mv.position.z = 0.01;
    const mh = new THREE.Mesh(sharedMullionHGeo, frameCreamMat);
    mh.position.z = 0.01;
    const sill = new THREE.Mesh(sharedSillGeo, frameCreamMat);
    sill.position.set(0, -0.22, 0.02);
    g.add(frame, glass, mv, mh, sill);
    return g;
  }

  function createGablePrismGeo(width, height, depth) {
    const shape = new THREE.Shape();
    shape.moveTo(-width * 0.5, 0);
    shape.lineTo(width * 0.5, 0);
    shape.lineTo(0, height);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3
    });
    geo.translate(0, 0, -depth * 0.5);
    return trackGeo(geo);
  }

  function buildClayCottage(spec, houseIndex) {
    const group = new THREE.Group();
    const w = spec.w || 1.65;
    const h = spec.h || 1.15;
    const d = spec.d || 1.38;

    const wallMat = clay(spec.wallColor, { roughness: 0.88, bumpScale: 0.024 });
    const trimMat = clay(spec.trimColor || '#465268', { roughness: 0.84 });
    const winMat = clay('#fff2bf', {
      roughness: 0.45,
      noBump: true,
      emissive: '#ffbd52',
      emissiveIntensity: 1.15
    });

    const plinth = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(w + 0.14, 0.18, d + 0.14, 0.06, 4)),
      snowShadowMat
    );
    plinth.position.y = 0.09;
    plinth.receiveShadow = true;
    group.add(plinth);

    const body = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(w, h, d, 0.1, 4)),
      wallMat
    );
    body.position.y = 0.16 + h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    if (spec.style === 'berry-dome') {
      const domeMat = clay(spec.roofColor || '#7d3a4b', { roughness: 0.86, bumpScale: 0.024 });
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(w * 0.62, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.58)),
        domeMat
      );
      dome.scale.set(1.05, 0.88, (d / w) * 1.05);
      dome.position.y = 0.16 + h - 0.12;
      dome.castShadow = true;
      dome.receiveShadow = true;
      group.add(dome);

      const snowCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(w * 0.635, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.36)),
        snowMat
      );
      snowCap.scale.set(1.06, 0.86, (d / w) * 1.06);
      snowCap.position.y = 0.16 + h - 0.04;
      snowCap.castShadow = true;
      snowCap.receiveShadow = true;
      group.add(snowCap);
    } else {
      const roofH = spec.roofH || 0.78;
      const gable = new THREE.Mesh(createGablePrismGeo(w - 0.06, roofH, d - 0.06), wallMat);
      gable.position.y = 0.16 + h - 0.04;
      gable.castShadow = true;
      group.add(gable);

      const slopeLen = Math.hypot(w * 0.5 + 0.22, roofH + 0.1);
      const slopeAngle = Math.atan2(roofH, w * 0.5);
      const roofSlabGeo = trackGeo(createRoundedBoxGeometry(slopeLen, 0.22, d + 0.34, 0.09, 4));
      const underRoofMat = clay(spec.roofColor || '#58627a', { roughness: 0.86 });

      const leftRoof = new THREE.Mesh(roofSlabGeo, snowMat);
      leftRoof.position.set(-(w * 0.27), 0.16 + h + roofH * 0.48, 0);
      leftRoof.rotation.z = slopeAngle;
      leftRoof.castShadow = true;
      leftRoof.receiveShadow = true;
      group.add(leftRoof);

      const rightRoof = new THREE.Mesh(roofSlabGeo, snowMat);
      rightRoof.position.set(w * 0.27, 0.16 + h + roofH * 0.48, 0);
      rightRoof.rotation.z = -slopeAngle;
      rightRoof.castShadow = true;
      rightRoof.receiveShadow = true;
      group.add(rightRoof);

      const ridge = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.11, d + 0.18, 6, 12)),
        snowMat
      );
      ridge.rotation.x = Math.PI / 2;
      ridge.position.set(0, 0.16 + h + roofH + 0.04, 0);
      ridge.castShadow = true;
      group.add(ridge);

      const eaveTrimGeo = trackGeo(createRoundedBoxGeometry(0.1, 0.08, d + 0.24, 0.03, 3));
      [-1, 1].forEach((side) => {
        const eave = new THREE.Mesh(eaveTrimGeo, underRoofMat);
        eave.position.set(side * (w * 0.54), 0.16 + h + 0.02, 0);
        group.add(eave);
      });

      const chimGroup = new THREE.Group();
      const chim = new THREE.Mesh(sharedChimneyGeo, clay(spec.chimneyColor || '#8c5358', { roughness: 0.86 }));
      chim.castShadow = true;
      const chimSnow = new THREE.Mesh(sharedChimneySnowGeo, snowMat);
      chimSnow.position.y = 0.28;
      chimGroup.add(chim, chimSnow);
      chimGroup.position.set(w * 0.26, 0.16 + h + roofH * 0.72, -d * 0.22);
      group.add(chimGroup);
    }

    const door = new THREE.Mesh(sharedDoorGeo, trimMat);
    door.position.set(spec.doorOffsetX ?? 0, 0.16 + 0.29, d * 0.5 + 0.02);
    group.add(door);

    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 8, 8)), goldClayMat);
    knob.position.set((spec.doorOffsetX ?? 0) + 0.1, 0.16 + 0.29, d * 0.5 + 0.075);
    group.add(knob);

    const frontWins = spec.frontWinXs || [-0.46, 0.46];
    frontWins.forEach((wx) => {
      const win = createWindowUnit(winMat);
      win.position.set(wx, 0.16 + h * 0.52, d * 0.5 + 0.02);
      group.add(win);
    });

    if (spec.atticWindow && spec.style !== 'berry-dome') {
      const atticWin = createWindowUnit(winMat);
      atticWin.scale.setScalar(0.68);
      atticWin.position.set(0, 0.16 + h + 0.26, d * 0.5 + 0.02);
      group.add(atticWin);
    }

    [-1, 1].forEach((side) => {
      const sideWin = createWindowUnit(winMat);
      sideWin.position.set(side * (w * 0.5 + 0.02), 0.16 + h * 0.52, 0);
      sideWin.rotation.y = (side * Math.PI) / 2;
      group.add(sideWin);
    });

    if (spec.hasClock) {
      const clockDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 20)), frameCreamMat);
      clockDisc.rotation.x = Math.PI / 2;
      clockDisc.position.set(0, 1.88, d * 0.5 + 0.04);
      const clockRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.03, 10, 20)), goldClayMat);
      clockRim.position.set(0, 1.88, d * 0.5 + 0.06);
      group.add(clockDisc, clockRim);
    }

    const ctrl = { id: houseIndex, group, winMat, isLit: initialLightsOn };
    applyHouseLightVisual(ctrl);
    houseControllers.push(ctrl);

    tagObject(group, 'house', { houseId: houseIndex });
    return group;
  }

  // 紙黏土版「台北 101」（7 層獨立樓層燈帶＋柔光光暈，支援與聖誕樹相同的 4 種閃爍模式）
  function buildClayTaipei101(houseIndex) {
    const group = new THREE.Group();
    const jadeMainMat = clay('#54948f', { roughness: 0.76, bumpScale: 0.018 });
    const jadeDarkMat = clay('#3b6e6c', { roughness: 0.82, bumpScale: 0.02 });
    const podiumMat = clay('#627b85', { roughness: 0.84, bumpScale: 0.02 });
    const beaconMat = clay('#ff5e5e', {
      roughness: 0.35,
      noBump: true,
      emissive: '#ff3b3b',
      emissiveIntensity: 1.35
    });

    const createFloorLight = (floorIdx, yPos, frontZ, glowW) => {
      const mat = clay('#fff2bf', {
        roughness: 0.36,
        noBump: true,
        emissive: '#ffbd52',
        emissiveIntensity: 1.1
      });
      const glowMat = trackMat(
        new THREE.SpriteMaterial({
          map: warmGlowTex,
          color: '#ffd97a',
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          opacity: 0.34
        })
      );
      const glow = new THREE.Sprite(glowMat);
      glow.position.set(0, yPos, frontZ);
      glow.scale.set(glowW, 0.55, 1);
      group.add(glow);
      taipei101Floors.push({ idx: floorIdx, mat, glow, glowMat, baseGlowW: glowW });
      return mat;
    };

    // 1. 寬厚斜坡基座（裙樓，第 0 層）
    const plinth = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(1.78, 0.2, 1.78, 0.07, 4)),
      snowShadowMat
    );
    plinth.position.y = 0.1;
    plinth.receiveShadow = true;
    group.add(plinth);

    const podiumGeo = trackGeo(new THREE.CylinderGeometry(0.88, 1.06, 0.78, 4));
    podiumGeo.rotateY(Math.PI / 4);
    const podium = new THREE.Mesh(podiumGeo, podiumMat);
    podium.position.y = 0.56;
    podium.castShadow = true;
    podium.receiveShadow = true;
    group.add(podium);

    const lobbyMat = createFloorLight(0, 0.46, 0.82, 1.55);
    const lobbyWin = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(1.48, 0.26, 1.48, 0.04, 3)),
      lobbyMat
    );
    lobbyWin.position.y = 0.46;
    group.add(lobbyWin);

    // 2. 五層標誌性「上寬下窄」竹節倒梯形節段（第 1–5 層獨立燈帶）
    const tierCount = 5;
    const tierH = 0.56;
    const baseY = 0.94;
    const ruyiGeo = trackGeo(createRoundedBoxGeometry(0.24, 0.11, 0.24, 0.04, 3));

    for (let t = 0; t < tierCount; t++) {
      const shrink = 1 - t * 0.065;
      const bottomR = 0.68 * shrink;
      const topR = 0.84 * shrink;
      const cy = baseY + t * tierH + tierH * 0.5;

      const segGeo = trackGeo(new THREE.CylinderGeometry(topR, bottomR, tierH * 0.86, 4));
      segGeo.rotateY(Math.PI / 4);
      const segMesh = new THREE.Mesh(segGeo, t % 2 === 0 ? jadeMainMat : jadeDarkMat);
      segMesh.position.y = cy;
      segMesh.castShadow = true;
      segMesh.receiveShadow = true;
      group.add(segMesh);

      const bandSide = ((bottomR + topR) * 0.5) * Math.SQRT2 * 0.99;
      const floorMat = createFloorLight(t + 1, cy, bandSide * 0.56, bandSide * 1.15);
      const winBand = new THREE.Mesh(
        trackGeo(createRoundedBoxGeometry(bandSide, 0.17, bandSide, 0.03, 2)),
        floorMat
      );
      winBand.position.y = cy;
      group.add(winBand);

      const rimSide = topR * Math.SQRT2 * 0.96;
      const snowRim = new THREE.Mesh(
        trackGeo(createRoundedBoxGeometry(rimSide, 0.08, rimSide, 0.035, 3)),
        snowMat
      );
      snowRim.position.y = cy + tierH * 0.42;
      group.add(snowRim);

      const cornerOffset = rimSide * 0.47;
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1]
      ].forEach(([sx, sz]) => {
        const ruyi = new THREE.Mesh(ruyiGeo, goldClayMat);
        ruyi.position.set(sx * cornerOffset, cy + tierH * 0.36, sz * cornerOffset);
        ruyi.rotation.z = -sx * 0.22;
        ruyi.rotation.x = sz * 0.22;
        group.add(ruyi);
      });
    }

    // 標誌性金色古銅錢幣圓徽
    const coinGroup = new THREE.Group();
    const coinRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.068, 10, 22)), goldClayMat);
    const coinCenter = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.14, 0.14, 0.06, 0.02, 2)), jadeDarkMat);
    coinGroup.add(coinRing, coinCenter);
    coinGroup.position.set(0, baseY + 0.52, 0.66);
    group.add(coinGroup);

    // 3. 頂部觀景台（第 6 層獨立燈帶）+ 避雷針尖塔 + 航空警示紅燈
    const topBaseY = baseY + tierCount * tierH;
    const deck1 = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(0.76, 0.34, 0.76, 0.07, 4)),
      jadeMainMat
    );
    deck1.position.y = topBaseY + 0.18;
    deck1.castShadow = true;

    const crownMat = createFloorLight(6, topBaseY + 0.19, 0.46, 0.95);
    const crownBand = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(0.81, 0.12, 0.81, 0.03, 2)),
      crownMat
    );
    crownBand.position.y = topBaseY + 0.19;

    const deck1Snow = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(0.8, 0.08, 0.8, 0.03, 3)),
      snowMat
    );
    deck1Snow.position.y = topBaseY + 0.36;
    const deck2 = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(0.46, 0.28, 0.46, 0.06, 3)),
      jadeDarkMat
    );
    deck2.position.y = topBaseY + 0.5;
    deck2.castShadow = true;

    const spire = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.032, 0.11, 1.08, 12)),
      clay('#9db5be', { roughness: 0.55, metalness: 0.22 })
    );
    spire.position.y = topBaseY + 1.14;
    spire.castShadow = true;

    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 10)), beaconMat);
    beacon.position.y = topBaseY + 1.71;

    group.add(deck1, crownBand, deck1Snow, deck2, spire, beacon);

    const ctrl = { id: houseIndex, group, winMat: lobbyMat, isLit: initialLightsOn, isTaipei101: true };
    applyHouseLightVisual(ctrl);
    houseControllers.push(ctrl);

    tagObject(group, 'taipei101', { houseId: houseIndex, landmark: 'taipei101' });
    return group;
  }

  // 紙黏土版「板橋車站」（米白共構大樓＋大型弧形覆雪玻璃雨庇＋清晰「板橋車站」站牌，點擊可切換亮／暗燈）
  function buildClayBanqiaoStation(houseIndex) {
    const group = new THREE.Group();
    const stoneWallMat = clay('#e8e3d9', { roughness: 0.86, bumpScale: 0.02 });
    const fasciaMat = clay('#95a3b8', { roughness: 0.78 });
    const canopyGlassMat = clay('#a6cde8', { roughness: 0.42, metalness: 0.12 });
    const trimDarkMat = clay('#37455e', { roughness: 0.8 });
    const winMat = clay('#fff2bf', {
      roughness: 0.44,
      noBump: true,
      emissive: '#ffbd52',
      emissiveIntensity: 1.15
    });

    const w = 2.65;
    const h = 1.62;
    const d = 1.38;

    // 1. 車站月台基座
    const plinth = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(w + 0.22, 0.2, d + 0.72, 0.07, 4)),
      snowShadowMat
    );
    plinth.position.set(0, 0.1, 0.26);
    plinth.receiveShadow = true;
    group.add(plinth);

    // 2. 共構站體主樓（水平分層飾條＋頂部厚積雪平台）
    const mainBody = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(w, h, d, 0.11, 4)),
      stoneWallMat
    );
    mainBody.position.set(0, 0.18 + h * 0.5, -0.06);
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    group.add(mainBody);

    // 水平建築飾帶與雙鐵橘藍點綴條
    [0.86, 1.48].forEach((fy) => {
      const fascia = new THREE.Mesh(
        trackGeo(createRoundedBoxGeometry(w + 0.08, 0.09, d + 0.08, 0.03, 3)),
        fasciaMat
      );
      fascia.position.set(0, fy, -0.06);
      group.add(fascia);
    });

    const roofSnow = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(w + 0.12, 0.22, d + 0.12, 0.09, 4)),
      snowMat
    );
    roofSnow.position.set(0, 0.18 + h + 0.06, -0.06);
    roofSnow.castShadow = true;
    roofSnow.receiveShadow = true;
    group.add(roofSnow);

    // 二樓與三樓整齊現代格狀暖光窗（共構大樓識別特徵）
    const gridWinGeo = trackGeo(createRoundedBoxGeometry(0.32, 0.26, 0.07, 0.03, 2));
    [-0.92, -0.46, 0, 0.46, 0.92].forEach((wx) => {
      const upperWin = new THREE.Mesh(gridWinGeo, winMat);
      upperWin.position.set(wx, 1.18, d * 0.5 - 0.04);
      group.add(upperWin);

      if (Math.abs(wx) > 0.3) {
        const lowerWin = new THREE.Mesh(gridWinGeo, winMat);
        lowerWin.position.set(wx, 0.56, d * 0.5 - 0.04);
        group.add(lowerWin);
      }
    });

    // 側面窗格
    [-1, 1].forEach((side) => {
      [-0.25, 0.25].forEach((wz) => {
        const sw = new THREE.Mesh(gridWinGeo, winMat);
        sw.position.set(side * (w * 0.5 + 0.01), 1.18, wz - 0.06);
        sw.rotation.y = Math.PI / 2;
        group.add(sw);
      });
    });

    // 一樓挑高暖光車站大廳入口拱門
    const entranceFrame = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(0.86, 0.64, 0.12, 0.06, 3)),
      trimDarkMat
    );
    entranceFrame.position.set(0, 0.52, d * 0.5 - 0.03);
    const entranceGlass = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(0.7, 0.52, 0.1, 0.04, 2)),
      winMat
    );
    entranceGlass.position.set(0, 0.5, d * 0.5);
    group.add(entranceFrame, entranceGlass);

    // 3. 板橋車站最具代表性的「大型弧形波浪玻璃拱棚（覆厚白雪）」+ 4 根立柱
    const canopyArch = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.82, 0.82, 2.24, 24, 1, false, -Math.PI * 0.36, Math.PI * 0.72)),
      canopyGlassMat
    );
    canopyArch.rotation.z = Math.PI / 2;
    canopyArch.scale.set(0.42, 1.0, 0.92);
    canopyArch.position.set(0, 0.78, d * 0.5 + 0.36);
    canopyArch.castShadow = true;
    group.add(canopyArch);

    const canopySnow = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.86, 0.86, 2.18, 22, 1, false, -Math.PI * 0.3, Math.PI * 0.6)),
      snowMat
    );
    canopySnow.rotation.z = Math.PI / 2;
    canopySnow.scale.set(0.42, 1.0, 0.92);
    canopySnow.position.set(0, 0.82, d * 0.5 + 0.36);
    canopySnow.castShadow = true;
    group.add(canopySnow);

    const colGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.062, 0.76, 10));
    [-0.95, -0.35, 0.35, 0.95].forEach((cx) => {
      const col = new THREE.Mesh(colGeo, fasciaMat);
      col.position.set(cx, 0.56, d * 0.5 + 0.58);
      col.castShadow = true;
      group.add(col);
    });

    // 4. 清晰「板橋車站」站名橫額（掛於高樓上方正面，遠看一目瞭然）
    const signTex = trackTex(createStationSignTexture('板橋車站', 'BANQIAO STATION'));
    const signBacking = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(1.76, 0.58, 0.14, 0.04, 3)),
      trimDarkMat
    );
    signBacking.position.set(0, 1.72, d * 0.5 + 0.04);
    const signFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.66, 0.52)),
      trackMat(new THREE.MeshBasicMaterial({ map: signTex }))
    );
    signFace.position.set(0, 1.72, d * 0.5 + 0.115);
    group.add(signBacking, signFace);

    const ctrl = { id: houseIndex, group, winMat, isLit: initialLightsOn };
    applyHouseLightVisual(ctrl);
    houseControllers.push(ctrl);

    tagObject(group, 'house', { houseId: houseIndex, landmark: 'banqiao-station' });
    return group;
  }

  const cottagesGroup = new THREE.Group();
  const cottageSpecs = [
    { angle: 1.48, radius: 5.2, wallColor: '#6f82a8', trimColor: '#2c4a52', roofColor: '#4c5b7a', atticWindow: true, doorOffsetX: 0, frontWinXs: [-0.48, 0.48] },
    { angle: 2.34, radius: 5.25, wallColor: '#7f927d', trimColor: '#4c5c4a', roofColor: '#566454', doorOffsetX: -0.42, frontWinXs: [0.28] },
    { angle: 0.66, radius: 5.2, wallColor: '#9c6389', trimColor: '#57334c', roofColor: '#693f5d', doorOffsetX: 0.42, frontWinXs: [-0.28] },
    { angle: 3.16, radius: 5.25, wallColor: '#cbb6a5', trimColor: '#693c47', roofColor: '#7d3a4b', style: 'berry-dome', w: 1.52, h: 1.05, d: 1.32, doorOffsetX: -0.35, frontWinXs: [0.3] },
    { angle: -0.18, radius: 5.25, wallColor: '#baa799', trimColor: '#643844', roofColor: '#7e3c4c', style: 'berry-dome', w: 1.5, h: 1.05, d: 1.3, doorOffsetX: 0.35, frontWinXs: [-0.3] },
    { angle: 4.02, radius: 5.25, landmark: 'taipei101' },
    { angle: -1.08, radius: 5.05, landmark: 'banqiao-station', faceInward: true }
  ];

  let taipei101Anchor = new THREE.Vector3(-3.3, 4.8, -4.0);

  cottageSpecs.forEach((spec, idx) => {
    let building;
    if (spec.landmark === 'taipei101') {
      building = buildClayTaipei101(idx);
    } else if (spec.landmark === 'banqiao-station') {
      building = buildClayBanqiaoStation(idx);
    } else {
      building = buildClayCottage(spec, idx);
    }
    const x = Math.cos(spec.angle) * spec.radius;
    const z = Math.sin(spec.angle) * spec.radius;
    building.position.set(x, 0.24, z);
    if (spec.landmark === 'taipei101') {
      // 台北 101 正面古銅錢幣徽微朝向觀眾視角
      building.lookAt(0.8, 0.24, 9.5);
      taipei101Anchor = new THREE.Vector3(x, 5.4, z);
    } else if (spec.faceInward) {
      building.lookAt(0, 0.24, 0);
    } else {
      building.lookAt(x * 2, 0.24, z * 2);
    }
    cottagesGroup.add(building);
    pickables.push(building);
  });
  root.add(cottagesGroup);

  // =========================================================================
  // 4. 環狀微縮軌道 + 橘白多節紙黏土高鐵列車（支援動態設定車廂數、方向、速度）
  // =========================================================================
  const railwayGroup = new THREE.Group();
  const trackRadius = 3.38;

  const railOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(trackRadius + 0.16, 0.032, 10, 72)),
    clay('#8d9bb0', { roughness: 0.58, metalness: 0.28 })
  );
  railOuter.rotation.x = Math.PI / 2;
  railOuter.position.y = 0.385;
  railwayGroup.add(railOuter);

  const railInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(trackRadius - 0.16, 0.032, 10, 72)),
    clay('#8d9bb0', { roughness: 0.58, metalness: 0.28 })
  );
  railInner.rotation.x = Math.PI / 2;
  railInner.position.y = 0.385;
  railwayGroup.add(railInner);

  const sleeperGeo = trackGeo(createRoundedBoxGeometry(0.46, 0.05, 0.1, 0.015, 2));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const sleeper = new THREE.Mesh(sleeperGeo, woodMat);
    sleeper.position.set(Math.cos(a) * trackRadius, 0.365, Math.sin(a) * trackRadius);
    sleeper.rotation.y = -a;
    railwayGroup.add(sleeper);
  }

  // 共用高鐵車廂幾何與材質，避免動態變更車廂數時產生額外記憶體配置
  const hsrBodyMat = clay('#f3f6fb', { roughness: 0.7, bumpScale: 0.016 });
  const hsrStripeMat = clay('#e0734a', { roughness: 0.65, bumpScale: 0.014 });
  const hsrWinMat = clay('#27354d', { roughness: 0.48 });
  const hsrCouplerMat = clay('#374151', { roughness: 0.85 });
  const hsrTailLightMat = clay('#ff5b5b', { roughness: 0.4, noBump: true, emissive: '#ff4444', emissiveIntensity: 1.0 });

  const hsrCarBodyGeo = trackGeo(createRoundedBoxGeometry(0.46, 0.38, 1.08, 0.1, 4));
  const hsrCarStripeGeo = trackGeo(createRoundedBoxGeometry(0.48, 0.085, 1.04, 0.03, 3));
  const hsrCarRoofStripeGeo = trackGeo(createRoundedBoxGeometry(0.24, 0.05, 0.84, 0.02, 2));
  const hsrNoseGeo = trackGeo(new THREE.SphereGeometry(0.21, 14, 12));
  const hsrSideWinGeo = trackGeo(createRoundedBoxGeometry(0.48, 0.11, 0.2, 0.025, 2));
  const hsrCabWinGeo = trackGeo(createRoundedBoxGeometry(0.32, 0.12, 0.18, 0.03, 2));
  const hsrLightGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 8));
  const hsrCouplerGeo = trackGeo(createRoundedBoxGeometry(0.34, 0.28, 0.18, 0.04, 2));

  const hsrTrainGroup = new THREE.Group();
  let hsrCars = [];
  const trainState = {
    carCount: initialTrain.carCount,
    direction: initialTrain.direction, // 'cw' (+1) 或 'ccw' (-1)
    speed: initialTrain.speed,
    angle: 0.6
  };

  function createHsrCar(role) {
    // role: 'lead' | 'middle' | 'tail'
    const car = new THREE.Group();
    const body = new THREE.Mesh(hsrCarBodyGeo, hsrBodyMat);
    body.position.y = 0.24;
    body.castShadow = true;
    car.add(body);

    const stripe = new THREE.Mesh(hsrCarStripeGeo, hsrStripeMat);
    stripe.position.y = 0.17;
    car.add(stripe);

    const roofLine = new THREE.Mesh(hsrCarRoofStripeGeo, hsrStripeMat);
    roofLine.position.y = 0.44;
    car.add(roofLine);

    [-0.28, 0, 0.28].forEach((wz) => {
      const sw = new THREE.Mesh(hsrSideWinGeo, hsrWinMat);
      sw.position.set(0, 0.29, wz);
      car.add(sw);
    });

    if (role === 'lead' || role === 'tail') {
      const dirZ = role === 'lead' ? 1 : -1;
      const nose = new THREE.Mesh(hsrNoseGeo, hsrBodyMat);
      nose.scale.set(1, 0.82, 1.32);
      nose.position.set(0, 0.22, dirZ * 0.53);
      nose.castShadow = true;
      car.add(nose);

      const cabWin = new THREE.Mesh(hsrCabWinGeo, hsrWinMat);
      cabWin.position.set(0, 0.31, dirZ * 0.56);
      cabWin.rotation.x = dirZ * 0.35;
      car.add(cabWin);

      const lightMat = role === 'lead' ? lampBulbSharedMat : hsrTailLightMat;
      [-0.11, 0.11].forEach((lx) => {
        const hl = new THREE.Mesh(hsrLightGeo, lightMat);
        hl.position.set(lx, 0.2, dirZ * 0.76);
        car.add(hl);
      });
    }

    if (role !== 'lead') {
      const coupler = new THREE.Mesh(hsrCouplerGeo, hsrCouplerMat);
      coupler.position.set(0, 0.23, 0.59);
      car.add(coupler);
    }

    tagObject(car, 'train');
    return car;
  }

  function rebuildHsrTrain(carCount) {
    const safeCount = Math.min(Math.max(Math.round(Number(carCount || 4)), 2), 6);
    trainState.carCount = safeCount;
    while (hsrTrainGroup.children.length > 0) {
      hsrTrainGroup.remove(hsrTrainGroup.children[0]);
    }
    hsrCars = [];
    for (let i = 0; i < safeCount; i++) {
      const role = i === 0 ? 'lead' : i === safeCount - 1 ? 'tail' : 'middle';
      const car = createHsrCar(role);
      hsrTrainGroup.add(car);
      hsrCars.push(car);
    }
    positionHsrCars();
  }

  function positionHsrCars() {
    const dirSign = trainState.direction === 'ccw' ? -1 : 1;
    // 每節車廂弧度間距（沿 r=3.38 圓周約 1.18 單位，過彎自然銜接不穿模）
    const carArcStep = 0.355;
    hsrCars.forEach((car, idx) => {
      const a = trainState.angle - dirSign * idx * carArcStep;
      car.position.set(Math.cos(a) * trackRadius, 0.375, Math.sin(a) * trackRadius);
      // 順時針（angle 遞增）時切線方向為 (-sin a, cos a)，對應 rotation.y = -a；逆時針則反向 + PI
      car.rotation.y = dirSign === 1 ? -a : -a + Math.PI;
    });
  }

  rebuildHsrTrain(trainState.carCount);
  railwayGroup.add(hsrTrainGroup);
  root.add(railwayGroup);
  pickables.push(hsrTrainGroup);

  // =========================================================================
  // 5. 8 個獨立可拆開紙黏土禮物盒 + 8 款專屬紙黏土小玩具
  // =========================================================================
  const giftsGroup = new THREE.Group();
  const giftRibbonMatGold = clay('#f2d07a', { roughness: 0.62 });
  const giftRibbonMatCream = clay('#f7efe2', { roughness: 0.72 });
  const giftControllers = [];

  function buildClayToy(type) {
    const toy = new THREE.Group();

    if (type === 'bear') {
      const furMat = clay('#b07d56', { roughness: 0.88 });
      const tummyMat = clay('#e6cba8', { roughness: 0.9 });
      const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 14, 12)), furMat);
      body.position.y = 0.14;
      const tummy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 12, 10)), tummyMat);
      tummy.position.set(0, 0.13, 0.08);
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 14, 12)), furMat);
      head.position.y = 0.31;
      const snout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 10, 10)), tummyMat);
      snout.position.set(0, 0.29, 0.09);
      const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 8)), darkIronMat);
      nose.position.set(0, 0.305, 0.138);
      [-1, 1].forEach((s) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 10)), furMat);
        ear.position.set(s * 0.09, 0.4, 0);
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), darkIronMat);
        eye.position.set(s * 0.042, 0.33, 0.1);
        const arm = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 10, 8)), furMat);
        arm.position.set(s * 0.14, 0.17, 0.03);
        toy.add(ear, eye, arm);
      });
      toy.add(body, tummy, head, snout, nose);
    } else if (type === 'robot') {
      const botMat = clay('#7aa7c7', { roughness: 0.7 });
      const visorMat = clay('#27364f', { roughness: 0.4 });
      const body = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.22, 0.22, 0.18, 0.04, 3)), botMat);
      body.position.y = 0.14;
      const head = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.2, 0.16, 0.16, 0.04, 3)), botMat);
      head.position.y = 0.33;
      const visor = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.15, 0.07, 0.04, 0.015, 2)), visorMat);
      visor.position.set(0, 0.34, 0.08);
      const ant = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6)), goldClayMat);
      ant.position.y = 0.45;
      const antTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 10, 10)), lampBulbSharedMat);
      antTip.position.y = 0.5;
      [-1, 1].forEach((s) => {
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), lampBulbSharedMat);
        eye.position.set(s * 0.038, 0.34, 0.105);
        const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.03, 0.09, 5, 8)), goldClayMat);
        arm.position.set(s * 0.15, 0.16, 0);
        arm.rotation.z = s * 0.35;
        toy.add(eye, arm);
      });
      toy.add(body, head, visor, ant, antTip);
    } else if (type === 'duck') {
      const yellowMat = clay('#f4d160', { roughness: 0.8 });
      const orangeMat = clay('#e87c3e', { roughness: 0.78 });
      const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 14, 12)), yellowMat);
      body.scale.set(1.0, 0.85, 1.2);
      body.position.y = 0.12;
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 14, 12)), yellowMat);
      head.position.set(0, 0.27, 0.07);
      const beak = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.09, 0.04, 0.09, 0.018, 2)), orangeMat);
      beak.position.set(0, 0.25, 0.18);
      [-1, 1].forEach((s) => {
        const wing = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 10, 8)), yellowMat);
        wing.scale.set(0.45, 0.8, 1.2);
        wing.position.set(s * 0.13, 0.14, 0);
        const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.016, 8, 8)), darkIronMat);
        eye.position.set(s * 0.045, 0.295, 0.155);
        toy.add(wing, eye);
      });
      toy.add(body, head, beak);
    } else if (type === 'blocks') {
      const b1 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.24, 0.12, 0.24, 0.03, 3)), clay('#d97078', { roughness: 0.82 }));
      b1.position.y = 0.06;
      const b2 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.18, 0.12, 0.18, 0.03, 3)), clay('#74a58d', { roughness: 0.82 }));
      b2.position.y = 0.18;
      b2.rotation.y = 0.35;
      const b3 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.13, 0.11, 0.13, 0.03, 3)), clay('#f0c869', { roughness: 0.8 }));
      b3.position.y = 0.295;
      b3.rotation.y = -0.25;
      const top = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 12, 10)), clay('#738cc2', { roughness: 0.8 }));
      top.position.y = 0.41;
      toy.add(b1, b2, b3, top);
    } else if (type === 'rocket') {
      const whiteMat = clay('#f5f7fc', { roughness: 0.76 });
      const redMat = clay('#d4535a', { roughness: 0.76 });
      const blueMat = clay('#6ca6d9', { roughness: 0.62 });
      const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.1, 0.2, 8, 14)), whiteMat);
      body.position.y = 0.24;
      const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.105, 0.16, 14)), redMat);
      tip.position.y = 0.43;
      const win = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 10, 10)), blueMat);
      win.position.set(0, 0.27, 0.085);
      const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.12, 10)), lampBulbSharedMat);
      flame.rotation.x = Math.PI;
      flame.position.y = 0.06;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const fin = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.04, 0.12, 0.11, 0.015, 2)), redMat);
        fin.position.set(Math.cos(a) * 0.11, 0.13, Math.sin(a) * 0.11);
        fin.rotation.y = -a + Math.PI / 2;
        toy.add(fin);
      }
      toy.add(body, tip, win, flame);
    } else if (type === 'mini-snowman') {
      const s1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 14, 12)), snowMat);
      s1.position.y = 0.12;
      const s2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 14, 12)), snowMat);
      s2.position.y = 0.28;
      const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.08, 0.025, 8, 14)), clay('#cf4e5a', { roughness: 0.85 }));
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 0.21;
      const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.09, 8)), clay('#eb8342', { roughness: 0.8 }));
      nose.rotation.x = Math.PI / 2;
      nose.position.set(0, 0.28, 0.11);
      const hat = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.1, 12)), darkIronMat);
      hat.position.y = 0.4;
      toy.add(s1, s2, scarf, nose, hat);
    } else if (type === 'bell') {
      const bellCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.17, 0.24, 18)), goldClayMat);
      bellCup.position.y = 0.2;
      const bellRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.032, 10, 18)), goldClayMat);
      bellRim.rotation.x = Math.PI / 2;
      bellRim.position.y = 0.08;
      const clapper = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 10, 10)), clay('#d9a84c', { roughness: 0.5 }));
      clapper.position.y = 0.06;
      const bowMat = clay('#c94754', { roughness: 0.78 });
      [-1, 1].forEach((s) => {
        const loop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.06, 0.022, 8, 12)), bowMat);
        loop.position.set(s * 0.055, 0.36, 0);
        loop.rotation.y = s * 0.4;
        toy.add(loop);
      });
      toy.add(bellCup, bellRim, clapper);
    } else {
      // 'mini-train'：迷你 Q 版橘白高鐵玩具車
      const car = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.18, 0.16, 0.34, 0.05, 3)), hsrBodyMat);
      car.position.y = 0.12;
      const stripe = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.19, 0.04, 0.32, 0.015, 2)), hsrStripeMat);
      stripe.position.y = 0.09;
      const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 12, 10)), hsrBodyMat);
      nose.scale.set(1, 0.85, 1.3);
      nose.position.set(0, 0.11, 0.17);
      const win = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.14, 0.06, 0.08, 0.02, 2)), hsrWinMat);
      win.position.set(0, 0.16, 0.16);
      toy.add(car, stripe, nose, win);
    }

    toy.traverse((obj) => {
      if (obj.isMesh) obj.castShadow = true;
    });
    return toy;
  }

  function createInteractiveGiftBox(spec, giftIndex) {
    const size = spec.s;
    const g = new THREE.Group();
    const boxMat = clay(spec.c, { roughness: 0.78 });
    const ribbonMat = spec.r;

    // 禮盒下座（可開啟式）
    const baseH = size * 0.68;
    const baseBox = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size, baseH, size, size * 0.12, 4)),
      boxMat
    );
    baseBox.position.y = baseH * 0.5;
    baseBox.castShadow = true;
    baseBox.receiveShadow = true;
    g.add(baseBox);

    const band1 = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size + 0.03, baseH + 0.01, size * 0.2, 0.02, 2)),
      ribbonMat
    );
    band1.position.y = baseH * 0.5;
    const band2 = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size * 0.2, baseH + 0.01, size + 0.03, 0.02, 2)),
      ribbonMat
    );
    band2.position.y = baseH * 0.5;
    g.add(band1, band2);

    // 鉸鏈上蓋（點擊時往後掀開）
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, baseH, -size * 0.5);

    const lidH = size * 0.22;
    const lidMesh = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size * 1.08, lidH, size * 1.08, size * 0.08, 4)),
      boxMat
    );
    lidMesh.position.set(0, lidH * 0.5, size * 0.5);
    lidMesh.castShadow = true;
    lidPivot.add(lidMesh);

    const lidRibbon1 = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size * 1.1, lidH + 0.02, size * 0.2, 0.02, 2)),
      ribbonMat
    );
    lidRibbon1.position.set(0, lidH * 0.5, size * 0.5);
    const lidRibbon2 = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size * 0.2, lidH + 0.02, size * 1.1, 0.02, 2)),
      ribbonMat
    );
    lidRibbon2.position.set(0, lidH * 0.5, size * 0.5);
    lidPivot.add(lidRibbon1, lidRibbon2);

    const bowGeo = trackGeo(new THREE.TorusGeometry(size * 0.16, size * 0.048, 8, 14));
    [-1, 1].forEach((side) => {
      const loop = new THREE.Mesh(bowGeo, ribbonMat);
      loop.position.set(side * size * 0.14, lidH + size * 0.08, size * 0.5);
      loop.rotation.y = side * 0.45;
      loop.rotation.x = Math.PI * 0.35;
      lidPivot.add(loop);
    });
    g.add(lidPivot);

    // 隱藏在盒中的專屬紙黏土玩具
    const toy = buildClayToy(spec.toy);
    toy.position.set(0, baseH * 0.45, 0);
    toy.scale.setScalar(0.001);
    toy.visible = false;
    g.add(toy);

    // 稍微加大透明觸控盒，方便手指點擊
    const hitBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(size * 1.35, size * 1.4, size * 1.35)),
      invisibleHitMat
    );
    hitBox.position.y = size * 0.65;
    g.add(hitBox);

    tagObject(g, 'gift', { giftId: giftIndex, toyType: spec.toy });
    giftControllers.push({
      id: giftIndex,
      toyType: spec.toy,
      group: g,
      lidPivot,
      toy,
      baseH,
      isOpen: false,
      progress: 0
    });
    return g;
  }

  // 8 個不同造型玩具禮物盒
  const giftPlacements = [
    { x: -1.15, z: 1.75, s: 0.58, c: '#a63e52', ry: 0.35, r: giftRibbonMatCream, toy: 'bear' },
    { x: -0.22, z: 2.1, s: 0.54, c: '#bfa07e', ry: -0.2, r: giftRibbonMatGold, toy: 'robot' },
    { x: 0.9, z: 1.92, s: 0.56, c: '#546e9c', ry: 0.5, r: giftRibbonMatGold, toy: 'duck' },
    { x: 1.7, z: 1.18, s: 0.52, c: '#9b5878', ry: -0.4, r: giftRibbonMatCream, toy: 'blocks' },
    { x: -1.9, z: 0.92, s: 0.52, c: '#4b7a6f', ry: 0.2, r: giftRibbonMatGold, toy: 'rocket' },
    { x: 2.52, z: 1.55, s: 0.54, c: '#b84b59', ry: 0.7, r: giftRibbonMatCream, toy: 'mini-snowman' },
    { x: -2.42, z: 1.4, s: 0.5, c: '#6d7fa3', ry: -0.5, r: giftRibbonMatGold, toy: 'bell' },
    { x: 1.4, z: -1.88, s: 0.54, c: '#c48358', ry: 0.15, r: giftRibbonMatCream, toy: 'mini-train' }
  ];

  giftPlacements.forEach((gp, idx) => {
    const gift = createInteractiveGiftBox(gp, idx);
    gift.position.set(gp.x, 0.3, gp.z);
    gift.rotation.y = gp.ry;
    giftsGroup.add(gift);
    pickables.push(gift);
  });
  root.add(giftsGroup);

  // =========================================================================
  // 6. 微縮景觀細節：木柵欄、6 盞獨立開關路燈、雪人、迷你松樹
  // =========================================================================
  const propsGroup = new THREE.Group();

  // 6a. 外圍彎曲木頭小柵欄
  const picketGeo = trackGeo(createRoundedBoxGeometry(0.085, 0.44, 0.06, 0.02, 3));
  const railGeo = trackGeo(createRoundedBoxGeometry(1.18, 0.065, 0.05, 0.015, 2));
  const fenceAngles = [1.06, 1.9, 2.75, 3.58, 4.42, 5.65, 0.24];
  fenceAngles.forEach((angle) => {
    const seg = new THREE.Group();
    for (let i = -2; i <= 2; i++) {
      const post = new THREE.Mesh(picketGeo, woodMat);
      post.position.set(i * 0.24, 0.22, 0);
      post.castShadow = true;
      seg.add(post);
    }
    const r1 = new THREE.Mesh(railGeo, woodMat);
    r1.position.set(0, 0.14, 0.01);
    const r2 = new THREE.Mesh(railGeo, woodMat);
    r2.position.set(0, 0.31, 0.01);
    seg.add(r1, r2);

    const fr = 6.72;
    seg.position.set(Math.cos(angle) * fr, 0.26, Math.sin(angle) * fr);
    seg.lookAt(0, 0.26, 0);
    propsGroup.add(seg);
  });

  // 6b. 6 盞復古路燈（各自獨立燈泡材質與光暈精靈，點擊切換亮／暗）
  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.055, 0.92, 10));
  const lampCapGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.14, 12));
  const lampGlobeGeo = trackGeo(new THREE.SphereGeometry(0.105, 12, 10));
  const lampHitGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 1.25, 8));
  const lampAngles = [0.32, 1.12, 2.02, 2.86, 3.85, 4.82];
  const lampControllers = [];

  function applyLampLightVisual(ctrl) {
    if (ctrl.isLit) {
      ctrl.bulbMat.color.set('#fff8d6');
      ctrl.bulbMat.emissive.set('#ffd26a');
      ctrl.bulbMat.emissiveIntensity = 1.45;
      ctrl.glow.visible = true;
    } else {
      ctrl.bulbMat.color.set('#6d7b94');
      ctrl.bulbMat.emissive.set('#000000');
      ctrl.bulbMat.emissiveIntensity = 0;
      ctrl.glow.visible = false;
    }
  }

  lampAngles.forEach((angle, idx) => {
    const lamp = new THREE.Group();
    const bulbMat = clay('#fff8d6', {
      roughness: 0.35,
      noBump: true,
      emissive: '#ffd26a',
      emissiveIntensity: 1.45
    });
    const glowMat = trackMat(
      new THREE.SpriteMaterial({
        map: warmGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.72
      })
    );

    const post = new THREE.Mesh(lampPostGeo, darkIronMat);
    post.position.y = 0.46;
    post.castShadow = true;
    const globe = new THREE.Mesh(lampGlobeGeo, bulbMat);
    globe.position.y = 0.96;
    const cap = new THREE.Mesh(lampCapGeo, darkIronMat);
    cap.position.y = 1.09;
    const glow = new THREE.Sprite(glowMat);
    glow.position.y = 0.96;
    glow.scale.set(0.95, 0.95, 1);
    const hitCyl = new THREE.Mesh(lampHitGeo, invisibleHitMat);
    hitCyl.position.y = 0.62;
    lamp.add(post, globe, cap, glow, hitCyl);

    const lr = 2.75;
    lamp.position.set(Math.cos(angle) * lr, 0.3, Math.sin(angle) * lr);

    const ctrl = { id: idx, group: lamp, bulbMat, glow, isLit: initialLightsOn };
    applyLampLightVisual(ctrl);
    lampControllers.push(ctrl);

    tagObject(lamp, 'lamp', { lampId: idx });
    propsGroup.add(lamp);
    pickables.push(lamp);
  });

  // 6c. 可愛紙黏土雪人
  const snowman = new THREE.Group();
  const smBot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 18, 14)), snowMat);
  smBot.scale.set(1.05, 0.92, 1.05);
  smBot.position.y = 0.28;
  smBot.castShadow = true;
  const smHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 18, 14)), snowMat);
  smHead.position.y = 0.68;
  smHead.castShadow = true;
  const scarf = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.18, 0.055, 10, 18)),
    clay('#b84552', { roughness: 0.85 })
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.52;
  const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.045, 16)), darkIronMat);
  hatBrim.position.y = 0.87;
  const hatTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.24, 16)), darkIronMat);
  hatTop.position.y = 1.0;
  const carrot = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.04, 0.18, 10)),
    clay('#e37b40', { roughness: 0.8 })
  );
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 0.68, 0.24);
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.025, 8, 8));
  [-0.075, 0.075].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, darkIronMat);
    eye.position.set(ex, 0.73, 0.19);
    snowman.add(eye);
  });
  snowman.add(smBot, smHead, scarf, hatBrim, hatTop, carrot);
  snowman.position.set(3.25, 0.31, 3.05);
  snowman.rotation.y = -0.35;
  propsGroup.add(snowman);

  // 6d. 迷你圓胖黏土小松樹
  const miniTreeBodyGeo = trackGeo(new THREE.ConeGeometry(0.34, 0.86, 16));
  const miniTreeBaseGeo = trackGeo(new THREE.SphereGeometry(0.32, 14, 10));
  const miniTreePos = [
    [0.1, 6.25, 1.08],
    [1.85, 2.55, 0.92],
    [-2.45, 2.4, 0.88],
    [-4.3, 4.4, 0.95],
    [4.45, 4.2, 0.85],
    [-4.9, -2.1, 0.9],
    [4.35, -3.15, 0.92]
  ];
  miniTreePos.forEach(([mx, mz, scale], idx) => {
    const mt = new THREE.Group();
    const mat = pineMats[idx % 3];
    const bulb = new THREE.Mesh(miniTreeBaseGeo, mat);
    bulb.scale.set(1, 0.72, 1);
    bulb.position.y = 0.26;
    bulb.castShadow = true;
    const cone = new THREE.Mesh(miniTreeBodyGeo, mat);
    cone.position.y = 0.62;
    cone.castShadow = true;
    mt.add(bulb, cone);
    mt.scale.setScalar(scale);
    mt.position.set(mx, 0.28, mz);
    propsGroup.add(mt);
  });

  root.add(propsGroup);

  // =========================================================================
  // 7. 蓬鬆手捏紙黏土雲朵群（刷動降雪互動）
  // =========================================================================
  const cloudsGroup = new THREE.Group();
  const cloudMat = clay('#e9ecf6', { roughness: 0.94, bumpScale: 0.02 });
  const cloudCenters = [
    { pos: [-6.1, 6.2, -1.8], scale: 1.02 },
    { pos: [6.4, 6.2, -1.6], scale: 1.0 },
    { pos: [-5.6, 4.9, 2.3], scale: 0.92 },
    { pos: [5.9, 4.7, 2.4], scale: 0.84 }
  ];
  const cloudPuffSpecs = [
    [0, 0, 0, 0.96],
    [-0.78, -0.1, 0.14, 0.68],
    [0.82, -0.06, -0.1, 0.74],
    [0.18, 0.36, -0.08, 0.62],
    [-0.36, 0.28, 0.18, 0.56],
    [0.45, -0.16, 0.32, 0.52]
  ];

  cloudCenters.forEach((cfg, idx) => {
    const cluster = new THREE.Group();
    cluster.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
    cluster.scale.setScalar(cfg.scale);
    cluster.userData.cloudIndex = idx;
    cloudPuffSpecs.forEach(([px, py, pz, r]) => {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.position.set(px, py, pz);
      m.scale.set(r * 1.08, r * 0.86, r * 0.98);
      m.castShadow = true;
      cluster.add(m);
    });
    cloudsGroup.add(cluster);
    pickables.push(cluster);
  });
  root.add(cloudsGroup);

  // =========================================================================
  // 8. 擬真紙黏土聖誕老公公、復古彎曲雪橇與雙馴鹿隊列
  // =========================================================================
  const santaSleighGroup = new THREE.Group();
  santaSleighGroup.name = 'SantaSleighRig';
  santaSleighGroup.position.set(4.35, 5.4, 1.85);
  santaSleighGroup.rotation.set(0.05, -1.18, 0.03);

  const sleighRedMat = clay('#b83c48', { roughness: 0.74, bumpScale: 0.02 });
  const sleighDeepRedMat = clay('#8f2b36', { roughness: 0.78, bumpScale: 0.022 });
  const reindeerBodyMat = clay('#916346', { roughness: 0.85, bumpScale: 0.024 });
  const reindeerLightMat = clay('#d9bfa6', { roughness: 0.88, bumpScale: 0.02 });
  const reindeerHoofMat = clay('#3f2d26', { roughness: 0.78 });
  const skinMat = clay('#f7d2b8', { roughness: 0.82, bumpScale: 0.015 });
  const cheekMat = clay('#eba09e', { roughness: 0.84, noBump: true });
  const sackMat = clay('#a67c58', { roughness: 0.9, bumpScale: 0.03 });
  const beltMat = clay('#2d313c', { roughness: 0.7 });

  const sleighSideShape = new THREE.Shape();
  sleighSideShape.moveTo(-0.78, 0.0);
  sleighSideShape.lineTo(0.62, 0.0);
  sleighSideShape.quadraticCurveTo(0.92, 0.04, 0.96, 0.36);
  sleighSideShape.quadraticCurveTo(0.95, 0.54, 0.78, 0.52);
  sleighSideShape.quadraticCurveTo(0.66, 0.48, 0.62, 0.34);
  sleighSideShape.quadraticCurveTo(0.28, 0.24, -0.34, 0.28);
  sleighSideShape.quadraticCurveTo(-0.56, 0.34, -0.68, 0.66);
  sleighSideShape.quadraticCurveTo(-0.76, 0.74, -0.88, 0.66);
  sleighSideShape.quadraticCurveTo(-0.92, 0.3, -0.78, 0.0);

  const sleighSideGeo = trackGeo(
    new THREE.ExtrudeGeometry(sleighSideShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 4,
      curveSegments: 14
    })
  );
  sleighSideGeo.rotateY(-Math.PI / 2);

  const sleighRig = new THREE.Group();
  sleighRig.position.set(0, 0, -0.68);

  [-0.44, 0.44].forEach((sx) => {
    const sidePanel = new THREE.Mesh(sleighSideGeo, sleighRedMat);
    sidePanel.position.set(sx + (sx > 0 ? 0.05 : -0.05), -0.02, 0);
    sidePanel.castShadow = true;
    sidePanel.receiveShadow = true;
    sleighRig.add(sidePanel);
  });

  const sleighFloor = new THREE.Mesh(
    trackGeo(createRoundedBoxGeometry(0.9, 0.16, 1.46, 0.06, 4)),
    sleighDeepRedMat
  );
  sleighFloor.position.set(0, 0.06, -0.04);
  sleighFloor.castShadow = true;
  sleighRig.add(sleighFloor);

  const sleighFrontDash = new THREE.Mesh(
    trackGeo(createRoundedBoxGeometry(0.92, 0.42, 0.18, 0.07, 4)),
    sleighRedMat
  );
  sleighFrontDash.position.set(0, 0.26, 0.78);
  sleighFrontDash.rotation.x = 0.28;
  sleighRig.add(sleighFrontDash);

  const sleighBackrest = new THREE.Mesh(
    trackGeo(createRoundedBoxGeometry(0.92, 0.62, 0.18, 0.08, 4)),
    sleighRedMat
  );
  sleighBackrest.position.set(0, 0.38, -0.74);
  sleighBackrest.rotation.x = -0.22;
  sleighRig.add(sleighBackrest);

  const seatCushion = new THREE.Mesh(
    trackGeo(createRoundedBoxGeometry(0.78, 0.16, 0.52, 0.07, 4)),
    clay('#6e2531', { roughness: 0.85 })
  );
  seatCushion.position.set(0, 0.2, 0.06);
  sleighRig.add(seatCushion);

  const dashTrim = new THREE.Mesh(
    trackGeo(new THREE.CapsuleGeometry(0.05, 0.84, 6, 10)),
    goldClayMat
  );
  dashTrim.rotation.z = Math.PI / 2;
  dashTrim.position.set(0, 0.48, 0.84);
  sleighRig.add(dashTrim);

  const runnerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.26, -0.84),
    new THREE.Vector3(0, -0.28, 0.0),
    new THREE.Vector3(0, -0.24, 0.72),
    new THREE.Vector3(0, -0.06, 1.06),
    new THREE.Vector3(0, 0.18, 1.14),
    new THREE.Vector3(0, 0.24, 0.98)
  ]);
  const runnerTubeGeo = trackGeo(new THREE.TubeGeometry(runnerCurve, 28, 0.042, 8, false));
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.28, 8));
  [-0.38, 0.38].forEach((rx) => {
    const runner = new THREE.Mesh(runnerTubeGeo, goldClayMat);
    runner.position.x = rx;
    runner.castShadow = true;
    sleighRig.add(runner);
    [-0.48, 0.42].forEach((sz) => {
      const strut = new THREE.Mesh(strutGeo, goldClayMat);
      strut.position.set(rx, -0.12, sz);
      sleighRig.add(strut);
    });
  });

  const sleighLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 10, 10)), lampBulbSharedMat);
  sleighLantern.position.set(0, 0.46, 0.98);
  const sleighLanternCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.1, 10)), goldClayMat);
  sleighLanternCap.position.set(0, 0.56, 0.98);
  const sleighLanternHalo = new THREE.Sprite(sleighLampGlowMat);
  sleighLanternHalo.position.set(0, 0.46, 0.98);
  sleighLanternHalo.scale.set(0.95, 0.95, 1);
  sleighRig.add(sleighLantern, sleighLanternCap, sleighLanternHalo);

  const sackBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 16, 14)), sackMat);
  sackBody.scale.set(1.08, 0.98, 0.92);
  sackBody.position.set(-0.04, 0.44, -0.44);
  sackBody.castShadow = true;
  const sackTie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.14, 0.036, 8, 14)), sleighRedMat);
  sackTie.rotation.x = Math.PI / 2;
  sackTie.position.set(-0.04, 0.74, -0.44);
  const sackTop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.18, 0.18, 12)), sackMat);
  sackTop.rotation.x = Math.PI;
  sackTop.position.set(-0.04, 0.82, -0.44);
  sleighRig.add(sackBody, sackTie, sackTop);

  // 雪橇上裝飾小禮盒
  const createStaticMiniGift = (size, colorHex, ribbonMat) => {
    const mg = new THREE.Group();
    const b = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(size, size * 0.86, size, size * 0.12, 3)), clay(colorHex, { roughness: 0.78 }));
    b.position.y = size * 0.43;
    const r1 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(size + 0.02, size * 0.88, size * 0.22, 0.015, 2)), ribbonMat);
    r1.position.y = size * 0.44;
    const r2 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(size * 0.22, size * 0.88, size + 0.02, 0.015, 2)), ribbonMat);
    r2.position.y = size * 0.44;
    mg.add(b, r1, r2);
    return mg;
  };
  const miniGift1 = createStaticMiniGift(0.24, '#546e9c', giftRibbonMatGold);
  miniGift1.position.set(0.24, 0.34, -0.46);
  miniGift1.rotation.set(0.14, 0.4, -0.18);
  const miniGift2 = createStaticMiniGift(0.2, '#4b7a6f', giftRibbonMatCream);
  miniGift2.position.set(-0.26, 0.38, -0.34);
  miniGift2.rotation.set(-0.1, -0.35, 0.2);
  sleighRig.add(miniGift1, miniGift2);

  // 紙黏土聖誕老公公
  const santaChar = new THREE.Group();
  santaChar.position.set(0, 0.3, 0.12);

  const santaBelly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.29, 18, 14)), sleighRedMat);
  santaBelly.scale.set(1.06, 1.02, 0.96);
  santaBelly.position.y = 0.22;
  santaBelly.castShadow = true;

  const furTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.26, 0.055, 10, 18)), snowMat);
  furTrim.rotation.x = Math.PI / 2;
  furTrim.position.y = 0.04;

  const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.285, 0.042, 8, 18)), beltMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.19;
  const buckle = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.12, 0.1, 0.05, 0.015, 2)), goldClayMat);
  buckle.position.set(0, 0.19, 0.295);

  const santaHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 18, 14)), skinMat);
  santaHead.position.set(0, 0.59, 0.02);
  santaHead.castShadow = true;

  const santaNose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 10)), cheekMat);
  santaNose.position.set(0, 0.59, 0.215);
  [-0.085, 0.085].forEach((cx) => {
    const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 10, 10)), cheekMat);
    cheek.scale.set(1.15, 0.8, 0.6);
    cheek.position.set(cx, 0.555, 0.175);
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), darkIronMat);
    eye.position.set(cx * 0.72, 0.635, 0.192);
    santaChar.add(cheek, eye);
  });

  const beardPuffs = [
    [0, 0.45, 0.19, 0.12],
    [-0.1, 0.49, 0.16, 0.095],
    [0.1, 0.49, 0.16, 0.095],
    [-0.06, 0.39, 0.18, 0.095],
    [0.06, 0.39, 0.18, 0.095],
    [-0.07, 0.535, 0.21, 0.058],
    [0.07, 0.535, 0.21, 0.058]
  ];
  beardPuffs.forEach(([bx, by, bz, br]) => {
    const bp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(br, 12, 10)), snowMat);
    bp.position.set(bx, by, bz);
    santaChar.add(bp);
  });

  const hatBrimSanta = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.06, 10, 18)), snowMat);
  hatBrimSanta.rotation.x = Math.PI / 2 - 0.16;
  hatBrimSanta.position.set(0, 0.73, 0.0);
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.74, 0.0),
    new THREE.Vector3(0.04, 0.94, -0.06),
    new THREE.Vector3(0.14, 1.0, -0.18),
    new THREE.Vector3(0.22, 0.9, -0.28)
  ]);
  const hatBodySanta = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(hatCurve, 16, 0.11, 12, false)), sleighRedMat);
  hatBodySanta.castShadow = true;
  const hatPomSanta = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 12, 10)), snowMat);
  hatPomSanta.position.set(0.24, 0.88, -0.3);

  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.075, 0.22, 6, 10));
  const mittenGeo = trackGeo(new THREE.SphereGeometry(0.082, 10, 10));
  const leftArm = new THREE.Mesh(armGeo, sleighRedMat);
  leftArm.position.set(0.27, 0.3, 0.14);
  leftArm.rotation.set(0.95, 0, -0.35);
  const leftMitten = new THREE.Mesh(mittenGeo, snowMat);
  leftMitten.position.set(0.32, 0.34, 0.32);

  const rightArm = new THREE.Mesh(armGeo, sleighRedMat);
  rightArm.position.set(-0.3, 0.44, 0.08);
  rightArm.rotation.set(0.3, 0, 0.85);
  const rightMitten = new THREE.Mesh(mittenGeo, snowMat);
  rightMitten.position.set(-0.44, 0.56, 0.14);

  santaChar.add(
    santaBelly,
    furTrim,
    belt,
    buckle,
    santaHead,
    santaNose,
    hatBrimSanta,
    hatBodySanta,
    hatPomSanta,
    leftArm,
    leftMitten,
    rightArm,
    rightMitten
  );
  sleighRig.add(santaChar);
  santaSleighGroup.add(sleighRig);

  // 可愛紙黏土雙馴鹿
  const deerLegGeo = trackGeo(new THREE.CapsuleGeometry(0.052, 0.18, 6, 8));
  const deerHoofGeo = trackGeo(new THREE.SphereGeometry(0.056, 8, 8));
  const antlerStemGeo = trackGeo(new THREE.CapsuleGeometry(0.022, 0.19, 5, 8));
  const antlerForkGeo = trackGeo(new THREE.CapsuleGeometry(0.017, 0.1, 5, 8));

  function buildClayReindeer(isRudolph) {
    const deer = new THREE.Group();

    const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.18, 0.32, 8, 14)), reindeerBodyMat);
    body.rotation.x = Math.PI / 2;
    body.position.y = 0.24;
    body.castShadow = true;

    const belly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.145, 12, 10)), reindeerLightMat);
    belly.scale.set(0.88, 0.72, 1.38);
    belly.position.set(0, 0.16, 0.02);

    const tail = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 10)), snowMat);
    tail.position.set(0, 0.32, -0.32);

    const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.095, 0.18, 6, 10)), reindeerBodyMat);
    neck.position.set(0, 0.39, 0.24);
    neck.rotation.x = 0.42;

    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 16, 12)), reindeerBodyMat);
    head.scale.set(0.95, 0.92, 1.15);
    head.position.set(0, 0.54, 0.36);
    head.castShadow = true;

    const snout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 12, 10)), reindeerLightMat);
    snout.scale.set(1.0, 0.84, 1.1);
    snout.position.set(0, 0.5, 0.51);

    const noseMat = isRudolph
      ? clay('#ea4343', { roughness: 0.38, noBump: true, emissive: '#ff4242', emissiveIntensity: 0.95 })
      : reindeerHoofMat;
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(isRudolph ? 0.056 : 0.044, 10, 10)), noseMat);
    nose.position.set(0, 0.53, 0.62);

    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.115, 0.036, 8, 16)), sleighRedMat);
    collar.rotation.x = Math.PI / 2 - 0.35;
    collar.position.set(0, 0.38, 0.25);
    const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 10)), goldClayMat);
    bell.position.set(0, 0.3, 0.34);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 10, 8)), reindeerBodyMat);
      ear.scale.set(1.35, 0.62, 0.72);
      ear.position.set(side * 0.16, 0.62, 0.3);
      ear.rotation.z = side * 0.38;

      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.025, 8, 8)), darkIronMat);
      eye.position.set(side * 0.088, 0.585, 0.485);

      const antlerGroup = new THREE.Group();
      antlerGroup.position.set(side * 0.08, 0.66, 0.32);
      const stem = new THREE.Mesh(antlerStemGeo, goldClayMat);
      stem.position.set(side * 0.05, 0.11, -0.02);
      stem.rotation.z = -side * 0.36;
      stem.rotation.x = -0.2;
      const fork = new THREE.Mesh(antlerForkGeo, goldClayMat);
      fork.position.set(side * 0.1, 0.14, 0.05);
      fork.rotation.z = -side * 0.1;
      fork.rotation.x = 0.55;
      antlerGroup.add(stem, fork);

      deer.add(ear, eye, antlerGroup);
    });

    const legSpecs = [
      { x: -0.1, z: 0.18, rx: -0.58 },
      { x: 0.1, z: 0.18, rx: -0.34 },
      { x: -0.1, z: -0.18, rx: 0.55 },
      { x: 0.1, z: -0.18, rx: 0.35 }
    ];
    legSpecs.forEach((ls) => {
      const legWrap = new THREE.Group();
      legWrap.position.set(ls.x, 0.15, ls.z);
      legWrap.rotation.x = ls.rx;
      const leg = new THREE.Mesh(deerLegGeo, reindeerBodyMat);
      leg.position.y = -0.1;
      const hoof = new THREE.Mesh(deerHoofGeo, reindeerHoofMat);
      hoof.position.y = -0.22;
      legWrap.add(leg, hoof);
      deer.add(legWrap);
    });

    deer.add(body, belly, tail, neck, head, snout, nose, collar, bell);
    return deer;
  }

  const rudolphDeer = buildClayReindeer(true);
  rudolphDeer.position.set(-0.28, -0.04, 1.32);
  const buddyDeer = buildClayReindeer(false);
  buddyDeer.position.set(0.32, -0.08, 0.96);
  santaSleighGroup.add(rudolphDeer, buddyDeer);

  [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, 0.44, 0.18),
      new THREE.Vector3(-0.26, 0.24, 0.85),
      new THREE.Vector3(-0.28, 0.34, 1.54)
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, 0.52, -0.24),
      new THREE.Vector3(0.3, 0.26, 0.58),
      new THREE.Vector3(0.32, 0.3, 1.18)
    ])
  ].forEach((curve) => {
    const reinTube = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 18, 0.018, 6, false)),
      goldClayMat
    );
    santaSleighGroup.add(reinTube);
  });

  tagObject(santaSleighGroup, 'santa');
  root.add(santaSleighGroup);
  pickables.push(santaSleighGroup);

  // =========================================================================
  // 9. 互動控制 API、每幀動畫更新與資源完整釋放
  // =========================================================================
  const toggleHouseLight = (houseId) => {
    const ctrl = houseControllers[houseId];
    if (!ctrl) return null;
    ctrl.isLit = !ctrl.isLit;
    applyHouseLightVisual(ctrl);
    return ctrl.isLit;
  };

  const toggleLampLight = (lampId) => {
    const ctrl = lampControllers[lampId];
    if (!ctrl) return null;
    ctrl.isLit = !ctrl.isLit;
    applyLampLightVisual(ctrl);
    return ctrl.isLit;
  };

  const setAllLights = (isLit) => {
    const target = Boolean(isLit);
    houseControllers.forEach((c) => {
      c.isLit = target;
      applyHouseLightVisual(c);
    });
    lampControllers.forEach((c) => {
      c.isLit = target;
      applyLampLightVisual(c);
    });
  };

  const toggleGift = (giftId) => {
    const ctrl = giftControllers[giftId];
    if (!ctrl) return null;
    ctrl.isOpen = !ctrl.isOpen;
    if (ctrl.isOpen) {
      ctrl.toy.visible = true;
    }
    return { isOpen: ctrl.isOpen, toyType: ctrl.toyType };
  };

  const resetAllGifts = () => {
    giftControllers.forEach((c) => {
      c.isOpen = false;
    });
  };

  const setTrainConfig = (cfg = {}) => {
    if (cfg.carCount !== undefined) {
      const nextCount = Math.min(Math.max(Math.round(Number(cfg.carCount)), 2), 6);
      if (nextCount !== trainState.carCount) {
        rebuildHsrTrain(nextCount);
      }
    }
    if (cfg.direction === 'cw' || cfg.direction === 'ccw') {
      trainState.direction = cfg.direction;
    }
    if (cfg.speed !== undefined) {
      trainState.speed = Math.min(Math.max(Number(cfg.speed), 0.08), 0.95);
    }
    positionHsrCars();
  };

  const pulseStar = () => {
    starPulseTimer = 0.5;
  };

  const setTreeBlinkMode = (mode) => {
    if (['twinkle', 'chase', 'pulse', 'party'].includes(mode)) {
      treeBlinkMode = mode;
    }
  };

  const setTaipei101BlinkMode = (mode) => {
    if (['twinkle', 'chase', 'pulse', 'party'].includes(mode)) {
      taipei101BlinkMode = mode;
    }
  };

  const shakeTree = () => {
    treeShakeTimer = 0.8;
    // 點擊聖誕樹觸發 6 秒閃爍秀，結束後平滑恢復柔和常亮
    treeBlinkTimer = 6.0;
  };

  const triggerTaipei101Show = (duration = 6.5) => {
    const t101Ctrl = houseControllers.find((c) => c.isTaipei101);
    if (t101Ctrl && !t101Ctrl.isLit) {
      t101Ctrl.isLit = true;
      applyHouseLightVisual(t101Ctrl);
    }
    taipei101BlinkTimer = Math.max(taipei101BlinkTimer, duration);
  };

  const anchors = {
    treeTop: new THREE.Vector3(0, 5.1, 0),
    taipei101Top: taipei101Anchor,
    cloudsGroup,
    santaSleighGroup,
    townCenter: new THREE.Vector3(0, 1.35, 0)
  };

  const update = (elapsed, dt) => {
    // 多節橘白高鐵列車沿軌道依設定方向與速度平順行駛
    const dirSign = trainState.direction === 'ccw' ? -1 : 1;
    trainState.angle += dirSign * trainState.speed * dt;
    positionHsrCars();

    // 雲朵輕柔上下漂浮
    cloudsGroup.children.forEach((c, i) => {
      c.position.y = cloudCenters[i].pos[1] + Math.sin(elapsed * 0.75 + i * 1.4) * 0.14;
    });

    // 禮盒蓋子開合與專屬紙黏土玩具彈出動畫
    giftControllers.forEach((ctrl, idx) => {
      const target = ctrl.isOpen ? 1 : 0;
      if (Math.abs(ctrl.progress - target) > 0.002) {
        ctrl.progress = THREE.MathUtils.lerp(ctrl.progress, target, Math.min(dt * 8.5, 1));
      } else {
        ctrl.progress = target;
      }

      // 上蓋向後翻開約 118 度
      ctrl.lidPivot.rotation.x = -ctrl.progress * 2.05;

      if (ctrl.progress > 0.02) {
        ctrl.toy.visible = true;
        // 柔和彈性放大曲線
        const popScale = Math.min(1.08, ctrl.progress * 1.15);
        const settledScale = ctrl.progress > 0.85
          ? THREE.MathUtils.lerp(popScale, 1.0, (ctrl.progress - 0.85) / 0.15)
          : popScale;
        ctrl.toy.scale.setScalar(Math.max(0.001, settledScale));
        const bob = Math.sin(elapsed * 3.1 + idx) * 0.04 * ctrl.progress;
        ctrl.toy.position.y = ctrl.baseH * 0.4 + ctrl.progress * (ctrl.baseH * 0.82) + bob;
        ctrl.toy.rotation.y = elapsed * 0.9 + idx * 0.8;
      } else {
        ctrl.toy.visible = false;
        ctrl.toy.scale.setScalar(0.001);
      }
    });

    // 頂星呼吸光暈與點擊彈跳回饋
    if (starPulseTimer > 0) {
      starPulseTimer = Math.max(0, starPulseTimer - dt);
    }
    const starBoost = starPulseTimer > 0 ? Math.sin((starPulseTimer / 0.5) * Math.PI) * 0.35 : 0;
    const pulse = 0.92 + Math.sin(elapsed * 2.1) * 0.12 + starBoost;
    starHalo.scale.setScalar(2.75 * pulse);
    starMesh.scale.setScalar(1 + starBoost * 0.8);
    starMesh.rotation.y = Math.sin(elapsed * 0.6) * 0.22;

    // 點擊樹身時呈現彈性晃動
    if (treeShakeTimer > 0) {
      treeShakeTimer = Math.max(0, treeShakeTimer - dt);
      const decay = treeShakeTimer / 0.8;
      treeGroup.rotation.z = Math.sin(elapsed * 32) * 0.052 * decay;
      treeGroup.rotation.x = Math.cos(elapsed * 26) * 0.028 * decay;
    } else {
      treeGroup.rotation.z = 0;
      treeGroup.rotation.x = 0;
    }

    // 聖誕樹 36 顆外掛燈珠與柔光光暈 4 模式閃爍控制（6 秒後恢復柔和常亮）
    if (treeBlinkTimer > 0) {
      treeBlinkTimer = Math.max(0, treeBlinkTimer - dt);
      const bulbCount = treeBulbs.length;
      const fadeOut = treeBlinkTimer < 0.8 ? treeBlinkTimer / 0.8 : 1;

      treeBulbs.forEach((b) => {
        let hex = '#ffd26a';
        let level = 0.5;
        if (treeBlinkMode === 'chase') {
          const head = (elapsed * 22) % bulbCount;
          let dist = Math.abs(b.idx - head);
          dist = Math.min(dist, bulbCount - dist);
          level = Math.max(0, 1 - dist / 4.8);
        } else if (treeBlinkMode === 'pulse') {
          level = 0.5 + 0.5 * Math.sin(elapsed * 7.2);
        } else if (treeBlinkMode === 'party') {
          const slot = (b.idx + Math.floor(elapsed * 5.0)) % partyPalette.length;
          hex = partyPalette[slot];
          level = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(elapsed * 12 + b.idx * 1.3));
        } else {
          // 'twinkle'：星光隨機閃爍
          const spark = 0.5 + 0.5 * Math.sin(elapsed * 13.5 + b.idx * 2.37);
          level = spark > 0.58 ? 1.0 : spark * 0.22;
        }

        b.mat.color.set(hex);
        b.mat.emissive.set(hex);
        b.mat.emissiveIntensity = THREE.MathUtils.lerp(1.05, 0.08 + level * 2.9, fadeOut);
        b.haloMat.color.set(hex);
        b.haloMat.opacity = THREE.MathUtils.lerp(0.45, 0.06 + level * 0.92, fadeOut);
        const s = THREE.MathUtils.lerp(0.42, 0.26 + level * 0.82, fadeOut);
        b.halo.scale.set(s, s, 1);
      });

      if (treeBlinkTimer === 0) {
        treeBulbs.forEach((b) => {
          b.mat.color.set('#fff6cc');
          b.mat.emissive.set('#ffd26a');
          b.mat.emissiveIntensity = 1.05;
          b.haloMat.color.set('#ffe08a');
          b.haloMat.opacity = 0.45;
          b.halo.scale.set(0.42, 0.42, 1);
        });
      }
    }

    // 台北 101 共 7 層獨立樓層燈帶 4 模式閃爍秀（與聖誕樹相同設定邏輯）
    if (taipei101BlinkTimer > 0 && taipei101Lit) {
      taipei101BlinkTimer = Math.max(0, taipei101BlinkTimer - dt);
      const floorCount = taipei101Floors.length;
      const fadeOut = taipei101BlinkTimer < 0.8 ? taipei101BlinkTimer / 0.8 : 1;

      taipei101Floors.forEach((f) => {
        let hex = '#ffd26a';
        let level = 0.5;
        if (taipei101BlinkMode === 'chase') {
          const head = (elapsed * 6.5) % floorCount;
          let dist = Math.abs(f.idx - head);
          dist = Math.min(dist, floorCount - dist);
          level = Math.max(0, 1 - dist / 1.85);
        } else if (taipei101BlinkMode === 'pulse') {
          level = 0.5 + 0.5 * Math.sin(elapsed * 6.8);
        } else if (taipei101BlinkMode === 'party') {
          const slot = (f.idx + Math.floor(elapsed * 4.2)) % partyPalette.length;
          hex = partyPalette[slot];
          level = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 10 + f.idx * 1.1));
        } else {
          // 'twinkle'：各樓層星光錯落閃爍
          const spark = 0.5 + 0.5 * Math.sin(elapsed * 11.5 + f.idx * 2.1);
          level = spark > 0.52 ? 1.0 : spark * 0.25;
        }

        f.mat.color.set(hex);
        f.mat.emissive.set(hex);
        f.mat.emissiveIntensity = THREE.MathUtils.lerp(1.1, 0.1 + level * 2.6, fadeOut);
        f.glowMat.color.set(hex);
        f.glowMat.opacity = THREE.MathUtils.lerp(0.34, 0.08 + level * 0.82, fadeOut);
        const w = THREE.MathUtils.lerp(f.baseGlowW, f.baseGlowW * (0.8 + level * 0.9), fadeOut);
        const h = THREE.MathUtils.lerp(0.55, 0.35 + level * 0.65, fadeOut);
        f.glow.scale.set(w, h, 1);
      });

      if (taipei101BlinkTimer === 0) {
        const t101Ctrl = houseControllers.find((c) => c.isTaipei101);
        if (t101Ctrl) applyHouseLightVisual(t101Ctrl);
      }
    }

    // 雙馴鹿輕盈奔跑俯仰與雪橇提燈微閃
    rudolphDeer.position.y = -0.04 + Math.sin(elapsed * 4.2) * 0.065;
    rudolphDeer.rotation.x = Math.cos(elapsed * 4.2) * 0.09;
    buddyDeer.position.y = -0.08 + Math.sin(elapsed * 4.2 + 1.4) * 0.065;
    buddyDeer.rotation.x = Math.cos(elapsed * 4.2 + 1.4) * 0.09;
    sleighLanternHalo.scale.setScalar(0.92 + Math.sin(elapsed * 5.0) * 0.08);
  };

  const dispose = () => {
    scene.remove(root);
    disposableGeometries.forEach((g) => g.dispose());
    disposableMaterials.forEach((m) => m.dispose());
    disposableTextures.forEach((t) => t.dispose());
  };

  return {
    root,
    pickables,
    anchors,
    update,
    dispose,
    toggleHouseLight,
    toggleLampLight,
    setAllLights,
    toggleGift,
    resetAllGifts,
    setTrainConfig,
    setTreeBlinkMode,
    setTaipei101BlinkMode,
    triggerTaipei101Show,
    pulseStar,
    shakeTree
  };
}
