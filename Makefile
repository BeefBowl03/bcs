# Shopify Theme Development Makefile
# Requires Shopify CLI to be installed: https://shopify.dev/docs/themes/tools/cli

# Load environment variables from .env file
ifneq (,$(wildcard ./.env))
    include .env
    export
endif

# Default target
.PHONY: help
help: ## Show this help message
	@echo "Shopify Theme Development Commands:"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

.PHONY: check-env
check-env: ## Check if required environment variables are set
	@if [ -z "$(SHOPIFY_STORE)" ]; then \
		echo "Error: SHOPIFY_STORE is not set. Please copy .env.example to .env and configure it."; \
		exit 1; \
	fi

.PHONY: check-cli
check-cli: ## Check if Shopify CLI is installed
	@which shopify > /dev/null || (echo "Error: Shopify CLI is not installed. Install it from https://shopify.dev/docs/themes/tools/cli" && exit 1)

.PHONY: setup
setup: check-cli ## Initial setup - copy .env.example to .env
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo "Created .env file. Please edit it with your store configuration."; \
	else \
		echo ".env file already exists."; \
	fi

.PHONY: auth
auth: check-cli ## Authenticate with Shopify
	shopify auth login

.PHONY: pull
pull: check-env check-cli ## Pull theme from Shopify store
	@if [ -n "$(THEME_ID)" ]; then \
		shopify theme pull --store=$(SHOPIFY_STORE) --theme=$(THEME_ID) $(SHOPIFY_FLAGS); \
	else \
		shopify theme pull --store=$(SHOPIFY_STORE) $(SHOPIFY_FLAGS); \
	fi

.PHONY: push
push: check-env check-cli ## Push theme to Shopify store
	@if [ -n "$(THEME_ID)" ]; then \
		shopify theme push --store=$(SHOPIFY_STORE) --theme=$(THEME_ID) $(SHOPIFY_FLAGS); \
	else \
		shopify theme push --store=$(SHOPIFY_STORE) $(SHOPIFY_FLAGS); \
	fi

.PHONY: tailwind-dev
tailwind-dev: ## Start Tailwind CSS development server
	@echo "Starting Tailwind CSS development server..."
	@npm run tailwind:dev

.PHONY: vite-dev
vite-dev: ## Start Vite development bundler
	@echo "Starting Vite development server..."
	@npm run vite:dev

.PHONY: shopify-dev
shopify-dev: check-env check-cli ## Start development server with live reload and TailwindCSS support
	shopify theme dev --store=$(SHOPIFY_STORE) $(SHOPIFY_FLAGS) --host=$(SHOPIFY_DEV_HOST) --port=$(SHOPIFY_DEV_PORT) --live-reload=hot-reload

.PHONY: dev
dev: check-env check-cli ## Start both Tailwind CSS and Shopify dev servers simultaneously
	@echo "Starting Tailwind CSS development server in background..."
	@npm run tailwind:dev &
	@echo "Starting Vite bundler in background..."
	@npm run vite:dev &
	@echo "Starting Shopify theme development server..."
	@shopify theme dev --store=$(SHOPIFY_STORE) $(SHOPIFY_FLAGS) --host=$(SHOPIFY_DEV_HOST) --port=$(SHOPIFY_DEV_PORT) --live-reload=hot-reload

.PHONY: serve
serve: dev ## Alias for dev command

.PHONY: list
list: check-env check-cli ## List all themes in the store
	shopify theme list --store=$(SHOPIFY_STORE)

.PHONY: info
info: check-env check-cli ## Show theme info
	@if [ -n "$(THEME_ID)" ]; then \
		shopify theme info --store=$(SHOPIFY_STORE) --theme=$(THEME_ID); \
	else \
		echo "No THEME_ID specified in .env file"; \
	fi

.PHONY: clean
clean: ## Clean up temporary files
	@echo "Cleaning up temporary files..."
	@find . -name ".DS_Store" -delete 2>/dev/null || true
	@find . -name "*.log" -delete 2>/dev/null || true

.PHONY: status
status: ## Show git and environment status
	@echo "=== Environment Status ==="
	@echo "Store: $(SHOPIFY_STORE)"
	@echo "Theme ID: $(if $(THEME_ID),$(THEME_ID),Not specified - will use development theme)"
	@echo ""
	@echo "=== Git Status ==="
	@git status --porcelain 2>/dev/null || echo "Not a git repository"

.PHONY: format-check
format-check:
	@echo "Checking code formatting..."
	npx prettier --check .

.PHONY: format
format:
	@echo "Formatting code..."
	npx prettier --write .

.PHONY: sync
sync: check-env check-cli ## Sync develop branch: git pull, shopify theme pull, reset generated files
	@CURRENT_BRANCH=$$(git rev-parse --abbrev-ref HEAD 2>/dev/null); \
	if [ "$$CURRENT_BRANCH" = "develop" ]; then \
		echo "On develop branch, syncing..."; \
		echo "Running git pull..."; \
		git pull || exit 1; \
		echo "Running shopify theme pull..."; \
		if [ -n "$(THEME_ID)" ]; then \
			shopify theme pull --store=$(SHOPIFY_STORE) --theme=$(THEME_ID) $(SHOPIFY_FLAGS) || exit 1; \
		else \
			shopify theme pull --store=$(SHOPIFY_STORE) $(SHOPIFY_FLAGS) || exit 1; \
		fi; \
		echo "Resetting generated files..."; \
		git reset --hard HEAD; \
		echo "Sync complete!"; \
	else \
		echo "Error: Not on develop branch (current: $$CURRENT_BRANCH)"; \
		echo "Switch to develop branch first: git checkout develop"; \
		exit 1; \
	fi

