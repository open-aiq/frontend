# shellcheck shell=bash
# Frontend settings for scripts/release.sh (sourced, not run).
#
# Release file: frontend-vX.Y.Z.tar.gz, the production build plus the hosted
# prototype at /prototype/, ready for `firebase deploy`. The deploy workflow
# ships exactly this file; it never builds.

COMPONENT=frontend
VERSION_FILES="package.json package-lock.json"
# The prototype's mobile half is built from the app checkout next to this one.
APP_DIR="${APP_DIR:-}"

preflight_extra() {
	APP_DIR="${APP_DIR:-$(cd .. && pwd)/app}"
	[ -f "$APP_DIR/pubspec.yaml" ] ||
		die "the prototype needs the app checkout at $APP_DIR (or set APP_DIR)"
	command -v flutter >/dev/null 2>&1 || die "Flutter not found; the prototype needs it"
}

prepare_worktree() {
	echo "==> Installing dependencies in the worktree"
	(cd "$2" && npm ci --no-fund --no-audit --loglevel=error)
}

bump_version() {
	npm version "$1" --no-git-tag-version --allow-same-version >/dev/null
}

build_artifacts() {
	local next="$1" out="$2"
	npm run build
	APP_DIR="$APP_DIR" bash scripts/build-prototype.sh
	tar -czf "$out/frontend-$next.tar.gz" -C dist .
}

# make cd:deploy: ship the release's own frontend-vX.Y.Z.tar.gz to Firebase
# Hosting; it never builds, and an older tag rolls back. firebase.json comes
# from this checkout. In Actions, FIREBASE_SERVICE_ACCOUNT holds a service
# account key (JSON) for the open-airiq project with the Firebase Hosting
# Admin role; on your Mac, your firebase login is used.
deploy_release() {
	local tag="$1" work="$2" file="frontend-$1.tar.gz"
	gh release download "$tag" --dir "$work" --pattern "$file" --pattern SHA256SUMS
	(cd "$work" && grep " $file\$" SHA256SUMS | shasum -a 256 --check) ||
		die "$file doesn't match its SHA256SUMS"
	rm -rf dist
	mkdir dist
	tar -xzf "$work/$file" -C dist
	if [ -n "${FIREBASE_SERVICE_ACCOUNT:-}" ]; then
		export GOOGLE_APPLICATION_CREDENTIALS="$work/firebase.json"
		printf '%s' "$FIREBASE_SERVICE_ACCOUNT" >"$GOOGLE_APPLICATION_CREDENTIALS"
	fi
	npx --yes firebase-tools deploy --only hosting --non-interactive
}
