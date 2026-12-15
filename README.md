# 冬季微縮聖誕小鎮｜互動式 3D 賀卡 (`christmas-card-3d`)

零建置（Zero-build）ES Modules + Three.js + WebGL 互動式聖誕卡，支援 GitHub Pages 部署、PWA 離線快取、雙模式／雙視覺主題切換與隱藏參數後台。

## 本機啟動與測試（macOS）

> 請勿直接雙擊 `index.html`（`file://` 協定會遭瀏覽器安全策略封鎖 ES Module 與離線快取）。

### 方式一：一鍵雙擊啟動（推薦）
直接於 Finder 雙擊專案資料夾內的 `start-local.command`，會自動啟動本機 Python HTTP 伺服器（自動選擇 `8080`–`8099` 可用埠號）並以預設瀏覽器開啟 `http://127.0.0.1:<port>/`。
若首次雙擊出現 macOS 權限提示，可在終端機執行一次 `chmod +x start-local.command` 或於檔案按右鍵選「打開」。

### 方式二：終端機手動啟動（macOS Python 3.15）

```bash
cd christmas-card-3d
/Library/Frameworks/Python.framework/Versions/3.15/bin/python3 -m http.server 8080 --bind 127.0.0.1
```
開啟 `http://127.0.0.1:8080/` 即可預覽；連點聖誕樹頂端星星 2 下（或網址加上 `?admin=1`／按下 `Alt + Shift + A`）可直接開啟小鎮後台，調整祝福卡片內容、高鐵車廂數與行駛方向、降雪與燈光設定。

## 替換後台通行碼雜湊

```bash
/Library/Frameworks/Python.framework/Versions/3.15/bin/python3 -c 'import json, hashlib, getpass; p = getpass.getpass("輸入新後台通行碼: "); h = hashlib.sha256(p.encode("utf-8")).hexdigest(); path = "assets/config.default.json"; cfg = json.load(open(path, encoding="utf-8")); cfg["adminPasscodeHash"] = h; json.dump(cfg, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)'
```

## 本機 Three.js Vendor 資產放置與下載說明

本專案透過 `index.html` 內的 `<script type="importmap">` 將 `three` 與 `three/addons/controls/OrbitControls.js` 對應至本機 `./vendor/` 路徑（同時讓 `OrbitControls.js` 內部的 `from 'three'` 正確解析，避免因缺少 Import Map 或 CDN 中斷導致深藍畫布）。

請確認以下兩個檔案位於 `christmas-card-3d/vendor/` 目錄下：
- `./vendor/three.module.js`（Three.js `0.169.0`）
- `./vendor/OrbitControls.js`（Three.js `0.169.0`）

若需重新下載或更新上述本機 vendor 檔案，可於 `christmas-card-3d/` 目錄執行：

```bash
mkdir -p vendor
curl -fsSL "https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js" -o vendor/three.module.js
curl -fsSL "https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/controls/OrbitControls.js" -o vendor/OrbitControls.js
```

若僅在無本機檔案的開發環境測試，可依 `index.html` 內註解暫時將 Import Map 切換為 jsDelivr CDN 備援位址，但正式上線建議保留本機 `./vendor/` 檔案以維持完整離線 PWA 能力。

## GitHub Pages 部署注意事項
1. 將 `christmas-card-3d/` 內所有檔案推送至儲存庫根目錄（保留 `.nojekyll` 與 `vendor/` 目錄）。
2. 每次修改 `assets/config.default.json`、`vendor/` 或 JavaScript 模組後，請同步遞增 `sw.js` 內的 `CACHE_VERSION`。
3. 部署前請確認已使用上方指令替換 `assets/config.default.json` 內的 `adminPasscodeHash`。
