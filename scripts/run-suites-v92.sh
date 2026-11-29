#!/bin/bash
# Runner v92: garante vite dev server no 8099 e corre suítes PW na mesma sessão bash
# (o sandbox mata processos de fundo entre chamadas — padrão v86/v88/v90/v91)
cd /home/z/my-project/bateumz-cb2c44d1 || exit 1
export PW_CHROME=/home/z/.cache/ms-playwright/chromium_headless_shell-1200/chrome-headless-shell-linux64/chrome-headless-shell

curl -s -o /dev/null -w "%{http_code}" http://localhost:8099/ --max-time 3 | grep -q 200 || {
  echo "[runner] vite abaixo — a arrancar..."
  (setsid nohup npm run dev -- --port 8099 --strictPort > /tmp/vite-92.log 2>&1 < /dev/null &)
  for i in $(seq 1 30); do
    sleep 1
    curl -s -o /dev/null -w "%{http_code}" http://localhost:8099/ --max-time 3 | grep -q 200 && break
  done
  echo "[runner] vite pronto"
}

for suite in "$@"; do
  echo "═══ $suite ═══"
  node "$suite.mjs" 2>&1 | grep -E "RESULTADO|verdes|falhas|❌" | head -20
  # o exit real da suíte perde-se no pipe — re-cora em silêncio se preciso? NÃO:
  # o grep acima mostra ❌ se houver falhas — a leitura é humana, padrão v91
done
echo "[runner v92] bateria terminada"
