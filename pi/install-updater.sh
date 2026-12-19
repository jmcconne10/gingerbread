#!/usr/bin/env bash
# Installs (or refreshes) the pull-based updater for Digital Gingerbread House on Raspberry Pi.
#
# Run once on the Pi as user `admin`:
#   curl -fsSL https://raw.githubusercontent.com/jmcconne10/gingerbread/main/pi/install-updater.sh | bash
#
# Safe to re-run (idempotent).

set -euo pipefail

REPO_URL="https://github.com/jmcconne10/gingerbread.git"
DEPLOY_BRANCH="deploy"
TARGET_USER="admin"
HOME_DIR="/home/${TARGET_USER}"
DIST_DIR="${HOME_DIR}/gingerbread-dist"
UPDATE_SCRIPT="${HOME_DIR}/update-gingerbread.sh"
SERVICE_FILE="/etc/systemd/system/gingerbread-update.service"
TIMER_FILE="/etc/systemd/system/gingerbread-update.timer"
WEB_SERVICE="gingerbread-web"

if [[ "$(id -un)" != "${TARGET_USER}" ]]; then
  echo "Error: Please run this script as '${TARGET_USER}' (not root/sudo)." >&2
  echo "Example: curl -fsSL https://raw.githubusercontent.com/jmcconne10/gingerbread/main/pi/install-updater.sh | bash" >&2
  exit 1
fi

TMP_DIR=""
cleanup() {
  if [[ -n "${TMP_DIR}" && -d "${TMP_DIR}" ]]; then
    rm -rf "${TMP_DIR}"
  fi
}
trap cleanup EXIT

# 1. Install git if missing.
if ! command -v git >/dev/null 2>&1; then
  echo "==> Installing git..."
  sudo apt-get update
  sudo apt-get install -y git
else
  echo "==> git is already installed ($(git --version))"
fi

# 2. Ensure /home/admin/gingerbread-dist is a shallow git clone of the deploy branch.
is_deploy_clone() {
  [[ -d "${DIST_DIR}/.git" ]] || return 1
  local remote_url branch
  remote_url="$(git -C "${DIST_DIR}" remote get-url origin 2>/dev/null || true)"
  branch="$(git -C "${DIST_DIR}" symbolic-ref --short HEAD 2>/dev/null || true)"
  [[ "${remote_url}" == "${REPO_URL}" && "${branch}" == "${DEPLOY_BRANCH}" ]]
}

BACKUP_DIR=""
if is_deploy_clone; then
  echo "==> ${DIST_DIR} is already a clone of '${DEPLOY_BRANCH}'; refreshing..."
  GIT_TERMINAL_PROMPT=0 git -C "${DIST_DIR}" fetch --depth=1 origin "${DEPLOY_BRANCH}"
  git -C "${DIST_DIR}" reset --hard "origin/${DEPLOY_BRANCH}"
else
  echo "==> Cloning '${DEPLOY_BRANCH}' branch into a temporary directory..."
  TMP_DIR="$(mktemp -d "${HOME_DIR}/gingerbread-dist.tmp.XXXXXX")"

  if ! GIT_TERMINAL_PROMPT=0 git clone \
    --branch "${DEPLOY_BRANCH}" \
    --single-branch \
    --depth 1 \
    "${REPO_URL}" \
    "${TMP_DIR}"; then
    echo "Error: Could not clone branch '${DEPLOY_BRANCH}' from ${REPO_URL}." >&2
    echo "Make sure the 'Build and Deploy' GitHub Action has run at least once." >&2
    exit 1
  fi

  if [[ -e "${DIST_DIR}" ]]; then
    BACKUP_DIR="${DIST_DIR}.bak-$(date +%Y%m%d-%H%M%S)"
    echo "==> Backing up existing ${DIST_DIR} to ${BACKUP_DIR}..."
    mv "${DIST_DIR}" "${BACKUP_DIR}"
  fi

  mv "${TMP_DIR}" "${DIST_DIR}"
  TMP_DIR=""
fi

# 3. Write /home/admin/update-gingerbread.sh.
echo "==> Writing ${UPDATE_SCRIPT}..."
cat <<'EOF' > "${UPDATE_SCRIPT}"
#!/usr/bin/env bash
# Pulls the latest built site from the GitHub `deploy` branch and restarts Chromium if changed.
# Designed to run every minute via gingerbread-update.timer.

set -euo pipefail

DIST_DIR="/home/admin/gingerbread-dist"
BRANCH="deploy"

if [[ ! -d "${DIST_DIR}/.git" ]]; then
  exit 0
fi

# Shallow fetch with a short timeout. Exit 0 quietly if offline so logs stay clean.
if ! GIT_TERMINAL_PROMPT=0 timeout 20 \
  git -C "${DIST_DIR}" fetch --depth=1 --quiet origin "${BRANCH}" 2>/dev/null; then
  exit 0
fi

LOCAL_SHA="$(git -C "${DIST_DIR}" rev-parse HEAD)"
REMOTE_SHA="$(git -C "${DIST_DIR}" rev-parse "origin/${BRANCH}")"

if [[ "${LOCAL_SHA}" == "${REMOTE_SHA}" ]]; then
  exit 0
fi

git -C "${DIST_DIR}" reset --hard --quiet "origin/${BRANCH}"
# Prune unreachable objects from previous force-pushed deploy commits.
git -C "${DIST_DIR}" gc --prune=now --quiet 2>/dev/null || true

COMMIT_SUMMARY="$(git -C "${DIST_DIR}" log -1 --pretty=format:'%h %s')"
echo "Updated gingerbread-dist: ${LOCAL_SHA:0:7} -> ${COMMIT_SUMMARY}"

# Relaunch the kiosk browser (tty1 ~/.bash_profile restarts Chromium automatically).
pkill chromium || true
EOF
chmod +x "${UPDATE_SCRIPT}"

# 4. Install systemd service and timer.
echo "==> Installing ${SERVICE_FILE}..."
sudo tee "${SERVICE_FILE}" >/dev/null <<'EOF'
[Unit]
Description=Pull latest Digital Gingerbread House build from GitHub
After=network-online.target

[Service]
Type=oneshot
User=admin
ExecStart=/home/admin/update-gingerbread.sh
EOF

echo "==> Installing ${TIMER_FILE}..."
sudo tee "${TIMER_FILE}" >/dev/null <<'EOF'
[Unit]
Description=Check for Digital Gingerbread House updates every minute

[Timer]
OnBootSec=1min
OnUnitActiveSec=1min
Unit=gingerbread-update.service

[Install]
WantedBy=timers.target
EOF

# 5. Reload systemd, enable/start timer, and restart gingerbread-web.
echo "==> Enabling gingerbread-update.timer..."
sudo systemctl daemon-reload
sudo systemctl enable --now gingerbread-update.timer

if systemctl cat "${WEB_SERVICE}" >/dev/null 2>&1; then
  echo "==> Restarting ${WEB_SERVICE} so it serves the new clone..."
  sudo systemctl restart "${WEB_SERVICE}"
else
  echo "Warning: ${WEB_SERVICE}.service was not found; skipped restart." >&2
fi

# 6. Print a short status summary.
echo ""
echo "========================================"
echo " Digital Gingerbread House Updater Ready"
echo "========================================"
echo "Deployed commit : $(git -C "${DIST_DIR}" log -1 --oneline)"
if [[ -n "${BACKUP_DIR}" ]]; then
  echo "Old dist backup : ${BACKUP_DIR}"
fi
if systemctl cat "${WEB_SERVICE}" >/dev/null 2>&1; then
  echo "Web service     : $(systemctl is-active "${WEB_SERVICE}" || true)"
fi
echo "Update timer    : $(systemctl is-active gingerbread-update.timer || true)"
echo ""
systemctl list-timers gingerbread-update.timer --no-pager || true
echo ""
echo "Useful commands:"
echo "  Check logs   : journalctl -u gingerbread-update -n 30"
echo "  Update now   : sudo systemctl start gingerbread-update.service"
echo "  Reload kiosk : pkill chromium"
