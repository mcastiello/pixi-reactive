#!/usr/bin/env bash
set -euo pipefail

branch_ref="refs/heads/${VERSION_BRANCH:?Missing version branch}"
source_sha=$(git rev-parse --verify "${GITHUB_SHA:?Missing triggering commit}^{commit}")
git check-ref-format "$branch_ref"

if [[ $(git symbolic-ref --quiet HEAD) != "$branch_ref" || -n $(git status --porcelain) ]]; then
  echo 'Versioning requires a clean checkout of the target branch.' >&2
  exit 1
fi

shopt -s nullglob

# Checks whether Changesets has any pending package updates.
has_changesets() {
  local file
  for file in .changeset/*.md; do
    if [[ -f $file && ${file##*/} != README.md ]]; then
      return 0
    fi
  done
  return 1
}

# Starts release only after the version commit has reached the target branch.
dispatch_release() {
  local version_sha=$1
  gh workflow run release.yml --ref "$VERSION_BRANCH" \
    --field "before-sha=$(git rev-parse "${version_sha}^")" \
    --field "version-sha=$version_sha"
}

for attempt in 1 2 3; do
  git fetch --no-tags origin "$branch_ref"
  git merge --ff-only FETCH_HEAD
  previous_sha=$(git rev-parse HEAD)
  if [[ $previous_sha != "$(git rev-parse FETCH_HEAD)" ]]; then
    echo 'The checkout contains local commits that are not on the target branch.' >&2
    exit 1
  fi
  git merge-base --is-ancestor "$source_sha" "$previous_sha"

  # A rerun can dispatch a release after a previous attempt pushed the version commit.
  version_sha=$(git log -1 --first-parent --format=%H --all-match \
    --grep='^chore: version packages$' --grep="^Changesets-Source: $source_sha$" "$source_sha..$previous_sha")
  if [[ -n $version_sha ]]; then
    dispatch_release "$version_sha"
    exit 0
  fi

  if ! has_changesets; then
    echo 'No pending changesets.'
    exit 0
  fi

  pnpm install --frozen-lockfile --ignore-scripts
  pnpm version-packages
  git add -A -- .changeset packages docs/package.json pnpm-lock.yaml

  if git diff --cached --quiet; then
    echo 'Changesets did not generate any version changes.'
    exit 0
  fi

  git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' \
    commit -m 'chore: version packages' -m "Changesets-Source: $source_sha"
  version_sha=$(git rev-parse HEAD)

  if git push origin "HEAD:$branch_ref"; then
    dispatch_release "$version_sha"
    exit 0
  fi

  git fetch --no-tags origin "$branch_ref"
  if git merge-base --is-ancestor "$version_sha" FETCH_HEAD; then
    dispatch_release "$version_sha"
    exit 0
  fi
  if [[ $(git rev-parse FETCH_HEAD) == "$previous_sha" || $attempt == 3 ]]; then
    echo 'Unable to push the package version commit.' >&2
    exit 1
  fi

  echo 'The branch advanced during versioning. Retrying against the latest commit.'
  git reset --keep "$previous_sha"
done
