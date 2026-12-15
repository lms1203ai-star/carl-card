// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
// 聖誕老公公三段式電影飛行系統：繞行聖誕樹並灑下金色魔法與迷你禮物 → 直飛螢幕鏡頭 → 消失後出現信件
import * as THREE from 'three';
import { createRoundedBoxGeometry, createSoftCircleTexture } from './clayMaterials.js';

export class SantaFlightSystem {
  constructor(scene, sleighGroup, options = {}) {
    this.scene = scene;
    this.sleighGroup = sleighGroup;
    this.getCamera = typeof options.getCamera === 'function' ? options.getCamera : null;
    this.onFlightComplete = typeof options.onFlightComplete === 'function' ? options.onFlightComplete : null;

    this.isFlying = false;
    this.isVanished = false;
    this.pendingRevealTimer = 0;
    this.elapsed = 0;
    this.duration = 6.8;
    this.curve = null;

    this.originPos = sleighGroup ? sleighGroup.position.clone() : new THREE.Vector3(4.35, 5.4, 1.85);
    this.originRot = sleighGroup ? sleighGroup.rotation.clone() : new THREE.Euler(0.05, -1.18, 0.03);

    // 灑落迷你紙黏土禮物排程與實體池
    this.giftDropThresholds = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
    this.nextGiftDropIdx = 0;
    this.droppedGifts = [];
    this.giftBoxGeo = createRoundedBoxGeometry(0.36, 0.32, 0.36, 0.06, 3);
    this.giftBand1Geo = createRoundedBoxGeometry(0.38, 0.33, 0.08, 0.015, 2);
    this.giftBand2Geo = createRoundedBoxGeometry(0.08, 0.33, 0.38, 0.015, 2);
    this.giftRibbonMat = new THREE.MeshStandardMaterial({ color: '#f3d27a', roughness: 0.6 });
    this.giftBodyMats = [
      new THREE.MeshStandardMaterial({ color: '#c44b5a', roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: '#4d6f9e', roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: '#4a8576', roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: '#c98856', roughness: 0.78 })
    ];

    // 金色魔法粒子系統
    this.sparkCount = 340;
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
      size: 0.44,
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
    if (!this.sleighGroup || this.isFlying || this.isVanished) return false;

    this.isFlying = true;
    this.isVanished = false;
    this.pendingRevealTimer = 0;
    this.elapsed = 0;
    this.nextGiftDropIdx = 0;
    this.sleighGroup.visible = true;

    const cam = this.getCamera?.();
    const treeCenter = new THREE.Vector3(0, 3.8, 0);
    const camPos = cam ? cam.position.clone() : new THREE.Vector3(2.8, 11.2, 16.4);

    // 計算「由聖誕樹指向當下鏡頭」的動態方向向量，不論使用者轉至哪個視角都能迎面飛向觀眾
    const toCam = camPos.clone().sub(treeCenter);
    const horizToCam = new THREE.Vector3(toCam.x, 0, toCam.z).normalize();
    if (horizToCam.lengthSq() < 0.001) horizToCam.set(0, 0, 1);
    const up = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(up, horizToCam).normalize();

    const p0 = this.originPos.clone();
    // 第一段：優雅螺旋繞行聖誕樹（右後 → 正後 → 左側 → 左前）
    const p1 = new THREE.Vector3(0, 5.9, 0)
      .addScaledVector(right, 4.9)
      .addScaledVector(horizToCam, -2.1);
    const p2 = new THREE.Vector3(0, 6.4, 0)
      .addScaledVector(horizToCam, -5.2);
    const p3 = new THREE.Vector3(0, 5.5, 0)
      .addScaledVector(right, -5.0)
      .addScaledVector(horizToCam, -0.4);
    const p4 = new THREE.Vector3(0, 4.6, 0)
      .addScaledVector(right, -2.5)
      .addScaledVector(horizToCam, 4.4);
    // 第二段：轉正對準觀眾螢幕，俯衝直飛向鏡頭並穿過視角邊緣消失
    const p5 = treeCenter.clone().lerp(camPos, 0.58);
    p5.y += 0.65;
    const flyPast = camPos.clone().addScaledVector(toCam.clone().normalize(), 1.6);
    flyPast.y -= 0.15;

    this.curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4, p5, flyPast]);

    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'santa-magic' } }));
    return true;
  }

  restoreSleigh() {
    if (!this.sleighGroup) return;
    this.isFlying = false;
    this.isVanished = false;
    this.pendingRevealTimer = 0;
    this.sleighGroup.position.copy(this.originPos);
    this.sleighGroup.rotation.copy(this.originRot);
    this.sleighGroup.scale.setScalar(1);
    this.sleighGroup.visible = true;
  }

  spawnDroppedGift(origin) {
    const g = new THREE.Group();
    const mat = this.giftBodyMats[this.droppedGifts.length % this.giftBodyMats.length];
    const box = new THREE.Mesh(this.giftBoxGeo, mat);
    box.castShadow = true;
    const b1 = new THREE.Mesh(this.giftBand1Geo, this.giftRibbonMat);
    const b2 = new THREE.Mesh(this.giftBand2Geo, this.giftRibbonMat);
    g.add(box, b1, b2);
    g.position.copy(origin).add(new THREE.Vector3(0, -0.35, 0));

    const velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 1.6,
      0.8 + Math.random() * 0.7,
      (Math.random() - 0.5) * 1.6
    );
    this.scene.add(g);
    this.droppedGifts.push({
      mesh: g,
      velocity,
      bounces: 0,
      age: 0,
      maxAge: 9.5
    });
    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'gift-drop' } }));
  }

  emitSparkBurst(origin, count = 8, spread = 1.4) {
    for (let i = 0; i < count; i++) {
      const idx = (this.sparkCursor % this.sparkCount) * 3;
      this.sparkCursor += 1;

      this.sparkPositions[idx] = origin.x + (Math.random() - 0.5) * 0.9;
      this.sparkPositions[idx + 1] = origin.y - 0.15 + (Math.random() - 0.5) * 0.5;
      this.sparkPositions[idx + 2] = origin.z + (Math.random() - 0.5) * 0.9;

      this.sparkVelocities[idx] = (Math.random() - 0.5) * spread;
      this.sparkVelocities[idx + 1] = -(0.9 + Math.random() * 1.6);
      this.sparkVelocities[idx + 2] = (Math.random() - 0.5) * spread;
      this.sparkAges[idx / 3] = 0;
    }
  }

  update(elapsed, dt) {
    if (this.sleighGroup && !this.isFlying && !this.isVanished) {
      this.sleighGroup.position.y = this.originPos.y + Math.sin(elapsed * 1.5) * 0.18;
    }

    // 消失後的戲劇停頓（0.38 秒），接著觸發信封詢問視窗
    if (this.pendingRevealTimer > 0) {
      this.pendingRevealTimer = Math.max(0, this.pendingRevealTimer - dt);
      if (this.pendingRevealTimer === 0) {
        this.onFlightComplete?.();
      }
    }

    if (this.isFlying && this.curve && this.sleighGroup) {
      this.elapsed += dt;
      const t = Math.min(this.elapsed / this.duration, 1);
      // 後段朝鏡頭俯衝略微加速，增強臨場衝擊感
      const easedT = t < 0.7 ? t : 0.7 + Math.pow((t - 0.7) / 0.3, 1.15) * 0.3;
      const clampedT = Math.min(easedT, 1);

      const pos = this.curve.getPointAt(clampedT);
      const tangent = this.curve.getTangentAt(clampedT).normalize();

      this.sleighGroup.position.copy(pos);
      const lookTarget = pos.clone().add(tangent);
      this.sleighGroup.lookAt(lookTarget);

      // 繞樹期間定點灑下迷你聖誕禮物
      while (
        this.nextGiftDropIdx < this.giftDropThresholds.length &&
        t >= this.giftDropThresholds[this.nextGiftDropIdx]
      ) {
        this.spawnDroppedGift(pos);
        this.nextGiftDropIdx += 1;
      }

      this.emitSparkBurst(pos, t > 0.68 ? 12 : 7, t > 0.68 ? 2.4 : 1.4);

      if (t >= 0.96) {
        this.emitSparkBurst(pos, 32, 3.6);
        this.isFlying = false;
        this.isVanished = true;
        this.sleighGroup.visible = false;
        this.pendingRevealTimer = 0.38;
      }
    }

    // 更新空投迷你禮物的重力、雪地彈跳與柔和淡出
    const groundY = 0.5;
    for (let i = this.droppedGifts.length - 1; i >= 0; i--) {
      const item = this.droppedGifts[i];
      item.age += dt;
      item.velocity.y -= 9.8 * dt;
      item.mesh.position.addScaledVector(item.velocity, dt);
      item.mesh.rotation.x += 1.9 * dt;
      item.mesh.rotation.z += 1.4 * dt;

      if (item.mesh.position.y <= groundY) {
        item.mesh.position.y = groundY;
        if (item.bounces < 2 && Math.abs(item.velocity.y) > 1.1) {
          item.velocity.y = -item.velocity.y * 0.42;
          item.velocity.x *= 0.62;
          item.velocity.z *= 0.62;
          item.bounces += 1;
        } else {
          item.velocity.set(0, 0, 0);
          item.mesh.rotation.x = THREE.MathUtils.lerp(item.mesh.rotation.x, 0, Math.min(dt * 6, 1));
          item.mesh.rotation.z = THREE.MathUtils.lerp(item.mesh.rotation.z, 0, Math.min(dt * 6, 1));
        }
      }

      if (item.age > item.maxAge - 1.2) {
        const s = Math.max(0.01, (item.maxAge - item.age) / 1.2);
        item.mesh.scale.setScalar(s);
      }

      if (item.age >= item.maxAge) {
        this.scene.remove(item.mesh);
        this.droppedGifts.splice(i, 1);
      }
    }

    // 更新金色魔法粒子
    let dirty = false;
    for (let i = 0; i < this.sparkCount; i++) {
      if (this.sparkAges[i] < 1.9) {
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
    this.droppedGifts.forEach((g) => this.scene.remove(g.mesh));
    this.droppedGifts = [];
    this.giftBoxGeo.dispose();
    this.giftBand1Geo.dispose();
    this.giftBand2Geo.dispose();
    this.giftRibbonMat.dispose();
    this.giftBodyMats.forEach((m) => m.dispose());
  }
}
