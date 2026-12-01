#!/usr/bin/env bash
#
# release.sh — cut a release branch, tag and draft GitHub release.
#
# usage: make release version=<major|minor|patch|x.y.z> info="<1-3 words>" [commit=<sha>]
#
# Branches: work lands on main through PRs. A release is a release/vX.Y.Z
# branch made from any commit on main (not only the newest). Merging its PR
# into deploy is what ships it.
#
#   1. Preflight (read-only): you're on main, the commit is on origin/main and
#      holds everything already on deploy, the version is new and higher, and
#      its major.minor is in the docs version registry.
#   2. A temporary worktree at the commit, on a new release/vX.Y.Z branch, with
#      origin/deploy merged in so the release PR merges cleanly. Your checkout
#      and its uncommitted work are never touched.
#   3. The version is set, then `make ci` (the same checks as PRs into main)
#      and the build run in the worktree.
#   4. One commit "Release vX.Y.Z: <info>" and an annotated tag vX.Y.Z.
#   5. Branch and tag are pushed together, then a draft GitHub release gets the
#      artifacts. Actions opens the PR into deploy; merging it publishes the
#      release and deploys it (`make cd:*`, scripts/cd.sh).
#
# DRY_RUN=1 stops after step 4 and deletes the branch and tag again.
#
# Per-repo settings and build steps live in scripts/release.config.sh. This
# file is shared by the backend, frontend, app, device and hardware
# repositories; keep the copies identical.
#
set -euo pipefail

RELEASE_BRANCH="${RELEASE_BRANCH:-main}"
DEPLOY_BRANCH="${DEPLOY_BRANCH:-deploy}"
REMOTE="${REMOTE:-origin}"
DRY_RUN="${DRY_RUN:-0}"

die() {
	echo "error: $*" >&2
	exit 1
}

checksums() {
	(
		cd "$1"
		if command -v shasum >/dev/null 2>&1; then
			shasum -a 256 -- * >SHA256SUMS
		else
			sha256sum -- * >SHA256SUMS
		fi
	)
}

root="$(git rev-parse --show-toplevel)"
cd "$root"

# Defaults; scripts/release.config.sh overrides what it needs.
COMPONENT=""
VERSION_FILES=""
preflight_extra() { :; }
prepare_worktree() { :; }
bump_version() { :; }
build_artifacts() { die "build_artifacts is not defined in scripts/release.config.sh"; }
# shellcheck source=/dev/null
. scripts/release.config.sh
[ -n "$COMPONENT" ] || die "COMPONENT is not set in scripts/release.config.sh"

# --- 1 · Preflight -----------------------------------------------------------

command -v gh >/dev/null 2>&1 || die "gh CLI not found: https://cli.github.com"
gh auth status >/dev/null 2>&1 || die "gh not authenticated. Run: gh auth login"

branch="$(git rev-parse --abbrev-ref HEAD)"
[ "$branch" = "$RELEASE_BRANCH" ] ||
	die "run releases from '$RELEASE_BRANCH' (you are on '$branch')"

echo "==> Fetching $REMOTE"
git fetch --quiet --tags "$REMOTE" "$RELEASE_BRANCH" "$DEPLOY_BRANCH" ||
	die "could not fetch $REMOTE/$RELEASE_BRANCH and $REMOTE/$DEPLOY_BRANCH. If there's no $DEPLOY_BRANCH branch yet, create it from the last release tag: git push $REMOTE <last tag>^{commit}:refs/heads/$DEPLOY_BRANCH"
main_ref="$REMOTE/$RELEASE_BRANCH"
deploy_ref="$REMOTE/$DEPLOY_BRANCH"

commit="$(git rev-parse --verify --quiet "${RELEASE_COMMIT:-HEAD}^{commit}")" ||
	die "'${RELEASE_COMMIT}' is not a commit"
git merge-base --is-ancestor "$commit" "$main_ref" ||
	die "commit ${commit:0:12} isn't on $main_ref yet; merge its PR (or push it) first"

# Everything already shipped must be in the release, so deploy never goes back.
shipped="$(git merge-base "$deploy_ref" "$main_ref")"
git merge-base --is-ancestor "$shipped" "$commit" ||
	die "commit ${commit:0:12} is older than what's on $DEPLOY_BRANCH (${shipped:0:12}); pick a newer commit"

# The newest stable tag is the base for major/minor/patch bumps.
latest="$(git tag --list 'v[0-9]*' | grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1 || true)"
latest="${latest:-v0.0.0}"
choice="${RELEASE_VERSION:-}"
if [ -z "$choice" ]; then
	read -rp "Latest release: $latest
Bump type or version [major/minor/patch/x.y.z]: " choice
fi
case "$choice" in
	major | minor | patch)
		IFS=. read -r major minor patch <<<"${latest#v}"
		case "$choice" in
			major) major=$((major + 1)); minor=0; patch=0 ;;
			minor) minor=$((minor + 1)); patch=0 ;;
			patch) patch=$((patch + 1)) ;;
		esac
		next="v${major}.${minor}.${patch}"
		;;
	*)
		next="v${choice#v}"
		[[ "$next" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.-]+)?$ ]] ||
			die "invalid version '$choice' (expected major, minor, patch, or a semantic version)"
		;;
esac
version="${next#v}"

git rev-parse --quiet --verify "refs/tags/$next" >/dev/null && die "tag $next already exists"
# x.y.z (without any -pre suffix) must be above the latest stable release.
core="${version%%-*}"
newest="$(printf '%s\n%s\n' "$core" "${latest#v}" | sort -V | tail -1)"
[ "$core" != "${latest#v}" ] && [ "$newest" = "$core" ] ||
	die "$next isn't higher than the latest release $latest"
git ls-remote --exit-code --heads "$REMOTE" "release/$next" >/dev/null 2>&1 &&
	die "branch release/$next already exists on $REMOTE"

info="${RELEASE_INFO:-}"
if [ -z "$info" ]; then
	read -rp "Short label for the releases page (1-3 words): " info
fi
words="$(wc -w <<<"$info" | tr -d ' ')"
[ "$words" -ge 1 ] && [ "$words" -le 3 ] || die "info must be 1-3 words (got '$info')"

# Major and minor versions must be registered at docs.air-iq.net/versions.json
# (open-aiq/docs src/data/versions.json) before they can be released.
bash scripts/check-version-registry.sh "$COMPONENT" "$next"

preflight_extra

echo
echo "  Component: $COMPONENT"
echo "  Version:   $next ($info)"
echo "  Commit:    $(git log -1 --format='%h %s' "$commit")"
echo "  Branch:    release/$next -> PR into $DEPLOY_BRANCH"
[ "$DRY_RUN" = 1 ] && echo "  Dry run:   nothing is pushed"
read -rp "Cut $COMPONENT $next? [y/N]: " confirm
case "$confirm" in
	y | Y) ;;
	*) die "aborted" ;;
esac

# --- 2 · Worktree and release branch -----------------------------------------

tmp="$(mktemp -d "${TMPDIR:-/tmp}/release-$COMPONENT.XXXXXX")"
wt="$tmp/worktree"
dist="$tmp/dist"
pushed=0

cleanup() {
	cd "$root"
	git worktree remove --force "$wt" >/dev/null 2>&1 || true
	git branch --quiet -D "release/$next" >/dev/null 2>&1 || true
	if [ "$pushed" != 1 ]; then
		git tag --delete "$next" >/dev/null 2>&1 || true
	fi
	rm -rf "$tmp"
}
trap cleanup EXIT

echo "==> Making release/$next at ${commit:0:12}"
git worktree add --quiet -b "release/$next" "$wt" "$commit"
cd "$wt"

if ! git merge-base --is-ancestor "$deploy_ref" HEAD; then
	echo "==> Merging $DEPLOY_BRANCH so the release PR merges cleanly"
	if ! git merge --quiet --no-ff --no-commit "$deploy_ref" >/dev/null 2>&1; then
		for file in $(git diff --name-only --diff-filter=U); do
			case " $VERSION_FILES " in
				*" $file "*) git checkout --ours -- "$file" && git add -- "$file" ;;
				*)
					git merge --abort
					die "merging $DEPLOY_BRANCH conflicts in $file. Bring the fix to $RELEASE_BRANCH (merge $DEPLOY_BRANCH into it through a PR), then release again."
					;;
			esac
		done
	fi
	if git rev-parse --quiet --verify MERGE_HEAD >/dev/null; then
		git commit --quiet --no-edit -m "Merge $DEPLOY_BRANCH into release/$next"
	fi
	git merge-base --is-ancestor "$deploy_ref" HEAD ||
		die "could not merge $DEPLOY_BRANCH into release/$next"
fi

prepare_worktree "$root" "$wt"

# --- 3 · Set the version, verify, build --------------------------------------

echo "==> Setting the version to $version"
bump_version "$version"

echo "==> Running CI"
make ci

echo "==> Building"
mkdir -p "$dist"
build_artifacts "$next" "$dist"
[ -n "$(ls -A "$dist")" ] || die "the build produced no release files"
checksums "$dist"

# The build must only have changed the version files, so the tag matches the
# commit that was tested.
for file in $(git status --porcelain --untracked-files=no | cut -c4-); do
	case " $VERSION_FILES " in
		*" $file "*) ;;
		*) die "the build changed $file, which isn't a version file. Commit the fix to $RELEASE_BRANCH first." ;;
	esac
done

# --- 4 · Commit and tag ------------------------------------------------------

echo "==> Committing and tagging $next"
if [ -n "$VERSION_FILES" ]; then
	# shellcheck disable=SC2086
	git add -- $VERSION_FILES
fi
git commit --quiet --allow-empty -m "Release $next: $info"
git tag -a "$next" -m "$info"

if [ "$DRY_RUN" = 1 ]; then
	echo "==> Dry run: release/$next and $next were made, checked and built, then removed"
	ls -1 "$dist" | sed 's/^/    /'
	exit 0
fi

# --- 5 · Push and draft the release ------------------------------------------

echo "==> Pushing release/$next and $next"
git push --quiet --atomic "$REMOTE" "release/$next" "refs/tags/$next"
pushed=1

echo "==> Drafting the GitHub release"
if ! gh release create "$next" \
	--draft \
	--verify-tag \
	--title "$next" \
	--notes "$info" \
	--generate-notes \
	"$dist"/* >/dev/null; then
	# Keep the files, so the draft can be made by hand.
	kept="${TMPDIR:-/tmp}/$COMPONENT-$next"
	rm -rf "$kept"
	mv "$dist" "$kept"
	die "pushed release/$next and $next, but the draft release failed. Create it with:
  gh release create $next --draft --verify-tag --title $next --notes \"$info\" --generate-notes $kept/*"
fi

repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
echo "==> Done: $COMPONENT $next is ready to ship"
echo "    Actions opens the PR into $DEPLOY_BRANCH in a moment:"
echo "    https://github.com/$repo/pulls?q=head%3Arelease%2F$next"
echo "    Merging it publishes the release and deploys it."
