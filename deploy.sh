#!/usr/bin/env bash
set -euo pipefail

HOST="${1:-robobert}"
REMOTE_DIR="${2:-~/rcj-calib}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CALIB_SCRIPT="${SCRIPT_DIR}/scripts/pi_libcamera_calib.py"

if [[ ! -f "${CALIB_SCRIPT}" ]]; then
    echo "Error: ${CALIB_SCRIPT} not found." >&2
    exit 1
fi

if [[ "${REMOTE_DIR}" == "~" ]]; then
    Q_REMOTE_DIR="\$HOME"
elif [[ "${REMOTE_DIR}" == ~/* ]]; then
    printf -v _rest '%q' "${REMOTE_DIR#\~/}"
    Q_REMOTE_DIR="\$HOME/${_rest}"
else
    printf -v Q_REMOTE_DIR '%q' "${REMOTE_DIR}"
fi

echo "Deploying libcamera calibration script to ${HOST}:${REMOTE_DIR} ..."
ssh -o ConnectTimeout=5 -- "${HOST}" "mkdir -p ${Q_REMOTE_DIR}"
scp -o ConnectTimeout=5 -- "${CALIB_SCRIPT}" "${HOST}:${REMOTE_DIR}/pi_libcamera_calib.py"
ssh -o ConnectTimeout=5 -- "${HOST}" "chmod +x ${Q_REMOTE_DIR}/pi_libcamera_calib.py"

echo "Uploaded successfully."
echo "Run on ${HOST}:"
echo "  ssh ${HOST} 'python3 ${Q_REMOTE_DIR}/pi_libcamera_calib.py --camera 0 --cols 9 --rows 6 --square-mm 25 --count 15 --out ${Q_REMOTE_DIR}/fisheye_calib_cam0.json'"

if [[ "${3:-}" == "--run" ]]; then
    shift 3
    Q_ARGS=""
    if [[ $# -gt 0 ]]; then
        printf -v Q_ARGS '%q ' "$@"
    fi
    ssh -t -- "${HOST}" "python3 ${Q_REMOTE_DIR}/pi_libcamera_calib.py ${Q_ARGS}"
fi
