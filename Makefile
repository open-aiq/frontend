NPM ?= npm

# Release configuration.
RELEASE_BRANCH ?= main
RELEASE_DIR    ?= release

.PHONY: help init review build prototype\:build preview lint\:check lint\:fix format\:fix format\:check test verify ci ci\:format ci\:lint ci\:test ci\:build deploy clean release

## help: Show available commands
help:
	@echo "Available commands:"
	@echo ""
	@sed -n 's/^## //p' $(MAKEFILE_LIST) | awk '{ i = index($$0, ": "); if (i) printf "  %-20s %s\n", substr($$0, 1, i - 1), substr($$0, i + 2); else print "" }'

## init: Install the exact dependencies from package-lock.json
init:
	$(NPM) ci

## review: Run the dashboard with mock data for visual review (no backend or sign-in needed)
review:
	$(NPM) run review

## build: Build the production frontend into dist/
build:
	$(NPM) run build

## prototype:build: Build the web and mobile prototype into dist/prototype/ (needs Flutter and ../app)
prototype\:build: build
	$(NPM) run build:prototype

## preview: Serve the production build locally (public pages only; sign-in needs the deployed domain)
preview:
	$(NPM) run preview

## lint:check: Run Oxlint with warnings denied
lint\:check:
	$(NPM) run lint:check

## lint:fix: Apply Oxlint's automatic fixes
lint\:fix:
	$(NPM) run lint:fix

## format:fix: Format sources with Prettier
format\:fix:
	$(NPM) run format:fix

## format:check: Check formatting without changing files
format\:check:
	$(NPM) run format:check

## test: Run the Vitest suite
test:
	$(NPM) test

## verify: Run format:check, lint:check, test and build
verify:
	@$(MAKE) --no-print-directory format:check
	@$(MAKE) --no-print-directory lint:check
	@$(MAKE) --no-print-directory test
	@$(MAKE) --no-print-directory build

## ci: Run every CI step, as PRs into main and make release do: ci:format, ci:lint, ci:test, ci:build
ci:
	@$(MAKE) --no-print-directory ci:format
	@$(MAKE) --no-print-directory ci:lint
	@$(MAKE) --no-print-directory ci:test
	@$(MAKE) --no-print-directory ci:build

## ci:format: CI step: check formatting with Prettier
ci\:format:
	@$(MAKE) --no-print-directory format:check

## ci:lint: CI step: run Oxlint with warnings denied
ci\:lint:
	@$(MAKE) --no-print-directory lint:check

## ci:test: CI step: run the Vitest suite
ci\:test: test

## ci:build: CI step: build the production frontend
ci\:build: build

## deploy: Build and deploy the current checkout, with the prototype, to Firebase Hosting
deploy:
	bash scripts/deploy.sh

## clean: Remove build and release output
clean:
	rm -rf dist/ $(RELEASE_DIR)/

##.
## release: Cut release/vX.Y.Z, tag and draft the GitHub release; its PR into deploy ships it — make release version=<major|minor|patch|x.y.z> info="<1-3 words>" [commit=<sha>]
release:
	@RELEASE_BRANCH="$(RELEASE_BRANCH)" RELEASE_VERSION="$(version)" RELEASE_INFO="$(info)" RELEASE_COMMIT="$(commit)" \
		bash scripts/release.sh

include scripts/cd.mk
