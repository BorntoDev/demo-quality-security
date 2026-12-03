#!/usr/bin/env bash
# Module 4 — Merge Request Workshop (RMS-142 "Overdue requests for admins"), Cases 4–6
#
# Creates workshop branches in YOUR OWN clone. Nothing is pushed.
#
#   bash training/module-04/workshop/start-workshop.sh             # Case 4–5: the MR to review
#   bash training/module-04/workshop/start-workshop.sh --tests     # Case 6: MR + regression tests (you fix the code)
#   bash training/module-04/workshop/start-workshop.sh --solution  # Case 6: reference solution
#   bash training/module-04/workshop/start-workshop.sh --check     # only check that all patches apply
#
# Branches:
#   workshop/m04-overdue-requests            = current HEAD + MR commit (starter)
#   workshop/m04-overdue-requests-fix        = starter + regression tests commit (fix the code here)
#   workshop/m04-overdue-requests-solution   = starter + regression tests + solution commit
set -euo pipefail

STARTER_BRANCH="workshop/m04-overdue-requests"
FIX_BRANCH="workshop/m04-overdue-requests-fix"
SOLUTION_BRANCH="workshop/m04-overdue-requests-solution"
HERE="$(cd "$(dirname "$0")" && pwd)"
STARTER_PATCH="$HERE/overdue-requests.starter.patch"
TESTS_PATCH="$HERE/overdue-requests.tests.patch"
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

new_branch_from_starter() {
  local branch="$1"
  require_clean_tree
  branch_exists "$STARTER_BRANCH" || fail "Run this script without options first (Case 4)."
  branch_exists "$branch" && fail "Branch $branch already exists (git branch -D $branch to recreate it)."
  git switch --quiet -c "$branch" "$STARTER_BRANCH"
  commit_patch "$TESTS_PATCH" "test(api): RMS-142 regression tests requested in review (Case 6)"
}

case "${1:-}" in
  --check)
    git apply --check "$STARTER_PATCH" && echo "[ok] starter patch applies to $(git rev-parse --short HEAD)"
    tmp="$(mktemp -d)"
    trap 'git worktree remove --force "$tmp" >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
    git worktree add --quiet --detach "$tmp" HEAD
    (cd "$tmp" && git apply "$STARTER_PATCH" && git apply "$TESTS_PATCH" && git apply --check "$SOLUTION_PATCH") \
      && echo "[ok] tests and solution patches apply on top of the starter"
    ;;

  --tests)
    new_branch_from_starter "$FIX_BRANCH"
    echo "[ok] Created $FIX_BRANCH (MR + regression tests). Fix the code here — see 6_case_mr_fix_and_verify.md"
    echo "  cd apps/api && npm run test:e2e    # 6 tests of overdue-requests.e2e-spec.ts fail until the MR is fixed"
    ;;

  --solution)
    new_branch_from_starter "$SOLUTION_BRANCH"
    commit_patch "$SOLUTION_PATCH" "fix(api): address review comments on overdue requests (RMS-142)

Training reference solution for Module 4 (Case 6)."
    echo "[ok] Created $SOLUTION_BRANCH"
    echo "  The fix:  git diff HEAD~1   (tests: git show HEAD~1)"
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
    echo "Next steps (see training/module-04/4_case_mr_automated_checks.md):"
    echo "  git show HEAD                              # the MR diff"
    echo "  (cd apps/api && npm run lint && npm test)  # automated checks"
    echo "  GitLab: git push -u origin $STARTER_BRANCH  # then open a Merge Request into $base"
    ;;

  -h|--help)
    sed -n '2,15p' "$0"
    ;;

  *)
    fail "Unknown option: $1 (use --help)"
    ;;
esac
