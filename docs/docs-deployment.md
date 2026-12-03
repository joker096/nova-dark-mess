# Documentation Site Deployment Guide

## Overview

This guide covers deploying the Nova Dark Messenger documentation site to GitHub Pages.

## Prerequisites

- Node.js 22+
- npm 10+
- GitHub repository with GitHub Pages enabled
- TypeDoc configuration (already in `typedoc.json`)

## Build Process

### 1. Generate API Documentation

```bash
npm run docs:api
```

This runs TypeDoc with the configuration in `typedoc.json` and outputs to `docs/api/`.

### 2. Build VitePress Site (Future)

```bash
npm run docs:build
```

This builds the VitePress site to `docs/.vitepress/dist/`.

## GitHub Pages Deployment

### Automatic (Recommended)

The GitHub Actions workflow `.github/workflows/api-docs.yml` handles deployment automatically on tag pushes:

1. Push a version tag: `git tag v1.0.74 && git push --tags`
2. Workflow runs TypeDoc → outputs to `docs/api/`
3. Deploys to GitHub Pages via `peaceiris/actions-gh-pages`

### Manual Deployment

```bash
# Build docs
npm run docs:api

# Deploy to gh-pages branch
cd docs/api
git init
git add .
git commit -m "Deploy API docs"
git push -f https://github.com/joker096/nova-dark-mess.git main:gh-pages
```

## Configuration Files

### `typedoc.json`

```json
{
  "entryPoints": ["src/lib", "src/hooks", "src/context"],
  "entryPointStrategy": "expand",
  "out": "docs/api",
  "exclude": ["**/*.test.ts", "**/*.test.tsx", "**/*.visual.test.tsx", "**/__visual__/**", "src/test/**", "src-tauri/**", "examples/**", "server.js", "server/**"],
  "excludeExternals": true,
  "excludePrivate": true,
  "excludeProtected": true,
  "includeVersion": true,
  "theme": "default",
  "name": "Nova Dark Messenger API",
  "readme": "README.md",
  "categorizeByGroup": false,
  "defaultCategory": "Core",
  "categoryOrder": [
    "Core",
    "Crypto",
    "P2P",
    "Bots",
    "Storage",
    "UI",
    "Hooks",
    "Context"
  ],
  "tsconfig": "tsconfig.docs.json",
  "skipErrorChecking": true
}
```

### `tsconfig.docs.json`

Extends base tsconfig with documentation-specific settings.

### `.github/workflows/api-docs.yml`

GitHub Actions workflow for automated deployment.

## Localization Platform Integration

### Crowdin Setup

1. Create Crowdin project
2. Add source files: `src/locales/en.json`
3. Configure target languages (30+)
4. Set up auto-sync via GitHub Actions

### Weblate Setup (Alternative)

1. Create Weblate project
2. Connect to GitHub repository
3. Configure translation components
4. Enable automatic pull requests

### GitHub Actions for Localization

```yaml
# .github/workflows/localization.yml
name: Localization Sync

on:
  schedule:
    - cron: '0 2 * * *'  # Daily at 2 AM
  workflow_dispatch:

jobs:
  sync-crowdin:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Sync with Crowdin
        uses: crowdin/github-action@v1
        with:
          upload_sources: true
          upload_translations: true
        env:
          CROWDIN_PROJECT_ID: ${{ secrets.CROWDIN_PROJECT_ID }}
          CROWDIN_PERSONAL_TOKEN: ${{ secrets.CROWDIN_TOKEN }}
```

## Document Structure

```
docs/
├── api/                    # TypeDoc generated API docs
│   ├── index.html
│   ├── modules/
│   ├── classes/
│   ├── interfaces/
│   └── ...
├── guides/                 # Markdown guides (future)
│   ├── getting-started.md
│   ├── bot-development.md
│   ├── mini-apps.md
│   └── crypto-deep-dive.md
├── api-reference/          # OpenAPI specs for bot HTTP API
│   └── bot-api.yaml
└── images/                 # Screenshots, diagrams
    └── ...
```

## Adding New Documentation

### 1. API Documentation

Add JSDoc comments to source code:

```typescript
/**
 * Creates a new bot session with the given manifest.
 * @param manifest - The bot manifest
 * @param granted - Granted permissions
 * @returns Promise resolving to bot session
 */
export async function createBotSession(manifest: BotManifest, granted: BotPermission[]): Promise<BotSession> {
  // ...
}
```

Run `npm run docs:api` to regenerate.

### 2. Guides

Add Markdown files to `docs/guides/`:

```markdown
---
title: Getting Started
description: Quick start guide for Nova Dark Messenger
---

# Getting Started

Welcome to Nova Dark Messenger...
```

### 3. API Reference

Add OpenAPI specs to `docs/api-reference/`:

```yaml
openapi: 3.0.0
info:
  title: Nova Dark Messenger Bot API
  version: 1.0.0
paths:
  /bot/{botId}/send:
    post:
      summary: Send a message via bot
      parameters:
        - name: botId
          in: path
          required: true
          schema:
            type: string
```

## Quality Checks

### TypeDoc Validation

```bash
npm run docs:api
# Check for warnings/errors in output
```

### Link Checking

```bash
npx markdown-link-check docs/guides/*.md
```

### Spell Checking

```bash
npx cspell docs/**/*.md
```

## Monitoring

### Analytics

Add Google Analytics / Plausible to VitePress config:

```js
// .vitepress/config.ts
export default {
  head: [
    ['script', { async: '', src: 'https://plausible.io/js/script.js', 'data-domain': 'docs.nova.messenger' }],
  ],
}
```

### Search

VitePress includes built-in search. For Algolia DocSearch:

```js
// .vitepress/config.ts
export default {
  themeConfig: {
    algolia: {
      appId: 'YOUR_APP_ID',
      apiKey: 'YOUR_API_KEY',
      indexName: 'nova-messenger',
    },
  },
}
```

## Maintenance

### Regular Tasks

- Weekly: Check TypeDoc build for warnings
- Monthly: Review translation progress in Crowdin/Weblate
- Quarterly: Update screenshots in guides
- Per release: Tag and deploy docs

### Version Management

Docs are versioned with the application:

```bash
# Tag release
git tag v1.0.74
git push --tags

# Workflow deploys to gh-pages
# Accessible at https://joker096.github.io/nova-dark-mess/api/
```

## Troubleshooting

### TypeDoc Fails

```bash
# Clear cache
rm -rf node_modules/.cache
npm run docs:api
```

### GitHub Pages Not Updating

1. Check Actions tab for workflow status
2. Verify `gh-pages` branch exists
3. Check Pages settings in repository settings

### Translation Not Syncing

1. Check Crowdin project settings
2. Verify GitHub token permissions
3. Check webhook delivery in Crowdin

## Resources

- [TypeDoc Documentation](https://typedoc.org/)
- [VitePress Documentation](https://vitepress.dev/)
- [GitHub Pages Documentation](https://docs.github.com/en/pages)
- [Crowdin Documentation](https://support.crowdin.com/)
- [Weblate Documentation](https://docs.weblate.org/)

---

*Generated 2026-12-02 as part of NEXT_IMPROVEMENT_PLAN.md execution.*