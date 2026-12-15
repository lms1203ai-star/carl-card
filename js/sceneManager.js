// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js 與 ./vendor/OrbitControls.js
// 若環境尚未放置本機 vendor 檔，請參考 README.md 下載說明或於 index.html Import Map 切換 CDN 備援
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildTown } from './townBuilder.js';

export class SceneManager {
  constructor(canvas, initialState = {}) {
    this.canvas = canvas;
    this.state = {
      mode: initialState.mode || 'formal',
      theme: initialState.theme || 'editorial',
      config: initialState.config || {}
    };

    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.townRig = null;
    this.ambientLight = null;
    this.keyLight = null;
    this.rimLight = null;
    this.rafId = null;
    this.clock = new THREE.Clock();
    this.isContextLost = false;

    this.tour = {
      active: false,
      elapsed: 0,
      duration: 4.2
    };

    this.targetCameraDistance = this.getModeCameraDistance(this.state.mode);
    this.targetBgColor = new THREE.Color(this.getModeBgHex(this.state.mode));
    this.targetLightIntensity = this.getModeLightScale(this.state.mode);

    this.init();
    this.bindEvents();
    this.startLoop();
  }

  getModeCameraDistance(mode) {
    const sceneCfg = this.state.config?.scene || {};
    return mode === 'playful'
      ? Number(sceneCfg.playfulCameraDistance ?? 11.2)
      : Number(sceneCfg.formalCameraDistance ?? 14.5);
  }

  getModeBgHex(mode) {
    const override = this.state.config?.themeCustomOverride || {};
    if (this.state.theme === 'handcraft' && override.bgCanvas) {
      return override.bgCanvas;
    }
    return mode === 'playful' ? '#13283d' : '#0b132b';
  }

  getModeLightScale(mode) {
    const sceneCfg = this.state.config?.scene || {};
    return mode === 'playful'
      ? Number(sceneCfg.playfulBrightness ?? 1.04)
      : Number(sceneCfg.formalBrightness ?? 0.88);
  }

  init() {
    this.disposeSceneResources();
    this.isContextLost = false;

    if (!this.canvas) {
      throw new Error('找不到 #webgl-canvas 畫布節點，無法初始化 3D 場景。');
    }

    this.scene = new THREE.Scene();
    this.targetBgColor.set(this.getModeBgHex(this.state.mode));
    this.scene.background = this.targetBgColor.clone();
    this.scene.fog = new THREE.FogExp2(this.targetBgColor.getHex(), 0.022);

    const width = Math.max(this.canvas.clientWidth || window.innerWidth, 1);
    const height = Math.max(this.canvas.clientHeight || window.innerHeight, 1);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    const dist = this.getModeCameraDistance(this.state.mode);
    this.camera.position.set(dist * 0.72, dist * 0.46, dist * 0.72);

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false
      });
    } catch (err) {
      throw new Error(`WebGL 繪圖核心初始化失敗：${err?.message || err}`);
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 6.5;
    this.controls.maxDistance = 26;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.target.set(0, 1.4, 0);

    this.controls.addEventListener('start', () => {
      this.tour.active = false;
    });

    this.setupLights();
    this.townRig = buildTown(this.scene, { mode: this.state.mode });
    this.applyModeTargets(true);
  }

  setupLights() {
    const scale = this.getModeLightScale(this.state.mode);
    this.ambientLight = new THREE.HemisphereLight('#cfe3ff', '#263248', 0.9 * scale);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight('#fff2d6', 1.8 * scale);
    this.keyLight.position.set(10, 16, 11);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 45;
    const d = 14;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#7aa2e3', 0.75 * scale);
    this.rimLight.position.set(-12, 8, -10);
    this.scene.add(this.rimLight);
  }

  applyModeTargets(snap = false) {
    this.targetCameraDistance = this.getModeCameraDistance(this.state.mode);
    this.targetBgColor.set(this.getModeBgHex(this.state.mode));
    this.targetLightIntensity = this.getModeLightScale(this.state.mode);

    if (snap && this.camera && this.controls) {
      const dir = this.camera.position.clone().sub(this.controls.target).normalize();
      this.camera.position.copy(this.controls.target).addScaledVector(dir, this.targetCameraDistance);
    }
  }

  startTour() {
    this.tour.active = true;
    this.tour.elapsed = 0;
  }

  updateTour(dt) {
    if (!this.tour.active) return;
    this.tour.elapsed += dt;
    const t = Math.min(this.tour.elapsed / this.tour.duration, 1);
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const angle = THREE.MathUtils.lerp(0.65, 1.45, ease);
    const radius = THREE.MathUtils.lerp(
      this.targetCameraDistance * 1.18,
      this.targetCameraDistance * 0.92,
      Math.sin(ease * Math.PI)
    );
    const height = THREE.MathUtils.lerp(9.5, 5.4, Math.sin(ease * Math.PI));

    this.camera.position.set(
      Math.cos(angle) * radius,
      height,
      Math.sin(angle) * radius
    );
    this.camera.lookAt(this.controls.target);

    if (t >= 1) {
      this.tour.active = false;
    }
  }

  updateModeTransitions(dt) {
    const lerpAlpha = Math.min(dt * 3.5, 1);

    if (this.scene?.background instanceof THREE.Color) {
      this.scene.background.lerp(this.targetBgColor, lerpAlpha);
      if (this.scene.fog) this.scene.fog.color.copy(this.scene.background);
    }

    const scale = this.targetLightIntensity;
    if (this.ambientLight) {
      this.ambientLight.intensity = THREE.MathUtils.lerp(this.ambientLight.intensity, 0.9 * scale, lerpAlpha);
    }
    if (this.keyLight) {
      this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, 1.8 * scale, lerpAlpha);
    }
    if (this.rimLight) {
      this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, 0.75 * scale, lerpAlpha);
    }

    if (!this.tour.active && this.camera && this.controls) {
      const offset = this.camera.position.clone().sub(this.controls.target);
      const currentDist = offset.length();
      const nextDist = THREE.MathUtils.lerp(currentDist, this.targetCameraDistance, lerpAlpha * 0.65);
      if (Math.abs(nextDist - currentDist) > 0.01 && currentDist > 0.001) {
        offset.setLength(nextDist);
        this.camera.position.copy(this.controls.target).add(offset);
      }
    }
  }

  handleResize = () => {
    if (!this.renderer || !this.camera) return;
    const width = Math.max(this.canvas.clientWidth || window.innerWidth, 1);
    const height = Math.max(this.canvas.clientHeight || window.innerHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
  };

  handleStateChanged = (e) => {
    const { mode, theme, config } = e.detail || {};
    if (mode) this.state.mode = mode;
    if (theme) this.state.theme = theme;
    if (config) this.state.config = config;
    this.applyModeTargets(false);
  };

  handleReplayTour = () => {
    this.startTour();
  };

  handleContextLost = (e) => {
    e.preventDefault();
    this.isContextLost = true;
    this.stopLoop();
  };

  handleContextRestored = () => {
    this.init();
    this.startLoop();
  };

  handleRebuildRequested = () => {
    this.init();
    this.startLoop();
  };

  bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('card:state-changed', this.handleStateChanged);
    window.addEventListener('scene:replay-tour', this.handleReplayTour);
    window.addEventListener('scene:context-restored', this.handleContextRestored);
    window.addEventListener('scene:rebuild-requested', this.handleRebuildRequested);
    this.canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
  }

  startLoop() {
    if (this.rafId !== null) return;
    const tick = () => {
      this.rafId = requestAnimationFrame(tick);
      if (this.isContextLost || !this.renderer || !this.scene || !this.camera) return;

      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.elapsedTime;

      this.updateTour(dt);
      this.updateModeTransitions(dt);
      this.controls?.update();
      this.townRig?.update(elapsed, dt, this.state.mode);

      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  disposeSceneResources() {
    this.stopLoop();
    if (this.townRig?.dispose) {
      this.townRig.dispose();
      this.townRig = null;
    }
    if (this.controls) {
      this.controls.dispose();
      this.controls = null;
    }
    if (this.scene) {
      const disposeMaterial = (mat) => {
        if (!mat) return;
        const textureKeys = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'aoMap', 'bumpMap'];
        for (const key of textureKeys) {
          mat[key]?.dispose?.();
        }
        mat.dispose?.();
      };
      this.scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach(disposeMaterial);
        } else if (obj.material) {
          disposeMaterial(obj.material);
        }
      });
      this.scene = null;
    }
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }
  }

  getInteractiveTargets() {
    return this.townRig?.pickables || [];
  }

  getAnchors() {
    return this.townRig?.anchors || {};
  }

  destroy() {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('card:state-changed', this.handleStateChanged);
    window.removeEventListener('scene:replay-tour', this.handleReplayTour);
    window.removeEventListener('scene:context-restored', this.handleContextRestored);
    window.removeEventListener('scene:rebuild-requested', this.handleRebuildRequested);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.disposeSceneResources();
  }
}
