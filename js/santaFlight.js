// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
import * as THREE from 'three';
import { createSoftCircleTexture } from './clayMaterials.js';

export class SantaFlightSystem {
  constructor(scene, sleighGroup) {
    this.scene = scene;
    this.sleighGroup = sleighGroup;

    this.isFlying = false;
    this.elapsed = 0;
    this.duration = 6.2;
    this.curve = null;

    this.originPos = sleighGroup ? sleighGroup.position.clone() : new THREE.Vector3(3.4, 3.8, 1.2);
    this.originRot = sleighGroup ? sleighGroup.rotation.clone() : new THREE.Euler(0, 0, 0);

    this.sparkCount = 240;
    this.sparkCursor = 0;
    this.sparkPositions = new Float32Array(this.sparkCount * 3);
    this.sparkVelocities = new Float32Array(this.sparkCount * 3);
    this.sparkAges = new Float32Array(this.sparkCount);

    for (let i = 0; i < this.sparkCount; i++) {
      this.sparkPositions[i * 3 + 1] = -999;
      this.sparkAges[i] = 999;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.sparkPositions, 3));
    this.sparkTexture = createSoftCircleTexture(
      'rgba(255, 245, 198, 1)',
      'rgba(255, 209, 102, 0.65)',
      'rgba(255, 180, 64, 0)',
      64
    );
    const mat = new THREE.PointsMaterial({
      color: '#ffe08a',
      map: this.sparkTexture,
      size: 0.42,
      transparent: true,
      opacity: 0.94,
      alphaTest: 0.02,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.sparkPoints = new THREE.Points(geo, mat);
    this.sparkPoints.name = 'SantaMagicSparks';
    this.scene.add(this.sparkPoints);
  }

  launch() {
    if (!this.sleighGroup || this.isFlying) return false;

    this.isFlying = true;
    this.elapsed = 0;

    const p0 = this.originPos.clone();
    const p1 = new THREE.Vector3(7.6, 6.9, -2.8);
    const p2 = new THREE.Vector3(-5.8, 8.6, -6.4);
    const p3 = new THREE.Vector3(-8.2, 6.8, 4.6);
    this.curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);

    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'santa-magic' } }));
    return true;
  }

  emitSparkBurst(origin, count = 8) {
    for (let i = 0; i < count; i++) {
      const idx = (this.sparkCursor % this.sparkCount) * 3;
      this.sparkCursor += 1;

      this.sparkPositions[idx] = origin.x + (Math.random() - 0.5) * 0.9;
      this.sparkPositions[idx + 1] = origin.y - 0.2 + (Math.random() - 0.5) * 0.5;
      this.sparkPositions[idx + 2] = origin.z + (Math.random() - 0.5) * 0.9;

      this.sparkVelocities[idx] = (Math.random() - 0.5) * 1.4;
      this.sparkVelocities[idx + 1] = -(1.2 + Math.random() * 1.8);
      this.sparkVelocities[idx + 2] = (Math.random() - 0.5) * 1.4;
      this.sparkAges[idx / 3] = 0;
    }
  }

  update(elapsed, dt) {
    if (this.sleighGroup && !this.isFlying) {
      this.sleighGroup.position.y = this.originPos.y + Math.sin(elapsed * 1.5) * 0.18;
    }

    if (this.isFlying && this.curve && this.sleighGroup) {
      this.elapsed += dt;
      const t = Math.min(this.elapsed / this.duration, 1);
      const pos = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t).normalize();

      this.sleighGroup.position.copy(pos);
      const lookTarget = pos.clone().add(tangent);
      this.sleighGroup.lookAt(lookTarget);

      this.emitSparkBurst(pos, 7);

      if (t >= 1) {
        this.isFlying = false;
        this.sleighGroup.position.copy(this.originPos);
        this.sleighGroup.rotation.copy(this.originRot);
      }
    }

    let dirty = false;
    for (let i = 0; i < this.sparkCount; i++) {
      if (this.sparkAges[i] < 1.8) {
        this.sparkAges[i] += dt;
        const idx = i * 3;
        this.sparkPositions[idx] += this.sparkVelocities[idx] * dt;
        this.sparkPositions[idx + 1] += this.sparkVelocities[idx + 1] * dt;
        this.sparkPositions[idx + 2] += this.sparkVelocities[idx + 2] * dt;
        dirty = true;
      }
    }
    if (dirty) {
      this.sparkPoints.geometry.attributes.position.needsUpdate = true;
    }
  }

  dispose() {
    if (this.sparkPoints) {
      this.scene.remove(this.sparkPoints);
      this.sparkPoints.geometry.dispose();
      this.sparkPoints.material.dispose();
      this.sparkPoints = null;
    }
    if (this.sparkTexture) {
      this.sparkTexture.dispose();
      this.sparkTexture = null;
    }
  }
}
