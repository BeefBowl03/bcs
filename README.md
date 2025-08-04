# Shopify Theme Development Project

A bare-bones project structure for developing Shopify themes using the Shopify CLI.

## Prerequisites

- [Shopify CLI](https://shopify.dev/docs/themes/tools/cli) installed
- Access to a Shopify store (Partner account or store owner)

## Quick Start

1. **Initial Setup**
   ```bash
   make setup
   ```
   This copies `.env.example` to `.env` for you to configure.

2. **Configure Environment**
   Edit `.env` file with your store details:
   ```bash
   SHOPIFY_STORE=your-store.myshopify.com
   THEME_ID=123456789  # Optional: specific theme ID
   ```

3. **Authenticate with Shopify**
   ```bash
   make auth
   ```

4. **Pull Theme from Store**
   ```bash
   make pull
   ```

## Available Commands

Run `make help` to see all available commands:

- `make setup` - Initial project setup
- `make auth` - Authenticate with Shopify
- `make pull` - Pull theme files from Shopify store
- `make push` - Push theme files to Shopify store
- `make dev` - Start development server with live reload
- `make list` - List all themes in the store
- `make info` - Show current theme information
- `make status` - Show environment and git status
- `make clean` - Clean up temporary files

## Environment Configuration

The project uses a `.env` file for configuration. Available variables:

- `SHOPIFY_STORE` - Your Shopify store URL (required)
- `THEME_ID` - Specific theme ID (optional, defaults to development theme)
- `SHOPIFY_FLAGS` - Additional CLI flags (optional)

## Development Workflow

1. **Pull the latest theme**
   ```bash
   make pull
   ```

2. **Start development server**
   ```bash
   make dev
   ```
   This starts a local development server with live reload.

3. **Make your changes**
   Edit theme files in the local directory.

4. **Push changes back to Shopify**
   ```bash
   make push
   ```

## Project Structure

```
.
├── Makefile          # Build and deployment commands
├── .env.example      # Environment configuration template
├── .env              # Your environment configuration (created by setup)
├── .gitignore        # Git ignore patterns
└── README.md         # This file
```

After running `make pull`, your theme files will be downloaded to this directory.

## Tips

- Use `make status` to check your current environment configuration
- Use `make list` to see all available themes in your store
- The development server (`make dev`) provides live reload for faster development
- Always test changes in a development theme before pushing to production

## Troubleshooting

- **Authentication issues**: Run `make auth` to re-authenticate
- **Missing CLI**: Install Shopify CLI from https://shopify.dev/docs/themes/tools/cli
- **Environment errors**: Ensure `.env` file is properly configured with `make setup`
