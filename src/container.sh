#!/bin/sh

echo "Checking for new version of yt-dlp..."
pip install --no-cache-dir --break-system-packages "yt-dlp[default]"

echo "Starting server..."
node src/web.js --port 80