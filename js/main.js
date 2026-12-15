// 透過動態 import 載入各功能模組，確保任一 3D 或 vendor 模組中斷時仍可顯示診斷遮罩並保留卡片介面
const STORAGE_KEY = 'winter_town_card_config_v1';
const DEFAULT_CONFIG_URL = './assets/config.default.json';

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
  schemaVersion: '1.0.0',
  defaultMode: 'formal',
  defaultTheme: 'editorial',
  defaultMuted: false,
  adminPasscodeHash: '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9',
  themeCustomOverride: {
    bgCanvas: '#0b132b',
    accentPrimary: '#e2c07d',
    cardMaxWidth: '520px'
  },
  scene: {
    formalCameraDistance: 14.5,
    playfulCameraDistance: 11.2,
    formalBrightness: 0.88,
    playfulBrightness: 1.04,
    snowIntensity: 0.75
  },
  cards: {
    formal: {
      tag: 'FORMAL GREETING',
      title: '歲末致謝與新年祝賀',
      subtitle: '致 跨領域團隊夥伴與先進',
      message: '感謝過去一年在臨床照護、研究推進與團隊協作上的投入與支持。願新的一年穩健前行、平安順心。'
    },
    playful: {
      tag: 'WINTER TOWN',
      title: '板橋冬夜小鎮捎來祝福',
      subtitle: '祝 旅途順遂、笑聲常伴',
      message: '刷動雲朵迎來初雪，雙鐵交會的燈火照亮歸途。點選樹梢禮物與雪橇，把金色魔法帶回家。'
    }
  },
  hotspots: {
    station: {
      title: '雙鐵交會月台剪影',
      message: '無論是跨院會診或返鄉列車，每一次準點抵達都承載著同行者的信任。'
    },
    tree: {
      title: '常青樹下的驚喜',
      message: '輕觸樹冠掉落的小禮物，收藏一份不設限的節慶心意。'
    },
    windows: {
      title: '暖窗微光',
      message: '窗內燈火提醒我們在忙碌節奏中保留喘息與溫度。'
    },
    gifts: {
      title: '節慶禮盒',
      message: '願拆開的每一份祝福，都化為來年可實踐的希望。'
    },
    santa: {
      title: '雪橇與金色魔法',
      message: '麋鹿雪橇劃過冬夜天際，為新的一年灑下溫暖與靈感。'
    }
  }
};

function validateAndMergeConfig(raw) {
  if (!raw || typeof raw !== 'object') return structuredClone(FALLBACK_CONFIG);
  const mode = raw.defaultMode === 'playful' ? 'playful' : 'formal';
  const theme = raw.defaultTheme === 'handcraft' ? 'handcraft' : 'editorial';
  return {
    ...structuredClone(FALLBACK_CONFIG),
    ...raw,
    defaultMode: mode,
    defaultTheme: theme,
    themeCustomOverride: {
      ...FALLBACK_CONFIG.themeCustomOverride,
      ...(raw.themeCustomOverride || {})
    },
    scene: {
      ...FALLBACK_CONFIG.scene,
      ...(raw.scene || {})
    },
    cards: {
      formal: { ...FALLBACK_CONFIG.cards.formal, ...(raw.cards?.formal || {}) },
      playful: { ...FALLBACK_CONFIG.cards.playful, ...(raw.cards?.playful || {}) }
    },
    hotspots: {
      ...FALLBACK_CONFIG.hotspots,
      ...(raw.hotspots || {})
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

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

class CardApp {
  constructor() {
    this.config = structuredClone(FALLBACK_CONFIG);
    this.state = {
      mode: 'formal',
      theme: 'editorial',
      muted: false,
      brandTapCount: 0
    };
    this.els = {};
    this.modules = {};
    this.sceneManager = null;
    this.weatherSystem = null;
    this.santaFlightSystem = null;
    this.interaction = null;
    this.audioEngine = null;
    this.adminPanel = null;
  }

  cacheElements() {
    const ids = [
      'webgl-canvas', 'brand-trigger', 'brand-title',
      'btn-mode-formal', 'btn-mode-playful', 'btn-theme-toggle',
      'btn-replay-tour', 'btn-mute-toggle', 'btn-open-card',
      'status-hint', 'card-modal', 'btn-close-modal',
      'modal-tag', 'modal-heading', 'modal-subtitle', 'modal-message',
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
    const isFormal = this.state.mode === 'formal';
    document.body.classList.toggle('mode-formal', isFormal);
    document.body.classList.toggle('mode-playful', !isFormal);
    document.body.classList.toggle('theme-handcraft', this.state.theme === 'handcraft');
    document.body.classList.toggle('theme-editorial', this.state.theme === 'editorial');

    this.els['btn-mode-formal']?.classList.toggle('is-active', isFormal);
    this.els['btn-mode-playful']?.classList.toggle('is-active', !isFormal);

    this.els['btn-mute-toggle']?.classList.toggle('is-muted', this.state.muted);
    this.els['btn-mute-toggle']?.setAttribute('aria-pressed', String(this.state.muted));

    const override = this.config.themeCustomOverride || {};
    document.documentElement.style.setProperty('--card-max-width', override.cardMaxWidth || '520px');
    if (this.state.theme === 'handcraft' && override.accentPrimary) {
      document.documentElement.style.setProperty('--accent-primary', override.accentPrimary);
    } else {
      document.documentElement.style.removeProperty('--accent-primary');
    }

    this.dispatch('card:state-changed', { ...this.state, config: this.config });
  }

  openCardModal(payload) {
    const card = payload || this.config.cards[this.state.mode];
    if (!card || !this.els['card-modal']) return;
    this.els['modal-tag'].textContent = card.tag || this.state.mode.toUpperCase();
    this.els['modal-heading'].textContent = card.title || '';
    this.els['modal-subtitle'].textContent = card.subtitle || '';
    this.els['modal-message'].textContent = card.message || '';
    this.els['card-modal'].hidden = false;
  }

  attachSubsystems() {
    const { WeatherSystem, SantaFlightSystem, InteractionController } = this.modules;
    if (!this.sceneManager?.scene || !WeatherSystem || !SantaFlightSystem || !InteractionController) return;
    this.weatherSystem?.dispose();
    this.santaFlightSystem?.dispose();
    this.interaction?.dispose();

    const anchors = this.sceneManager.getAnchors();
    this.weatherSystem = new WeatherSystem(this.sceneManager.scene, anchors, {
      snowIntensity: this.config.scene?.snowIntensity
    });
    this.santaFlightSystem = new SantaFlightSystem(
      this.sceneManager.scene,
      anchors.santaSleighGroup
    );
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
      };
    }
  }

  async mountRuntimeSystems() {
    // 先載入非 3D 模組，確保即使 WebGL 或 vendor 失敗，賀卡與後台仍可運作
    try {
      const [audioMod, adminMod] = await Promise.all([
        loadModuleWithTag('./js/audioEngine.js', './audioEngine.js'),
        loadModuleWithTag('./js/adminPanel.js', './adminPanel.js')
      ]);
      this.modules.AudioEngine = audioMod.AudioEngine;
      this.modules.AdminPanel = adminMod.AdminPanel;

      this.audioEngine = new this.modules.AudioEngine({
        muted: this.state.muted,
        mode: this.state.mode
      });

      this.adminPanel = new this.modules.AdminPanel({
        storageKey: STORAGE_KEY,
        sha256Hex,
        getConfig: () => this.config,
        getState: () => this.state,
        onConfigChange: (rawCfg) => {
          this.config = validateAndMergeConfig(rawCfg);
          this.state.mode = this.config.defaultMode;
          this.state.theme = this.config.defaultTheme;
          this.state.muted = Boolean(this.config.defaultMuted);
          this.applyVisualState();
        },
        onResetConfig: () => {
          localStorage.removeItem(STORAGE_KEY);
          this.config = structuredClone(FALLBACK_CONFIG);
          this.state.mode = this.config.defaultMode;
          this.state.theme = this.config.defaultTheme;
          this.state.muted = Boolean(this.config.defaultMuted);
          this.applyVisualState();
        }
      });
    } catch (err) {
      this.showStartupError({
        module: err?.__failedModule || './js/audioEngine.js / ./js/adminPanel.js',
        error: err
      });
    }

    // 依序檢查本機 vendor (three / OrbitControls) 與 3D 場景模組，便於精準回報失敗模組
    try {
      await loadModuleWithTag('three (./vendor/three.module.js)', 'three');
      await loadModuleWithTag('OrbitControls (./vendor/OrbitControls.js)', 'three/addons/controls/OrbitControls.js');

      const [sceneMod, weatherMod, santaMod, interactionMod] = await Promise.all([
        loadModuleWithTag('./js/sceneManager.js', './sceneManager.js'),
        loadModuleWithTag('./js/weatherSystem.js', './weatherSystem.js'),
        loadModuleWithTag('./js/santaFlight.js', './santaFlight.js'),
        loadModuleWithTag('./js/interaction.js', './interaction.js')
      ]);

      this.modules.SceneManager = sceneMod.SceneManager;
      this.modules.WeatherSystem = weatherMod.WeatherSystem;
      this.modules.SantaFlightSystem = santaMod.SantaFlightSystem;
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
        mode: this.state.mode,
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
    this.els['btn-mode-formal']?.addEventListener('click', () => {
      this.state.mode = 'formal';
      this.applyVisualState();
    });

    this.els['btn-mode-playful']?.addEventListener('click', () => {
      this.state.mode = 'playful';
      this.applyVisualState();
    });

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

    this.els['btn-open-card']?.addEventListener('click', () => {
      this.openCardModal();
    });

    this.els['btn-close-modal']?.addEventListener('click', () => {
      this.els['card-modal'].hidden = true;
    });

    this.els['card-modal']?.addEventListener('click', (e) => {
      if (e.target === this.els['card-modal']) {
        this.els['card-modal'].hidden = true;
      }
    });

    this.els['brand-trigger']?.addEventListener('click', () => {
      this.state.brandTapCount += 1;
      if (this.state.brandTapCount >= 5) {
        this.state.brandTapCount = 0;
        this.adminPanel?.open();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'a') {
        this.adminPanel?.open();
      }
      if (e.key === 'Escape' && this.els['card-modal'] && !this.els['card-modal'].hidden) {
        this.els['card-modal'].hidden = true;
      }
    });

    window.addEventListener('hotspot:selected', (e) => {
      const key = e.detail?.key;
      const item = this.config.hotspots?.[key];
      if (!item) return;
      this.openCardModal({
        tag: `SPOTLIGHT · ${String(key).toUpperCase()}`,
        title: item.title,
        subtitle: this.state.mode === 'formal' ? '正式祝賀版彩蛋' : '溫馨趣味版彩蛋',
        message: item.message
      });
    });

    window.addEventListener('card:state-changed', (e) => {
      const snowIntensity = e.detail?.config?.scene?.snowIntensity;
      this.weatherSystem?.setConfigIntensity(snowIntensity);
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
        navigator.serviceWorker.register('./sw.js').catch((err) => {
          console.warn('[SW] 註冊略過（請確認以本機 HTTP 伺服器或 GitHub Pages 開啟）：', err);
        });
      });
    }
  }

  async init() {
    this.cacheElements();
    this.bindGlobalErrorHandlers();
    this.config = await loadConfig();
    this.state.mode = this.config.defaultMode;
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
