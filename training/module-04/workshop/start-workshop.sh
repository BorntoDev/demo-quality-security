#!/usr/bin/env bash
# Module 4 — Merge Request Workshop (RMS-142 "Overdue requests for admins")
#
# Creates the workshop branch in YOUR OWN clone. Nothing is pushed.
#
#   bash training/module-04/workshop/start-workshop.sh             # starter branch (the MR to review)
#   bash training/module-04/workshop/start-workshop.sh --solution  # reference solution branch (instructor)
#   bash training/module-04/workshop/start-workshop.sh --check     # only check that both patches apply
#
# Branches:
#   workshop/m04-overdue-requests            = current HEAD + starter commit
#   workshop/m04-overdue-requests-solution   = starter branch + solution commit
set -euo pipefail

STARTER_BRANCH="workshop/m04-overdue-requests"
SOLUTION_BRANCH="workshop/m04-overdue-requests-solution"
HERE="$(cd "$(dirname "$0")" && pwd)"
STARTER_PATCH="$HERE/overdue-requests.starter.patch"
SOLUTION_PATCH="$HERE/overdue-requests.solution.patch"

ROOT="$(git -C "$HERE" rev-parse --show-toplevel)"
cd "$ROOT"

fail() { echo "[error] $*" >&2; exit 1; }

require_clean_tree() {
  if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    fail "You have uncommitted changes. Commit or stash them first (git stash)."
  fi
}

branch_exists() { git show-ref --verify --quiet "refs/heads/$1"; }

# The commit must be made by git (not copied with its old date): SonarQube's
# "Clean as You Code" uses the commit date to decide which lines are new code.
commit_patch() {
  local patch="$1" message="$2"
  git apply --index "$patch"
  local name email
  name="$(git config user.name || true)"
  email="$(git config user.email || true)"
  GIT_AUTHOR_NAME="Workshop Author" GIT_AUTHOR_EMAIL="workshop-author@example.com" \
  GIT_COMMITTER_NAME="${name:-Workshop Student}" GIT_COMMITTER_EMAIL="${email:-student@example.com}" \
    git commit --quiet --no-verify -m "$message"
}

case "${1:-}" in
  --check)
    git apply --check "$STARTER_PATCH" && echo "[ok] starter patch applies to $(git rev-parse --short HEAD)"
    tmp="$(mktemp -d)"
    trap 'git worktree remove --force "$tmp" >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
    git worktree add --quiet --detach "$tmp" HEAD
    (cd "$tmp" && git apply "$STARTER_PATCH" && git apply --check "$SOLUTION_PATCH") \
      && echo "[ok] solution patch applies on top of the starter"
    ;;

  --solution)
    require_clean_tree
    branch_exists "$STARTER_BRANCH" || fail "Run this script without --solution first."
    branch_exists "$SOLUTION_BRANCH" && fail "Branch $SOLUTION_BRANCH already exists (git branch -D $SOLUTION_BRANCH to recreate it)."
    git switch --quiet -c "$SOLUTION_BRANCH" "$STARTER_BRANCH"
    commit_patch "$SOLUTION_PATCH" "fix(api): address review comments on overdue requests (RMS-142)

Training reference solution for Module 4. See training/module-04/solutions.md."
    echo "[ok] Created $SOLUTION_BRANCH"
    echo "  The fix:  git diff HEAD~1   (= git diff $STARTER_BRANCH..$SOLUTION_BRANCH)"
    ;;

  "")
    require_clean_tree
    branch_exists "$STARTER_BRANCH" && fail "Branch $STARTER_BRANCH already exists (git branch -D $STARTER_BRANCH to recreate it)."
    base="$(git rev-parse --abbrev-ref HEAD)"
    git apply --check "$STARTER_PATCH" || fail "The starter patch does not apply to $base. Switch back to the branch you cloned (the one with training/module-04/) and try again."
    git switch --quiet -c "$STARTER_BRANCH"
    commit_patch "$STARTER_PATCH" "feat(api): list overdue pending requests for admins (RMS-142)

Training change for the Module 4 Merge Request Workshop — contains review findings on purpose."
    echo "[ok] Created $STARTER_BRANCH from $base (1 commit, nothing pushed)"
    echo
    echo "Next steps (see training/module-04/workshop.md):"
    echo "  git diff HEAD~1                            # the MR diff (or: git show HEAD)"
    echo "  (cd apps/api && npm run lint && npm test)  # automated checks"
    echo "  GitLab: git push -u origin $STARTER_BRANCH  # then open a Merge Request into $base"
    ;;

  -h|--help)
    sed -n '2,12p' "$0"
    ;;

  *)
    fail "Unknown option: $1 (use --help)"
    ;;
esac
