#!/usr/bin/env bash
# After the tests on main: opens one issue when they fail, adds to it while they keep failing, closes it when they pass
set -euo pipefail
TITLE='Tests are failing on main'
RUN="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
export GH_REPO="$GITHUB_REPOSITORY"

open="$(gh issue list --state open --limit 200 --json number,title --jq "[.[] | select(.title == \"$TITLE\")][0].number // empty")"

if [ "$RESULT" = success ]; then
  if [ -n "$open" ]; then gh issue close "$open" --comment "All tests pass again at $GITHUB_SHA. $RUN"; fi
  exit 0
fi

# the names of the tests, out of what the failed parts printed
failed=''
for id in $(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID/jobs?per_page=100" --jq '.jobs[] | select(.conclusion == "failure") | .id'); do
  failed+="$(gh api "repos/$GITHUB_REPOSITORY/actions/jobs/$id/logs" | grep -oE 'FAILED [A-Za-z0-9_-]+ +[0-9]+ checks' | awk '{ print "- `npm test " $2 "`" }' || true)"$'\n'
done
[ -n "${failed//[$'\n ']/}" ] || failed='No test by name, so look at the run.'

body="$(printf 'At %s, merged by %s. Each failed three times in a row.\n\n%s\n\n%s\n' "$GITHUB_SHA" "$GITHUB_ACTOR" "$failed" "$RUN")"
if [ -n "$open" ]; then
  gh issue comment "$open" --body "$body"
else
  new="$(gh issue create --title "$TITLE" --body "$body")"
  # not everybody can be assigned, and the issue is there either way
  gh issue edit "$new" --add-assignee "$GITHUB_ACTOR" || true
fi
