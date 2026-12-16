#!/usr/bin/env bash
set -euo pipefail
# Produce one ESM file as required by the worker host. See build.mjs.
exec node "$(dirname "${BASH_SOURCE[0]}")/build.mjs"
