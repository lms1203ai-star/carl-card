export class AdminPanel {
  constructor(options = {}) {
    this.storageKey = options.storageKey || 'winter_town_card_config_v1';
    this.getConfig = options.getConfig;
    this.getState = options.getState;
    this.onConfigChange = options.onConfigChange;
    this.onResetConfig = options.onResetConfig;
    this.sha256Hex = options.sha256Hex;

    this.drawer = document.getElementById('admin-drawer');
    this.authGate = document.getElementById('admin-auth-gate');
    this.editorBody = document.getElementById('admin-editor-body');
    this.passcodeInput = document.getElementById('admin-passcode');
    this.authError = document.getElementById('admin-auth-error');
    this.unlockBtn = document.getElementById('btn-unlock-admin');
    this.closeBtn = document.getElementById('btn-close-admin');
    this.resetBtn = document.getElementById('btn-reset-config');

    this.unlocked = false;
    this.formRoot = null;
    this.fileInput = null;
    this.statusEl = null;

    this.buildEditorUI();
    this.bindEvents();
  }

  buildEditorUI() {
    if (!this.editorBody) return;
    this.editorBody.innerHTML = `
      <div class="admin-group">
        <label class="field-label" for="cfg-default-mode">預設模式</label>
        <select id="cfg-default-mode" class="text-input">
          <option value="formal">正式祝賀版</option>
          <option value="playful">溫馨趣味版</option>
        </select>
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-default-theme">預設視覺主題</label>
        <select id="cfg-default-theme" class="text-input">
          <option value="editorial">雜誌留白（無 Emoji）</option>
          <option value="handcraft">日式手繪扁平插畫</option>
        </select>
      </div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-accent-color">主色碼（自訂覆寫）</label>
          <input id="cfg-accent-color" class="text-input" type="color" />
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-bg-color">背景色碼</label>
          <input id="cfg-bg-color" class="text-input" type="color" />
        </div>
      </div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-formal-dist">正式鏡頭距離</label>
          <input id="cfg-formal-dist" class="text-input" type="number" step="0.5" min="9" max="36" />
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-playful-dist">趣味鏡頭距離</label>
          <input id="cfg-playful-dist" class="text-input" type="number" step="0.5" min="9" max="36" />
        </div>
      </div>

      <div class="admin-group inline-row">
        <div style="flex:1">
          <label class="field-label" for="cfg-snow-intensity">降雪強度 (0-1.5)</label>
          <input id="cfg-snow-intensity" class="text-input" type="number" step="0.05" min="0" max="1.5" />
        </div>
        <div style="flex:1">
          <label class="field-label" for="cfg-default-muted">預設靜音</label>
          <select id="cfg-default-muted" class="text-input">
            <option value="false">否（開啟氛圍）</option>
            <option value="true">是（靜音）</option>
          </select>
        </div>
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-formal-title">正式版標題</label>
        <input id="cfg-formal-title" class="text-input" type="text" />
        <label class="field-label" for="cfg-formal-msg" style="margin-top:8px">正式版祝賀詞</label>
        <textarea id="cfg-formal-msg" class="text-input" rows="3"></textarea>
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-playful-title">趣味版標題</label>
        <input id="cfg-playful-title" class="text-input" type="text" />
        <label class="field-label" for="cfg-playful-msg" style="margin-top:8px">趣味版祝賀詞</label>
        <textarea id="cfg-playful-msg" class="text-input" rows="3"></textarea>
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-station-msg">板橋雙鐵彩蛋語錄</label>
        <textarea id="cfg-station-msg" class="text-input" rows="2"></textarea>
      </div>

      <div class="admin-group">
        <label class="field-label" for="cfg-new-passcode">更新通行碼（留空則維持原碼）</label>
        <input id="cfg-new-passcode" class="text-input" type="password" autocomplete="off" placeholder="輸入新通行碼" />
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

    setVal('cfg-default-mode', config.defaultMode || 'formal');
    setVal('cfg-default-theme', config.defaultTheme || 'editorial');
    setVal('cfg-accent-color', config.themeCustomOverride?.accentPrimary || '#e2c07d');
    setVal('cfg-bg-color', config.themeCustomOverride?.bgCanvas || '#1b2944');
    setVal('cfg-formal-dist', config.scene?.formalCameraDistance ?? 22.0);
    setVal('cfg-playful-dist', config.scene?.playfulCameraDistance ?? 19.5);
    setVal('cfg-snow-intensity', config.scene?.snowIntensity ?? 0.75);
    setVal('cfg-default-muted', String(Boolean(config.defaultMuted)));
    setVal('cfg-formal-title', config.cards?.formal?.title || '');
    setVal('cfg-formal-msg', config.cards?.formal?.message || '');
    setVal('cfg-playful-title', config.cards?.playful?.title || '');
    setVal('cfg-playful-msg', config.cards?.playful?.message || '');
    setVal('cfg-station-msg', config.hotspots?.station?.message || '');
    setVal('cfg-new-passcode', '');
  }

  async collectUpdatedConfig() {
    const current = structuredClone(this.getConfig?.() || {});
    const val = (id) => document.getElementById(id)?.value ?? '';

    current.defaultMode = val('cfg-default-mode') === 'playful' ? 'playful' : 'formal';
    current.defaultTheme = val('cfg-default-theme') === 'handcraft' ? 'handcraft' : 'editorial';
    current.defaultMuted = val('cfg-default-muted') === 'true';

    current.themeCustomOverride = {
      ...(current.themeCustomOverride || {}),
      accentPrimary: val('cfg-accent-color') || '#e2c07d',
      bgCanvas: val('cfg-bg-color') || '#0b132b'
    };

    current.scene = {
      ...(current.scene || {}),
      formalCameraDistance: Number(val('cfg-formal-dist')) || 22.0,
      playfulCameraDistance: Number(val('cfg-playful-dist')) || 19.5,
      snowIntensity: Math.min(Math.max(Number(val('cfg-snow-intensity')) || 0, 0), 1.5)
    };

    current.cards = {
      formal: {
        ...(current.cards?.formal || {}),
        title: val('cfg-formal-title'),
        message: val('cfg-formal-msg')
      },
      playful: {
        ...(current.cards?.playful || {}),
        title: val('cfg-playful-title'),
        message: val('cfg-playful-msg')
      }
    };

    current.hotspots = {
      ...(current.hotspots || {}),
      station: {
        ...(current.hotspots?.station || {}),
        message: val('cfg-station-msg')
      }
    };

    const newPass = val('cfg-new-passcode').trim();
    if (newPass && typeof this.sha256Hex === 'function') {
      current.adminPasscodeHash = await this.sha256Hex(newPass);
    }

    return current;
  }

  open() {
    if (!this.drawer) return;
    this.drawer.hidden = false;
    this.authGate.hidden = this.unlocked;
    this.editorBody.hidden = !this.unlocked;
    if (this.unlocked) {
      this.populateForm(this.getConfig?.());
    } else {
      this.passcodeInput?.focus();
    }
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

    this.unlockBtn?.addEventListener('click', async () => {
      const cfg = this.getConfig?.() || {};
      const input = this.passcodeInput?.value || '';
      const digest = await this.sha256Hex(input);
      if (digest === cfg.adminPasscodeHash) {
        this.unlocked = true;
        if (this.authError) this.authError.hidden = true;
        this.open();
      } else if (this.authError) {
        this.authError.hidden = false;
      }
    });

    document.getElementById('btn-apply-config')?.addEventListener('click', async () => {
      const updated = await this.collectUpdatedConfig();
      localStorage.setItem(this.storageKey, JSON.stringify(updated));
      this.onConfigChange?.(updated);
      this.setStatus('已套用並寫入本機暫存。');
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
        if (!parsed || typeof parsed !== 'object' || !parsed.cards) {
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
