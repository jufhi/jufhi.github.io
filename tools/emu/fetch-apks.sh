set -euo pipefail
mkdir -p apks work
while read -r branch artifact apkname; do
  [ -n "${1:-}" ] && [ "$1" != "$apkname" ] && continue
  id=$(gh api "repos/$REPO/actions/artifacts?name=$artifact&per_page=100" \
    --jq "[.artifacts[] | select(.expired==false and .workflow_run.head_branch==\"$branch\")] | sort_by(.created_at) | last | .id")
  echo "$artifact ($branch): artifact $id"
  gh api "repos/$REPO/actions/artifacts/$id/zip" > "work/$artifact.zip"
  rm -rf "work/$artifact"; unzip -q "work/$artifact.zip" -d "work/$artifact"
  cp "$(find "work/$artifact" -name '*.apk' | head -1)" "apks/$apkname.apk"
done <<'LIST'
claude/project-thread-i1i90w glowjar-test-apk Glowjar
claude/project-thread-pqlpzx tidepool-trio-test-apk TidepoolTrio
claude/project-thread-g9b2o1 tide-pairs-test-apk TidePairs
claude/project-thread-dzia2c frostfit-test-apk Frostfit
claude/project-thread-6n61t1 twisty-orchard-test-apk TwistyOrchard
claude/project-thread-xbna39 grimdelve-test-apk Grimdelve
LIST
ls -la apks
