// 透過動態 import 載入各功能模組，確保任一 3D 或 vendor 模組中斷時仍可顯示診斷遮罩並保留卡片介面
const STORAGE_KEY = 'winter_town_card_config_v2';
const DEFAULT_CONFIG_URL = './assets/config.default.json';
const APP_ASSET_VER = '1.5.1';

async function loadModuleWithTag(label, specifier) {
  try {
    return await import(specifier);
  } catch (err) {
    const wrapped = err instanceof Error ? err : new Error(String(err));
    wrapped.__failedModule = label;
    throw wrapped;
  }
}

function formatErrorMessage(err) {
  if (!err) return '未知錯誤';
  if (typeof err === 'string') return err;
  const msg = err.message || String(err);
  if (err.stack && err.stack.includes(msg)) {
    return err.stack.split('\n').slice(0, 4).join('\n');
  }
  return msg;
}

const FALLBACK_CONFIG = {
  schemaVersion: '1.4.0',
  brandTitle: 'Winter Town Card',
  defaultMode: 'playful',
  defaultTheme: 'editorial',
  defaultMuted: false,
  themeCustomOverride: {
    bgCanvas: '#233452',
    accentPrimary: '#d97757',
    cardMaxWidth: '520px'
  },
  train: {
    carCount: 4,
    direction: 'cw',
    speed: 0.34
  },
  celebration: {
    mode: 'christmas'
  },
  scene: {
    cameraDistance: 19.5,
    playfulCameraDistance: 19.5,
    brightness: 1.06,
    playfulBrightness: 1.06,
    autoSnow: false,
    snowIntensity: 0.9,
    snowDuration: 10,
    defaultLightsOn: true,
    treeBlinkMode: 'twinkle',
    taipei101BlinkMode: 'chase'
  },
  card: {
    tag: 'WINTER TOWN',
    title: '板橋冬夜小鎮捎來祝福',
    subtitle: '致 並肩同行的夥伴與摯友',
    message: '刷動雲朵迎來初雪，橘白高鐵繞行台北 101 與板橋車站。拆開廣場上的紙黏土禮物盒、點亮小屋與路燈，跟著聖誕老公公把金色魔法與新年好運帶回家。',
    promptOnSantaFinish: true
  }
};

function validateAndMergeConfig(raw) {
  if (!raw || typeof raw !== 'object') return structuredClone(FALLBACK_CONFIG);
  const theme = raw.defaultTheme === 'handcraft' ? 'handcraft' : 'editorial';
  const legacyCard = raw.cards?.playful || {};
  const rawCard = raw.card || legacyCard || {};

  const carCount = Math.min(Math.max(Math.round(Number(raw.train?.carCount ?? FALLBACK_CONFIG.train.carCount)), 2), 6);
  const direction = raw.train?.direction === 'ccw' ? 'ccw' : 'cw';
  const speed = Math.min(Math.max(Number(raw.train?.speed ?? FALLBACK_CONFIG.train.speed), 0.1), 0.9);
  const cameraDistance = Math.min(
    Math.max(Number(raw.scene?.cameraDistance ?? raw.scene?.playfulCameraDistance ?? FALLBACK_CONFIG.scene.cameraDistance), 12),
    34
  );

  return {
    ...structuredClone(FALLBACK_CONFIG),
    ...raw,
    brandTitle: typeof raw.brandTitle === 'string' && raw.brandTitle.trim() ? raw.brandTitle.trim() : FALLBACK_CONFIG.brandTitle,
    defaultMode: 'playful',
    defaultTheme: theme,
    defaultMuted: Boolean(raw.defaultMuted),
    themeCustomOverride: {
      ...FALLBACK_CONFIG.themeCustomOverride,
      ...(raw.themeCustomOverride || {})
    },
    train: { carCount, direction, speed },
    celebration: {
      mode: raw.celebration?.mode === 'newyear' ? 'newyear' : 'christmas'
    },
    scene: {
      ...FALLBACK_CONFIG.scene,
      ...(raw.scene || {}),
      cameraDistance,
      playfulCameraDistance: cameraDistance,
      autoSnow: Boolean(raw.scene?.autoSnow ?? FALLBACK_CONFIG.scene.autoSnow),
      snowIntensity: Math.min(Math.max(Number(raw.scene?.snowIntensity ?? FALLBACK_CONFIG.scene.snowIntensity), 0.2), 1.5),
      snowDuration: Math.min(Math.max(Number(raw.scene?.snowDuration ?? FALLBACK_CONFIG.scene.snowDuration), 4), 30),
      defaultLightsOn: raw.scene?.defaultLightsOn !== false,
      treeBlinkMode: ['twinkle', 'chase', 'pulse', 'party'].includes(raw.scene?.treeBlinkMode)
        ? raw.scene.treeBlinkMode
        : FALLBACK_CONFIG.scene.treeBlinkMode,
      taipei101BlinkMode: ['twinkle', 'chase', 'pulse', 'party'].includes(raw.scene?.taipei101BlinkMode)
        ? raw.scene.taipei101BlinkMode
        : FALLBACK_CONFIG.scene.taipei101BlinkMode
    },
    card: {
      ...FALLBACK_CONFIG.card,
      ...rawCard,
      promptOnSantaFinish: rawCard.promptOnSantaFinish !== false
    }
  };
}

async function loadConfig() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return validateAndMergeConfig(JSON.parse(saved));
  } catch (err) {
    console.warn('[Config] LocalStorage 讀取失敗，改載入預設檔：', err);
  }

  try {
    const res = await fetch(DEFAULT_CONFIG_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return validateAndMergeConfig(await res.json());
  } catch (err) {
    console.warn('[Config] 預設 JSON 載入失敗，套用內建 Fallback：', err);
    return structuredClone(FALLBACK_CONFIG);
  }
}

class CardApp {
  constructor() {
    this.config = structuredClone(FALLBACK_CONFIG);
    this.state = {
      mode: 'playful',
      theme: 'editorial',
      muted: false
    };
    this.els = {};
    this.modules = {};
    this.sceneManager = null;
    this.weatherSystem = null;
    this.santaFlightSystem = null;
    this.celebrationSystem = null;
    this.interaction = null;
    this.audioEngine = null;
    this.adminPanel = null;
  }

  cacheElements() {
    const ids = [
      'webgl-canvas', 'brand-trigger', 'brand-title',
      'btn-theme-toggle', 'btn-replay-tour', 'btn-mute-toggle', 'btn-celebrate',
      'countdown-overlay', 'countdown-number',
      'status-hint', 'card-modal', 'btn-close-modal',
      'modal-tag', 'modal-heading', 'modal-subtitle', 'modal-message',
      'envelope-prompt-modal', 'btn-close-envelope', 'btn-accept-envelope', 'btn-decline-envelope',
      'context-lost-overlay', 'btn-restore-context',
      'startup-error-overlay', 'startup-error-module', 'startup-error-detail',
      'btn-close-startup-error', 'btn-dismiss-startup-error', 'btn-reload-app'
    ];
    for (const id of ids) {
      this.els[id] = document.getElementById(id);
    }
  }

  showStartupError({ module = '未知模組', error, hint = '' } = {}) {
    const message = formatErrorMessage(error);
    console.error(`[Diagnostics] 模組異常 (${module})：`, error || message);

    if (window.__WINTER_CARD_DIAGNOSTICS__?.report) {
      window.__WINTER_CARD_DIAGNOSTICS__.report({ module, message, hint });
      return;
    }

    const overlay = this.els['startup-error-overlay'];
    if (!overlay) return;
    if (this.els['startup-error-module']) {
      this.els['startup-error-module'].textContent = module;
    }
    if (this.els['startup-error-detail']) {
      this.els['startup-error-detail'].textContent = hint ? `${message}\n${hint}` : message;
    }
    overlay.hidden = false;
  }

  bindGlobalErrorHandlers() {
    const diagnostics = window.__WINTER_CARD_DIAGNOSTICS__;
    if (diagnostics?.markMainHandlersBound) {
      diagnostics.markMainHandlersBound();
    } else {
      const hideOverlay = () => {
        if (this.els['startup-error-overlay']) {
          this.els['startup-error-overlay'].hidden = true;
        }
      };
      this.els['btn-close-startup-error']?.addEventListener('click', hideOverlay);
      this.els['btn-dismiss-startup-error']?.addEventListener('click', hideOverlay);
      this.els['btn-reload-app']?.addEventListener('click', () => window.location.reload());
      this.els['startup-error-overlay']?.addEventListener('click', (e) => {
        if (e.target === this.els['startup-error-overlay']) hideOverlay();
      });
    }

    window.addEventListener('error', (event) => {
      if (event.target && event.target !== window) return;
      this.showStartupError({
        module: event.filename || './js/main.js（執行階段錯誤）',
        error: event.error || event.message
      });
    });

    window.addEventListener('unhandledrejection', (event) => {
      const reason = event.reason;
      this.showStartupError({
        module: reason?.__failedModule || './js/main.js（未處理 Promise 錯誤）',
        error: reason
      });
    });
  }

  dispatch(name, detail = {}) {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  }

  applyVisualState() {
    document.body.classList.remove('mode-formal');
    document.body.classList.add('mode-playful');
    document.body.classList.toggle('theme-handcraft', this.state.theme === 'handcraft');
    document.body.classList.toggle('theme-editorial', this.state.theme === 'editorial');

    if (this.els['brand-title']) {
      this.els['brand-title'].textContent = this.config.brandTitle || 'Winter Town Card';
    }

    if (this.els['btn-celebrate']) {
      const isNewYear = this.config.celebration?.mode === 'newyear';
      this.els['btn-celebrate'].textContent = '開啟節慶祝效果';
      this.els['btn-celebrate'].title = isNewYear
        ? '目前模式：跨年版（54321 倒數＋煙火）'
        : '目前模式：聖誕節版（雪花＋Merry X\'mas 煙火）';
    }

    this.els['btn-mute-toggle']?.classList.toggle('is-muted', this.state.muted);
    this.els['btn-mute-toggle']?.setAttribute('aria-pressed', String(this.state.muted));

    const override = this.config.themeCustomOverride || {};
    document.documentElement.style.setProperty('--card-max-width', override.cardMaxWidth || '520px');
    if (override.accentPrimary) {
      document.documentElement.style.setProperty('--accent-primary', override.accentPrimary);
    }
    if (override.bgCanvas) {
      document.documentElement.style.setProperty('--bg-canvas', override.bgCanvas);
    }

    this.dispatch('card:state-changed', { ...this.state, config: this.config });
  }

  updateCountdownOverlay(label) {
    const overlay = this.els['countdown-overlay'];
    const numEl = this.els['countdown-number'];
    if (!overlay || !numEl) return;
    if (!label) {
      overlay.hidden = true;
      return;
    }
    numEl.textContent = label;
    // 重新觸發彈跳動畫
    numEl.style.animation = 'none';
    void numEl.offsetWidth;
    numEl.style.animation = '';
    overlay.hidden = false;
  }

  openEnvelopePrompt() {
    if (!this.els['envelope-prompt-modal']) return;
    if (this.els['card-modal']) {
      this.els['card-modal'].hidden = true;
    }
    this.els['envelope-prompt-modal'].hidden = false;
    this.dispatch('audio:cue', { cue: 'envelope-arrive' });
  }

  closeEnvelopePrompt(restoreSleigh = false) {
    if (this.els['envelope-prompt-modal']) {
      this.els['envelope-prompt-modal'].hidden = true;
    }
    if (restoreSleigh) {
      this.santaFlightSystem?.restoreSleigh?.();
    }
  }

  closeCardModal() {
    if (this.els['card-modal']) {
      this.els['card-modal'].hidden = true;
    }
    this.santaFlightSystem?.restoreSleigh?.();
  }

  openCardModal(payload) {
    const card = payload || this.config.card;
    if (!card || !this.els['card-modal']) return;
    this.closeEnvelopePrompt(false);
    this.els['modal-tag'].textContent = card.tag || 'WINTER TOWN';
    this.els['modal-heading'].textContent = card.title || '';
    this.els['modal-subtitle'].textContent = card.subtitle || '';
    this.els['modal-message'].textContent = card.message || '';
    this.els['card-modal'].hidden = false;
  }

  attachSubsystems() {
    const { WeatherSystem, SantaFlightSystem, CelebrationSystem, InteractionController } = this.modules;
    if (!this.sceneManager?.scene || !WeatherSystem || !SantaFlightSystem || !CelebrationSystem || !InteractionController) return;
    this.weatherSystem?.dispose();
    this.santaFlightSystem?.dispose();
    this.celebrationSystem?.dispose();
    this.interaction?.dispose();

    const anchors = this.sceneManager.getAnchors();
    this.weatherSystem = new WeatherSystem(this.sceneManager.scene, anchors, {
      autoSnow: this.config.scene?.autoSnow,
      snowIntensity: this.config.scene?.snowIntensity,
      snowDuration: this.config.scene?.snowDuration
    });
    this.santaFlightSystem = new SantaFlightSystem(
      this.sceneManager.scene,
      anchors.santaSleighGroup,
      {
        getCamera: () => this.sceneManager?.camera,
        onFlightComplete: () => {
          if (this.config.card?.promptOnSantaFinish !== false) {
            this.openEnvelopePrompt();
          } else {
            window.setTimeout(() => this.santaFlightSystem?.restoreSleigh?.(), 1500);
          }
        }
      }
    );
    this.celebrationSystem = new CelebrationSystem(this.sceneManager.scene, {
      getCamera: () => this.sceneManager?.camera,
      weatherSystem: this.weatherSystem,
      anchors,
      onCountdownUpdate: (label) => this.updateCountdownOverlay(label)
    });
    this.interaction = new InteractionController(
      this.els['webgl-canvas'],
      this.sceneManager,
      this.weatherSystem,
      this.santaFlightSystem
    );

    const prevTownUpdate = this.sceneManager.townRig?.update;
    if (this.sceneManager.townRig) {
      this.sceneManager.townRig.update = (elapsed, dt, mode) => {
        prevTownUpdate?.(elapsed, dt, mode);
        this.weatherSystem?.update(elapsed, dt);
        this.santaFlightSystem?.update(elapsed, dt);
        this.celebrationSystem?.update(elapsed, dt);
      };
    }
  }

  async mountRuntimeSystems() {
    try {
      const [audioMod, adminMod] = await Promise.all([
        loadModuleWithTag('./js/audioEngine.js', `./audioEngine.js?v=${APP_ASSET_VER}`),
        loadModuleWithTag('./js/adminPanel.js', `./adminPanel.js?v=${APP_ASSET_VER}`)
      ]);
      this.modules.AudioEngine = audioMod.AudioEngine;
      this.modules.AdminPanel = adminMod.AdminPanel;

      this.audioEngine = new this.modules.AudioEngine({
        muted: this.state.muted,
        mode: 'playful'
      });

      this.adminPanel = new this.modules.AdminPanel({
        storageKey: STORAGE_KEY,
        getConfig: () => this.config,
        onConfigChange: (rawCfg) => {
          const prevLights = this.config.scene?.defaultLightsOn;
          this.config = validateAndMergeConfig(rawCfg);
          this.state.theme = this.config.defaultTheme;
          this.state.muted = Boolean(this.config.defaultMuted);
          if (this.config.scene?.defaultLightsOn !== prevLights) {
            this.sceneManager?.townRig?.setAllLights?.(this.config.scene.defaultLightsOn);
          }
          this.applyVisualState();
        },
        onResetConfig: () => {
          localStorage.removeItem(STORAGE_KEY);
          this.config = structuredClone(FALLBACK_CONFIG);
          this.state.theme = this.config.defaultTheme;
          this.state.muted = Boolean(this.config.defaultMuted);
          this.sceneManager?.townRig?.setAllLights?.(this.config.scene.defaultLightsOn);
          this.sceneManager?.townRig?.resetAllGifts?.();
          this.applyVisualState();
        },
        onSetAllLights: (isLit) => {
          this.sceneManager?.townRig?.setAllLights?.(isLit);
        },
        onResetAllGifts: () => {
          this.sceneManager?.townRig?.resetAllGifts?.();
        },
        onPreviewEnvelope: () => {
          this.openEnvelopePrompt();
        },
        onPreviewCelebration: (mode) => {
          const targetMode = mode || this.config.celebration?.mode || 'christmas';
          if (this.celebrationSystem?.trigger(targetMode)) {
            if (targetMode === 'newyear') {
              this.sceneManager?.townRig?.triggerTaipei101Show?.(11.5);
              this.sceneManager?.townRig?.triggerMiramarBoost?.(11.5);
            } else {
              this.sceneManager?.townRig?.shakeTree?.();
            }
          }
        }
      });
    } catch (err) {
      this.showStartupError({
        module: err?.__failedModule || './js/audioEngine.js / ./js/adminPanel.js',
        error: err
      });
    }

    try {
      await loadModuleWithTag('three (./vendor/three.module.js)', 'three');
      await loadModuleWithTag('OrbitControls (./vendor/OrbitControls.js)', 'three/addons/controls/OrbitControls.js');

      const [sceneMod, weatherMod, santaMod, celebrationMod, interactionMod] = await Promise.all([
        loadModuleWithTag('./js/sceneManager.js', `./sceneManager.js?v=${APP_ASSET_VER}`),
        loadModuleWithTag('./js/weatherSystem.js', `./weatherSystem.js?v=${APP_ASSET_VER}`),
        loadModuleWithTag('./js/santaFlight.js', `./santaFlight.js?v=${APP_ASSET_VER}`),
        loadModuleWithTag('./js/celebrationSystem.js', `./celebrationSystem.js?v=${APP_ASSET_VER}`),
        loadModuleWithTag('./js/interaction.js', `./interaction.js?v=${APP_ASSET_VER}`)
      ]);

      this.modules.SceneManager = sceneMod.SceneManager;
      this.modules.WeatherSystem = weatherMod.WeatherSystem;
      this.modules.SantaFlightSystem = santaMod.SantaFlightSystem;
      this.modules.CelebrationSystem = celebrationMod.CelebrationSystem;
      this.modules.InteractionController = interactionMod.InteractionController;
    } catch (err) {
      this.showStartupError({
        module: err?.__failedModule || '3D 模組載入',
        error: err,
        hint: '請確認 ./vendor/three.module.js 與 ./vendor/OrbitControls.js 已放置且可由本機伺服器讀取。'
      });
      return;
    }

    try {
      const canvas = this.els['webgl-canvas'];
      this.sceneManager = new this.modules.SceneManager(canvas, {
        mode: 'playful',
        theme: this.state.theme,
        config: this.config
      });
      this.attachSubsystems();
    } catch (err) {
      this.showStartupError({
        module: './js/sceneManager.js（WebGL 初始化）',
        error: err,
        hint: '請確認瀏覽器已啟用硬體加速與 WebGL 支援。'
      });
    }
  }

  bindEvents() {
    this.els['btn-theme-toggle']?.addEventListener('click', () => {
      this.state.theme = this.state.theme === 'editorial' ? 'handcraft' : 'editorial';
      this.applyVisualState();
    });

    this.els['btn-mute-toggle']?.addEventListener('click', () => {
      this.state.muted = !this.state.muted;
      this.applyVisualState();
    });

    this.els['btn-replay-tour']?.addEventListener('click', () => {
      this.dispatch('scene:replay-tour');
    });

    this.els['btn-celebrate']?.addEventListener('click', () => {
      const mode = this.config.celebration?.mode || 'christmas';
      if (this.celebrationSystem?.trigger(mode)) {
        if (mode === 'newyear') {
          this.sceneManager?.townRig?.triggerTaipei101Show?.(11.5);
          this.sceneManager?.townRig?.triggerMiramarBoost?.(11.5);
        } else {
          this.sceneManager?.townRig?.shakeTree?.();
        }
      }
    });

    this.els['btn-close-modal']?.addEventListener('click', () => {
      this.closeCardModal();
    });

    this.els['card-modal']?.addEventListener('click', (e) => {
      if (e.target === this.els['card-modal']) {
        this.closeCardModal();
      }
    });

    // 信封詢問視窗按鈕事件
    this.els['btn-accept-envelope']?.addEventListener('click', () => {
      this.dispatch('audio:cue', { cue: 'gift-drop' });
      this.openCardModal();
    });

    this.els['btn-decline-envelope']?.addEventListener('click', () => {
      this.closeEnvelopePrompt(true);
    });

    this.els['btn-close-envelope']?.addEventListener('click', () => {
      this.closeEnvelopePrompt(true);
    });

    this.els['envelope-prompt-modal']?.addEventListener('click', (e) => {
      if (e.target === this.els['envelope-prompt-modal']) {
        this.closeEnvelopePrompt(true);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        this.adminPanel?.open();
      }
      if (e.key === 'Escape') {
        if (this.els['envelope-prompt-modal'] && !this.els['envelope-prompt-modal'].hidden) {
          this.closeEnvelopePrompt(true);
        }
        if (this.els['card-modal'] && !this.els['card-modal'].hidden) {
          this.closeCardModal();
        }
      }
    });

    // 保留 hotspot:selected 事件契約，但不再對一般熱點彈出語錄阻擋畫面；僅頂星雙擊開啟後台
    window.addEventListener('hotspot:selected', (e) => {
      if (e.detail?.key === 'tree-star' && e.detail?.action === 'open-admin') {
        this.adminPanel?.open();
      }
    });

    window.addEventListener('card:state-changed', (e) => {
      const sceneCfg = e.detail?.config?.scene;
      if (sceneCfg) {
        this.weatherSystem?.setWeatherConfig({
          autoSnow: sceneCfg.autoSnow,
          snowIntensity: sceneCfg.snowIntensity,
          snowDuration: sceneCfg.snowDuration
        });
      }
    });

    const canvas = this.els['webgl-canvas'];
    canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (this.els['context-lost-overlay']) {
        this.els['context-lost-overlay'].hidden = false;
      }
    });
    canvas?.addEventListener('webglcontextrestored', () => {
      if (this.els['context-lost-overlay']) {
        this.els['context-lost-overlay'].hidden = true;
      }
      this.dispatch('scene:context-restored');
      this.attachSubsystems();
    });
    this.els['btn-restore-context']?.addEventListener('click', () => {
      if (this.els['context-lost-overlay']) {
        this.els['context-lost-overlay'].hidden = true;
      }
      this.dispatch('scene:rebuild-requested');
      this.attachSubsystems();
    });
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js', { updateViaCache: 'none' })
          .then((reg) => reg.update().catch(() => {}))
          .catch((err) => {
            console.warn('[SW] 註冊略過（請確認以本機 HTTP 伺服器或 GitHub Pages 開啟）：', err);
          });
      });
    }
  }

  async init() {
    this.cacheElements();
    this.bindGlobalErrorHandlers();
    this.config = await loadConfig();
    this.state.theme = this.config.defaultTheme;
    this.state.muted = Boolean(this.config.defaultMuted);

    this.bindEvents();
    this.applyVisualState();
    await this.mountRuntimeSystems();
    this.registerServiceWorker();

    const params = new URLSearchParams(window.location.search);
    if (params.get('admin') === '1') {
      this.adminPanel?.open();
    }

    window.__WINTER_CARD_DIAGNOSTICS__?.markBooted?.();
  }
}

const app = new CardApp();
app.init().catch((err) => {
  app.showStartupError({
    module: './js/main.js（初始化流程）',
    error: err
  });
});
