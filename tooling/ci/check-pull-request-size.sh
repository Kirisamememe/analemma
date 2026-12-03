#!/usr/bin/env bash
set -euo pipefail

base=$1
head=$2

is_phase_pull_request() {
  if [[ -n ${PR_HEAD_REPO:-} ]]; then
    [[ "$PR_HEAD_REPO" == "$GITHUB_REPOSITORY" && "$GITHUB_BASE_REF" =~ ^(main|develop|staging[0-9]+)$ && "$GITHUB_HEAD_REF" =~ ^(phase/[0-9]+|hotfix/[0-9]+)$ ]]
    return
  fi

  local base_ref head_ref
  base_ref=$(git rev-parse --symbolic-full-name --verify "$base")
  head_ref=$(git rev-parse --symbolic-full-name --verify "$head")
  [[ "$base_ref" =~ ^refs/(heads|remotes/origin)/(main|develop|staging[0-9]+)$ && "$head_ref" =~ ^refs/(heads|remotes/origin)/(phase/[0-9]+|hotfix/[0-9]+)$ ]]
}

if is_phase_pull_request; then
  echo "フェーズか hotfix のブランチを環境用のブランチに入れる PR は行数制限の対象外です。"
  exit 0
fi

counted_from=("$base...$head")
main_in_head=$(git merge-base "$head" refs/remotes/origin/main 2>/dev/null || true)
if [[ -n $main_in_head ]] && ! git merge-base --is-ancestor "$main_in_head" "$base"; then
  fork_point=""
  while read -r commit; do
    if git merge-base --is-ancestor "$commit" "$head"; then
      fork_point=$commit
      break
    fi
  done < <(git rev-list --first-parent "$base")
  merged=""
  if [[ -n $fork_point ]]; then
    merged=$(git merge-tree --write-tree "$fork_point" "$main_in_head" || true)
  fi
  if [[ -n $merged ]]; then
    counted_from=("${merged%%$'\n'*}" "$head")
    echo "main から取り込んだ分は数えません。"
  fi
fi

added=$(git diff --numstat --find-renames "${counted_from[@]}" -- ':/' \
  ':(top,exclude)bun.lock' ':(top,exclude)apps/server/src/db/migrations' \
  ':(top,exclude)packages/markdown-theme/theme.css' \
  ':(top,exclude)packages/markdown-html/style.css' \
  ':(top,exclude,glob)**/__tests__/**' \
  ':(top,exclude,glob)**/*.stories.ts' ':(top,exclude,glob)**/*.stories.tsx' \
  ':(top,exclude,glob)**/*.md' ':(top,exclude)tooling/lint/fixtures' |
  awk '{ total += $1 } END { print total + 0 }')
echo "製品のコードの追加 ${added} 行（PR を作る前は500行まで・CI は800行まで）"
if [[ -n ${GITHUB_ACTIONS:-} ]]; then
  if (( added > 800 )); then
    echo "::error::800行以下になるように PR を分けてください。" >&2
    exit 1
  elif (( added > 500 )); then
    echo "::notice::PR を作る前の上限の500行を超えています。"
  fi
elif (( added > 500 )); then
  echo "PR を作る前は、500行以下になるように PR を分けてください。PR を作った後の直しで増える分は、CI が800行まで通します。" >&2
  exit 1
fi
