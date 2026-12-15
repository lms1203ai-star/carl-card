// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
import * as THREE from 'three';

export class InteractionController {
  constructor(canvas, sceneManager, weatherSystem, santaFlightSystem) {
    this.canvas = canvas;
    this.sceneManager = sceneManager;
    this.weatherSystem = weatherSystem;
    this.santaFlightSystem = santaFlightSystem;

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    this.activePointers = new Map();
    this.downPos = { x: 0, y: 0 };
    this.lastPos = { x: 0, y: 0 };
    this.movedDistance = 0;
    this.cloudBrushAccum = 0;
    this.cloudCooldown = 0;
    this.tapThresholdPx = 10;

    this.bindEvents();
  }

  updateNDC(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / Math.max(rect.height, 1)) * 2 + 1;
  }

  raycastTargets() {
    if (!this.sceneManager?.camera || !this.sceneManager?.scene) return [];
    this.raycaster.setFromCamera(this.pointerNDC, this.sceneManager.camera);
    const targets = [
      ...(this.sceneManager.getInteractiveTargets?.() || []),
      ...(this.weatherSystem?.getGiftPickables?.() || [])
    ];
    return this.raycaster.intersectObjects(targets, true);
  }

  isCloudHit(hits) {
    return hits.some((h) => {
      let curr = h.object;
      while (curr) {
        if (typeof curr.userData?.cloudIndex === 'number') return true;
        curr = curr.parent;
      }
      return false;
    });
  }

  extractHotspotKey(hits) {
    for (const h of hits) {
      const key = h.object?.userData?.hotspotKey;
      if (key) return key;
    }
    return null;
  }

  handlePointerDown = (e) => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size > 1) return;

    this.downPos = { x: e.clientX, y: e.clientY };
    this.lastPos = { x: e.clientX, y: e.clientY };
    this.movedDistance = 0;
    this.cloudBrushAccum = 0;
  };

  handlePointerMove = (e) => {
    if (!this.activePointers.has(e.pointerId) || this.activePointers.size > 1) return;

    const dx = e.clientX - this.lastPos.x;
    const dy = e.clientY - this.lastPos.y;
    const step = Math.hypot(dx, dy);
    this.movedDistance += step;
    this.lastPos = { x: e.clientX, y: e.clientY };

    if (this.cloudCooldown > 0) {
      this.cloudCooldown = Math.max(0, this.cloudCooldown - 0.016);
      return;
    }

    if (step > 2) {
      this.updateNDC(e.clientX, e.clientY);
      const hits = this.raycastTargets();
      if (this.isCloudHit(hits)) {
        this.cloudBrushAccum += step;
        if (this.cloudBrushAccum >= 48) {
          this.cloudBrushAccum = 0;
          this.cloudCooldown = 0.65;
          this.weatherSystem?.triggerCloudBrush(1);
        }
      }
    }
  };

  handlePointerUp = (e) => {
    const wasMultiTouch = this.activePointers.size > 1;
    this.activePointers.delete(e.pointerId);
    if (wasMultiTouch || this.movedDistance > this.tapThresholdPx) return;

    this.updateNDC(e.clientX, e.clientY);
    const hits = this.raycastTargets();
    const key = this.extractHotspotKey(hits);
    if (!key) return;

    if (key === 'tree') {
      this.weatherSystem?.dropGiftsFromTree(3);
      window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'tree' } }));
      return;
    }

    if (key === 'santa') {
      const launched = this.santaFlightSystem?.launch();
      if (launched) {
        window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'santa' } }));
      }
      return;
    }

    window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'hotspot-pop' } }));
    window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key } }));
  };

  bindEvents() {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  dispose() {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
    this.activePointers.clear();
  }
}
