// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js
// 3D 互動控制器：刷雲降雪、禮盒拆箱出玩具、房屋與路燈獨立開關、雪橇飛行、頂星雙擊開啟後台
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
    this.tapThresholdPx = 12;

    // 聖誕樹頂端星星雙擊計時器（650ms 內連點 2 下開啟後台）
    this.lastStarTapAt = 0;
    this.starDoubleTapMs = 650;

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

  extractHitMeta(hits) {
    // 若同時命中樹頂星星的加大感應球與樹身，優先判定為 tree-star
    for (const h of hits) {
      if (h.object?.userData?.hotspotKey === 'tree-star') {
        return { key: 'tree-star', userData: h.object.userData };
      }
    }
    for (const h of hits) {
      const key = h.object?.userData?.hotspotKey;
      if (key) {
        return { key, userData: h.object.userData };
      }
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

    if (step > 1.5) {
      this.updateNDC(e.clientX, e.clientY);
      const hits = this.raycastTargets();
      if (this.isCloudHit(hits)) {
        this.cloudBrushAccum += step;
        if (this.cloudBrushAccum >= 24) {
          this.cloudBrushAccum = 0;
          this.cloudCooldown = 0.45;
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
    if (!hits.length) return;

    // 輕點雲朵也可立即觸發降雪
    if (this.isCloudHit(hits)) {
      this.weatherSystem?.triggerCloudBrush(1);
      return;
    }

    const hit = this.extractHitMeta(hits);
    if (!hit) return;

    const townRig = this.sceneManager?.townRig;

    // 1. 聖誕樹頂端星星：連點 2 下開啟後台
    if (hit.key === 'tree-star') {
      const now = performance.now();
      townRig?.pulseStar?.();
      if (now - this.lastStarTapAt <= this.starDoubleTapMs) {
        this.lastStarTapAt = 0;
        window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'star-open' } }));
        window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'tree-star', action: 'open-admin' } }));
      } else {
        this.lastStarTapAt = now;
        window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'star-tap' } }));
      }
      return;
    }

    // 2. 獨立禮物盒：點擊拆開彈出專屬紙黏土玩具（再點一次重新包起）
    if (hit.key === 'gift' && typeof hit.userData.giftId === 'number') {
      const res = townRig?.toggleGift?.(hit.userData.giftId);
      if (res) {
        window.dispatchEvent(
          new CustomEvent('audio:cue', { detail: { cue: res.isOpen ? 'gift-drop' : 'light-toggle' } })
        );
        window.dispatchEvent(
          new CustomEvent('hotspot:selected', {
            detail: { key: 'gift', giftId: hit.userData.giftId, isOpen: res.isOpen, toyType: res.toyType }
          })
        );
      }
      return;
    }

    // 3. 台北 101：點擊觸發蹦跳揮手與 7 層樓層燈光閃爍秀
    if (hit.key === 'taipei101') {
      townRig?.triggerTaipei101Show?.(6.5);
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'star-open' } }));
      window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'taipei101' } }));
      return;
    }

    // 3b. 美麗華摩天輪：點擊加速旋轉並切換霓虹燈色
    if (hit.key === 'miramar') {
      townRig?.triggerMiramarBoost?.(6.5);
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'ferris-chime' } }));
      window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'miramar' } }));
      return;
    }

    // 3c. 圓山大飯店：點擊切換宮殿燈亮暗＋紅燈籠搖晃與五聲音階鐘鈴
    if (hit.key === 'grandhotel') {
      const isLit = townRig?.toggleGrandHotelLight?.();
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'pentatonic-bell' } }));
      window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'grandhotel', isLit } }));
      return;
    }

    // 3d. 中正紀念堂：點擊切換大廳燈亮暗＋大門微開合
    if (hit.key === 'cksmemorial') {
      const res = townRig?.toggleCksMemorial?.();
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'stately-chime' } }));
      window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'cksmemorial', ...res } }));
      return;
    }

    // 3e. 貓空纜車：點擊切換加速／常速滑行並發出叮咚響鈴
    if (hit.key === 'gondola') {
      const fast = townRig?.toggleGondolaSpeed?.();
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'gondola-ding' } }));
      window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'gondola', fast } }));
      return;
    }

    // 4. 獨立房屋（含板橋車站）：點擊切換窗戶亮燈／暗燈
    if (hit.key === 'house' && typeof hit.userData.houseId === 'number') {
      const isLit = townRig?.toggleHouseLight?.(hit.userData.houseId);
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'light-toggle' } }));
      window.dispatchEvent(
        new CustomEvent('hotspot:selected', {
          detail: { key: 'house', houseId: hit.userData.houseId, isLit }
        })
      );
      return;
    }

    // 4. 獨立路燈：點擊切換燈泡與光暈亮燈／暗燈
    if (hit.key === 'lamp' && typeof hit.userData.lampId === 'number') {
      const isLit = townRig?.toggleLampLight?.(hit.userData.lampId);
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'light-toggle' } }));
      window.dispatchEvent(
        new CustomEvent('hotspot:selected', {
          detail: { key: 'lamp', lampId: hit.userData.lampId, isLit }
        })
      );
      return;
    }

    // 5. 聖誕老公公與麋鹿雪橇：點擊起飛繞島（飛畢後出現信封開卡詢問）
    if (hit.key === 'santa') {
      const launched = this.santaFlightSystem?.launch();
      if (launched) {
        window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'santa', launched: true } }));
      }
      return;
    }

    // 6. 高鐵列車：輕點發出可愛列車鈴聲
    if (hit.key === 'train') {
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'train-chime' } }));
      window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'train' } }));
      return;
    }

    // 7. 聖誕樹身：輕輕搖晃並發出清脆鈴聲
    if (hit.key === 'tree') {
      townRig?.shakeTree?.();
      window.dispatchEvent(new CustomEvent('audio:cue', { detail: { cue: 'hotspot-pop' } }));
      window.dispatchEvent(new CustomEvent('hotspot:selected', { detail: { key: 'tree' } }));
    }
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
