set -e
export SHARD=1
export VOICES="${VOICES:-peter_yearsley}"
sudo apt-get install -y -qq ffmpeg > /dev/null 2>&1 || true
timeout 600 bash scripts/setup-voices.sh > /tmp/setup.log 2>&1 || { tail -20 /tmp/setup.log; exit 1; }
timeout 300 .venv/bin/python -m pip install -q faster-whisper > /tmp/w.log 2>&1 || { tail -5 /tmp/w.log; exit 1; }
timeout 1200 .venv/bin/python visits/both.py "$PWD" "$VISIT_OUT"
