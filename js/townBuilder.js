// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
// 擬真紙黏土 3D 微縮聖誕小鎮建構模組（零外部模型／圖片，全程序化圓角紙黏土造型）
import * as THREE from 'three';
import {
  createClayPalette,
  createPlumpStarGeometry,
  createRoundedBoxGeometry,
  createSoftCircleTexture
} from './clayMaterials.js';

function tagHotspot(object, hotspotKey) {
  object.userData.hotspotKey = hotspotKey;
  object.traverse((child) => {
    child.userData.hotspotKey = hotspotKey;
  });
}

export function buildTown(scene) {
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

  // 共用紙黏土基礎材質
  const snowMat = clay('#f2f6fc', { roughness: 0.93, bumpScale: 0.018 });
  const snowShadowMat = clay('#dce6f5', { roughness: 0.92, bumpScale: 0.016 });
  const rimDarkMat = clay('#2d3756', { roughness: 0.82 });
  const rimMidMat = clay('#4a5882', { roughness: 0.8 });
  const woodMat = clay('#6e4b3c', { roughness: 0.88, bumpScale: 0.028 });
  const darkIronMat = clay('#2f394c', { roughness: 0.62, metalness: 0.18 });
  const frameCreamMat = clay('#f6f1e8', { roughness: 0.86 });
  const goldClayMat = clay('#e8c674', { roughness: 0.52, metalness: 0.18 });
  const warmWinMat = clay('#fff2bf', {
    roughness: 0.45,
    noBump: true,
    emissive: '#ffbd52',
    emissiveIntensity: 0.95
  });
  const lampBulbMat = clay('#fff8d6', {
    roughness: 0.35,
    noBump: true,
    emissive: '#ffd26a',
    emissiveIntensity: 1.45
  });

  // 共用柔光光暈貼圖（頂星與復古路燈）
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
      opacity: 0.88
    })
  );
  const lampGlowMat = trackMat(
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

  // 柔和起伏的積雪圓頂地形（透過細分圓盤頂點位移營造蓬鬆雪堆）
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

  // 中央環狀雪地廣場小徑（微藍白壓雪紋理層次）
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
  // 2. 中央蓬鬆紙黏土聖誕樹（多層手捏葉球 + 纏繞燈串 + 粉彩彩球 + 光暈五角星）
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

  // 內層實心樹身，確保蓬鬆葉球間不漏縫
  const innerCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(1.78, 4.25, 24)),
    pineMats[0]
  );
  innerCone.position.y = 2.68;
  innerCone.castShadow = true;
  innerCone.receiveShadow = true;
  treeGroup.add(innerCone);

  // 多層圓潤黏土葉球（呈現手工揉捏紙黏土聖誕樹的豐滿花瓣輪廓）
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

  // 樹頂圓潤微雪尖端
  const treeTip = new THREE.Mesh(puffGeo, pineMats[3]);
  treeTip.position.set(0, 4.55, 0);
  treeTip.scale.set(0.38, 0.48, 0.38);
  treeTip.castShadow = true;
  treeGroup.add(treeTip);

  // 螺旋金色暖燈串與微型發光燈珠
  const spiralPoints = [];
  const spiralTurns = 3.4;
  const spiralSteps = 72;
  for (let i = 0; i <= spiralSteps; i++) {
    const t = i / spiralSteps;
    const angle = t * Math.PI * 2 * spiralTurns;
    const y = 1.0 + t * 3.45;
    const r = THREE.MathUtils.lerp(2.02, 0.42, t);
    spiralPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
  }
  const garlandCurve = new THREE.CatmullRomCurve3(spiralPoints);
  const garlandMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(garlandCurve, 96, 0.028, 8, false)),
    goldClayMat
  );
  treeGroup.add(garlandMesh);

  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 10));
  const fairyBulbs = [];
  for (let i = 2; i < 32; i++) {
    const pt = garlandCurve.getPointAt(i / 33);
    const bulb = new THREE.Mesh(bulbGeo, lampBulbMat);
    bulb.position.copy(pt).multiplyScalar(1.02);
    bulb.position.y = pt.y;
    treeGroup.add(bulb);
    fairyBulbs.push(bulb);
  }

  // 手捏粉彩與霧金裝飾彩球
  const baubleGeo = trackGeo(new THREE.SphereGeometry(0.145, 14, 12));
  const baubleMats = [
    clay('#e6c26b', { roughness: 0.48, metalness: 0.14 }),
    clay('#d97a73', { roughness: 0.72 }),
    clay('#f4ece0', { roughness: 0.78 }),
    clay('#8ab6c9', { roughness: 0.72 })
  ];
  const baubleRows = [
    { y: 1.32, r: 1.92, n: 8 },
    { y: 2.08, r: 1.54, n: 7 },
    { y: 2.82, r: 1.14, n: 6 },
    { y: 3.52, r: 0.78, n: 4 }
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

  // 圓潤五角黏土頂星 + 柔和光暈精靈
  const starMat = clay('#fff2ba', {
    roughness: 0.42,
    noBump: true,
    emissive: '#ffd86b',
    emissiveIntensity: 1.15
  });
  const starMesh = new THREE.Mesh(trackGeo(createPlumpStarGeometry(0.46, 0.22, 0.12)), starMat);
  starMesh.position.set(0, 5.18, 0);
  treeGroup.add(starMesh);

  const starHalo = new THREE.Sprite(starGlowMat);
  starHalo.position.set(0, 5.18, 0);
  starHalo.scale.set(2.9, 2.9, 1);
  treeGroup.add(starHalo);

  const starLight = new THREE.PointLight('#ffe094', 2.2, 11, 1.6);
  starLight.position.set(0, 5.3, 0);
  treeGroup.add(starLight);

  tagHotspot(treeGroup, 'tree');
  root.add(treeGroup);
  pickables.push(treeGroup);

  // =========================================================================
  // 3. 紙黏土小屋建構器（圓角牆身、厚積雪斜屋頂／莓果雪頂、煙囪、十字暖窗、大門）
  // =========================================================================
  const sharedChimneyGeo = trackGeo(createRoundedBoxGeometry(0.28, 0.56, 0.28, 0.05, 4));
  const sharedChimneySnowGeo = trackGeo(createRoundedBoxGeometry(0.35, 0.14, 0.35, 0.05, 4));
  const sharedDoorGeo = trackGeo(createRoundedBoxGeometry(0.34, 0.56, 0.08, 0.05, 4));
  const sharedWinFrameGeo = trackGeo(createRoundedBoxGeometry(0.42, 0.42, 0.08, 0.04, 3));
  const sharedWinGlassGeo = trackGeo(new THREE.BoxGeometry(0.33, 0.33, 0.06));
  const sharedMullionVGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.35, 0.095));
  const sharedMullionHGeo = trackGeo(new THREE.BoxGeometry(0.35, 0.036, 0.095));
  const sharedSillGeo = trackGeo(createRoundedBoxGeometry(0.48, 0.07, 0.12, 0.025, 3));

  function createWindowUnit() {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(sharedWinFrameGeo, frameCreamMat);
    const glass = new THREE.Mesh(sharedWinGlassGeo, warmWinMat);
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

  function buildClayCottage(spec) {
    const group = new THREE.Group();
    const w = spec.w || 1.65;
    const h = spec.h || 1.15;
    const d = spec.d || 1.38;

    const wallMat = clay(spec.wallColor, { roughness: 0.88, bumpScale: 0.024 });
    const trimMat = clay(spec.trimColor || '#465268', { roughness: 0.84 });

    // 地基石階
    const plinth = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(w + 0.14, 0.18, d + 0.14, 0.06, 4)),
      snowShadowMat
    );
    plinth.position.y = 0.09;
    plinth.receiveShadow = true;
    group.add(plinth);

    // 圓角黏土牆體
    const body = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(w, h, d, 0.1, 4)),
      wallMat
    );
    body.position.y = 0.16 + h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    if (spec.style === 'berry-dome') {
      // 參考圖左右兩側的圓滾滾莓果雪頂小屋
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

      // 厚實圓潤的白雪霜帽（自然覆蓋於莓果圓頂上方）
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
      // 經典厚積雪雙坡人字屋頂（帶圓角雪簷與山牆）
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

      // 屋脊圓潤積雪條
      const ridge = new THREE.Mesh(
        trackGeo(new THREE.CapsuleGeometry(0.11, d + 0.18, 6, 12)),
        snowMat
      );
      ridge.rotation.x = Math.PI / 2;
      ridge.position.set(0, 0.16 + h + roofH + 0.04, 0);
      ridge.castShadow = true;
      group.add(ridge);

      // 屋簷深色陰影裝飾邊
      const eaveTrimGeo = trackGeo(createRoundedBoxGeometry(0.1, 0.08, d + 0.24, 0.03, 3));
      [-1, 1].forEach((side) => {
        const eave = new THREE.Mesh(eaveTrimGeo, underRoofMat);
        eave.position.set(side * (w * 0.54), 0.16 + h + 0.02, 0);
        group.add(eave);
      });

      // 圓角小煙囪 + 雪蓋
      const chimGroup = new THREE.Group();
      const chim = new THREE.Mesh(sharedChimneyGeo, clay(spec.chimneyColor || '#8c5358', { roughness: 0.86 }));
      chim.castShadow = true;
      const chimSnow = new THREE.Mesh(sharedChimneySnowGeo, snowMat);
      chimSnow.position.y = 0.28;
      chimGroup.add(chim, chimSnow);
      chimGroup.position.set(w * 0.26, 0.16 + h + roofH * 0.72, -d * 0.22);
      group.add(chimGroup);
    }

    // 正面大門
    const door = new THREE.Mesh(sharedDoorGeo, trimMat);
    door.position.set(spec.doorOffsetX ?? 0, 0.16 + 0.29, d * 0.5 + 0.02);
    group.add(door);

    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.035, 8, 8)), goldClayMat);
    knob.position.set((spec.doorOffsetX ?? 0) + 0.1, 0.16 + 0.29, d * 0.5 + 0.075);
    group.add(knob);

    // 正面與側面十字暖光窗
    const frontWins = spec.frontWinXs || [-0.46, 0.46];
    frontWins.forEach((wx) => {
      const win = createWindowUnit();
      win.position.set(wx, 0.16 + h * 0.52, d * 0.5 + 0.02);
      group.add(win);
    });

    if (spec.atticWindow && spec.style !== 'berry-dome') {
      const atticWin = createWindowUnit();
      atticWin.scale.setScalar(0.68);
      atticWin.position.set(0, 0.16 + h + 0.26, d * 0.5 + 0.02);
      group.add(atticWin);
    }

    [-1, 1].forEach((side) => {
      const sideWin = createWindowUnit();
      sideWin.position.set(side * (w * 0.5 + 0.02), 0.16 + h * 0.52, 0);
      sideWin.rotation.y = (side * Math.PI) / 2;
      group.add(sideWin);
    });

    return group;
  }

  // 環形 6 棟粉彩黏土小屋（色彩配置致敬參考圖：粉藍、鼠尾草綠、莓果紫、奶油雪頂、薰衣草紫）
  const cottagesGroup = new THREE.Group();
  const cottageSpecs = [
    { angle: 1.48, radius: 5.2, wallColor: '#6f82a8', trimColor: '#2c4a52', roofColor: '#4c5b7a', atticWindow: true, doorOffsetX: 0, frontWinXs: [-0.48, 0.48] },
    { angle: 2.34, radius: 5.25, wallColor: '#7f927d', trimColor: '#4c5c4a', roofColor: '#566454', doorOffsetX: -0.42, frontWinXs: [0.28] },
    { angle: 0.66, radius: 5.2, wallColor: '#9c6389', trimColor: '#57334c', roofColor: '#693f5d', doorOffsetX: 0.42, frontWinXs: [-0.28] },
    { angle: 3.16, radius: 5.25, wallColor: '#cbb6a5', trimColor: '#693c47', roofColor: '#7d3a4b', style: 'berry-dome', w: 1.52, h: 1.05, d: 1.32, doorOffsetX: -0.35, frontWinXs: [0.3] },
    { angle: -0.18, radius: 5.25, wallColor: '#baa799', trimColor: '#643844', roofColor: '#7e3c4c', style: 'berry-dome', w: 1.5, h: 1.05, d: 1.3, doorOffsetX: 0.35, frontWinXs: [-0.3] },
    { angle: 4.02, radius: 5.25, wallColor: '#9386ab', trimColor: '#4f4666', roofColor: '#625878', doorOffsetX: -0.38, frontWinXs: [0.32] }
  ];

  cottageSpecs.forEach((spec) => {
    const cottage = buildClayCottage(spec);
    const x = Math.cos(spec.angle) * spec.radius;
    const z = Math.sin(spec.angle) * spec.radius;
    cottage.position.set(x, 0.24, z);
    // 正面朝外或朝前微轉，讓觀眾從 3/4 視角看到滿滿溫暖窗景
    cottage.lookAt(x * 2, 0.24, z * 2);
    cottagesGroup.add(cottage);
  });
  tagHotspot(cottagesGroup, 'windows');
  root.add(cottagesGroup);
  pickables.push(cottagesGroup);

  // =========================================================================
  // 4. 板橋雙鐵黏土車站主館 + 環島雙鐵微縮軌道與圓潤黏土列車（station 彩蛋）
  // =========================================================================
  const stationGroup = new THREE.Group();
  const stAngle = -1.1;
  const stR = 5.15;
  const stX = Math.cos(stAngle) * stR;
  const stZ = Math.sin(stAngle) * stR;

  const stationPavilion = buildClayCottage({
    wallColor: '#a66270',
    trimColor: '#4e2f38',
    roofColor: '#69404b',
    w: 2.05,
    h: 1.24,
    d: 1.48,
    roofH: 0.82,
    atticWindow: true,
    doorOffsetX: 0,
    frontWinXs: [-0.58, 0.58]
  });
  // 車站山牆小圓鐘
  const clockDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 20)), frameCreamMat);
  clockDisc.rotation.x = Math.PI / 2;
  clockDisc.position.set(0, 1.88, 0.78);
  stationPavilion.add(clockDisc);
  const clockRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.18, 0.03, 10, 20)), goldClayMat);
  clockRim.position.set(0, 1.88, 0.8);
  stationPavilion.add(clockRim);

  stationPavilion.position.set(stX, 0.24, stZ);
  stationPavilion.lookAt(0, 0.24, 0);
  stationGroup.add(stationPavilion);

  // 環狀紙黏土雙鐵微縮軌道（沿廣場內環 radius = 3.38）
  const trackRadius = 3.38;
  const railOuter = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(trackRadius + 0.16, 0.032, 10, 72)),
    clay('#8d9bb0', { roughness: 0.58, metalness: 0.28 })
  );
  railOuter.rotation.x = Math.PI / 2;
  railOuter.position.y = 0.385;
  stationGroup.add(railOuter);

  const railInner = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(trackRadius - 0.16, 0.032, 10, 72)),
    clay('#8d9bb0', { roughness: 0.58, metalness: 0.28 })
  );
  railInner.rotation.x = Math.PI / 2;
  railInner.position.y = 0.385;
  stationGroup.add(railInner);

  const sleeperGeo = trackGeo(createRoundedBoxGeometry(0.46, 0.05, 0.1, 0.015, 2));
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const sleeper = new THREE.Mesh(sleeperGeo, woodMat);
    sleeper.position.set(Math.cos(a) * trackRadius, 0.365, Math.sin(a) * trackRadius);
    sleeper.rotation.y = -a;
    stationGroup.add(sleeper);
  }

  // 建立圓潤黏土迷你列車（高鐵白橘流線 & 台鐵藍金）
  function buildClayTrain(bodyHex, stripeHex, isBullet) {
    const train = new THREE.Group();
    const bodyMat = clay(bodyHex, { roughness: 0.72 });
    const stripeMat = clay(stripeHex, { roughness: 0.68 });
    const winDarkMat = clay('#273247', { roughness: 0.55 });

    const car = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.46, 0.38, 1.28, 0.11, 4)), bodyMat);
    car.position.y = 0.24;
    car.castShadow = true;
    train.add(car);

    const stripe = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.48, 0.08, 1.24, 0.03, 3)), stripeMat);
    stripe.position.y = 0.17;
    train.add(stripe);

    if (isBullet) {
      const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.21, 14, 12)), bodyMat);
      nose.scale.set(1, 0.82, 1.35);
      nose.position.set(0, 0.22, 0.62);
      nose.castShadow = true;
      train.add(nose);
    }

    // 側窗與暖黃頭燈
    const sideWinGeo = trackGeo(createRoundedBoxGeometry(0.48, 0.11, 0.22, 0.025, 2));
    [-0.32, 0, 0.32].forEach((wz) => {
      const sw = new THREE.Mesh(sideWinGeo, winDarkMat);
      sw.position.set(0, 0.29, wz);
      train.add(sw);
    });

    const headLightGeo = trackGeo(new THREE.SphereGeometry(0.045, 8, 8));
    [-0.11, 0.11].forEach((lx) => {
      const hl = new THREE.Mesh(headLightGeo, lampBulbMat);
      hl.position.set(lx, 0.2, isBullet ? 0.85 : 0.65);
      train.add(hl);
    });

    return train;
  }

  const hsrTrain = buildClayTrain('#f1f5f9', '#d97757', true);
  const traTrain = buildClayTrain('#4c6386', '#e2c07d', false);
  stationGroup.add(hsrTrain, traTrain);

  tagHotspot(stationGroup, 'station');
  root.add(stationGroup);
  pickables.push(stationGroup);

  // =========================================================================
  // 5. 緞帶蝴蝶結紙黏土禮盒群（圍繞中央聖誕樹與廣場，gifts 彩蛋）
  // =========================================================================
  const giftsGroup = new THREE.Group();
  const giftRibbonMatGold = clay('#f2d07a', { roughness: 0.62 });
  const giftRibbonMatCream = clay('#f7efe2', { roughness: 0.72 });

  function createClayGiftBox(size, colorHex, ribbonMat) {
    const g = new THREE.Group();
    const box = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size, size * 0.86, size, size * 0.14, 4)),
      clay(colorHex, { roughness: 0.78 })
    );
    box.position.y = size * 0.43;
    box.castShadow = true;
    box.receiveShadow = true;
    g.add(box);

    const band1 = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size + 0.03, size * 0.88, size * 0.2, 0.02, 2)),
      ribbonMat
    );
    band1.position.y = size * 0.44;
    const band2 = new THREE.Mesh(
      trackGeo(createRoundedBoxGeometry(size * 0.2, size * 0.88, size + 0.03, 0.02, 2)),
      ribbonMat
    );
    band2.position.y = size * 0.44;
    g.add(band1, band2);

    const bowGeo = trackGeo(new THREE.TorusGeometry(size * 0.16, size * 0.05, 8, 14));
    [-1, 1].forEach((side) => {
      const loop = new THREE.Mesh(bowGeo, ribbonMat);
      loop.position.set(side * size * 0.14, size * 0.92, 0);
      loop.rotation.y = side * 0.45;
      loop.rotation.x = Math.PI * 0.35;
      g.add(loop);
    });
    return g;
  }

  const giftPlacements = [
    { x: -1.15, z: 1.75, s: 0.56, c: '#a63e52', ry: 0.35, r: giftRibbonMatCream },
    { x: -0.25, z: 2.08, s: 0.5, c: '#bfa07e', ry: -0.2, r: giftRibbonMatGold },
    { x: 0.88, z: 1.92, s: 0.54, c: '#546e9c', ry: 0.5, r: giftRibbonMatGold },
    { x: 1.65, z: 1.2, s: 0.46, c: '#9b5878', ry: -0.4, r: giftRibbonMatCream },
    { x: -1.85, z: 0.95, s: 0.48, c: '#4b7a6f', ry: 0.2, r: giftRibbonMatGold },
    { x: 2.65, z: 1.55, s: 0.54, c: '#b84b59', ry: 0.7, r: giftRibbonMatCream },
    { x: -2.95, z: 1.15, s: 0.44, c: '#6d7fa3', ry: -0.5, r: giftRibbonMatGold },
    { x: 1.4, z: -1.9, s: 0.52, c: '#c48358', ry: 0.15, r: giftRibbonMatCream }
  ];

  giftPlacements.forEach((gp) => {
    const gift = createClayGiftBox(gp.s, gp.c, gp.r);
    gift.position.set(gp.x, 0.3, gp.z);
    gift.rotation.y = gp.ry;
    giftsGroup.add(gift);
  });

  tagHotspot(giftsGroup, 'gifts');
  root.add(giftsGroup);
  pickables.push(giftsGroup);

  // =========================================================================
  // 6. 微縮景觀細節：木柵欄、復古暖光路燈、黏土雪人、小圓松樹
  // =========================================================================
  const propsGroup = new THREE.Group();

  // 6a. 外圍彎曲木頭小柵欄（7 段）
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

  // 6b. 復古暖光路燈（6 盞，環繞廣場）
  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.055, 0.92, 10));
  const lampCapGeo = trackGeo(new THREE.ConeGeometry(0.16, 0.14, 12));
  const lampGlobeGeo = trackGeo(new THREE.SphereGeometry(0.105, 12, 10));
  const lampAngles = [0.32, 1.12, 2.02, 2.86, 3.85, 4.82];
  lampAngles.forEach((angle) => {
    const lamp = new THREE.Group();
    const post = new THREE.Mesh(lampPostGeo, darkIronMat);
    post.position.y = 0.46;
    post.castShadow = true;
    const globe = new THREE.Mesh(lampGlobeGeo, lampBulbMat);
    globe.position.y = 0.96;
    const cap = new THREE.Mesh(lampCapGeo, darkIronMat);
    cap.position.y = 1.09;
    const glow = new THREE.Sprite(lampGlowMat);
    glow.position.y = 0.96;
    glow.scale.set(0.95, 0.95, 1);
    lamp.add(post, globe, cap, glow);

    const lr = 2.75;
    lamp.position.set(Math.cos(angle) * lr, 0.3, Math.sin(angle) * lr);
    propsGroup.add(lamp);
  });

  // 6c. 可愛紙黏土雪人（高帽、紅圍巾、紅蘿蔔鼻）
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

  // 6d. 迷你圓胖黏土小松樹（點綴小屋與廣場邊緣）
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
  cloudsGroup.position.set(0, 0, 0);
  const cloudMat = clay('#e9ecf6', { roughness: 0.94, bumpScale: 0.02 });
  const cloudCenters = [
    { pos: [-5.6, 5.8, -2.4], scale: 1.05 },
    { pos: [6.4, 6.0, -1.6], scale: 1.0 },
    { pos: [-3.4, 3.65, -3.5], scale: 1.25 },
    { pos: [5.9, 4.6, 2.2], scale: 0.82 }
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
  // 8. 擬真紙黏土聖誕老公公、復古彎曲雪橇與雙馴鹿隊列（正面朝 +Z，對齊飛行 lookAt 軸向）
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

  // 8a. S 型彎曲復古雪橇船身（以 ExtrudeGeometry 塑造圓潤流線側板，車頭朝 +Z）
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
  // 旋轉使形狀的 +X 對應群組的 +Z（車頭方向）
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

  // 雪橇底板、前擋板與弧形靠背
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

  // 金色雪橇滾邊與圓潤坐墊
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

  // 彎曲金色雪橇雙滑軌與支撐柱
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

  // 車頭暖光小提燈 + 柔和光暈
  const sleighLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 10, 10)), lampBulbMat);
  sleighLantern.position.set(0, 0.46, 0.98);
  const sleighLanternCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.1, 10)), goldClayMat);
  sleighLanternCap.position.set(0, 0.56, 0.98);
  const sleighLanternHalo = new THREE.Sprite(lampGlowMat);
  sleighLanternHalo.position.set(0, 0.46, 0.98);
  sleighLanternHalo.scale.set(0.95, 0.95, 1);
  sleighRig.add(sleighLantern, sleighLanternCap, sleighLanternHalo);

  // 雪橇後方飽滿紙黏土禮物袋 + 探出頭的小禮盒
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

  const miniGift1 = createClayGiftBox(0.24, '#546e9c', giftRibbonMatGold);
  miniGift1.position.set(0.24, 0.34, -0.46);
  miniGift1.rotation.set(0.14, 0.4, -0.18);
  const miniGift2 = createClayGiftBox(0.2, '#4b7a6f', giftRibbonMatCream);
  miniGift2.position.set(-0.26, 0.38, -0.34);
  miniGift2.rotation.set(-0.1, -0.35, 0.2);
  sleighRig.add(miniGift1, miniGift2);

  // 8b. 手捏紙黏土聖誕老公公（紅袍白毛邊、金扣腰帶、蓬鬆多球白鬍子、紅潤臉頰、揮手姿態）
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

  // 圓潤紅臉頰、圓鼻與豆豆眼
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

  // 多球揉捏蓬鬆白鬍子與八字鬍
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

  // 垂墜紙黏土聖誕帽（白絨邊 + 彎折帽身 + 絨球）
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

  // 圓潤雙臂與手套（左手握韁繩、右手熱情揮手）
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

  // 8c. 可愛紙黏土雙馴鹿領航隊列（含紅鼻魯道夫）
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

    // 紅領巾與小金鈴鐺
    const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.115, 0.036, 8, 16)), sleighRedMat);
    collar.rotation.x = Math.PI / 2 - 0.35;
    collar.position.set(0, 0.38, 0.25);
    const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 10, 10)), goldClayMat);
    bell.position.set(0, 0.3, 0.34);

    // 雙耳、豆豆眼與分岔圓角鹿角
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

    // 四條奔跑姿勢小短腿與深色圓蹄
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

  // 雙條彎曲金色弧形韁繩（連接雪橇前緣與兩隻馴鹿領環）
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

  tagHotspot(santaSleighGroup, 'santa');
  root.add(santaSleighGroup);
  pickables.push(santaSleighGroup);

  // =========================================================================
  // 9. 掛載錨點、動態更新與完整資源釋放
  // =========================================================================
  const anchors = {
    treeTop: new THREE.Vector3(0, 5.1, 0),
    cloudsGroup,
    santaSleighGroup,
    townCenter: new THREE.Vector3(0, 1.35, 0)
  };

  const update = (elapsed, _dt, mode) => {
    // 雙鐵黏土列車沿環狀廣場軌道對向平穩行駛
    const hsrAngle = elapsed * 0.34;
    hsrTrain.position.set(Math.cos(hsrAngle) * trackRadius, 0.375, Math.sin(hsrAngle) * trackRadius);
    hsrTrain.rotation.y = -hsrAngle;

    const traAngle = -elapsed * 0.24 + Math.PI;
    traTrain.position.set(Math.cos(traAngle) * trackRadius, 0.375, Math.sin(traAngle) * trackRadius);
    traTrain.rotation.y = -traAngle + Math.PI;

    // 雲朵輕柔上下漂浮
    cloudsGroup.children.forEach((c, i) => {
      c.position.y = cloudCenters[i].pos[1] + Math.sin(elapsed * 0.75 + i * 1.4) * 0.14;
    });

    // 雙馴鹿輕盈奔跑俯仰與雪橇提燈微閃
    rudolphDeer.position.y = -0.04 + Math.sin(elapsed * 4.2) * 0.065;
    rudolphDeer.rotation.x = Math.cos(elapsed * 4.2) * 0.09;
    buddyDeer.position.y = -0.08 + Math.sin(elapsed * 4.2 + 1.4) * 0.065;
    buddyDeer.rotation.x = Math.cos(elapsed * 4.2 + 1.4) * 0.09;
    sleighLanternHalo.scale.setScalar(0.92 + Math.sin(elapsed * 5.0) * 0.08);

    // 頂星與暖燈微呼吸光暈
    const pulse = 0.9 + Math.sin(elapsed * 2.1) * 0.12;
    starHalo.scale.setScalar(2.75 * pulse);
    starMesh.rotation.y = Math.sin(elapsed * 0.6) * 0.22;

    const isFormal = mode === 'formal';
    warmWinMat.emissiveIntensity = isFormal ? 0.78 : 1.18;
    starLight.intensity = isFormal ? 1.85 : 2.45;
  };

  const dispose = () => {
    scene.remove(root);
    disposableGeometries.forEach((g) => g.dispose());
    disposableMaterials.forEach((m) => m.dispose());
    disposableTextures.forEach((t) => t.dispose());
  };

  return { root, pickables, anchors, update, dispose };
}
