// 透過 index.html 的 Import Map 對應至本機 ./vendor/three.module.js 與 ./vendor/OrbitControls.js
// 若環境尚未放置本機 vendor 檔，請參考 README.md 下載說明或於 index.html Import Map 切換 CDN 備援
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildTown } from './townBuilder.js?v=1.5.1';
import { createSoftCircleTexture } from './clayMaterials.js?v=1.5.1';

export class SceneManager {
  constructor(canvas, initialState = {}) {
    this.canvas = canvas;
    this.state = {
      mode: 'playful',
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
    this.bounceLight = null;
    this.starfield = null;
    this.starTex = null;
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

  getModeCameraDistance() {
    const sceneCfg = this.state.config?.scene || {};
    const baseDist = Number(sceneCfg.cameraDistance ?? sceneCfg.playfulCameraDistance ?? 19.5);
    const width = Math.max(this.canvas?.clientWidth || window.innerWidth || 1, 1);
    const height = Math.max(this.canvas?.clientHeight || window.innerHeight || 1, 1);
    const aspect = width / height;
    // 窄螢幕／直式手機自動拉遠鏡頭，確保完整圓形微縮小鎮與雲朵落於畫面中央
    const aspectScale = aspect < 1.18 ? 1.18 / Math.max(aspect, 0.56) : 1.0;
    return baseDist * aspectScale;
  }

  getModeBgHex() {
    const override = this.state.config?.themeCustomOverride || {};
    return override.bgCanvas || '#233452';
  }

  getModeLightScale() {
    const sceneCfg = this.state.config?.scene || {};
    return Number(sceneCfg.brightness ?? sceneCfg.playfulBrightness ?? 1.06);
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
    this.scene.fog = new THREE.FogExp2(this.targetBgColor.getHex(), 0.01);

    const width = Math.max(this.canvas.clientWidth || window.innerWidth, 1);
    const height = Math.max(this.canvas.clientHeight || window.innerHeight, 1);

    this.camera = new THREE.PerspectiveCamera(36, width / height, 0.2, 180);
    const dist = this.getModeCameraDistance(this.state.mode);
    // 經典微縮模型 3/4 俯視構圖（完整展現圓形雪地小鎮與中央聖誕樹）
    this.camera.position.set(dist * 0.14, dist * 0.56, dist * 0.82);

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
    this.renderer.toneMappingExposure = 1.08;

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 9.0;
    this.controls.maxDistance = 44;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.target.set(0, 1.35, 0);

    this.controls.addEventListener('start', () => {
      this.tour.active = false;
    });

    this.setupLights();
    this.setupStarfield();
    this.townRig = buildTown(this.scene, {
      mode: 'playful',
      train: this.state.config?.train,
      defaultLightsOn: this.state.config?.scene?.defaultLightsOn,
      treeBlinkMode: this.state.config?.scene?.treeBlinkMode,
      taipei101BlinkMode: this.state.config?.scene?.taipei101BlinkMode
    });
    this.applyModeTargets(true);
  }

  setupStarfield() {
    const count = 220;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 34 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) + 4;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.starTex = createSoftCircleTexture(
      'rgba(255, 252, 240, 1)',
      'rgba(218, 232, 255, 0.55)',
      'rgba(218, 232, 255, 0)',
      64
    );
    const mat = new THREE.PointsMaterial({
      color: '#eef4ff',
      map: this.starTex,
      size: 0.42,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      alphaTest: 0.02
    });
    this.starfield = new THREE.Points(geo, mat);
    this.starfield.name = 'NightStarfield';
    this.scene.add(this.starfield);
  }

  setupLights() {
    const scale = this.getModeLightScale(this.state.mode);
    // 柔和攝影棚漫射補光（藍紫奶油暗部，避免紙黏土陰影死黑）
    this.ambientLight = new THREE.HemisphereLight('#eef5ff', '#5c6e94', 1.28 * scale);
    this.scene.add(this.ambientLight);

    // 柔光主燈（2048 軟陰影）
    this.keyLight = new THREE.DirectionalLight('#fff6e8', 1.62 * scale);
    this.keyLight.position.set(10, 19, 13);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.032;
    this.keyLight.shadow.radius = 4;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 52;
    const d = 12;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.scene.add(this.keyLight);

    // 冷藍輪廓光
    this.rimLight = new THREE.DirectionalLight('#9dbaf2', 0.78 * scale);
    this.rimLight.position.set(-13, 11, -12);
    this.scene.add(this.rimLight);

    // 暖色柔光反彈補光（凸顯小屋粉彩牆面與雪地立體層次）
    this.bounceLight = new THREE.DirectionalLight('#ffe1be', 0.36 * scale);
    this.bounceLight.position.set(-7, 5, 11);
    this.scene.add(this.bounceLight);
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
      this.ambientLight.intensity = THREE.MathUtils.lerp(this.ambientLight.intensity, 1.28 * scale, lerpAlpha);
    }
    if (this.keyLight) {
      this.keyLight.intensity = THREE.MathUtils.lerp(this.keyLight.intensity, 1.62 * scale, lerpAlpha);
    }
    if (this.rimLight) {
      this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, 0.78 * scale, lerpAlpha);
    }
    if (this.bounceLight) {
      this.bounceLight.intensity = THREE.MathUtils.lerp(this.bounceLight.intensity, 0.36 * scale, lerpAlpha);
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
    this.targetCameraDistance = this.getModeCameraDistance(this.state.mode);
  };

  handleStateChanged = (e) => {
    const { theme, config } = e.detail || {};
    this.state.mode = 'playful';
    if (theme) this.state.theme = theme;
    if (config) {
      this.state.config = config;
      if (config.train) {
        this.townRig?.setTrainConfig?.(config.train);
      }
      if (config.scene?.treeBlinkMode) {
        this.townRig?.setTreeBlinkMode?.(config.scene.treeBlinkMode);
      }
      if (config.scene?.taipei101BlinkMode) {
        this.townRig?.setTaipei101BlinkMode?.(config.scene.taipei101BlinkMode);
      }
    }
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
    if (this.starTex) {
      this.starTex.dispose();
      this.starTex = null;
    }
    this.starfield = null;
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
