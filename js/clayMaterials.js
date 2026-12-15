// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
// 程序化紙黏土材質、柔光貼圖與圓角倒角幾何工廠（零外部圖片依賴，離線完整可用）
import * as THREE from 'three';

/**
 * 產生可重複平鋪的紙黏土霧面微凹凸貼圖（CanvasTexture）
 * 透過多尺度柔噪點模擬手工揉捏紙黏土的細微起伏與霧面質感
 */
export function createClayBumpTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // 輕微手指壓痕般的柔和斑塊
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 18;
    const tone = Math.floor(114 + rand() * 28);
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(${tone},${tone},${tone},0.22)`);
    grad.addColorStop(1, `rgba(${tone},${tone},${tone},0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 細緻黏土粉質微顆粒
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const grain = (rand() - 0.5) * 14;
    const v = Math.max(0, Math.min(255, data[i] + grain));
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.5, 2.5);
  tex.needsUpdate = true;
  return tex;
}

/**
 * 產生圓形柔邊漸層貼圖（供雪花粒子、金色魔法微光、頂星／路燈光暈使用）
 */
export function createSoftCircleTexture(
  innerColor = 'rgba(255,255,255,1)',
  midColor = 'rgba(255,255,255,0.65)',
  outerColor = 'rgba(255,255,255,0)',
  size = 128
) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.38, midColor);
  grad.addColorStop(1, outerColor);

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 產生柔和夜空漸層背景貼圖（參考微縮黏土插畫的粉藍深夜漸層）
 */
export function createNightSkyTexture(topHex = '#192642', midHex = '#223354', bottomHex = '#152038') {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, midHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 產生帶有圓角倒角的立體方塊（以原點為中心），模擬手捏紙黏土圓潤厚實邊緣
 */
export function createRoundedBoxGeometry(width, height, depth, radius = 0.08, curveSegments = 5) {
  const r = Math.min(radius, width * 0.42, height * 0.42, depth * 0.42);
  const w = Math.max(width - r * 2, 0.01);
  const h = Math.max(height - r * 2, 0.01);
  const d = Math.max(depth - r * 2, 0.01);

  const shape = new THREE.Shape();
  const hw = w * 0.5;
  const hh = h * 0.5;
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: d,
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: curveSegments,
    curveSegments
  });
  geo.center();
  return geo;
}

/**
 * 產生圓潤厚實的五角星幾何體（取代尖銳八面體）
 */
export function createPlumpStarGeometry(outerR = 0.5, innerR = 0.23, depth = 0.14) {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 6
  });
  geo.center();
  return geo;
}

/**
 * 建立紙黏土質感材質工廠（統一追蹤貼圖與材質以利完整 dispose）
 */
export function createClayPalette(trackMat, trackTex) {
  const clayBump = trackTex(createClayBumpTexture(256));

  const clay = (color, opts = {}) => {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.86,
      metalness: opts.metalness ?? 0.02,
      bumpMap: opts.noBump ? null : clayBump,
      bumpScale: opts.bumpScale ?? 0.022,
      emissive: opts.emissive ?? '#000000',
      emissiveIntensity: opts.emissiveIntensity ?? 0
    });
    return trackMat(mat);
  };

  return { clay, clayBump };
}
