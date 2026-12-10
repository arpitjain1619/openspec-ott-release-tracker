#!/usr/bin/env sh
# Creates apps/api/.venv and installs the API with dev tools.
# Some distros ship Python without ensurepip (python3-venv missing), so fall
# back to a pip-less venv populated by the host pip via --python.
set -eu
cd "$(dirname "$0")/.."
rm -rf .venv
if python3 -m venv .venv >/dev/null 2>&1; then
  .venv/bin/python -m pip install --quiet -e '.[dev]'
else
  rm -rf .venv
  python3 -m venv --without-pip .venv
  python3 -m pip --python .venv/bin/python install --quiet -e '.[dev]'
fi
