// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
import * as THREE from 'three';
import { createRoundedBoxGeometry, createSoftCircleTexture } from './clayMaterials.js';

export class WeatherSystem {
  constructor(scene, anchors = {}, options = {}) {
    this.scene = scene;
    this.anchors = anchors;
    this.baseIntensity = THREE.MathUtils.clamp(Number(options.snowIntensity ?? 0.75), 0, 1.5);
    this.boostTimer = 0;
    this.boostLevel = 0;

    this.snowCount = 650;
    this.snowPoints = null;
    this.snowPositions = null;
    this.snowVelocities = null;
    this.snowTexture = null;

    this.droppedGifts = [];
    this.giftGeo = createRoundedBoxGeometry(0.42, 0.38, 0.42, 0.06, 3);
    this.giftMats = [
      new THREE.MeshStandardMaterial({ color: '#b84b59', roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: '#546e9c', roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: '#d6b46b', roughness: 0.72 })
    ];

    this.initSnow();
  }

  initSnow() {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.snowCount * 3);
    const velocities = new Float32Array(this.snowCount * 3);

    for (let i = 0; i < this.snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 1] = Math.random() * 12 + 0.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16;

      velocities[i * 3] = (Math.random() - 0.5) * 0.4;
      velocities[i * 3 + 1] = -(1.1 + Math.random() * 1.4);
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.snowTexture = createSoftCircleTexture(
      'rgba(255, 255, 255, 1)',
      'rgba(240, 246, 255, 0.7)',
      'rgba(240, 246, 255, 0)',
      64
    );
    const mat = new THREE.PointsMaterial({
      color: '#f8fbff',
      map: this.snowTexture,
      size: 0.24,
      transparent: true,
      opacity: 0.88,
      alphaTest: 0.02,
      depthWrite: false
    });

    this.snowPositions = positions;
    this.snowVelocities = velocities;
    this.snowPoints = new THREE.Points(geo, mat);
    this.snowPoints.name = 'SnowParticles';
    this.scene.add(this.snowPoints);
  }

  triggerCloudBrush(strength = 1) {
    this.boostTimer = 4.5;
    this.boostLevel = Math.min(this.boostLevel + 0.65 * strength, 1.8);
    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'snow-brush' } }));
  }

  dropGiftsFromTree(count = 3) {
    const origin = this.anchors.treeTop
      ? this.anchors.treeTop.clone()
      : new THREE.Vector3(-1.6, 4.2, -0.8);

    const safeCount = Math.min(Math.max(count, 1), 6);
    for (let i = 0; i < safeCount; i++) {
      const mat = this.giftMats[(i + this.droppedGifts.length) % this.giftMats.length];
      const mesh = new THREE.Mesh(this.giftGeo, mat);
      mesh.position.copy(origin).add(
        new THREE.Vector3((Math.random() - 0.5) * 0.9, -0.2, (Math.random() - 0.5) * 0.9)
      );
      mesh.castShadow = true;
      mesh.userData.hotspotKey = 'gifts';

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 3.4,
        1.4 + Math.random() * 1.6,
        (Math.random() - 0.5) * 3.4
      );

      this.scene.add(mesh);
      this.droppedGifts.push({
        mesh,
        velocity,
        bounces: 0,
        age: 0,
        maxAge: 14
      });
    }

    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'gift-drop' } }));
  }

  setConfigIntensity(intensity) {
    this.baseIntensity = THREE.MathUtils.clamp(Number(intensity ?? 0.75), 0, 1.5);
  }

  update(elapsed, dt) {
    if (this.boostTimer > 0) {
      this.boostTimer = Math.max(0, this.boostTimer - dt);
      if (this.boostTimer === 0) this.boostLevel = 0;
    }

    const activeScale = Math.max(0.15, this.baseIntensity + this.boostLevel);
    const visibleCount = Math.min(
      this.snowCount,
      Math.floor(this.snowCount * Math.min(activeScale, 1.25))
    );

    if (this.snowPoints) {
      this.snowPoints.geometry.setDrawRange(0, visibleCount);
      const pos = this.snowPositions;
      const vel = this.snowVelocities;

      for (let i = 0; i < visibleCount; i++) {
        const idx = i * 3;
        pos[idx] += (vel[idx] + Math.sin(elapsed * 0.9 + i) * 0.25) * dt * activeScale;
        pos[idx + 1] += vel[idx + 1] * dt * activeScale;
        pos[idx + 2] += (vel[idx + 2] + Math.cos(elapsed * 0.8 + i) * 0.25) * dt * activeScale;

        if (pos[idx + 1] < 0.2) {
          pos[idx] = (Math.random() - 0.5) * 16;
          pos[idx + 1] = 11.5 + Math.random() * 2.5;
          pos[idx + 2] = (Math.random() - 0.5) * 16;
        }
      }
      this.snowPoints.geometry.attributes.position.needsUpdate = true;
    }

    const groundY = 0.46;
    for (let i = this.droppedGifts.length - 1; i >= 0; i--) {
      const item = this.droppedGifts[i];
      item.age += dt;
      item.velocity.y -= 9.8 * dt;
      item.mesh.position.addScaledVector(item.velocity, dt);
      item.mesh.rotation.x += 2.2 * dt;
      item.mesh.rotation.z += 1.6 * dt;

      if (item.mesh.position.y <= groundY) {
        item.mesh.position.y = groundY;
        if (item.bounces < 2 && Math.abs(item.velocity.y) > 1.2) {
          item.velocity.y = -item.velocity.y * 0.42;
          item.velocity.x *= 0.65;
          item.velocity.z *= 0.65;
          item.bounces += 1;
        } else {
          item.velocity.set(0, 0, 0);
        }
      }

      if (item.age >= item.maxAge) {
        this.scene.remove(item.mesh);
        this.droppedGifts.splice(i, 1);
      }
    }
  }

  getGiftPickables() {
    return this.droppedGifts.map((g) => g.mesh);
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
    this.droppedGifts.forEach((g) => this.scene.remove(g.mesh));
    this.droppedGifts = [];
    this.giftGeo.dispose();
    this.giftMats.forEach((m) => m.dispose());
  }
}
