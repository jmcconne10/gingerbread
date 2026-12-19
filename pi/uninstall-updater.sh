#!/usr/bin/env bash
# Cleanly removes the Digital Gingerbread House auto-updater timer, service, and script.
# Leaves /home/admin/gingerbread-dist and gingerbread-web untouched so the display keeps running.
#
# Run on the Pi as user `admin`:
#   curl -fsSL https://raw.githubusercontent.com/jmcconne10/gingerbread/main/pi/uninstall-updater.sh | bash
#
# Safe to re-run (idempotent).

set -euo pipefail

UPDATE_SCRIPT="/home/admin/update-gingerbread.sh"
SERVICE_FILE="/etc/systemd/system/gingerbread-update.service"
TIMER_FILE="/etc/systemd/system/gingerbread-update.timer"

echo "==> Stopping and disabling gingerbread-update.timer..."
sudo systemctl disable --now gingerbread-update.timer 2>/dev/null || true
sudo systemctl stop gingerbread-update.service 2>/dev/null || true

echo "==> Removing systemd unit files..."
sudo rm -f "${TIMER_FILE}" "${SERVICE_FILE}"
sudo systemctl daemon-reload
sudo systemctl reset-failed gingerbread-update.timer gingerbread-update.service 2>/dev/null || true

echo "==> Removing ${UPDATE_SCRIPT}..."
rm -f "${UPDATE_SCRIPT}"

echo ""
echo "Updater removed cleanly."
echo "Note: /home/admin/gingerbread-dist and gingerbread-web were left intact."
