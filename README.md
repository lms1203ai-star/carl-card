# 冬季微縮聖誕小鎮｜互動式 3D 賀卡 (`christmas-card-3d`)

零建置（Zero-build）ES Modules + Three.js + WebGL 互動式聖誕卡，支援 GitHub Pages 部署、PWA 離線快取、雙模式／雙視覺主題切換與隱藏參數後台。

## 本機啟動與測試（macOS Python 3.15）

```bash
cd christmas-card-3d
/Library/Frameworks/Python.framework/Versions/3.15/bin/python3 -m http.server 8080
```
開啟 `http://localhost:8080` 即可預覽；於網址加上 `?admin=1`、連點左上角標題 5 下或按下 `Alt + Shift + A` 可開啟參數後台（預設通行碼為 `admin123`，部署前請務必替換）。

## 替換後台通行碼雜湊

```bash
/Library/Frameworks/Python.framework/Versions/3.15/bin/python3 -c 'import json, hashlib, getpass; p = getpass.getpass("輸入新後台通行碼: "); h = hashlib.sha256(p.encode("utf-8")).hexdigest(); path = "assets/config.default.json"; cfg = json.load(open(path, encoding="utf-8")); cfg["adminPasscodeHash"] = h; json.dump(cfg, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)'
```

## GitHub Pages 部署注意事項
1. 將 `christmas-card-3d/` 內所有檔案推送至儲存庫根目錄（保留 `.nojekyll`）。
2. 每次修改 `assets/config.default.json` 或 JavaScript 模組後，請同步遞增 `sw.js` 內的 `CACHE_VERSION`。
