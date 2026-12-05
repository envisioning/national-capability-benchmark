#!/usr/bin/env bash
# Set the ncb Worker's secrets without printing them.
#   apps/web/scripts/cf-secrets.sh <env-file>   copy the names below from a KEY=VALUE file
#   apps/web/scripts/cf-secrets.sh              prompt for each name (wrangler secret put)
# Only the names in NAMES are read from the file; nothing is echoed or written.
set -euo pipefail
export CLOUDFLARE_ACCOUNT_ID=54d050b7dd845592a4fe69c53822e9be
APP="$(cd "$(dirname "$0")/.." && pwd)"
# INTERNAL_REQUEST_SECRET: the contact form's key for core.envisioning.com.
# Without it /api/contact answers 503. It must equal the value core expects.
NAMES=(INTERNAL_REQUEST_SECRET)

if [ "$#" -ge 1 ]; then
	FILE="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
	cd "$APP"
	node -e '
		const fs = require("fs")
		const [file, ...names] = process.argv.slice(1)
		const values = {}
		for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
			const m = /^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line)
			if (!m || !names.includes(m[1])) continue
			values[m[1]] = m[2].trim().replace(/^(["\x27])(.*)\1$/, "$2")
		}
		const missing = names.filter((n) => !values[n])
		if (missing.length) console.error("not in the file: " + missing.join(", "))
		if (Object.keys(values).length === 0) process.exit(1)
		process.stdout.write(JSON.stringify(values))
	' "$FILE" "${NAMES[@]}" | pnpm exec wrangler secret bulk
else
	cd "$APP"
	for name in "${NAMES[@]}"; do
		echo "== $name"
		pnpm exec wrangler secret put "$name" || echo "skipped $name"
	done
fi
pnpm exec wrangler secret list
