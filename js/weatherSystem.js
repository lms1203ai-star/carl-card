// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
// 降雪互動系統：預設晴朗無雪（可於後台切換常駐降雪），刷動雲朵後開始飄雪約 10 秒並漸停
import * as THREE from 'three';
import { createSoftCircleTexture } from './clayMaterials.js';

export class WeatherSystem {
  constructor(scene, anchors = {}, options = {}) {
    this.scene = scene;
    this.anchors = anchors;

    this.autoSnow = Boolean(options.autoSnow ?? false);
    this.baseIntensity = THREE.MathUtils.clamp(Number(options.snowIntensity ?? 0.9), 0.1, 1.5);
    this.snowDuration = THREE.MathUtils.clamp(Number(options.snowDuration ?? 10), 4, 30);

    this.snowTimer = 0;
    this.brushBoost = 0;
    this.currentAlpha = this.autoSnow ? 1 : 0;

    this.snowCount = 680;
    this.snowPoints = null;
    this.snowPositions = null;
    this.snowVelocities = null;
    this.snowTexture = null;

    this.initSnow();
  }

  initSnow() {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.snowCount * 3);
    const velocities = new Float32Array(this.snowCount * 3);

    for (let i = 0; i < this.snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 17;
      positions[i * 3 + 1] = Math.random() * 12 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 17;

      velocities[i * 3] = (Math.random() - 0.5) * 0.4;
      velocities[i * 3 + 1] = -(1.1 + Math.random() * 1.4);
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.snowTexture = createSoftCircleTexture(
      'rgba(255, 255, 255, 1)',
      'rgba(240, 246, 255, 0.72)',
      'rgba(240, 246, 255, 0)',
      64
    );
    const mat = new THREE.PointsMaterial({
      color: '#f8fbff',
      map: this.snowTexture,
      size: 0.24,
      transparent: true,
      opacity: this.autoSnow ? 0.88 : 0,
      alphaTest: 0.01,
      depthWrite: false
    });

    this.snowPositions = positions;
    this.snowVelocities = velocities;
    this.snowPoints = new THREE.Points(geo, mat);
    this.snowPoints.name = 'SnowParticles';
    this.snowPoints.visible = this.autoSnow;
    this.scene.add(this.snowPoints);
  }

  triggerCloudBrush(strength = 1) {
    this.snowTimer = this.snowDuration;
    this.brushBoost = Math.min(this.brushBoost + 0.45 * strength, 1.2);
    if (this.snowPoints) {
      this.snowPoints.visible = true;
    }
    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'snow-brush' } }));
  }

  setConfigIntensity(intensity) {
    this.baseIntensity = THREE.MathUtils.clamp(Number(intensity ?? 0.9), 0.1, 1.5);
  }

  setWeatherConfig({ autoSnow, snowIntensity, snowDuration } = {}) {
    if (typeof autoSnow === 'boolean') {
      this.autoSnow = autoSnow;
      if (this.autoSnow && this.snowPoints) {
        this.snowPoints.visible = true;
      }
    }
    if (snowIntensity !== undefined) {
      this.baseIntensity = THREE.MathUtils.clamp(Number(snowIntensity), 0.1, 1.5);
    }
    if (snowDuration !== undefined) {
      this.snowDuration = THREE.MathUtils.clamp(Number(snowDuration), 4, 30);
    }
  }

  update(elapsed, dt) {
    if (this.snowTimer > 0) {
      this.snowTimer = Math.max(0, this.snowTimer - dt);
      if (this.snowTimer === 0) {
        this.brushBoost = 0;
      }
    }

    const isSnowActive = this.autoSnow || this.snowTimer > 0;
    let targetAlpha = 0;
    if (this.autoSnow) {
      targetAlpha = 1;
    } else if (this.snowTimer > 0) {
      // 最後 2.4 秒平滑漸停，營造柔和收雪感
      targetAlpha = this.snowTimer < 2.4 ? Math.max(0, this.snowTimer / 2.4) : 1;
    }

    const fadeRate = targetAlpha > this.currentAlpha ? 4.5 : 2.2;
    this.currentAlpha = THREE.MathUtils.lerp(this.currentAlpha, targetAlpha, Math.min(dt * fadeRate, 1));

    if (!this.snowPoints) return;

    if (!isSnowActive && this.currentAlpha < 0.015) {
      this.currentAlpha = 0;
      this.snowPoints.visible = false;
      return;
    }

    this.snowPoints.visible = true;
    this.snowPoints.material.opacity = 0.88 * this.currentAlpha;

    const activeScale = Math.max(0.35, this.baseIntensity + this.brushBoost * 0.45);
    const visibleCount = Math.min(
      this.snowCount,
      Math.floor(this.snowCount * Math.min(activeScale, 1.25))
    );

    this.snowPoints.geometry.setDrawRange(0, visibleCount);
    const pos = this.snowPositions;
    const vel = this.snowVelocities;

    for (let i = 0; i < visibleCount; i++) {
      const idx = i * 3;
      pos[idx] += (vel[idx] + Math.sin(elapsed * 0.9 + i) * 0.25) * dt * activeScale;
      pos[idx + 1] += vel[idx + 1] * dt * activeScale;
      pos[idx + 2] += (vel[idx + 2] + Math.cos(elapsed * 0.8 + i) * 0.25) * dt * activeScale;

      if (pos[idx + 1] < 0.2) {
        pos[idx] = (Math.random() - 0.5) * 17;
        pos[idx + 1] = 11.5 + Math.random() * 2.5;
        pos[idx + 2] = (Math.random() - 0.5) * 17;
      }
    }
    this.snowPoints.geometry.attributes.position.needsUpdate = true;
  }

  getGiftPickables() {
    return [];
  }

  dispose() {
    if (this.snowPoints) {
      this.scene.remove(this.snowPoints);
      this.snowPoints.geometry.dispose();
      this.snowPoints.material.dispose();
      this.snowPoints = null;
    }
    if (this.snowTexture) {
      this.snowTexture.dispose();
      this.snowTexture = null;
    }
  }
}
