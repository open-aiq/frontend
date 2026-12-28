#!/usr/bin/env bash
#
# cd.sh — the steps that ship a release after `make release` pushed it.
# Run them through make (scripts/cd.mk); release-pr.yml, release.yml and
# deploy.yml do.
#
#   pr <branch>          open the PR from release/vX.Y.Z into deploy
#   preview <branch>     rebuild the docs site, so an open release PR's tag
#                        shows on the releases page as Unreleased
#   guard <branch> <sha> check a PR into deploy is a release from make release
#   publish              publish the draft release for the merge on deploy
#                        (HEAD); prints its tag
#   deploy <tag>         deploy a published release (deploy_release in
#                        scripts/release.config.sh)
#   docs <tag>           tell the docs site the release is out
#   cleanup <tag>        delete the shipped release branch
#   backmerge <tag>      merge deploy back into main, so main has the release
#                        commit; "[skip ci]" in the message skips CI, since
#                        the code was already checked
#   discard <branch>     drop a closed release PR's draft release and branch;
#                        the tag stays, so that version is never reused
#   ship                 publish, deploy, docs, cleanup and backmerge in one go
#
# Uses the gh CLI: GH_TOKEN in Actions, your gh login on your Mac. In Actions,
# publish also writes tag, info and component to $GITHUB_OUTPUT.
#
# Shared by the backend, frontend, app, device and hardware repositories;
# keep the copies identical. Per-repo deploy steps live in
# scripts/release.config.sh.
#
set -euo pipefail

RELEASE_BRANCH="${RELEASE_BRANCH:-main}"
DEPLOY_BRANCH="${DEPLOY_BRANCH:-deploy}"

die() {
	if [ -n "${GITHUB_ACTIONS:-}" ]; then
		echo "::error::$*" >&2
	else
		echo "error: $*" >&2
	fi
	exit 1
}

root="$(git rev-parse --show-toplevel)"
cd "$root"

# Defaults; scripts/release.config.sh overrides what it needs.
COMPONENT=""
VERSION_FILES=""
deploy_release() { echo "Nothing to deploy for $1; the GitHub release is the delivery."; }
# shellcheck source=/dev/null
. scripts/release.config.sh
[ -n "$COMPONENT" ] || die "COMPONENT is not set in scripts/release.config.sh"

need() {
	[ -n "$2" ] || die "usage: make cd:$1 $3"
}

tag_info() {
	git tag --list --format='%(contents:subject)' "$1"
}

open_pr() {
	local branch="$1" tag open body info
	need pr "$branch" "branch=release/vX.Y.Z"
	tag="${branch#release/}"
	# make release drafts the GitHub release right after it pushes.
	for _ in $(seq 30); do
		gh release view "$tag" >/dev/null 2>&1 && break
		sleep 10
	done
	gh release view "$tag" >/dev/null 2>&1 ||
		die "no draft release for $tag; run gh release create from make release's last message"
	open="$(gh pr list --head "$branch" --base "$DEPLOY_BRANCH" --state open --json number --jq length)"
	if [ "$open" != 0 ]; then
		echo "$branch already has an open PR into $DEPLOY_BRANCH"
		return
	fi
	git fetch --quiet --tags origin "$branch" "$DEPLOY_BRANCH"
	info="$(tag_info "$tag")"
	body="$(mktemp)"
	{
		echo "Merging this ships **$tag** ($info): it publishes the draft release and deploys it."
		echo
		echo "Use **Create a merge commit**. To drop this release, close the PR; the tag stays, so the next release takes a higher version."
		echo
		echo "## Changes since the last release"
		echo
		git log --no-merges --format='- %s (%h)' "origin/$DEPLOY_BRANCH..origin/$branch"
	} >"$body"
	gh pr create --base "$DEPLOY_BRANCH" --head "$branch" \
		--title "Release $tag: $info" --body-file "$body"
	rm -f "$body"
}

preview() {
	local branch="$1" owner
	need preview "$branch" "branch=release/vX.Y.Z"
	owner="${GITHUB_REPOSITORY_OWNER:-$(gh repo view --json owner --jq .owner.login)}"
	jq -n --arg component "$COMPONENT" --arg tag "${branch#release/}" \
		'{event_type: "release-pr", client_payload: {component: $component, tag: $tag}}' |
		gh api "repos/$owner/docs/dispatches" --input -
	echo "Asked the docs site to rebuild for $COMPONENT ${branch#release/}"
}

guard() {
	local branch="$1" sha="$2" tag
	need guard "$sha" "branch=release/vX.Y.Z sha=<PR head commit>"
	case "$branch" in
		release/v*) ;;
		*) die "$DEPLOY_BRANCH only takes release/vX.Y.Z branches from make release (this is $branch)" ;;
	esac
	tag="${branch#release/}"
	git fetch --quiet --tags origin "$DEPLOY_BRANCH"
	[ "$(git cat-file -t "refs/tags/$tag" 2>/dev/null)" = tag ] ||
		die "$tag isn't an annotated tag"
	[ "$(git rev-parse "refs/tags/$tag^{commit}")" = "$(git rev-parse "$sha^{commit}")" ] ||
		die "the branch has moved past its tag $tag; cut a new release instead"
	[ "$(gh release view "$tag" --json isDraft --jq .isDraft)" = true ] ||
		die "$tag has no draft release"
	git merge-base --is-ancestor "origin/$DEPLOY_BRANCH" "$sha" ||
		die "the branch doesn't contain $DEPLOY_BRANCH; cut it again with make release"
	echo "$tag is ready to ship"
}

publish() {
	local head=HEAD release tag info
	# Actions checks out the pushed deploy commit; on your Mac, use origin's.
	if [ -z "${GITHUB_ACTIONS:-}" ]; then
		git fetch --quiet --tags origin "$DEPLOY_BRANCH"
		head="origin/$DEPLOY_BRANCH"
	fi
	[ "$(git rev-list --parents -n 1 "$head" | wc -w)" -eq 3 ] ||
		die "$DEPLOY_BRANCH only moves by merging a release PR (Create a merge commit)"
	release="$(git rev-parse "$head^2")"
	tag="$(git tag --points-at "$release" --list 'v*' | head -n 1)"
	[ -n "$tag" ] || die "the merged branch tip has no v* tag"
	[ "$(git rev-parse "$head^{tree}")" = "$(git rev-parse "$release^{tree}")" ] ||
		die "$DEPLOY_BRANCH now differs from $tag; it must equal the tagged commit"
	info="$(tag_info "$tag")"
	if [ -n "${GITHUB_OUTPUT:-}" ]; then
		{
			echo "tag=$tag"
			echo "info=$info"
			echo "component=$COMPONENT"
		} >>"$GITHUB_OUTPUT"
	fi
	if [ "$(gh release view "$tag" --json isDraft --jq .isDraft)" != true ]; then
		echo "$tag is already published" >&2
	elif [[ "$tag" == *-* ]]; then
		gh release edit "$tag" --draft=false --prerelease >/dev/null
	else
		gh release edit "$tag" --draft=false --latest >/dev/null
	fi
	echo "Published $COMPONENT $tag ($info)" >&2
	echo "$tag"
}

deploy() {
	local tag="$1" work
	need deploy "$tag" "tag=vX.Y.Z"
	[ "$(gh release view "$tag" --json isDraft --jq .isDraft)" = false ] ||
		die "$tag isn't a published release"
	work="$(mktemp -d)"
	deploy_release "$tag" "$work"
	rm -rf "$work"
}

docs() {
	local tag="$1" owner
	need docs "$tag" "tag=vX.Y.Z"
	git fetch --quiet --tags origin
	owner="${GITHUB_REPOSITORY_OWNER:-$(gh repo view --json owner --jq .owner.login)}"
	jq -n --arg component "$COMPONENT" --arg version "${tag#v}" \
		--arg tag "$tag" --arg info "$(tag_info "$tag")" \
		--arg sha "$(git rev-parse "$tag^{commit}")" \
		'{event_type: "release", client_payload: {component: $component, version: $version, tag: $tag, info: $info, sha: $sha}}' |
		gh api "repos/$owner/docs/dispatches" --input -
	echo "Told the docs site about $COMPONENT $tag"
}

cleanup() {
	local tag="$1"
	need cleanup "$tag" "tag=vX.Y.Z"
	gh api -X DELETE "repos/{owner}/{repo}/git/refs/heads/release/$tag" >/dev/null 2>&1 || true
	echo "Deleted release/$tag"
}

backmerge() {
	local tag="$1" work file
	need backmerge "$tag" "tag=vX.Y.Z"
	git fetch --quiet origin "$RELEASE_BRANCH" "$DEPLOY_BRANCH"
	if git merge-base --is-ancestor "origin/$DEPLOY_BRANCH" "origin/$RELEASE_BRANCH"; then
		echo "$RELEASE_BRANCH already has everything on $DEPLOY_BRANCH"
		return
	fi
	# Merge in a throwaway worktree, so your checkout is never touched.
	work="$(mktemp -d)/main"
	git worktree add --quiet --detach "$work" "origin/$RELEASE_BRANCH"
	cd "$work"
	if ! git merge --quiet --no-ff --no-commit "origin/$DEPLOY_BRANCH" >/dev/null 2>&1; then
		# Only the version files may differ; the release's values are newer.
		for file in $(git diff --name-only --diff-filter=U); do
			case " $VERSION_FILES " in
				*" $file "*) git checkout --theirs -- "$file" && git add -- "$file" ;;
				*)
					git merge --abort
					cd "$root"
					git worktree remove --force "$work"
					die "merging $DEPLOY_BRANCH into $RELEASE_BRANCH conflicts in $file; open a PR from $DEPLOY_BRANCH into $RELEASE_BRANCH and resolve it there (Create a merge commit)"
					;;
			esac
		done
	fi
	git commit --quiet --no-edit -m "Merge $DEPLOY_BRANCH into $RELEASE_BRANCH after $tag [skip ci]"
	git push --quiet origin "HEAD:$RELEASE_BRANCH"
	cd "$root"
	git worktree remove --force "$work"
	echo "Merged $DEPLOY_BRANCH ($tag) back into $RELEASE_BRANCH"
}

discard() {
	local branch="$1" tag
	need discard "$branch" "branch=release/vX.Y.Z"
	case "$branch" in
		release/v*) ;;
		*) die "$branch isn't a release branch" ;;
	esac
	tag="${branch#release/}"
	if [ "$(gh release view "$tag" --json isDraft --jq .isDraft 2>/dev/null)" = true ]; then
		gh release delete "$tag" --yes
	fi
	gh api -X DELETE "repos/{owner}/{repo}/git/refs/heads/$branch" >/dev/null 2>&1 || true
	echo "Dropped $tag. The tag stays, so the next release takes a higher version."
}

ship() {
	local tag
	tag="$(publish)"
	deploy "$tag"
	docs "$tag"
	cleanup "$tag"
	backmerge "$tag"
}

command="${1:-}"
shift || true
case "$command" in
	pr) open_pr "${1:-}" ;;
	preview) preview "${1:-}" ;;
	guard) guard "${1:-}" "${2:-}" ;;
	publish) publish ;;
	deploy) deploy "${1:-}" ;;
	docs) docs "${1:-}" ;;
	cleanup) cleanup "${1:-}" ;;
	backmerge) backmerge "${1:-}" ;;
	discard) discard "${1:-}" ;;
	ship) ship ;;
	*) die "usage: scripts/cd.sh pr|preview|guard|publish|deploy|docs|cleanup|backmerge|discard|ship" ;;
esac
