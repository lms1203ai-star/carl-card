#!/usr/bin/env bash
# 冬季微縮聖誕小鎮｜互動式 3D 賀卡：macOS 本機 HTTP 伺服器一鍵啟動器
# 雙擊此檔案即可透過本機 HTTP 伺服器開啟完整 3D 場景與 PWA，避免瀏覽器封鎖 file:// ES Module。
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

PYTHON_BIN=""
for candidate in \
  "/Library/Frameworks/Python.framework/Versions/3.15/bin/python3" \
  "$(command -v python3 2>/dev/null || true)" \
  "/opt/homebrew/bin/python3" \
  "/usr/local/bin/python3" \
  "/usr/bin/python3"; do
  if [[ -n "$candidate" && -x "$candidate" ]]; then
    PYTHON_BIN="$candidate"
    break
  fi
done

if [[ -z "$PYTHON_BIN" ]]; then
  echo "錯誤：找不到 Python 3，無法啟動本機 HTTP 伺服器。"
  echo "請先安裝 Python 3，或將專案部署至 GitHub Pages 後以 HTTPS 開啟。"
  read -r -p "按 Enter 鍵關閉視窗..."
  exit 1
fi

PORT="$("$PYTHON_BIN" -c '
import socket
for p in range(8080, 8100):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            s.bind(("127.0.0.1", p))
            print(p)
            break
        except OSError:
            continue
')"

if [[ -z "$PORT" ]]; then
  echo "錯誤：8080 至 8099 埠號皆已被佔用，請先關閉既有本機伺服器後重試。"
  read -r -p "按 Enter 鍵關閉視窗..."
  exit 1
fi

URL="http://127.0.0.1:${PORT}/"
echo "============================================================"
echo "冬季微縮聖誕小鎮｜互動式 3D 賀卡 本機預覽伺服器"
echo "預覽網址：${URL}"
echo "專案目錄：${SCRIPT_DIR}"
echo "停止方式：於此視窗按 Ctrl + C，或直接關閉終端機視窗。"
echo "============================================================"

# 稍候伺服器綁定完成後以預設瀏覽器開啟
(sleep 0.8 && open "$URL") &

exec "$PYTHON_BIN" -m http.server "$PORT" --bind 127.0.0.1
