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

/**
 * 產生精緻六角雪花晶體貼圖（供聖誕慶祝特效加強雪花使用）
 */
export function createSnowflakeCrystalTexture(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;
  const r = size * 0.42;

  ctx.clearRect(0, 0, size, size);

  // 柔和外光暈
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.12);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  glow.addColorStop(0.45, 'rgba(218, 238, 255, 0.35)');
  glow.addColorStop(1, 'rgba(218, 238, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // 繪製對稱六角雪晶枝條
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineCap = 'round';

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.lineWidth = size * 0.036;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();

    // 兩組 V 字分支
    ctx.lineWidth = size * 0.024;
    [0.44, 0.72].forEach((ratio, idx) => {
      const y = -r * ratio;
      const bLen = r * (idx === 0 ? 0.28 : 0.2);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(-bLen * 0.72, y - bLen * 0.68);
      ctx.moveTo(0, y);
      ctx.lineTo(bLen * 0.72, y - bLen * 0.68);
      ctx.stroke();
    });
    ctx.restore();
  }

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 產生板橋車站紙黏土感立體站牌貼圖（零外部圖檔）
 */
export function createStationSignTexture(title = '板橋車站', subtitle = 'BANQIAO STATION') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  // 溫潤深靛藍招牌底板
  ctx.fillStyle = '#2a3854';
  ctx.fillRect(0, 0, 512, 176);

  // 奶油白邊框
  ctx.strokeStyle = '#f3ece0';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 160);

  // 雙鐵識別色帶（高鐵橘＋台鐵金藍）
  ctx.fillStyle = '#e0734a';
  ctx.fillRect(22, 22, 232, 12);
  ctx.fillStyle = '#5c85bd';
  ctx.fillRect(258, 22, 232, 12);

  // 主站名
  ctx.fillStyle = '#fff9ee';
  ctx.font = 'bold 64px "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 86);

  // 英文副標
  ctx.fillStyle = '#e8c674';
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(subtitle, 256, 140);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 將慶祝文字採樣為 3D 煙火粒子座標點（供 Merry X'mas 與 HAPPY NEW YEAR 煙火使用）
 */
export function sampleFireworkTextPoints(lines, options = {}) {
  const width = options.canvasWidth || 640;
  const lineHeight = options.lineHeight || 96;
  const height = Math.max(160, lines.length * lineHeight + 56);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = options.fontSize || (lines.length > 1 ? 74 : 84);
  ctx.font = `900 ${fontSize}px Georgia, "Times New Roman", "PingFang TC", serif`;

  const startY = (height - (lines.length - 1) * lineHeight) * 0.5;
  lines.forEach((line, idx) => {
    ctx.fillText(line, width * 0.5, startY + idx * lineHeight);
  });

  const imgData = ctx.getImageData(0, 0, width, height).data;
  const step = options.step || 5;
  const worldWidth = options.worldWidth || 10.2;
  const scale = worldWidth / width;
  const points = [];

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const alpha = imgData[(y * width + x) * 4 + 3];
      if (alpha > 110) {
        points.push({
          x: (x - width * 0.5) * scale + (Math.random() - 0.5) * 0.06,
          y: (height * 0.5 - y) * scale + (Math.random() - 0.5) * 0.06,
          z: (Math.random() - 0.5) * 0.18
        });
      }
    }
  }
  return points;
}

/**
 * 產生胖嘟嘟紙黏土立體氣球字貼圖（供節慶慶祝時升空漂浮，呼應參考圖 Merry & X'mas / Happy & New Year）
 */
export function createBalloonTextTexture(lines, options = {}) {
  const width = options.width || 640;
  const height = options.height || 300;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  const lineColors = options.lineColors || ['#e35a54', '#f3c64f', '#3d9960'];
  const fontSize = options.fontSize || 88;
  const lineGap = options.lineGap || 86;
  const startY = (height - (lines.length - 1) * lineGap) * 0.5;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  lines.forEach((line, idx) => {
    const isAmp = line.trim() === '&';
    const fs = isAmp ? Math.round(fontSize * 0.62) : fontSize;
    const y = startY + idx * lineGap;
    const color = lineColors[idx % lineColors.length];
    ctx.font = `900 ${fs}px "Arial Rounded MT Bold", "Helvetica Rounded", "PingFang TC", sans-serif`;

    // 柔和外陰影與紙黏土厚實深色描邊（營造 3D 膨脹氣球感）
    ctx.save();
    ctx.shadowColor = 'rgba(10, 18, 36, 0.45)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.lineWidth = Math.max(10, fs * 0.2);
    ctx.strokeText(line, width * 0.5, y);
    ctx.restore();

    // 彩色膨脹主體
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(8, fs * 0.14);
    ctx.strokeText(line, width * 0.5, y);
    ctx.fillStyle = color;
    ctx.fillText(line, width * 0.5, y);

    // 頂部紙黏土柔和高光反光線
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.fillText(line, width * 0.5 - 2, y - fs * 0.055);
    ctx.restore();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
