# Continuous delivery: the make targets around scripts/cd.sh, included by the
# Makefile. `make release` cuts release/vX.Y.Z; release.yml and deploy.yml
# run these to ship it. Shared by the backend, frontend, app, device and
# hardware repositories; keep the copies identical.

.PHONY: cd cd\:pr cd\:preview cd\:guard cd\:publish cd\:deploy cd\:docs cd\:cleanup cd\:backmerge cd\:discard

## cd: Ship the release merged into deploy: cd:publish, cd:deploy, cd:docs, cd:cleanup, cd:backmerge
cd:
	@bash scripts/cd.sh ship

## cd:pr: Open the PR from a release branch into deploy — make cd:pr branch=release/vX.Y.Z
cd\:pr:
	@bash scripts/cd.sh pr "$(branch)"

## cd:preview: Rebuild the docs site so an open release PR shows as Unreleased — make cd:preview branch=release/vX.Y.Z
cd\:preview:
	@bash scripts/cd.sh preview "$(branch)"

## cd:guard: Check a PR into deploy is a release from make release — make cd:guard branch=release/vX.Y.Z sha=<commit>
cd\:guard:
	@bash scripts/cd.sh guard "$(branch)" "$(sha)"

## cd:publish: Publish the draft release for the release PR merged into deploy
cd\:publish:
	@bash scripts/cd.sh publish

## cd:deploy: Deploy a published release; an older tag rolls back — make cd:deploy tag=vX.Y.Z
cd\:deploy:
	@bash scripts/cd.sh deploy "$(tag)"

## cd:docs: Add a published release to the docs site — make cd:docs tag=vX.Y.Z
cd\:docs:
	@bash scripts/cd.sh docs "$(tag)"

## cd:cleanup: Delete a shipped release branch — make cd:cleanup tag=vX.Y.Z
cd\:cleanup:
	@bash scripts/cd.sh cleanup "$(tag)"

## cd:backmerge: Merge deploy back into main without running CI — make cd:backmerge tag=vX.Y.Z
cd\:backmerge:
	@bash scripts/cd.sh backmerge "$(tag)"

## cd:discard: Drop a closed release PR's draft release and branch — make cd:discard branch=release/vX.Y.Z
cd\:discard:
	@bash scripts/cd.sh discard "$(branch)"
