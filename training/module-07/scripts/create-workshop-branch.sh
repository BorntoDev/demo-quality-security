#!/usr/bin/env bash
# Module 7 workshop: create a local workshop branch in YOUR OWN clone with the starter pipeline
# as .gitlab-ci.yml. Nothing is pushed — push it to your own GitLab project when you are ready.
#
#   training/module-07/scripts/create-workshop-branch.sh            # branch: workshop/m07-<your user>
#   training/module-07/scripts/create-workshop-branch.sh my-branch
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
cd "$ROOT"

BRANCH=${1:-workshop/m07-$(whoami)}
if [ -n "$(git status --porcelain --untracked-files=no)" ]; then
  echo "Commit or stash your changes first (git status is not clean)." >&2
  exit 1
fi
if [ -e .gitlab-ci.yml ]; then
  echo ".gitlab-ci.yml already exists at the repository root — refusing to overwrite it." >&2
  exit 1
fi

git switch -c "$BRANCH"
cp training/module-07/pipelines/gitlab-ci.starter.yml .gitlab-ci.yml
git add .gitlab-ci.yml
git commit -q -m "ci: add Module 7 starter pipeline"
echo "==> branch $BRANCH created with .gitlab-ci.yml (starter). Next:"
echo "    git push -u origin $BRANCH        # to YOUR GitLab project, then open the pipeline page"
