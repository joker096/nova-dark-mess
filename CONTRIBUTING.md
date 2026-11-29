# Contributing to Nova Dark Messenger

Thank you for your interest in contributing! This document outlines the process for contributing to the project.

## Code of Conduct

By participating in this project, you agree to abide by our Code of Conduct. Please be respectful and constructive in all interactions.

## Getting Started

### Prerequisites

- Node.js 20+
- Rust 1.90+ (for Tauri desktop/mobile builds)
- pnpm or npm

### Development Setup

```bash
# Clone the repository
git clone https://github.com/joker096/nova-dark-mess.git
cd nova-dark-mess

# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm test

# Run E2E tests
npm run test:e2e

# Type check
npm run lint

# Build for production
npm run build
```

### Tauri Development

```bash
# Desktop development
npm run tauri dev

# Android development (requires Android Studio/emulator)
npm run tauri:dev:android

# Build Android APK/AAB
npm run tauri:build:android
```

## Branching Strategy

- `main` - Stable releases only
- `develop` - Integration branch for features
- Feature branches: `feature/description`
- Fix branches: `fix/description`
- Release branches: `release/vX.Y.Z`

## Commit Message Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

Types:
- `feat` - New feature
- `fix` - Bug fix
- `docs` - Documentation changes
- `style` - Code style changes (formatting, etc.)
- `refactor` - Code refactoring
- `perf` - Performance improvements
- `test` - Adding or updating tests
- `chore` - Maintenance tasks

Examples:
```
feat(chat): add message reactions
fix(p2p): resolve ICE candidate timeout
docs(readme): update installation instructions
```

## Pull Request Process

1. Fork the repository
2. Create a feature branch from `develop`
3. Make your changes with tests
4. Ensure all checks pass:
   - `npm run lint` (TypeScript)
   - `npm run lint:eslint` (ESLint)
   - `npm test` (Unit tests)
   - `npm run test:e2e` (E2E tests)
5. Submit a PR to `develop`
6. Address review feedback
7. PR will be merged after approval

## Code Style

- TypeScript strict mode enabled
- ESLint + Prettier for formatting
- React hooks rules enforced
- No `any` types without justification
- Components use functional syntax with hooks

## Testing

- Unit tests: Vitest + React Testing Library
- E2E tests: Playwright + @e2e-dev/web
- Visual regression: Storybook + Chromatic (planned)
- Run tests before committing: `npm test`

## Security

- Never commit secrets, keys, or credentials
- All crypto operations use audited libraries (@noble/*)
- Report security issues privately to security@nova.example.com

## License

By contributing, you agree that your contributions will be licensed under the project's license (MIT).