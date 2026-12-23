#!/bin/zsh
# The daily finding, on the Mac mini (LaunchAgent work.mz.ncb-daily-finding,
# 06:30). docs/POSTS.md "The daily run" is the contract.
#
# The script does everything that has a right answer: the subject, the facts, the
# checks, the pull request, the merge and the live check. Claude writes one
# JSON file and has no shell, no GitHub and no network.
#
# A failure writes last-run.json and emails mz. The clone is this job's own:
# it is reset to origin/main before each run.
#
#   run.sh             write, publish and check today's finding
#   DRY_RUN=1 run.sh   write and check it, publish nothing
set -euo pipefail

export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"
CLONE="${NCB_DAILY_CLONE:-$HOME/Dev/Envisioning/_ncb-daily}"
REPO="envisioning/national-capability-benchmark"
SITE="https://ncb.envisioning.com"
NOTIFY="$HOME/Dev/Envisioning/_ontology-nightly/deploy/cloudflare/brief/notify.sh"
REF="${NCB_DAILY_REF:-origin/main}" # a branch under test, with DRY_RUN=1
MODEL="${NCB_DAILY_MODEL:-sonnet}"
LOG_DIR="$HOME/Library/Logs/ncb-daily-finding"
TODAY="$(date +%F)"
LOG="$LOG_DIR/$TODAY.log"
mkdir -p "$LOG_DIR"
exec >>"$LOG" 2>&1
echo "=== $(date '+%F %H:%M') start"

WORK="$(mktemp -d -t ncb-daily)"
status() { printf '{"ok":%s,"at":"%s","note":"%s","log":"%s"}\n' "$1" "$(date '+%F %H:%M')" "$2" "$LOG" >"$LOG_DIR/last-run.json"; }
STEP="start"
finish() {
  local code=$?
  rm -rf "$WORK"
  (( code == 0 )) && return
  echo "=== FAILED (exit $code) at: $STEP"
  status false "failed at: $STEP"
  "$NOTIFY" "The daily NCB finding failed at: $STEP. Log on the mini: $LOG" || true
}
trap finish EXIT

STEP="checkout"
cd "$CLONE"
git fetch -q origin
git switch -q main
git reset -q --hard "$REF"
git clean -qfd

TODAYS=(data/posts/"$TODAY"-*.json(N))
if (( ${#TODAYS} )); then
  echo "today already has a finding"
  status true "already published"
  exit 0
fi

STEP="install and build"
pnpm install --frozen-lockfile --silent
pnpm --filter @ncb/core build >/dev/null

STEP="facts"
pnpm -s bench post next --date "$TODAY" >"$WORK/facts.json"
IFS=$'\t' read -r KIND SUBJECT CASES < <(node -e '
  const f = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
  console.log([f.kind, f.subject, (f.above ?? []).length + (f.below ?? []).length].join("\t"));
' "$WORK/facts.json")
echo "$KIND $SUBJECT, $CASES cases"
if (( CASES == 0 )); then
  echo "no case, so no finding today"
  status true "skipped: $KIND $SUBJECT has no case"
  exit 0
fi
MODEL_POST="$(node -e '
  const fs = require("fs");
  const posts = fs.readdirSync("data/posts").filter((f) => f.endsWith(".json")).sort().reverse();
  const kind = process.argv[1];
  console.log(posts.find((f) => JSON.parse(fs.readFileSync(`data/posts/${f}`, "utf8")).kind === kind) ?? posts[0]);
' "$KIND")"

# A subscription token when the mini has one, so a locked keychain cannot stop the run.
[[ -r "$HOME/.factory/claude-oauth-token" ]] && CLAUDE_CODE_OAUTH_TOKEN="$(<"$HOME/.factory/claude-oauth-token")" && export CLAUDE_CODE_OAUTH_TOKEN

write_post() {
  claude -p "$1" --model "$MODEL" --setting-sources "" --strict-mcp-config --disable-slash-commands \
    --tools "Read,Write,Edit" --allowedTools "Read,Write,Edit" --permission-mode acceptEdits \
    --add-dir "$WORK" "$HOME/.claude/skills/humanizer" </dev/null
}
check_post() {
  local n
  n="$(git status --porcelain --untracked-files=all | wc -l | tr -d ' ')"
  TODAYS=(data/posts/"$TODAY"-*.json(N))
  POST="${TODAYS[1]:-}"
  if [[ -z "$POST" || "$n" != 1 ]]; then
    echo "Expected exactly one new file, data/posts/$TODAY-<slug>.json. The tree has:"
    git status --porcelain --untracked-files=all
    return 1
  fi
  node -e '
    const [post, facts] = process.argv.slice(1).map((f) => JSON.parse(require("fs").readFileSync(f, "utf8")));
    const wrong = ["kind", "subject", "date"].filter((k) => post[k] !== facts[k]);
    if (!process.argv[1].endsWith(`/${post.date}-${post.slug}.json`)) wrong.push("slug (must match the file name)");
    if (/[\u2013\u2014]/.test(JSON.stringify(post))) wrong.push("an em or en dash in the text");
    if (wrong.length) { console.log("Wrong: " + wrong.join(", ")); process.exit(1); }
  ' "$POST" "$WORK/facts.json" || return 1
  pnpm -s bench validate
}

STEP="writing"
PROMPT="$(<scripts/daily-finding/prompt.md)
Today: $TODAY
Facts: $WORK/facts.json
Newest finding of the same kind, the model to follow: data/posts/$MODEL_POST
Humanizer rules: $HOME/.claude/skills/humanizer/SKILL.md"
write_post "$PROMPT"
for attempt in 1 2 3; do
  if check_post >"$WORK/check.txt" 2>&1; then break; fi
  cat "$WORK/check.txt"
  STEP="checks on the finding"
  (( attempt == 3 )) && exit 1
  write_post "$PROMPT

You already wrote the file, and the checks failed. Fix the file, keep the facts. The checks said:
$(tail -c 6000 "$WORK/check.txt")"
done
STEP="typecheck"
pnpm -s typecheck >/dev/null
IFS=$'\t' read -r SLUG TITLE < <(node -e '
  const p = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
  console.log([p.slug, p.title].join("\t"));
' "$POST")
echo "wrote $POST: $TITLE"

if [[ -n "${DRY_RUN:-}" ]]; then
  cp "$POST" "$LOG_DIR/"
  echo "dry run, nothing published"
  exit 0
fi

STEP="pull request"
BRANCH="post-$TODAY"
git switch -q -C "$BRANCH"
git add "$POST"
git commit -q -m "$TITLE" -m "Co-Authored-By: Claude <noreply@anthropic.com>"
git push -q --force-with-lease -u origin "$BRANCH"
PR="$(gh pr create --repo "$REPO" --head "$BRANCH" --title "$TITLE" \
  --body "The daily finding: $KIND $SUBJECT.

🤖 Generated with [Claude Code](https://claude.com/claude-code)")"
echo "$PR"

STEP="CI on $PR"
for _ in {1..20}; do
  gh pr checks "$PR" >/dev/null 2>&1 && break
  [[ "$(gh pr view "$PR" --json statusCheckRollup -q '.statusCheckRollup | length')" != 0 ]] && break
  sleep 6
done
gh pr checks "$PR" --watch --fail-fast --interval 20 >/dev/null
STEP="merge of $PR"
gh pr merge "$PR" --squash
git push -q origin --delete "$BRANCH" || true
git switch -q main

STEP="live check of $SITE/findings/$SLUG"
for _ in {1..60}; do
  if [[ "$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$SITE/findings/$SLUG")" == 200 ]]; then
    echo "=== live: $SITE/findings/$SLUG"
    status true "$SITE/findings/$SLUG"
    exit 0
  fi
  sleep 20
done
exit 1
