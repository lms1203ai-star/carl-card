// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
// 雙節慶祝特效系統：
// - 聖誕節版：六角雪晶加強雪花 ＋ 空中綻放「Merry X'mas」3D 粒子煙火與多波星爆煙火
// - 跨年版：5→4→3→2→1 倒數結束後施放盛大高空煙火秀 ＋ 浮現「HAPPY NEW YEAR」3D 粒子煙火
import * as THREE from 'three';
import {
  createBalloonTextTexture,
  createSnowflakeCrystalTexture,
  createSoftCircleTexture,
  sampleFireworkTextPoints
} from './clayMaterials.js?v=1.5.1';

const FIREWORK_PALETTES = [
  ['#ffe38a', '#ffb84d', '#fff6d6'],
  ['#ff758f', '#ffccd5', '#ffe08a'],
  ['#7dd3fc', '#bae6fd', '#ffffff'],
  ['#6ee7b7', '#fde68a', '#ffffff'],
  ['#f472b6', '#c084fc', '#fef08a']
];

export class CelebrationSystem {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.getCamera = typeof options.getCamera === 'function' ? options.getCamera : null;
    this.weatherSystem = options.weatherSystem || null;
    this.anchors = options.anchors || {};
    this.onCountdownUpdate = typeof options.onCountdownUpdate === 'function' ? options.onCountdownUpdate : null;

    this.isActive = false;
    this.timers = [];
    this.bursts = [];
    this.textFireworks = [];
    this.balloonBanners = [];

    // 共用發光煙火粒子貼圖與精緻六角雪晶貼圖
    this.sparkTex = createSoftCircleTexture(
      'rgba(255, 255, 255, 1)',
      'rgba(255, 240, 200, 0.7)',
      'rgba(255, 220, 150, 0)',
      64
    );
    this.crystalTex = createSnowflakeCrystalTexture(128);

    // 聖誕節專屬「大型六角雪晶」飄雪層
    this.crystalCount = 170;
    this.crystalTimer = 0;
    this.crystalAlpha = 0;
    this.crystalPositions = new Float32Array(this.crystalCount * 3);
    this.crystalVelocities = new Float32Array(this.crystalCount * 3);
    this.initCrystalSnow();
  }

  initCrystalSnow() {
    for (let i = 0; i < this.crystalCount; i++) {
      this.crystalPositions[i * 3] = (Math.random() - 0.5) * 18;
      this.crystalPositions[i * 3 + 1] = Math.random() * 13 + 1.5;
      this.crystalPositions[i * 3 + 2] = (Math.random() - 0.5) * 18;

      this.crystalVelocities[i * 3] = (Math.random() - 0.5) * 0.45;
      this.crystalVelocities[i * 3 + 1] = -(0.75 + Math.random() * 0.95);
      this.crystalVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.crystalPositions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#ffffff',
      map: this.crystalTex,
      size: 0.62,
      transparent: true,
      opacity: 0,
      alphaTest: 0.02,
      depthWrite: false
    });
    this.crystalPoints = new THREE.Points(geo, mat);
    this.crystalPoints.name = 'CelebrationCrystalSnow';
    this.crystalPoints.visible = false;
    this.scene.add(this.crystalPoints);
  }

  schedule(delayMs, fn) {
    const id = window.setTimeout(() => {
      this.timers = this.timers.filter((t) => t !== id);
      fn();
    }, delayMs);
    this.timers.push(id);
  }

  clearSchedules() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
  }

  trigger(mode = 'christmas') {
    if (this.isActive) return false;
    this.isActive = true;

    if (mode === 'newyear') {
      this.startNewYearShow();
    } else {
      this.startChristmasShow();
    }
    return true;
  }

  startChristmasShow() {
    // 1. 啟動美麗雪花（微細柔雪 ＋ 大型六角雪晶雙層飛舞 10 秒）
    this.weatherSystem?.triggerCloudBrush(1.5);
    this.crystalTimer = 10.5;
    if (this.crystalPoints) this.crystalPoints.visible = true;

    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'celebration-fanfare' } }));

    // 2. 多波繽紛星爆煙火 ＋ 空中浮現「Merry X'mas」3D 粒子煙火
    this.spawnSphericalBurst(new THREE.Vector3(-4.6, 8.2, -1.8), FIREWORK_PALETTES[1], 110);
    this.schedule(450, () => {
      this.spawnSphericalBurst(new THREE.Vector3(4.8, 8.4, -1.6), FIREWORK_PALETTES[3], 110);
    });
    this.schedule(850, () => {
      this.spawnBalloonBanner(['Merry', '&', "X'mas"], {
        lineColors: ['#e85a54', '#f3c64f', '#42a86b'],
        targetY: 7.45,
        scaleX: 7.2,
        scaleY: 3.35,
        duration: 7.2
      });
      this.spawnTextFirework(["Merry X'mas"], {
        centerY: 6.95,
        worldWidth: 8.6,
        fontSize: 84,
        palette: ['#ffe38a', '#ff8fa3', '#ffffff', '#8ef5c8'],
        holdDuration: 6.6
      });
    });
    this.schedule(2100, () => {
      this.spawnSphericalBurst(new THREE.Vector3(-5.4, 9.2, -2.5), FIREWORK_PALETTES[0], 95);
    });
    this.schedule(3300, () => {
      this.spawnSphericalBurst(new THREE.Vector3(5.3, 9.0, -2.2), FIREWORK_PALETTES[2], 95);
    });
    this.schedule(4600, () => {
      this.spawnSphericalBurst(new THREE.Vector3(0.2, 10.2, -3.0), FIREWORK_PALETTES[4], 120);
    });

    this.schedule(8800, () => {
      this.isActive = false;
    });
  }

  startNewYearShow() {
    // 1. 執行 5 → 4 → 3 → 2 → 1 立體倒數
    const steps = ['5', '4', '3', '2', '1'];
    steps.forEach((label, idx) => {
      this.schedule(idx * 950, () => {
        this.onCountdownUpdate?.(label);
        window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'countdown-tick' } }));
      });
    });

    // 2. 倒數結束（0）瞬間：台北 101 周邊與小鎮高空連續施放盛大煙火 ＋ 浮現「HAPPY NEW YEAR」
    const zeroDelay = steps.length * 950;
    this.schedule(zeroDelay, () => {
      this.onCountdownUpdate?.(null);
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'celebration-fanfare' } }));

      const t101 = this.anchors.taipei101Top
        ? this.anchors.taipei101Top.clone()
        : new THREE.Vector3(-3.3, 5.5, -4.0);

      // 第一波齊射（含台北 101 旁雙高空煙火）
      this.spawnSphericalBurst(new THREE.Vector3(t101.x, 8.2, t101.z), FIREWORK_PALETTES[0], 140);
      this.spawnSphericalBurst(new THREE.Vector3(4.5, 8.4, -2.2), FIREWORK_PALETTES[1], 130);

      this.schedule(450, () => {
        this.spawnBalloonBanner(['Happy', '&', 'New Year'], {
          lineColors: ['#e85a54', '#f3c64f', '#42a86b'],
          targetY: 7.55,
          scaleX: 7.4,
          scaleY: 3.45,
          duration: 7.4
        });
        this.spawnTextFirework(['HAPPY', 'NEW YEAR'], {
          centerY: 7.05,
          worldWidth: 8.4,
          fontSize: 72,
          lineHeight: 84,
          palette: ['#ffe38a', '#ffd166', '#ff8fa3', '#7dd3fc', '#ffffff'],
          holdDuration: 6.8
        });
      });

      const waves = [
        { delay: 950, pos: [-5.6, 9.4, -1.8], pal: 2, count: 120 },
        { delay: 1450, pos: [5.4, 9.2, -1.4], pal: 4, count: 120 },
        { delay: 2200, pos: [t101.x + 0.4, 9.6, t101.z], pal: 0, count: 135 },
        { delay: 2900, pos: [0.0, 10.4, -3.2], pal: 1, count: 140 },
        { delay: 3700, pos: [-4.4, 8.6, 1.4], pal: 3, count: 115 },
        { delay: 4400, pos: [4.6, 8.8, 1.2], pal: 0, count: 125 },
        { delay: 5300, pos: [t101.x, 8.9, t101.z], pal: 4, count: 145 },
        { delay: 5600, pos: [3.8, 9.5, -2.5], pal: 2, count: 145 }
      ];

      waves.forEach((w) => {
        this.schedule(w.delay, () => {
          this.spawnSphericalBurst(
            new THREE.Vector3(w.pos[0], w.pos[1], w.pos[2]),
            FIREWORK_PALETTES[w.pal],
            w.count
          );
        });
      });

      this.schedule(8600, () => {
        this.isActive = false;
      });
    });
  }

  spawnBalloonBanner(lines, opts = {}) {
    const tex = createBalloonTextTexture(lines, {
      lineColors: opts.lineColors || ['#e85a54', '#f3c64f', '#42a86b'],
      fontSize: 84,
      lineGap: 78,
      width: 640,
      height: 300
    });
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    const sx = opts.scaleX || 7.2;
    const sy = opts.scaleY || 3.35;
    sprite.scale.set(sx * 0.65, sy * 0.65, 1);
    sprite.position.set(0, 4.4, -0.6);
    this.scene.add(sprite);
    this.balloonBanners.push({
      sprite,
      mat,
      tex,
      age: 0,
      duration: opts.duration || 7.2,
      targetY: opts.targetY || 7.45,
      scaleX: sx,
      scaleY: sy
    });
  }

  spawnSphericalBurst(origin, palette, count = 110) {
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const speed = 2.2 + Math.random() * 2.8;

      velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i * 3 + 1] = Math.cos(phi) * speed;
      velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      tmpColor.set(palette[i % palette.length]);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.44,
      map: this.sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      alphaTest: 0.01,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.bursts.push({
      points,
      positions,
      velocities,
      age: 0,
      maxAge: 2.35
    });

    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'firework-boom' } }));
  }

  spawnTextFirework(lines, opts = {}) {
    const sampled = sampleFireworkTextPoints(lines, {
      worldWidth: opts.worldWidth || 8.6,
      fontSize: opts.fontSize || 80,
      lineHeight: opts.lineHeight || 86,
      step: 4
    });
    if (!sampled.length) return;

    const count = sampled.length;
    const positions = new Float32Array(count * 3);
    const targets = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = opts.palette || FIREWORK_PALETTES[0];
    const tmpColor = new THREE.Color();

    // 依當下鏡頭水平角度自動面向觀看者
    const cam = this.getCamera?.();
    const yaw = cam ? Math.atan2(cam.position.x, cam.position.z) : 0;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const centerY = opts.centerY ?? 8.4;

    for (let i = 0; i < count; i++) {
      const p = sampled[i];
      // 起點聚集於空中中心點，展開綻放成字樣
      positions[i * 3] = (Math.random() - 0.5) * 0.4;
      positions[i * 3 + 1] = centerY + (Math.random() - 0.5) * 0.4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.4;

      targets[i * 3] = p.x * cosY + p.z * sinY;
      targets[i * 3 + 1] = centerY + p.y;
      targets[i * 3 + 2] = -p.x * sinY + p.z * cosY;

      tmpColor.set(palette[i % palette.length]);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.28,
      map: this.sparkTex,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      alphaTest: 0.01,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.textFireworks.push({
      points,
      positions,
      targets,
      count,
      age: 0,
      holdDuration: opts.holdDuration || 6.4
    });

    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'firework-boom' } }));
  }

  update(elapsed, dt) {
    // 1. 聖誕六角雪晶飄落層更新
    if (this.crystalTimer > 0) {
      this.crystalTimer = Math.max(0, this.crystalTimer - dt);
    }
    const targetCrystalAlpha = this.crystalTimer > 0
      ? (this.crystalTimer < 2.2 ? this.crystalTimer / 2.2 : 1)
      : 0;
    this.crystalAlpha = THREE.MathUtils.lerp(this.crystalAlpha, targetCrystalAlpha, Math.min(dt * 3.5, 1));

    if (this.crystalPoints) {
      if (this.crystalAlpha < 0.015 && this.crystalTimer === 0) {
        this.crystalPoints.visible = false;
      } else {
        this.crystalPoints.visible = true;
        this.crystalPoints.material.opacity = 0.92 * this.crystalAlpha;
        const pos = this.crystalPositions;
        const vel = this.crystalVelocities;
        for (let i = 0; i < this.crystalCount; i++) {
          const idx = i * 3;
          pos[idx] += (vel[idx] + Math.sin(elapsed * 1.1 + i) * 0.35) * dt;
          pos[idx + 1] += vel[idx + 1] * dt;
          pos[idx + 2] += (vel[idx + 2] + Math.cos(elapsed * 0.9 + i) * 0.35) * dt;
          if (pos[idx + 1] < 0.3) {
            pos[idx] = (Math.random() - 0.5) * 18;
            pos[idx + 1] = 12.5 + Math.random() * 2.5;
            pos[idx + 2] = (Math.random() - 0.5) * 18;
          }
        }
        this.crystalPoints.geometry.attributes.position.needsUpdate = true;
      }
    }

    // 2. 球形煙火綻放物理更新
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const t = b.age / b.maxAge;
      const drag = Math.pow(0.95, dt * 60);
      const count = b.positions.length / 3;

      for (let j = 0; j < count; j++) {
        const idx = j * 3;
        b.velocities[idx] *= drag;
        b.velocities[idx + 1] = b.velocities[idx + 1] * drag - 1.65 * dt;
        b.velocities[idx + 2] *= drag;

        b.positions[idx] += b.velocities[idx] * dt;
        b.positions[idx + 1] += b.velocities[idx + 1] * dt;
        b.positions[idx + 2] += b.velocities[idx + 2] * dt;
      }
      b.points.geometry.attributes.position.needsUpdate = true;
      b.points.material.opacity = Math.max(0, 1 - Math.pow(t, 1.5));

      if (b.age >= b.maxAge) {
        this.scene.remove(b.points);
        b.points.geometry.dispose();
        b.points.material.dispose();
        this.bursts.splice(i, 1);
      }
    }

    // 3. 浮空粒子字樣煙火（展開 → 閃爍停留 → 如星塵飄落消散）
    for (let i = this.textFireworks.length - 1; i >= 0; i--) {
      const tf = this.textFireworks[i];
      tf.age += dt;
      const expandEnd = 0.75;
      const fadeStart = tf.holdDuration - 1.6;

      if (tf.age < expandEnd) {
        const lerpA = Math.min(dt * 6.5, 1);
        for (let j = 0; j < tf.count * 3; j++) {
          tf.positions[j] = THREE.MathUtils.lerp(tf.positions[j], tf.targets[j], lerpA);
        }
      } else if (tf.age < fadeStart) {
        for (let j = 0; j < tf.count; j++) {
          const idx = j * 3;
          tf.positions[idx] = THREE.MathUtils.lerp(tf.positions[idx], tf.targets[idx], Math.min(dt * 4, 1));
          tf.positions[idx + 1] = tf.targets[idx + 1] + Math.sin(elapsed * 3.5 + j * 0.7) * 0.055;
          tf.positions[idx + 2] = THREE.MathUtils.lerp(tf.positions[idx + 2], tf.targets[idx + 2], Math.min(dt * 4, 1));
        }
        tf.points.material.opacity = 0.88 + Math.sin(elapsed * 12) * 0.1;
      } else {
        const fadeT = (tf.age - fadeStart) / (tf.holdDuration - fadeStart);
        for (let j = 0; j < tf.count; j++) {
          const idx = j * 3;
          tf.positions[idx + 1] -= (0.45 + (j % 5) * 0.14) * dt;
        }
        tf.points.material.opacity = Math.max(0, 1 - fadeT);
      }

      tf.points.geometry.attributes.position.needsUpdate = true;

      if (tf.age >= tf.holdDuration) {
        this.scene.remove(tf.points);
        tf.points.geometry.dispose();
        tf.points.material.dispose();
        this.textFireworks.splice(i, 1);
      }
    }

    // 4. 胖嘟嘟紙黏土立體氣球字（緩緩升起漂浮 → 輕微擺動 → 柔和淡出）
    for (let i = this.balloonBanners.length - 1; i >= 0; i--) {
      const bb = this.balloonBanners[i];
      bb.age += dt;
      const riseT = Math.min(bb.age / 0.9, 1);
      const easeOut = 1 - Math.pow(1 - riseT, 3);
      const fadeStart = bb.duration - 1.4;
      const alpha = bb.age < fadeStart ? easeOut : Math.max(0, 1 - (bb.age - fadeStart) / 1.4);

      bb.sprite.position.y = THREE.MathUtils.lerp(4.6, bb.targetY, easeOut) + Math.sin(elapsed * 2.4) * 0.16;
      const sFactor = 0.65 + 0.35 * easeOut;
      bb.sprite.scale.set(bb.scaleX * sFactor, bb.scaleY * sFactor, 1);
      bb.mat.opacity = alpha * 0.98;

      if (bb.age >= bb.duration) {
        this.scene.remove(bb.sprite);
        bb.mat.dispose();
        bb.tex.dispose();
        this.balloonBanners.splice(i, 1);
      }
    }
  }

  dispose() {
    this.clearSchedules();
    this.onCountdownUpdate?.(null);
    this.isActive = false;

    if (this.crystalPoints) {
      this.scene.remove(this.crystalPoints);
      this.crystalPoints.geometry.dispose();
      this.crystalPoints.material.dispose();
      this.crystalPoints = null;
    }
    this.bursts.forEach((b) => {
      this.scene.remove(b.points);
      b.points.geometry.dispose();
      b.points.material.dispose();
    });
    this.bursts = [];

    this.textFireworks.forEach((tf) => {
      this.scene.remove(tf.points);
      tf.points.geometry.dispose();
      tf.points.material.dispose();
    });
    this.textFireworks = [];

    this.balloonBanners.forEach((bb) => {
      this.scene.remove(bb.sprite);
      bb.mat.dispose();
      bb.tex.dispose();
    });
    this.balloonBanners = [];

    this.sparkTex.dispose();
    this.crystalTex.dispose();
  }
}
