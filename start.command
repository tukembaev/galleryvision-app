#!/bin/bash
cd "$(dirname "$0")" || exit 1

PORT=8000
while lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; do
  PORT=$((PORT + 1))
done

echo "Запуск сервера на http://localhost:$PORT"
(sleep 1 && open "http://localhost:$PORT") &
python3 -m http.server "$PORT"
