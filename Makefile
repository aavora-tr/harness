# Harness
#
# Two clients talk to one daemon over loopback JSON-RPC: a web client the
# daemon serves itself, and a SwiftUI app. The daemon is the product; a client
# is a window onto it.

SHELL := /bin/bash
.DEFAULT_GOAL := help

NODE ?= node
PNPM ?= pnpm
HARNESS_HOME ?= $(HOME)/.harness
APP_DIR := apps/mac
BUILD_DIR := build

.PHONY: help
help: ## Show this help
	@grep -hE '^[a-zA-Z0-9_-]+:.*?## ' $(MAKEFILE_LIST) \
	 | awk 'BEGIN{FS=":.*?## "}{printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

.PHONY: install
install: ## Install dependencies
	$(PNPM) install

.PHONY: build
build: ## Build the protocol, the daemon and the web client
	$(PNPM) -r --filter @harness/protocol --filter @harness/daemon build
	cd web && $(NODE) build.mjs

.PHONY: dev
dev: build ## Run the daemon and print the URL to open
	./scripts/dev.sh

.PHONY: test
test: build ## Unit tests for every package
	$(PNPM) -r test

.PHONY: e2e
e2e: build ## Drive the real app in a real browser, end to end
	./scripts/e2e.sh

.PHONY: check
check: test e2e ## Everything: unit tests, browser walkthroughs, secret leak check
	@echo
	@echo "all checks passed"

.PHONY: schema
schema: ## Emit the protocol JSON Schema
	$(PNPM) -r --filter @harness/protocol build
	$(NODE) packages/protocol/dist/emit-schema.js dist/harness-protocol.schema.json

.PHONY: swift-types
swift-types: schema ## Regenerate the Swift types from the schema
	$(NODE) scripts/gen-swift.mjs

.PHONY: app
app: build swift-types ## Build Harness.app with the daemon bundled inside (needs macOS)
	@command -v xcodegen >/dev/null || { echo "xcodegen is needed: brew install xcodegen"; exit 1; }
	@command -v xcodebuild >/dev/null || { echo "xcodebuild is needed: install Xcode"; exit 1; }
	cd $(APP_DIR) && xcodegen generate
	mkdir -p $(BUILD_DIR)
	cd $(APP_DIR) && xcodebuild -project Harness.xcodeproj -scheme Harness \
	  -configuration Release -derivedDataPath ../../$(BUILD_DIR)/dd build
	./scripts/bundle-daemon.sh $(BUILD_DIR)/dd/Build/Products/Release/Harness.app

.PHONY: app-test
app-test: ## Run the Mac app's tests (needs macOS)
	cd $(APP_DIR) && xcodegen generate && xcodebuild -project Harness.xcodeproj -scheme Harness test

.PHONY: install-app
install-app: app ## Copy Harness.app into /Applications and install the launch agent
	rm -rf /Applications/Harness.app
	cp -R $(BUILD_DIR)/dd/Build/Products/Release/Harness.app /Applications/
	./scripts/install-agent.sh

.PHONY: uninstall-agent
uninstall-agent: ## Stop and remove the background launch agent
	launchctl unload ~/Library/LaunchAgents/dev.harness.daemon.plist 2>/dev/null || true
	rm -f ~/Library/LaunchAgents/dev.harness.daemon.plist
	@echo "the launch agent is gone; ~/.harness is left alone"

.PHONY: clean
clean: ## Remove build output
	rm -rf $(BUILD_DIR) dist web/dist daemon/dist packages/*/dist
	rm -rf $(APP_DIR)/Harness.xcodeproj
