// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
// Q 版擬人化紙黏土台北微縮地標與融雪浮空島建構模組（零外部模型／圖片）
import * as THREE from 'three';
import {
  createRoundedBoxGeometry,
  createStationSignTexture
} from './clayMaterials.js?v=1.5.1';

export function tagObject(object, key, extra = {}) {
  const apply = (node) => {
    node.userData.hotspotKey = key;
    Object.assign(node.userData, extra);
  };
  apply(object);
  object.traverse(apply);
}

/**
 * 1. 融雪奶油垂邊＋棕色泥土紙黏土浮空島
 */
export function buildFloatingSnowIsland(ctx) {
  const { clay, trackGeo, snowMat, snowShadowMat } = ctx;
  const baseGroup = new THREE.Group();
  baseGroup.name = 'FloatingClayIsland';

  const earthTopMat = clay('#8a5a3a', { roughness: 0.92, bumpScale: 0.036 });
  const earthDeepMat = clay('#633e26', { roughness: 0.95, bumpScale: 0.04 });

  // 下半部有機錐形棕色泥土浮空島底
  const earthGeo = trackGeo(new THREE.CylinderGeometry(7.72, 1.85, 2.55, 56, 8));
  const ePos = earthGeo.attributes.position;
  for (let i = 0; i < ePos.count; i++) {
    const x = ePos.getX(i);
    const y = ePos.getY(i);
    const z = ePos.getZ(i);
    const r = Math.hypot(x, z);
    const a = Math.atan2(z, x);
    if (y < 1.1 && r > 0.4) {
      const wave = 1 + 0.045 * Math.sin(a * 6 + y * 1.4) + 0.03 * Math.cos(a * 11 - y * 0.9);
      ePos.setX(i, x * wave);
      ePos.setZ(i, z * wave);
    }
    if (y < -1.15) {
      // 底部收成圓潤凹凸的泥土肚
      ePos.setY(i, y - Math.max(0, 1 - r / 2.2) * 0.45);
    }
  }
  earthGeo.computeVertexNormals();
  const earthMesh = new THREE.Mesh(earthGeo, earthTopMat);
  earthMesh.position.y = -1.18;
  earthMesh.receiveShadow = true;
  baseGroup.add(earthMesh);

  // 底部深褐泥土圓塊點綴
  const earthCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(2.3, 18, 12)), earthDeepMat);
  earthCap.scale.set(1.05, 0.48, 1.05);
  earthCap.position.y = -2.35;
  baseGroup.add(earthCap);

  // 上層柔和起伏的厚實積雪圓盤
  const snowTerrainGeo = trackGeo(new THREE.CylinderGeometry(7.78, 7.82, 0.48, 72, 6));
  const sPos = snowTerrainGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const y = sPos.getY(i);
    const z = sPos.getZ(i);
    if (y > 0.06) {
      const r = Math.hypot(x, z);
      const angle = Math.atan2(z, x);
      const plazaDip = Math.exp(-Math.pow((r - 3.35) / 0.85, 2)) * -0.07;
      const centerMound = Math.exp(-Math.pow(r / 2.2, 2)) * 0.14;
      const outerDrift =
        Math.exp(-Math.pow((r - 6.0) / 1.4, 2)) *
        (0.08 + 0.05 * Math.sin(angle * 4 + 0.6) + 0.03 * Math.cos(angle * 7));
      const edgeDrop = r > 7.25 ? -(r - 7.25) * 0.25 : 0;
      sPos.setY(i, y + plazaDip + centerMound + outerDrift + edgeDrop);
    }
  }
  snowTerrainGeo.computeVertexNormals();
  const snowTerrain = new THREE.Mesh(snowTerrainGeo, snowMat);
  snowTerrain.position.y = 0.12;
  snowTerrain.receiveShadow = true;
  baseGroup.add(snowTerrain);

  // 圓潤外緣積雪滾邊＋奶油融雪般自然垂落的雪滴（34 顆交錯長短）
  const rimTorus = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(7.74, 0.28, 12, 72)), snowMat);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.08;
  rimTorus.receiveShadow = true;
  baseGroup.add(rimTorus);

  const dripGeo = trackGeo(new THREE.SphereGeometry(1, 14, 10));
  const dripCount = 34;
  for (let i = 0; i < dripCount; i++) {
    const a = (i / dripCount) * Math.PI * 2;
    const isLong = i % 3 === 0;
    const isMed = i % 3 === 1;
    const rx = isLong ? 0.56 : isMed ? 0.48 : 0.42;
    const ry = isLong ? 0.72 + (i % 2) * 0.18 : isMed ? 0.46 : 0.34;
    const r = 7.66 - (ry - 0.34) * 0.18;
    const drip = new THREE.Mesh(dripGeo, snowMat);
    drip.position.set(Math.cos(a) * r, -ry * 0.42, Math.sin(a) * r);
    drip.scale.set(rx, ry, rx * 0.85);
    drip.lookAt(0, drip.position.y, 0);
    baseGroup.add(drip);
  }

  // 中央環狀壓雪廣場小徑
  const plazaRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.65, 4.05, 64)),
    snowShadowMat
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.y = 0.305;
  plazaRing.receiveShadow = true;
  baseGroup.add(plazaRing);

  return baseGroup;
}

/**
 * 2. Q 版擬人化台北 101（斜戴紅白聖誕帽、笑臉豆豆眼、揮動小手、彩燈串＋7 層獨立閃燈）
 */
export function buildKawaiiTaipei101(ctx, initialLightsOn, initialBlinkMode) {
  const { clay, trackGeo, trackMat, snowMat, snowShadowMat, goldClayMat, darkIronMat, warmGlowTex } = ctx;
  const root = new THREE.Group();
  const animGroup = new THREE.Group();
  root.add(animGroup);

  const skyMainMat = clay('#5c9eb8', { roughness: 0.8, bumpScale: 0.02 });
  const skyDarkMat = clay('#4886a1', { roughness: 0.84, bumpScale: 0.022 });
  const podiumMat = clay('#6790a3', { roughness: 0.85, bumpScale: 0.02 });
  const hatRedMat = clay('#cf434e', { roughness: 0.78, bumpScale: 0.02 });
  const cheekMat = clay('#f29ca3', { roughness: 0.82, noBump: true });
  const silverCoinMat = clay('#d4dde8', { roughness: 0.52, metalness: 0.16 });
  const partyPalette = ['#ffd26a', '#ff5e73', '#5eead4', '#60a5fa'];

  const floors = [];
  const wireBulbs = [];
  let isLit = initialLightsOn;
  let blinkMode = ['twinkle', 'chase', 'pulse', 'party'].includes(initialBlinkMode) ? initialBlinkMode : 'chase';
  let blinkTimer = 0;
  let hopTimer = 0;

  const createFloorLight = (floorIdx, yPos, frontZ, glowW) => {
    const mat = clay('#fff2bf', {
      roughness: 0.36,
      noBump: true,
      emissive: '#ffbd52',
      emissiveIntensity: 1.05
    });
    const glowMat = trackMat(
      new THREE.SpriteMaterial({
        map: warmGlowTex,
        color: '#ffd97a',
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0.3
      })
    );
    const glow = new THREE.Sprite(glowMat);
    glow.position.set(0, yPos, frontZ);
    glow.scale.set(glowW, 0.52, 1);
    animGroup.add(glow);
    floors.push({ idx: floorIdx, mat, glow, glowMat, baseGlowW: glowW });
    return mat;
  };

  // 基座裙樓（第 0 層）
  const plinth = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(1.82, 0.22, 1.82, 0.08, 4)), snowShadowMat);
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;
  animGroup.add(plinth);

  const podiumGeo = trackGeo(new THREE.CylinderGeometry(0.92, 1.12, 0.78, 4));
  podiumGeo.rotateY(Math.PI / 4);
  const podium = new THREE.Mesh(podiumGeo, podiumMat);
  podium.position.y = 0.56;
  podium.castShadow = true;
  podium.receiveShadow = true;
  animGroup.add(podium);

  const lobbyMat = createFloorLight(0, 0.45, 0.86, 1.6);
  const lobbyWin = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(1.5, 0.24, 1.5, 0.04, 3)), lobbyMat);
  lobbyWin.position.y = 0.45;
  animGroup.add(lobbyWin);

  // 5 層胖圓竹節倒梯形（第 1–5 層）
  const tierCount = 5;
  const tierH = 0.6;
  const baseY = 0.94;
  const ruyiGeo = trackGeo(createRoundedBoxGeometry(0.24, 0.11, 0.24, 0.045, 3));

  for (let t = 0; t < tierCount; t++) {
    const shrink = 1 - t * 0.045;
    const bottomR = 0.74 * shrink;
    const topR = 0.9 * shrink;
    const cy = baseY + t * tierH + tierH * 0.5;

    const segGeo = trackGeo(new THREE.CylinderGeometry(topR, bottomR, tierH * 0.88, 4));
    segGeo.rotateY(Math.PI / 4);
    const segMesh = new THREE.Mesh(segGeo, t % 2 === 0 ? skyMainMat : skyDarkMat);
    segMesh.position.y = cy;
    segMesh.castShadow = true;
    segMesh.receiveShadow = true;
    animGroup.add(segMesh);

    const bandSide = ((bottomR + topR) * 0.5) * Math.SQRT2 * 0.985;
    const floorMat = createFloorLight(t + 1, cy - 0.12, bandSide * 0.56, bandSide * 1.15);
    const winBand = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(bandSide, 0.12, bandSide, 0.03, 2)), floorMat);
    winBand.position.y = cy - 0.12;
    animGroup.add(winBand);

    const rimSide = topR * Math.SQRT2 * 0.96;
    const snowRim = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(rimSide, 0.09, rimSide, 0.04, 3)), snowMat);
    snowRim.position.y = cy + tierH * 0.43;
    animGroup.add(snowRim);

    const co = rimSide * 0.46;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const ruyi = new THREE.Mesh(ruyiGeo, snowMat);
      ruyi.position.set(sx * co, cy + tierH * 0.36, sz * co);
      animGroup.add(ruyi);
    });
  }

  // 古銅錢幣圓徽（銀白＋金邊）
  const coinGroup = new THREE.Group();
  const coinRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.072, 10, 22)), silverCoinMat);
  const coinCenter = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.14, 0.14, 0.06, 0.02, 2)), skyDarkMat);
  coinGroup.add(coinRing, coinCenter);
  coinGroup.position.set(0, baseY + 0.36, 0.72);
  animGroup.add(coinGroup);

  // 超萌擬人化笑臉（豆豆眼＋粉嫩腮紅＋微笑弧線，位於第 4 節正面）
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, baseY + 3.12 * tierH, 0.59);
  [-0.22, 0.22].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 12, 10)), darkIronMat);
    eye.position.set(ex, 0.06, 0);
    const sparkle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 8)), snowMat);
    sparkle.position.set(ex + 0.02, 0.082, 0.056);
    const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.078, 10, 8)), cheekMat);
    cheek.scale.set(1.25, 0.72, 0.45);
    cheek.position.set(ex * 1.48, -0.04, -0.01);
    faceGroup.add(eye, sparkle, cheek);
  });
  const smile = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.11, 0.032, 8, 16, Math.PI)),
    darkIronMat
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.01, 0.01);
  faceGroup.add(smile);
  animGroup.add(faceGroup);

  // 兩側可愛揮動小黑手手
  const armGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.28, 6, 10));
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.66, baseY + 2.55 * tierH, 0.08);
  const leftArm = new THREE.Mesh(armGeo, darkIronMat);
  leftArm.position.set(-0.14, -0.1, 0);
  leftArm.rotation.z = -0.65;
  leftArmPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.66, baseY + 2.55 * tierH, 0.08);
  const rightArm = new THREE.Mesh(armGeo, darkIronMat);
  rightArm.position.set(0.14, -0.1, 0);
  rightArm.rotation.z = 0.65;
  rightArmPivot.add(rightArm);
  animGroup.add(leftArmPivot, rightArmPivot);

  // 纏繞塔身的彩色小燈串（深色細線＋18 顆彩色發光小圓燈）
  const wirePts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const a = t * Math.PI * 2 * 2.6 + 0.4;
    const y = baseY + 0.35 + t * 2.35;
    const r = THREE.MathUtils.lerp(0.86, 0.72, t);
    wirePts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  const wireCurve = new THREE.CatmullRomCurve3(wirePts);
  const wireMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(wireCurve, 64, 0.022, 6, false)), darkIronMat);
  animGroup.add(wireMesh);

  const wBulbGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));
  for (let i = 0; i < 18; i++) {
    const pt = wireCurve.getPointAt((i + 0.5) / 18);
    const hex = partyPalette[i % partyPalette.length];
    const bMat = clay(hex, { roughness: 0.3, noBump: true, emissive: hex, emissiveIntensity: 1.25 });
    const bMesh = new THREE.Mesh(wBulbGeo, bMat);
    bMesh.position.copy(pt).multiplyScalar(1.03);
    bMesh.position.y = pt.y - 0.02;
    animGroup.add(bMesh);
    wireBulbs.push({ mat: bMat, idx: i, baseHex: hex });
  }

  // 頂部觀景台（第 6 層）＋ 斜戴厚實紅白絨球聖誕帽
  const topBaseY = baseY + tierCount * tierH;
  const deck1 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.76, 0.34, 0.76, 0.08, 4)), skyMainMat);
  deck1.position.y = topBaseY + 0.16;
  deck1.castShadow = true;
  const crownMat = createFloorLight(6, topBaseY + 0.18, 0.46, 0.96);
  const crownBand = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.82, 0.11, 0.82, 0.03, 2)), crownMat);
  crownBand.position.y = topBaseY + 0.18;
  animGroup.add(deck1, crownBand);

  const hatGroup = new THREE.Group();
  hatGroup.position.set(0.08, topBaseY + 0.34, 0);
  hatGroup.rotation.z = -0.28;
  const hatBrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.14, 12, 22)), snowMat);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.castShadow = true;
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(0.06, 0.48, 0),
    new THREE.Vector3(0.28, 0.66, 0.02),
    new THREE.Vector3(0.54, 0.46, 0.05)
  ]);
  const hatCone = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(hatCurve, 18, 0.24, 12, false)), hatRedMat);
  hatCone.castShadow = true;
  const hatPom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 14, 12)), snowMat);
  hatPom.position.set(0.58, 0.42, 0.06);
  hatPom.castShadow = true;
  hatGroup.add(hatBrim, hatCone, hatPom);
  animGroup.add(hatGroup);

  const applyLitState = () => {
    floors.forEach((f) => {
      if (isLit) {
        f.mat.color.set('#fff2bf');
        f.mat.emissive.set('#ffbd52');
        f.mat.emissiveIntensity = 1.05;
        f.glowMat.color.set('#ffd97a');
        f.glowMat.opacity = 0.3;
        f.glow.scale.set(f.baseGlowW, 0.52, 1);
        f.glow.visible = true;
      } else {
        f.mat.color.set('#374663');
        f.mat.emissive.set('#000000');
        f.mat.emissiveIntensity = 0;
        f.glow.visible = false;
      }
    });
  };
  applyLitState();

  const triggerShow = (duration = 6.5) => {
    if (!isLit) {
      isLit = true;
      applyLitState();
    }
    blinkTimer = Math.max(blinkTimer, duration);
    hopTimer = 0.95;
  };

  const setLit = (val) => {
    isLit = Boolean(val);
    applyLitState();
  };

  const setBlinkMode = (mode) => {
    if (['twinkle', 'chase', 'pulse', 'party'].includes(mode)) blinkMode = mode;
  };

  const update = (elapsed, dt) => {
    // 聖誕帽輕輕搖擺
    hatGroup.rotation.z = -0.28 + Math.sin(elapsed * 2.1) * 0.07;

    // 點擊時開心蹦跳與舉手揮舞
    if (hopTimer > 0) {
      hopTimer = Math.max(0, hopTimer - dt);
      const t = 1 - hopTimer / 0.95;
      animGroup.position.y = Math.abs(Math.sin(t * Math.PI * 2)) * 0.32 * (1 - t * 0.5);
      leftArmPivot.rotation.z = 1.15 + Math.sin(elapsed * 18) * 0.45;
      rightArmPivot.rotation.z = -1.15 - Math.sin(elapsed * 18) * 0.45;
    } else {
      animGroup.position.y = 0;
      leftArmPivot.rotation.z = Math.sin(elapsed * 2.4) * 0.14;
      rightArmPivot.rotation.z = -Math.sin(elapsed * 2.4 + 0.8) * 0.14;
    }

    // 彩燈串柔和閃爍
    wireBulbs.forEach((b) => {
      const fast = blinkTimer > 0 ? 12 : 3.2;
      const pulse = 0.45 + 0.55 * Math.sin(elapsed * fast + b.idx * 1.3);
      b.mat.emissiveIntensity = blinkTimer > 0 ? 0.3 + pulse * 2.3 : 0.7 + pulse * 0.8;
    });

    // 7 層獨立樓層 4 模式閃燈
    if (blinkTimer > 0 && isLit) {
      blinkTimer = Math.max(0, blinkTimer - dt);
      const count = floors.length;
      const fadeOut = blinkTimer < 0.8 ? blinkTimer / 0.8 : 1;

      floors.forEach((f) => {
        let hex = '#ffd26a';
        let level = 0.5;
        if (blinkMode === 'chase') {
          const head = (elapsed * 6.5) % count;
          let dist = Math.abs(f.idx - head);
          dist = Math.min(dist, count - dist);
          level = Math.max(0, 1 - dist / 1.85);
        } else if (blinkMode === 'pulse') {
          level = 0.5 + 0.5 * Math.sin(elapsed * 6.8);
        } else if (blinkMode === 'party') {
          hex = partyPalette[(f.idx + Math.floor(elapsed * 4.2)) % partyPalette.length];
          level = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * 10 + f.idx * 1.1));
        } else {
          const spark = 0.5 + 0.5 * Math.sin(elapsed * 11.5 + f.idx * 2.1);
          level = spark > 0.52 ? 1.0 : spark * 0.25;
        }

        f.mat.color.set(hex);
        f.mat.emissive.set(hex);
        f.mat.emissiveIntensity = THREE.MathUtils.lerp(1.05, 0.1 + level * 2.6, fadeOut);
        f.glowMat.color.set(hex);
        f.glowMat.opacity = THREE.MathUtils.lerp(0.3, 0.08 + level * 0.82, fadeOut);
        f.glow.scale.set(
          THREE.MathUtils.lerp(f.baseGlowW, f.baseGlowW * (0.8 + level * 0.9), fadeOut),
          THREE.MathUtils.lerp(0.52, 0.34 + level * 0.62, fadeOut),
          1
        );
      });

      if (blinkTimer === 0) applyLitState();
    }
  };

  tagObject(root, 'taipei101', { landmark: 'taipei101' });
  return { group: root, update, triggerShow, setLit, setBlinkMode, getIsLit: () => isLit };
}

/**
 * 3. 美麗華摩天輪（A 字支架、發光霓虹大圓輪、12 個永遠垂直朝下的粉彩車廂）
 */
export function buildMiramarFerrisWheel(ctx) {
  const { clay, trackGeo, trackMat, snowMat, snowShadowMat, goldClayMat, warmGlowTex, invisibleHitMat } = ctx;
  const group = new THREE.Group();

  const legMat = clay('#eef2f7', { roughness: 0.8 });
  const rimMat = clay('#45b89a', { roughness: 0.36, noBump: true, emissive: '#38d3a8', emissiveIntensity: 1.15 });
  const spokeMat = clay('#b8e6d8', { roughness: 0.58 });
  const cabinColors = ['#ff8fa3', '#ffe08a', '#7dd3fc', '#6ee7b7'];
  const neonPalettes = ['#38d3a8', '#ff7aa2', '#ffd166', '#60a5fa'];

  const hubY = 2.65;
  const wheelR = 1.68;

  // 底座與迷你售票亭
  const plinth = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(2.2, 0.22, 1.5, 0.08, 4)), snowShadowMat);
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;
  group.add(plinth);

  const booth = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.68, 0.48, 0.52, 0.07, 3)), clay('#6f82a8', { roughness: 0.84 }));
  booth.position.set(0, 0.42, 0.36);
  const boothSnow = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.76, 0.14, 0.6, 0.05, 3)), snowMat);
  boothSnow.position.set(0, 0.7, 0.36);
  group.add(booth, boothSnow);

  // 雙側白色 A 字支架
  const legGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 2.58, 6, 10));
  [
    [-0.78, -0.34, -0.28, 0.12],
    [0.78, -0.34, 0.28, 0.12],
    [-0.78, 0.34, -0.28, -0.12],
    [0.78, 0.34, 0.28, -0.12]
  ].forEach(([lx, lz, rz, rx]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx * 0.52, hubY * 0.5 + 0.1, lz * 0.55);
    leg.rotation.set(rx, 0, rz);
    leg.castShadow = true;
    group.add(leg);
  });

  // 旋轉輪盤群組
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0, hubY, 0);

  [-0.14, 0.14].forEach((rz) => {
    const outerRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(wheelR, 0.052, 10, 40)), rimMat);
    outerRim.position.z = rz;
    wheelPivot.add(outerRim);
  });
  const innerRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(wheelR * 0.58, 0.028, 8, 32)), spokeMat);
  wheelPivot.add(innerRim);

  // 中央發光軸心
  const hub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 16)), goldClayMat);
  hub.rotation.x = Math.PI / 2;
  wheelPivot.add(hub);

  const hubGlowMat = trackMat(
    new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: '#6ee7b7',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.65
    })
  );
  const hubGlow = new THREE.Sprite(hubGlowMat);
  hubGlow.scale.set(1.8, 1.8, 1);
  wheelPivot.add(hubGlow);

  // 12 根輻條與 12 個永遠垂直朝下的圓潤粉彩車廂
  const spokeGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, wheelR * 2, 6));
  const cabinGeo = trackGeo(createRoundedBoxGeometry(0.28, 0.3, 0.28, 0.08, 3));
  const cabins = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    if (i < 6) {
      const spoke = new THREE.Mesh(spokeGeo, spokeMat);
      spoke.rotation.z = a;
      wheelPivot.add(spoke);
    }
    const cabHolder = new THREE.Group();
    cabHolder.position.set(Math.cos(a) * wheelR, Math.sin(a) * wheelR, 0);
    const cab = new THREE.Mesh(cabinGeo, clay(cabinColors[i % cabinColors.length], { roughness: 0.72 }));
    cab.position.y = -0.14;
    cab.castShadow = true;
    cabHolder.add(cab);
    wheelPivot.add(cabHolder);
    cabins.push(cabHolder);
  }
  group.add(wheelPivot);

  // 透明加大點擊感應圓盤
  const hitDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(wheelR + 0.25, wheelR + 0.25, 0.9, 16)), invisibleHitMat);
  hitDisc.rotation.x = Math.PI / 2;
  hitDisc.position.y = hubY;
  group.add(hitDisc);

  let modeIdx = 0;
  let boostTimer = 0;

  const triggerBoost = (duration = 6.5) => {
    modeIdx = (modeIdx + 1) % (neonPalettes.length + 1); // 最後一個為彩虹輪播
    boostTimer = Math.max(boostTimer, duration);
  };

  const update = (elapsed, dt) => {
    if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);
    const speed = boostTimer > 0 ? 1.15 : 0.28;
    wheelPivot.rotation.z += speed * dt;
    // 反向補償旋轉，確保所有車廂永遠垂直朝下
    cabins.forEach((c) => {
      c.rotation.z = -wheelPivot.rotation.z;
    });

    const isRainbow = modeIdx === neonPalettes.length;
    const hex = isRainbow
      ? neonPalettes[Math.floor(elapsed * 3.2) % neonPalettes.length]
      : neonPalettes[modeIdx];
    rimMat.color.set(hex);
    rimMat.emissive.set(hex);
    rimMat.emissiveIntensity = boostTimer > 0 ? 1.9 + Math.sin(elapsed * 9) * 0.45 : 1.15;
    hubGlowMat.color.set(hex);
    hubGlow.scale.setScalar(boostTimer > 0 ? 2.45 : 1.65);
  };

  tagObject(group, 'miramar', { landmark: 'miramar' });
  return { group, update, triggerBoost };
}

/**
 * 4. 圓山大飯店（硃砂紅宮殿主樓、雙層金黃琉璃瓦屋頂、搖晃紅燈籠）
 */
export function buildGrandHotel(ctx, initialLightsOn) {
  const { clay, trackGeo, snowMat, snowShadowMat, goldClayMat, darkIronMat } = ctx;
  const group = new THREE.Group();

  const redWallMat = clay('#c24132', { roughness: 0.82, bumpScale: 0.022 });
  const redPillarMat = clay('#9e2c22', { roughness: 0.78 });
  const roofGoldMat = clay('#f0be46', { roughness: 0.56, metalness: 0.14, bumpScale: 0.02 });
  const lanternMat = clay('#ff5252', { roughness: 0.4, noBump: true, emissive: '#ff3b3b', emissiveIntensity: 1.25 });
  const winMat = clay('#fff2bf', { roughness: 0.42, noBump: true, emissive: '#ffbd52', emissiveIntensity: 1.15 });

  let isLit = initialLightsOn;
  let swayTimer = 0;

  // 白石台階基座
  const plinth = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(2.38, 0.24, 1.56, 0.07, 4)), snowShadowMat);
  plinth.position.y = 0.12;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 宮殿主樓
  const body = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(2.08, 1.18, 1.24, 0.09, 4)), redWallMat);
  body.position.y = 0.8;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 正面紅色宮殿圓柱與兩層金色欄杆飾條
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.06, 1.18, 10));
  [-0.86, -0.43, 0, 0.43, 0.86].forEach((cx) => {
    const col = new THREE.Mesh(colGeo, redPillarMat);
    col.position.set(cx, 0.8, 0.64);
    group.add(col);
  });
  [0.62, 1.0].forEach((by) => {
    const bar = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(2.14, 0.06, 1.3, 0.02, 2)), goldClayMat);
    bar.position.y = by;
    group.add(bar);
  });

  // 層層暖光格窗
  const wGeo = trackGeo(createRoundedBoxGeometry(0.24, 0.18, 0.06, 0.02, 2));
  [-0.64, -0.22, 0.22, 0.64].forEach((wx) => {
    [0.44, 0.82, 1.18].forEach((wy) => {
      const win = new THREE.Mesh(wGeo, winMat);
      win.position.set(wx, wy, 0.62);
      group.add(win);
    });
  });

  // 雙層金黃琉璃瓦廡殿頂（寬厚微翹）
  const roof1 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(2.48, 0.22, 1.62, 0.08, 4)), roofGoldMat);
  roof1.position.y = 1.48;
  roof1.castShadow = true;
  const upperBody = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(1.78, 0.34, 1.02, 0.06, 3)), redWallMat);
  upperBody.position.y = 1.72;
  const roof2Geo = trackGeo(new THREE.CylinderGeometry(0.75, 1.56, 0.56, 4));
  roof2Geo.rotateY(Math.PI / 4);
  const roof2 = new THREE.Mesh(roof2Geo, roofGoldMat);
  roof2.scale.set(1.18, 1.0, 0.72);
  roof2.position.y = 2.12;
  roof2.castShadow = true;
  const ridge = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.08, 1.18, 6, 10)), snowMat);
  ridge.rotation.z = Math.PI / 2;
  ridge.position.y = 2.42;
  group.add(roof1, upperBody, roof2, ridge);

  // 門前 2 顆搖晃迷你紅燈籠
  const lanterns = [];
  [-0.44, 0.44].forEach((lx) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 1.38, 0.78);
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), lanternMat);
    orb.position.y = -0.16;
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8)), goldClayMat);
    cap.position.y = -0.06;
    pivot.add(orb, cap);
    group.add(pivot);
    lanterns.push(pivot);
  });

  const applyLit = () => {
    if (isLit) {
      winMat.color.set('#fff2bf');
      winMat.emissive.set('#ffbd52');
      winMat.emissiveIntensity = 1.18;
      lanternMat.emissiveIntensity = 1.35;
    } else {
      winMat.color.set('#374663');
      winMat.emissive.set('#000000');
      winMat.emissiveIntensity = 0;
      lanternMat.emissiveIntensity = 0.08;
    }
  };
  applyLit();

  const toggleLight = () => {
    isLit = !isLit;
    applyLit();
    swayTimer = 2.8;
    return isLit;
  };
  const setLit = (val) => { isLit = Boolean(val); applyLit(); };

  const update = (elapsed, dt) => {
    if (swayTimer > 0) swayTimer = Math.max(0, swayTimer - dt);
    const amp = swayTimer > 0 ? 0.28 * (swayTimer / 2.8) + 0.06 : 0.06;
    lanterns.forEach((l, i) => {
      l.rotation.z = Math.sin(elapsed * (swayTimer > 0 ? 7.5 : 2.2) + i) * amp;
    });
  };

  tagObject(group, 'grandhotel', { landmark: 'grandhotel' });
  return { group, update, toggleLight, setLit };
}

/**
 * 5. 中正紀念堂（潔白梯形主體、寶藍八角攢尖琉璃瓦頂、三道白階、可微開合大門）
 */
export function buildCksMemorialHall(ctx, initialLightsOn) {
  const { clay, trackGeo, snowMat, snowShadowMat, goldClayMat } = ctx;
  const group = new THREE.Group();

  const marbleMat = clay('#eef2f8', { roughness: 0.84, bumpScale: 0.016 });
  const blueRoofMat = clay('#2958a3', { roughness: 0.62, bumpScale: 0.018 });
  const doorMat = clay('#4a3531', { roughness: 0.72 });
  const winMat = clay('#fff2bf', { roughness: 0.42, noBump: true, emissive: '#ffbd52', emissiveIntensity: 1.15 });
  const finialMat = clay('#f5d276', { roughness: 0.4, noBump: true, emissive: '#ffd26a', emissiveIntensity: 0.9 });

  let isLit = initialLightsOn;
  let doorOpen = false;
  let doorProgress = 0;

  // 兩層潔白大理石台座＋正面三道白階
  const base1 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(2.15, 0.26, 2.05, 0.06, 4)), marbleMat);
  base1.position.y = 0.13;
  base1.receiveShadow = true;
  const base2 = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(1.78, 0.26, 1.65, 0.06, 4)), snowShadowMat);
  base2.position.y = 0.36;
  base2.receiveShadow = true;
  group.add(base1, base2);

  // 正面階梯（三段）
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.92, 0.11, 0.16, 0.02, 2)), marbleMat);
    step.position.set(0, 0.1 + s * 0.1, 1.02 - s * 0.12);
    group.add(step);
  }

  // 潔白梯形收分主殿
  const hallGeo = trackGeo(new THREE.CylinderGeometry(0.86, 1.02, 0.96, 4));
  hallGeo.rotateY(Math.PI / 4);
  const hall = new THREE.Mesh(hallGeo, marbleMat);
  hall.position.y = 0.96;
  hall.castShadow = true;
  hall.receiveShadow = true;
  group.add(hall);

  // 暖光大廳入口＋可微開合雙扇大門
  const innerGlow = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.54, 0.62, 0.08, 0.03, 2)), winMat);
  innerGlow.position.set(0, 0.82, 0.67);
  group.add(innerGlow);

  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-0.27, 0.82, 0.72);
  const leftDoor = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.26, 0.6, 0.06, 0.02, 2)), doorMat);
  leftDoor.position.x = 0.13;
  leftDoorPivot.add(leftDoor);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(0.27, 0.82, 0.72);
  const rightDoor = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.26, 0.6, 0.06, 0.02, 2)), doorMat);
  rightDoor.position.x = -0.13;
  rightDoorPivot.add(rightDoor);
  group.add(leftDoorPivot, rightDoorPivot);

  // 經典雙層寶藍八角攢尖琉璃瓦屋頂＋金色頂珠
  const roofLower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 1.18, 0.34, 8)), blueRoofMat);
  roofLower.position.y = 1.62;
  roofLower.castShadow = true;
  const roofUpper = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.92, 0.64, 8)), blueRoofMat);
  roofUpper.position.y = 2.08;
  roofUpper.castShadow = true;
  const roofSnow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.52, 0.32, 8)), snowMat);
  roofSnow.position.y = 2.26;
  const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), finialMat);
  finial.position.y = 2.48;
  group.add(roofLower, roofUpper, roofSnow, finial);

  const applyLit = () => {
    if (isLit) {
      winMat.color.set('#fff2bf');
      winMat.emissive.set('#ffbd52');
      winMat.emissiveIntensity = 1.25;
      finialMat.emissiveIntensity = 1.1;
    } else {
      winMat.color.set('#374663');
      winMat.emissive.set('#000000');
      winMat.emissiveIntensity = 0;
      finialMat.emissiveIntensity = 0.1;
    }
  };
  applyLit();

  const toggleInteract = () => {
    isLit = !isLit;
    doorOpen = !doorOpen;
    applyLit();
    return { isLit, doorOpen };
  };
  const setLit = (val) => { isLit = Boolean(val); applyLit(); };

  const update = (_elapsed, dt) => {
    const target = doorOpen ? 1 : 0;
    doorProgress = THREE.MathUtils.lerp(doorProgress, target, Math.min(dt * 5.5, 1));
    leftDoorPivot.rotation.y = -doorProgress * 1.1;
    rightDoorPivot.rotation.y = doorProgress * 1.1;
  };

  tagObject(group, 'cksmemorial', { landmark: 'cksmemorial' });
  return { group, update, toggleInteract, setLit };
}

/**
 * 6. 貓空纜車＋翠綠雪頂雙山丘（2 台 Q 版車廂沿微垂鋼纜往返搖晃滑行）
 */
export function buildMaokongGondola(ctx) {
  const { clay, trackGeo, snowMat, darkIronMat, invisibleHitMat } = ctx;
  const group = new THREE.Group();

  const hill1Mat = clay('#438e61', { roughness: 0.9, bumpScale: 0.028 });
  const hill2Mat = clay('#367850', { roughness: 0.9, bumpScale: 0.028 });
  const pylonMat = clay('#9aa8bc', { roughness: 0.65, metalness: 0.22 });
  const yellowMat = clay('#f5c842', { roughness: 0.72 });
  const blueCabMat = clay('#73b9e8', { roughness: 0.72 });
  const glassMat = clay('#2d4263', { roughness: 0.42 });

  // 左側較高山丘＋雪帽
  const hill1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.08, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)), hill1Mat);
  hill1.scale.set(1.05, 1.48, 0.95);
  hill1.position.set(-0.78, 0.14, 0);
  hill1.castShadow = true;
  hill1.receiveShadow = true;
  const hill1Snow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48)), snowMat);
  hill1Snow.scale.set(1.08, 0.85, 0.98);
  hill1Snow.position.set(-0.78, 1.24, 0);
  group.add(hill1, hill1Snow);

  // 右側小山丘＋雪帽
  const hill2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.76, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)), hill2Mat);
  hill2.scale.set(1.0, 1.15, 0.92);
  hill2.position.set(0.12, 0.14, -0.35);
  hill2.castShadow = true;
  const hill2Snow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.46)), snowMat);
  hill2Snow.position.set(0.12, 0.68, -0.35);
  group.add(hill2, hill2Snow);

  // 右側銀灰纜車支撐塔柱
  const pylon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.095, 1.85, 10)), pylonMat);
  pylon.position.set(1.18, 1.05, 0.08);
  pylon.castShadow = true;
  const crossArm = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.56, 0.09, 0.12, 0.03, 2)), pylonMat);
  crossArm.position.set(1.18, 1.92, 0.08);
  group.add(pylon, crossArm);

  // 微垂雙線黑色鋼纜（山頂 → 塔柱）
  const cableA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.72, 1.72, -0.04),
    new THREE.Vector3(0.22, 1.62, 0.02),
    new THREE.Vector3(1.18, 1.9, -0.02)
  ]);
  const cableB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.72, 1.72, 0.14),
    new THREE.Vector3(0.22, 1.62, 0.2),
    new THREE.Vector3(1.18, 1.9, 0.18)
  ]);
  [cableA, cableB].forEach((c) => {
    const line = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(c, 24, 0.018, 6, false)), darkIronMat);
    group.add(line);
  });

  // 2 台 Q 版圓潤纜車車廂（黃／藍）
  const createCabin = (bodyMat) => {
    const pivot = new THREE.Group();
    const hanger = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 6)), darkIronMat);
    hanger.position.y = -0.11;
    const box = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.4, 0.34, 0.34, 0.08, 4)), bodyMat);
    box.position.y = -0.34;
    box.castShadow = true;
    const win = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.42, 0.14, 0.26, 0.03, 2)), glassMat);
    win.position.y = -0.31;
    const roof = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.42, 0.07, 0.36, 0.03, 2)), snowMat);
    roof.position.y = -0.18;
    pivot.add(hanger, box, win, roof);
    return pivot;
  };
  const cabYellow = createCabin(yellowMat);
  const cabBlue = createCabin(blueCabMat);
  group.add(cabYellow, cabBlue);

  const hitBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 2.2, 1.6)), invisibleHitMat);
  hitBox.position.set(0.15, 1.1, 0);
  group.add(hitBox);

  let fastMode = false;
  let phase = 0;

  const toggleSpeed = () => {
    fastMode = !fastMode;
    return fastMode;
  };

  const update = (elapsed, dt) => {
    phase += dt * (fastMode ? 1.45 : 0.42);
    const tA = 0.1 + 0.8 * (0.5 + 0.5 * Math.sin(phase));
    const tB = 0.1 + 0.8 * (0.5 + 0.5 * Math.sin(phase + Math.PI));
    cabYellow.position.copy(cableB.getPointAt(tA));
    cabBlue.position.copy(cableA.getPointAt(tB));
    // 物理鐘擺微晃
    const sway = Math.sin(elapsed * (fastMode ? 5.5 : 2.2)) * (fastMode ? 0.14 : 0.07);
    cabYellow.rotation.z = sway;
    cabBlue.rotation.z = -sway;
  };

  tagObject(group, 'gondola', { landmark: 'gondola' });
  return { group, update, toggleSpeed };
}

/**
 * 7. 雪人與小藍冰池（開放迎賓前庭裝飾）
 */
export function buildSnowmanAndPond(ctx) {
  const { clay, trackGeo, snowMat, darkIronMat } = ctx;
  const group = new THREE.Group();

  // 小藍冰池
  const pondRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.68, 0.09, 10, 24)), snowMat);
  pondRim.rotation.x = Math.PI / 2;
  pondRim.scale.set(1.25, 0.78, 1);
  pondRim.position.set(-0.35, 0.34, 0.08);
  const pondIce = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.66, 24)),
    clay('#9fd3f5', { roughness: 0.25, metalness: 0.08, noBump: true })
  );
  pondIce.rotation.x = -Math.PI / 2;
  pondIce.scale.set(1.24, 0.76, 1);
  pondIce.position.set(-0.35, 0.35, 0.08);
  group.add(pondRim, pondIce);

  // Q 版雪人（高帽、紅圍巾、紅蘿蔔鼻、粉腮紅）
  const sm = new THREE.Group();
  const bot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 18, 14)), snowMat);
  bot.scale.set(1.06, 0.92, 1.06);
  bot.position.y = 0.28;
  bot.castShadow = true;
  const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 18, 14)), snowMat);
  head.position.y = 0.68;
  head.castShadow = true;
  const scarf = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.058, 10, 18)), clay('#c74350', { roughness: 0.85 }));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.52;
  const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.23, 0.23, 0.045, 16)), darkIronMat);
  hatBrim.position.y = 0.88;
  const hatTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 0.24, 16)), darkIronMat);
  hatTop.position.y = 1.01;
  const carrot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.042, 0.19, 10)), clay('#e87c3e', { roughness: 0.78 }));
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 0.68, 0.25);
  [-0.08, 0.08].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 8)), darkIronMat);
    eye.position.set(ex, 0.74, 0.21);
    sm.add(eye);
  });
  sm.add(bot, head, scarf, hatBrim, hatTop, carrot);
  sm.position.set(0.52, 0.3, -0.05);
  sm.rotation.y = -0.25;
  group.add(sm);

  return group;
}

/**
 * 8. 紙黏土版「板橋車站」（米白共構大樓＋覆雪弧形玻璃雨庇＋清晰站牌）
 */
export function buildClayBanqiaoStation(ctx, houseIndex, initialLightsOn) {
  const { clay, trackGeo, trackMat, trackTex, snowMat, snowShadowMat } = ctx;
  const group = new THREE.Group();
  const stoneWallMat = clay('#e8e3d9', { roughness: 0.86, bumpScale: 0.02 });
  const fasciaMat = clay('#95a3b8', { roughness: 0.78 });
  const canopyGlassMat = clay('#a6cde8', { roughness: 0.42, metalness: 0.12 });
  const trimDarkMat = clay('#37455e', { roughness: 0.8 });
  const winMat = clay('#fff2bf', { roughness: 0.44, noBump: true, emissive: '#ffbd52', emissiveIntensity: 1.15 });

  const w = 2.45;
  const h = 1.56;
  const d = 1.32;

  const plinth = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(w + 0.2, 0.2, d + 0.68, 0.07, 4)), snowShadowMat);
  plinth.position.set(0, 0.1, 0.24);
  plinth.receiveShadow = true;
  group.add(plinth);

  const mainBody = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(w, h, d, 0.11, 4)), stoneWallMat);
  mainBody.position.set(0, 0.18 + h * 0.5, -0.06);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  [0.84, 1.44].forEach((fy) => {
    const fascia = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(w + 0.08, 0.09, d + 0.08, 0.03, 3)), fasciaMat);
    fascia.position.set(0, fy, -0.06);
    group.add(fascia);
  });

  const roofSnow = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(w + 0.12, 0.22, d + 0.12, 0.09, 4)), snowMat);
  roofSnow.position.set(0, 0.18 + h + 0.06, -0.06);
  roofSnow.castShadow = true;
  group.add(roofSnow);

  const gridWinGeo = trackGeo(createRoundedBoxGeometry(0.3, 0.25, 0.07, 0.03, 2));
  [-0.86, -0.43, 0, 0.43, 0.86].forEach((wx) => {
    const upperWin = new THREE.Mesh(gridWinGeo, winMat);
    upperWin.position.set(wx, 1.14, d * 0.5 - 0.04);
    group.add(upperWin);
    if (Math.abs(wx) > 0.3) {
      const lowerWin = new THREE.Mesh(gridWinGeo, winMat);
      lowerWin.position.set(wx, 0.54, d * 0.5 - 0.04);
      group.add(lowerWin);
    }
  });

  const entranceFrame = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.82, 0.62, 0.12, 0.06, 3)), trimDarkMat);
  entranceFrame.position.set(0, 0.5, d * 0.5 - 0.03);
  const entranceGlass = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(0.66, 0.5, 0.1, 0.04, 2)), winMat);
  entranceGlass.position.set(0, 0.48, d * 0.5);
  group.add(entranceFrame, entranceGlass);

  const canopyArch = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.78, 0.78, 2.08, 24, 1, false, -Math.PI * 0.36, Math.PI * 0.72)),
    canopyGlassMat
  );
  canopyArch.rotation.z = Math.PI / 2;
  canopyArch.scale.set(0.42, 1.0, 0.92);
  canopyArch.position.set(0, 0.76, d * 0.5 + 0.34);
  canopyArch.castShadow = true;
  group.add(canopyArch);

  const canopySnow = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.82, 0.82, 2.02, 22, 1, false, -Math.PI * 0.3, Math.PI * 0.6)),
    snowMat
  );
  canopySnow.rotation.z = Math.PI / 2;
  canopySnow.scale.set(0.42, 1.0, 0.92);
  canopySnow.position.set(0, 0.8, d * 0.5 + 0.34);
  canopySnow.castShadow = true;
  group.add(canopySnow);

  const signTex = trackTex(createStationSignTexture('板橋車站', 'BANQIAO STATION'));
  const signBacking = new THREE.Mesh(trackGeo(createRoundedBoxGeometry(1.72, 0.56, 0.14, 0.04, 3)), trimDarkMat);
  signBacking.position.set(0, 1.66, d * 0.5 + 0.04);
  const signFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.62, 0.5)), trackMat(new THREE.MeshBasicMaterial({ map: signTex })));
  signFace.position.set(0, 1.66, d * 0.5 + 0.115);
  group.add(signBacking, signFace);

  let isLit = initialLightsOn;
  const applyLit = () => {
    if (isLit) {
      winMat.color.set('#fff2bf');
      winMat.emissive.set('#ffbd52');
      winMat.emissiveIntensity = 1.15;
    } else {
      winMat.color.set('#374663');
      winMat.emissive.set('#000000');
      winMat.emissiveIntensity = 0;
    }
  };
  applyLit();

  tagObject(group, 'house', { houseId: houseIndex, landmark: 'banqiao-station' });
  return { group, winMat, setLit: (v) => { isLit = Boolean(v); applyLit(); } };
}
