// 小鎮後台設定面板（連點聖誕樹頂端星星 2 下免密碼直接開啟）
export class AdminPanel {
  constructor(options = {}) {
    this.storageKey = options.storageKey || 'winter_town_card_config_v1';
    this.getConfig = options.getConfig;
    this.onConfigChange = options.onConfigChange;
    this.onResetConfig = options.onResetConfig;
    this.onSetAllLights = options.onSetAllLights;
    this.onResetAllGifts = options.onResetAllGifts;
    this.onPreviewEnvelope = options.onPreviewEnvelope;
    this.onPreviewCelebration = options.onPreviewCelebration;

    this.drawer = document.getElementById('admin-drawer');
    this.editorBody = document.getElementById('admin-editor-body');
    this.closeBtn = document.getElementById('btn-close-admin');

    this.formRoot = null;
    this.fileInput = null;
    this.statusEl = null;
    this.resetBtn = null;

    this.buildEditorUI();
    this.bindEvents();
  }

  buildEditorUI() {
    if (!this.editorBody) return;
    this.editorBody.innerHTML = `
      <p class="meta-note" style="margin:0 0 12px">
        由聖誕樹頂端星星雙擊開啟。修改後點「套用並暫存」即會同步至小鎮與本機瀏覽器。
      </p>

      <div class="admin-divider">卡片內容設定</div>

      <div class="admin-group">
        <label class="field-label" for="cfg-brand-title">左上角小鎮標題</label>
        <input id="cfg-brand-title" class="text-input" type="text" />
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-card-tag">卡片標語（英文／短標）</label>
        <input id="cfg-card-tag" class="text-input" type="text" />
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-card-title">祝福卡片標題</label>
        <input id="cfg-card-title" class="text-input" type="text" />
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-card-subtitle">收件對象／副標題</label>
        <input id="cfg-card-subtitle" class="text-input" type="text" />
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-card-message">祝福卡片內文</label>
        <textarea id="cfg-card-message" class="text-input" rows="4"></textarea>
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-prompt-santa">聖誕老公公飛畢自動出現信封詢問</label>
        <select id="cfg-prompt-santa" class="text-input">
          <option value="true">開啟（飛畢後詢問拆信）</option>
          <option value="false">關閉（不自動彈出）</option>
        </select>
      </div>

      <div class="admin-divider">節慶祝效果與樹燈設定</div>

      <div class="admin-group">
        <label class="field-label" for="cfg-celebration-mode">底部「開啟節慶祝效果」版本</label>
        <select id="cfg-celebration-mode" class="text-input">
          <option value="christmas">聖誕節版（六角雪花＋Merry X'mas 煙火）</option>
          <option value="newyear">跨年版（54321 倒數＋HAPPY NEW YEAR 煙火）</option>
        </select>
      </div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-tree-blink-mode">聖誕樹閃爍方式</label>
          <select id="cfg-tree-blink-mode" class="text-input">
            <option value="twinkle">星光隨機閃爍</option>
            <option value="chase">螺旋跑馬燈</option>
            <option value="pulse">柔和同步呼吸</option>
            <option value="party">節慶繽紛交錯</option>
          </select>
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-101-blink-mode">台北 101 樓層閃爍方式</label>
          <select id="cfg-101-blink-mode" class="text-input">
            <option value="chase">樓層由下往上跑馬燈</option>
            <option value="twinkle">星光隨機閃爍</option>
            <option value="pulse">全棟同步呼吸</option>
            <option value="party">節慶繽紛彩燈</option>
          </select>
        </div>
      </div>

      <div class="admin-divider">高鐵列車設定</div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-train-cars">高鐵車廂數 (2-6)</label>
          <input id="cfg-train-cars" class="text-input" type="number" step="1" min="2" max="6" />
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-train-dir">行駛方向</label>
          <select id="cfg-train-dir" class="text-input">
            <option value="cw">順時針</option>
            <option value="ccw">逆時針</option>
          </select>
        </div>
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-train-speed">行駛速度 (0.1-0.9)</label>
        <input id="cfg-train-speed" class="text-input" type="number" step="0.04" min="0.1" max="0.9" />
      </div>

      <div class="admin-divider">降雪、燈光與場景設定</div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-auto-snow">預設自動降雪</label>
          <select id="cfg-auto-snow" class="text-input">
            <option value="false">否（刷雲朵才開始下雪）</option>
            <option value="true">是（常駐飄雪）</option>
          </select>
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-snow-duration">刷雲飄雪秒數 (4-30)</label>
          <input id="cfg-snow-duration" class="text-input" type="number" step="1" min="4" max="30" />
        </div>
      </div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-snow-intensity">降雪強度 (0.2-1.5)</label>
          <input id="cfg-snow-intensity" class="text-input" type="number" step="0.05" min="0.2" max="1.5" />
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-camera-dist">鏡頭距離 (12-34)</label>
          <input id="cfg-camera-dist" class="text-input" type="number" step="0.5" min="12" max="34" />
        </div>
      </div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-default-lights">房屋與路燈預設亮燈</label>
          <select id="cfg-default-lights" class="text-input">
            <option value="true">全亮</option>
            <option value="false">全暗</option>
          </select>
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-default-muted">預設靜音</label>
          <select id="cfg-default-muted" class="text-input">
            <option value="false">否（開啟音效）</option>
            <option value="true">是（靜音）</option>
          </select>
        </div>
      </div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-accent-color">主色碼</label>
          <input id="cfg-accent-color" class="text-input" type="color" />
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-bg-color">夜空背景色碼</label>
          <input id="cfg-bg-color" class="text-input" type="color" />
        </div>
      </div>

      <div class="admin-divider">即時互動控制</div>

      <div class="inline-row" style="flex-wrap:wrap;margin-bottom:12px">
        <button id="btn-lights-all-on" class="ghost-btn" type="button">房屋與路燈全開</button>
        <button id="btn-lights-all-off" class="ghost-btn" type="button">房屋與路燈全關</button>
        <button id="btn-rewrap-gifts" class="ghost-btn" type="button">重包全部禮盒</button>
        <button id="btn-preview-envelope" class="ghost-btn" type="button">預覽信封開卡</button>
        <button id="btn-preview-celebration" class="ghost-btn" type="button">預覽節慶特效</button>
      </div>

      <div class="inline-row" style="margin-top:14px;flex-wrap:wrap">
        <button id="btn-apply-config" class="primary-pill" type="button">套用並暫存</button>
        <button id="btn-export-json" class="ghost-btn" type="button">匯出 JSON</button>
        <button id="btn-import-json" class="ghost-btn" type="button">匯入 JSON</button>
        <button id="btn-reset-config" class="ghost-btn" type="button">還原預設</button>
        <input id="input-import-json" type="file" accept="application/json,.json" hidden />
      </div>

      <p id="admin-status-msg" class="meta-note" style="margin-top:10px"></p>
    `;

    this.formRoot = this.editorBody;
    this.fileInput = document.getElementById('input-import-json');
    this.statusEl = document.getElementById('admin-status-msg');
    this.resetBtn = document.getElementById('btn-reset-config');
  }

  populateForm(config) {
    if (!config || !this.formRoot) return;
    const setVal = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.value = value ?? '';
    };

    const card = config.card || config.cards?.playful || {};
    setVal('cfg-brand-title', config.brandTitle || 'Winter Town Card');
    setVal('cfg-card-tag', card.tag || 'WINTER TOWN');
    setVal('cfg-card-title', card.title || '');
    setVal('cfg-card-subtitle', card.subtitle || '');
    setVal('cfg-card-message', card.message || '');
    setVal('cfg-prompt-santa', String(card.promptOnSantaFinish !== false));
    setVal('cfg-celebration-mode', config.celebration?.mode === 'newyear' ? 'newyear' : 'christmas');
    setVal('cfg-tree-blink-mode', config.scene?.treeBlinkMode || 'twinkle');
    setVal('cfg-101-blink-mode', config.scene?.taipei101BlinkMode || 'chase');

    setVal('cfg-train-cars', config.train?.carCount ?? 4);
    setVal('cfg-train-dir', config.train?.direction === 'ccw' ? 'ccw' : 'cw');
    setVal('cfg-train-speed', config.train?.speed ?? 0.34);

    setVal('cfg-auto-snow', String(Boolean(config.scene?.autoSnow)));
    setVal('cfg-snow-duration', config.scene?.snowDuration ?? 10);
    setVal('cfg-snow-intensity', config.scene?.snowIntensity ?? 0.9);
    setVal('cfg-camera-dist', config.scene?.cameraDistance ?? config.scene?.playfulCameraDistance ?? 19.5);
    setVal('cfg-default-lights', String(config.scene?.defaultLightsOn !== false));
    setVal('cfg-default-muted', String(Boolean(config.defaultMuted)));

    setVal('cfg-accent-color', config.themeCustomOverride?.accentPrimary || '#d97757');
    setVal('cfg-bg-color', config.themeCustomOverride?.bgCanvas || '#233452');
  }

  collectUpdatedConfig() {
    const current = structuredClone(this.getConfig?.() || {});
    const val = (id) => document.getElementById(id)?.value ?? '';

    current.defaultMode = 'playful';
    current.brandTitle = val('cfg-brand-title').trim() || 'Winter Town Card';
    current.defaultMuted = val('cfg-default-muted') === 'true';

    current.themeCustomOverride = {
      ...(current.themeCustomOverride || {}),
      accentPrimary: val('cfg-accent-color') || '#d97757',
      bgCanvas: val('cfg-bg-color') || '#233452'
    };

    current.train = {
      carCount: Math.min(Math.max(Math.round(Number(val('cfg-train-cars')) || 4), 2), 6),
      direction: val('cfg-train-dir') === 'ccw' ? 'ccw' : 'cw',
      speed: Math.min(Math.max(Number(val('cfg-train-speed')) || 0.34, 0.1), 0.9)
    };

    current.celebration = {
      mode: val('cfg-celebration-mode') === 'newyear' ? 'newyear' : 'christmas'
    };

    const camDist = Math.min(Math.max(Number(val('cfg-camera-dist')) || 19.5, 12), 34);
    current.scene = {
      ...(current.scene || {}),
      cameraDistance: camDist,
      playfulCameraDistance: camDist,
      autoSnow: val('cfg-auto-snow') === 'true',
      snowIntensity: Math.min(Math.max(Number(val('cfg-snow-intensity')) || 0.9, 0.2), 1.5),
      snowDuration: Math.min(Math.max(Number(val('cfg-snow-duration')) || 10, 4), 30),
      defaultLightsOn: val('cfg-default-lights') !== 'false',
      treeBlinkMode: ['twinkle', 'chase', 'pulse', 'party'].includes(val('cfg-tree-blink-mode'))
        ? val('cfg-tree-blink-mode')
        : 'twinkle',
      taipei101BlinkMode: ['twinkle', 'chase', 'pulse', 'party'].includes(val('cfg-101-blink-mode'))
        ? val('cfg-101-blink-mode')
        : 'chase'
    };

    current.card = {
      tag: val('cfg-card-tag').trim() || 'WINTER TOWN',
      title: val('cfg-card-title'),
      subtitle: val('cfg-card-subtitle'),
      message: val('cfg-card-message'),
      promptOnSantaFinish: val('cfg-prompt-santa') !== 'false'
    };

    return current;
  }

  open() {
    if (!this.drawer) return;
    this.drawer.hidden = false;
    this.populateForm(this.getConfig?.());
    this.setStatus('');
  }

  close() {
    if (this.drawer) this.drawer.hidden = true;
  }

  exportJSON() {
    const cfg = this.getConfig?.();
    if (!cfg) return;
    const blob = new Blob([JSON.stringify(cfg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'config.default.json';
    a.click();
    URL.revokeObjectURL(url);
    this.setStatus('已匯出 config.default.json。');
  }

  setStatus(msg, isError = false) {
    if (!this.statusEl) return;
    this.statusEl.textContent = msg;
    this.statusEl.style.color = isError ? '#f87171' : '';
  }

  bindEvents() {
    this.closeBtn?.addEventListener('click', () => this.close());

    document.getElementById('btn-apply-config')?.addEventListener('click', () => {
      const updated = this.collectUpdatedConfig();
      localStorage.setItem(this.storageKey, JSON.stringify(updated));
      this.onConfigChange?.(updated);
      this.setStatus('已套用設定並寫入本機暫存。');
    });

    document.getElementById('btn-lights-all-on')?.addEventListener('click', () => {
      this.onSetAllLights?.(true);
      this.setStatus('已點亮全部房屋與路燈。');
    });

    document.getElementById('btn-lights-all-off')?.addEventListener('click', () => {
      this.onSetAllLights?.(false);
      this.setStatus('已關閉全部房屋與路燈。');
    });

    document.getElementById('btn-rewrap-gifts')?.addEventListener('click', () => {
      this.onResetAllGifts?.();
      this.setStatus('已將全部禮物盒重新包裝。');
    });

    document.getElementById('btn-preview-envelope')?.addEventListener('click', () => {
      this.close();
      this.onPreviewEnvelope?.();
    });

    document.getElementById('btn-preview-celebration')?.addEventListener('click', () => {
      const mode = document.getElementById('cfg-celebration-mode')?.value === 'newyear' ? 'newyear' : 'christmas';
      this.close();
      this.onPreviewCelebration?.(mode);
    });

    document.getElementById('btn-export-json')?.addEventListener('click', () => {
      this.exportJSON();
    });

    document.getElementById('btn-import-json')?.addEventListener('click', () => {
      this.fileInput?.click();
    });

    this.fileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('JSON 結構不完整');
        }
        localStorage.setItem(this.storageKey, JSON.stringify(parsed));
        this.onConfigChange?.(parsed);
        this.populateForm(this.getConfig?.());
        this.setStatus(`已匯入設定檔：${file.name}`);
      } catch (err) {
        this.setStatus(`匯入失敗：${err.message}`, true);
      } finally {
        e.target.value = '';
      }
    });

    this.resetBtn?.addEventListener('click', () => {
      this.onResetConfig?.();
      this.populateForm(this.getConfig?.());
      this.setStatus('已還原預設設定並清除本機暫存。');
    });
  }
}
