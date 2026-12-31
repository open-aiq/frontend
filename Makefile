NPM ?= npm
# Node version for local work and CI; workflows read .nvmrc too.
NODE_PIN := $(shell cat .nvmrc)

# Release configuration.
RELEASE_BRANCH ?= main
RELEASE_DIR    ?= release

.PHONY: help init node\:check review build prototype\:build preview lint\:check lint\:fix format\:fix format\:check readme\:check test test\:browser verify ci ci\:node ci\:format ci\:lint ci\:readme ci\:workflows ci\:test ci\:browser ci\:build deploy clean release

## help: Show available commands
help:
	@echo "Available commands:"
	@echo ""
	@sed -n 's/^## //p' $(MAKEFILE_LIST) | awk '{ i = index($$0, ": "); if (i) printf "  %-20s %s\n", substr($$0, 1, i - 1), substr($$0, i + 2); else print "" }'

## init: Check the Node version, then install the exact dependencies from package-lock.json
init:
	@$(MAKE) --no-print-directory node:check
	$(NPM) ci

## node:check: Check the installed Node is the one .nvmrc pins
node\:check:
	@have="$$(node --version 2>/dev/null)"; have="$${have#v}"; \
	if [ "$$have" = "$(NODE_PIN)" ]; then echo "Node $$have, as pinned."; exit 0; fi; \
	if [ -z "$$have" ]; then \
		echo "error: Node $(NODE_PIN) is needed (pinned in .nvmrc), but node isn't installed."; \
	else \
		echo "error: Node $(NODE_PIN) is needed (pinned in .nvmrc), but node is $$have."; \
	fi; \
	echo "Install it, then run make init again:"; \
	echo "  mise (recommended): mise settings add idiomatic_version_file_enable_tools node && mise install"; \
	echo "  nvm:                nvm install"; \
	echo "  or download it:     https://nodejs.org/en/download"; \
	echo "mise and nvm both read .nvmrc. To move to a new Node, change .nvmrc."; \
	exit 1

## review: Run the dashboard with mock data for visual review (no backend or sign-in needed)
review:
	$(NPM) run review

## build: Build the production frontend into dist/
build:
	$(NPM) run build

## prototype:build: Build the web half of the docs-hosted prototype into dist-prototype/
prototype\:build:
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

## test:browser: Check phone layout and touch in headless Chromium, downloading it the first time
test\:browser:
	$(NPM) exec -- playwright install --only-shell $(if $(CI),--with-deps) chromium
	$(NPM) run test:browser

## readme:check: Check README.md is the docs-site stub (markdownlint + scripts/readme-template.mjs)
readme\:check:
	@test -f README.md || (echo "README.md is missing" >&2; exit 1)
	$(NPM) run readme:check

## verify: Run format:check, lint:check, readme:check, test, test:browser and build
verify:
	@$(MAKE) --no-print-directory format:check
	@$(MAKE) --no-print-directory lint:check
	@$(MAKE) --no-print-directory readme:check
	@$(MAKE) --no-print-directory test
	@$(MAKE) --no-print-directory test:browser
	@$(MAKE) --no-print-directory build

## ci: Run every CI step, as PRs into main and make release do: ci:node, ci:format, ci:lint, ci:readme, ci:workflows, ci:test, ci:browser, ci:build
ci:
	@$(MAKE) --no-print-directory ci:node
	@$(MAKE) --no-print-directory ci:format
	@$(MAKE) --no-print-directory ci:lint
	@$(MAKE) --no-print-directory ci:readme
	@$(MAKE) --no-print-directory ci:workflows
	@$(MAKE) --no-print-directory ci:test
	@$(MAKE) --no-print-directory ci:browser
	@$(MAKE) --no-print-directory ci:build

## ci:node: CI step: check the installed Node is the pinned one
ci\:node:
	@$(MAKE) --no-print-directory node:check

## ci:format: CI step: check formatting with Prettier
ci\:format:
	@$(MAKE) --no-print-directory format:check

## ci:lint: CI step: run Oxlint with warnings denied
ci\:lint:
	@$(MAKE) --no-print-directory lint:check

## ci:workflows: CI step: check workflows build their JSON with jq
ci\:workflows:
	@bash scripts/check-workflow-json.sh

## ci:readme: CI step: check README.md is the docs-site stub
ci\:readme:
	@$(MAKE) --no-print-directory readme:check

## ci:test: CI step: run the Vitest suite
ci\:test: test

## ci:browser: CI step: run the browser tests
ci\:browser:
	@$(MAKE) --no-print-directory test:browser

## ci:build: CI step: build the production frontend
ci\:build: build

## deploy: Build and deploy the current checkout to Firebase Hosting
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
