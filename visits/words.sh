set -e
sudo apt-get install -y -qq ffmpeg > /dev/null 2>&1 || true
python3 -m venv /tmp/v && timeout 300 /tmp/v/bin/pip install -q faster-whisper > /tmp/w.log 2>&1 || { tail -5 /tmp/w.log; exit 1; }
timeout 1300 /tmp/v/bin/python visits/words.py "$PWD" "$VISIT_OUT"
