# CLAUDE.md - AI Assistant Guide for highlight-reel

> **Purpose**: This file provides AI assistants with comprehensive context about the highlight-reel codebase, including structure, conventions, workflows, and best practices.

## Table of Contents

- [Project Overview](#project-overview)
- [Repository Structure](#repository-structure)
- [Technology Stack](#technology-stack)
- [Development Workflow](#development-workflow)
- [Code Conventions](#code-conventions)
- [Testing Strategy](#testing-strategy)
- [Deployment](#deployment)
- [AI Assistant Guidelines](#ai-assistant-guidelines)
- [Common Tasks](#common-tasks)
- [Troubleshooting](#troubleshooting)

---

## Project Overview

**Project Name**: highlight-reel

**Description**: [To be filled in - describe what this project does, its main features, and target users]

**Key Features**:
- [Feature 1]
- [Feature 2]
- [Feature 3]

**Business Goals**: [Describe the main objectives and business value]

---

## Repository Structure

```
highlight-reel/
├── src/                    # Source code
│   ├── components/         # Reusable components
│   ├── services/           # Business logic and API services
│   ├── utils/              # Utility functions and helpers
│   ├── types/              # Type definitions
│   └── config/             # Configuration files
├── tests/                  # Test files
│   ├── unit/              # Unit tests
│   ├── integration/       # Integration tests
│   └── e2e/               # End-to-end tests
├── docs/                   # Documentation
├── scripts/                # Build and automation scripts
└── [other directories]
```

**Key Directories**:
- **src/**: [Describe purpose and organization]
- **tests/**: [Describe testing structure]
- **docs/**: [Documentation organization]

---

## Technology Stack

### Core Technologies
- **Language**: [e.g., TypeScript, Python, Go]
- **Framework**: [e.g., React, Next.js, Express, Django]
- **Runtime**: [e.g., Node.js, Python 3.x]

### Dependencies
- **Package Manager**: [e.g., npm, yarn, pnpm, pip, cargo]
- **Key Libraries**:
  - [Library 1]: [Purpose]
  - [Library 2]: [Purpose]
  - [Library 3]: [Purpose]

### Development Tools
- **Build Tool**: [e.g., Webpack, Vite, esbuild]
- **Linter**: [e.g., ESLint, Pylint, clippy]
- **Formatter**: [e.g., Prettier, Black, rustfmt]
- **Type Checker**: [e.g., TypeScript, mypy]

### Infrastructure
- **Database**: [e.g., PostgreSQL, MongoDB, Redis]
- **Cloud Platform**: [e.g., AWS, GCP, Azure]
- **CI/CD**: [e.g., GitHub Actions, GitLab CI, CircleCI]

---

## Development Workflow

### Setting Up Development Environment

```bash
# Clone repository
git clone <repository-url>
cd highlight-reel

# Install dependencies
[package manager install command]

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Run development server
[dev server command]
```

### Branch Strategy

- **main**: Production-ready code
- **develop**: Integration branch for features
- **feature/**: Feature branches (e.g., `feature/user-authentication`)
- **fix/**: Bug fix branches (e.g., `fix/login-error`)
- **hotfix/**: Urgent production fixes

### Commit Message Format

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types**:
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples**:
```
feat(auth): add OAuth2 authentication
fix(api): resolve timeout issue in data fetching
docs(readme): update installation instructions
```

### Pull Request Process

1. Create feature branch from `develop`
2. Implement changes with tests
3. Run linter and formatter
4. Push to remote branch
5. Create PR with description:
   - What changed and why
   - Testing performed
   - Screenshots (if UI changes)
   - Breaking changes (if any)
6. Address review feedback
7. Merge after approval

---

## Code Conventions

### Naming Conventions

- **Files**: [e.g., kebab-case, snake_case, PascalCase]
- **Functions**: [e.g., camelCase, snake_case]
- **Classes**: [e.g., PascalCase]
- **Constants**: [e.g., UPPER_SNAKE_CASE]
- **Variables**: [e.g., camelCase, snake_case]

### File Organization

- **Single Responsibility**: Each file should have a single, clear purpose
- **Modular Structure**: Keep related code together
- **Export Strategy**: [Describe how exports are organized]

### Code Style

- **Indentation**: [spaces/tabs and size]
- **Line Length**: [max characters]
- **Quotes**: [single/double]
- **Semicolons**: [required/optional]
- **Trailing Commas**: [yes/no]

### Comments and Documentation

- Use JSDoc/docstrings for public APIs
- Explain "why" not "what" in comments
- Keep comments up-to-date with code changes
- Document complex algorithms and business logic

### Error Handling

- Always handle errors explicitly
- Use try-catch blocks appropriately
- Log errors with context
- Return meaningful error messages
- [Framework-specific error handling patterns]

### Security Best Practices

- **Never commit secrets**: Use environment variables
- **Validate input**: Sanitize all user input
- **SQL Injection**: Use parameterized queries
- **XSS Prevention**: Escape output, use CSP headers
- **Authentication**: Follow OAuth/JWT best practices
- **Dependencies**: Regularly update and audit packages

---

## Testing Strategy

### Test Structure

```
tests/
├── unit/           # Fast, isolated tests
├── integration/    # Tests for module interactions
└── e2e/            # Full user workflow tests
```

### Running Tests

```bash
# Run all tests
[test command]

# Run specific test suite
[suite-specific command]

# Run with coverage
[coverage command]

# Watch mode
[watch command]
```

### Testing Guidelines

- **Coverage Target**: Aim for [X]% code coverage
- **Test Naming**: Describe what is being tested
- **Arrange-Act-Assert**: Follow AAA pattern
- **Mock External Dependencies**: Use mocks for APIs, databases
- **Test Edge Cases**: Include boundary conditions and error cases

### Test Examples

```
[Include language-specific test examples here]
```

---

## Deployment

### Environments

- **Development**: Local development environment
- **Staging**: Pre-production testing environment
- **Production**: Live production environment

### Deployment Process

1. [Step 1]
2. [Step 2]
3. [Step 3]

### Environment Variables

Required environment variables:

```
[List required env vars and their purpose]
```

### Monitoring and Logging

- **Logging**: [Logging strategy and tools]
- **Monitoring**: [Monitoring tools and dashboards]
- **Alerts**: [Alert configuration and response]

---

## AI Assistant Guidelines

### When Working on This Codebase

1. **Always Read Before Writing**
   - Use the Read tool to understand existing code before making changes
   - Check for similar implementations in the codebase
   - Understand the context and dependencies

2. **Follow Existing Patterns**
   - Match the coding style of surrounding code
   - Use the same design patterns and architectures
   - Maintain consistency with existing conventions

3. **Test Your Changes**
   - Write tests for new functionality
   - Run existing tests to ensure no regressions
   - Update tests when refactoring

4. **Security First**
   - Never introduce security vulnerabilities
   - Validate and sanitize all inputs
   - Use parameterized queries for databases
   - Avoid hardcoding secrets or sensitive data

5. **Document Changes**
   - Update relevant documentation
   - Add comments for complex logic
   - Update CLAUDE.md if patterns change

6. **Use TodoWrite for Complex Tasks**
   - Break down large tasks into smaller steps
   - Track progress through todo items
   - Mark tasks as completed as you go

### Common Pitfalls to Avoid

- ❌ Don't create new files when editing existing ones would suffice
- ❌ Don't introduce breaking changes without discussion
- ❌ Don't skip testing
- ❌ Don't commit debug code or console.log statements
- ❌ Don't use deprecated APIs or libraries
- ❌ Don't ignore linter warnings

### Best Practices

- ✅ Write clear, descriptive commit messages
- ✅ Keep functions small and focused
- ✅ Use meaningful variable and function names
- ✅ Add error handling and validation
- ✅ Consider performance implications
- ✅ Write self-documenting code

---

## Common Tasks

### Adding a New Feature

1. Create feature branch: `git checkout -b feature/feature-name`
2. Implement feature following existing patterns
3. Add tests for new functionality
4. Update documentation
5. Run linter and tests
6. Create pull request

### Fixing a Bug

1. Create fix branch: `git checkout -b fix/bug-description`
2. Write a failing test that reproduces the bug
3. Fix the bug
4. Verify test now passes
5. Run full test suite
6. Create pull request

### Refactoring Code

1. Ensure comprehensive test coverage exists
2. Make incremental changes
3. Run tests after each change
4. Keep commits atomic and focused
5. Update documentation if interfaces change

### Adding Dependencies

1. Evaluate necessity and alternatives
2. Check license compatibility
3. Review security and maintenance status
4. Add to package.json/requirements.txt
5. Update documentation
6. Lock dependency version appropriately

---

## Troubleshooting

### Common Issues

**Issue**: [Common problem 1]
- **Symptoms**: [Description]
- **Solution**: [How to fix]

**Issue**: [Common problem 2]
- **Symptoms**: [Description]
- **Solution**: [How to fix]

### Debug Techniques

- [Technique 1]
- [Technique 2]
- [Technique 3]

### Getting Help

- Check documentation in `docs/`
- Review existing similar code
- Check issue tracker for known issues
- [Other resources]

---

## Important Files and Locations

- **Configuration**: [Location of config files]
- **Environment Setup**: [.env, config files]
- **Entry Points**: [Main application entry points]
- **API Routes**: [Where API endpoints are defined]
- **Database Schemas**: [Schema definitions]
- **Build Output**: [Where builds are generated]

---

## Project-Specific Notes

### Domain-Specific Knowledge

[Add any domain-specific terminology, concepts, or requirements]

### Technical Decisions

[Document key architectural decisions and rationale]

### Known Limitations

[List any known limitations or technical debt]

### Future Roadmap

[Planned features or improvements]

---

## Maintenance

### Regular Tasks

- Update dependencies monthly
- Review and close stale issues
- Update documentation
- Security audits
- Performance profiling

### This Document

- **Last Updated**: 2025-11-20
- **Maintained By**: Project team and AI assistants
- **Update Frequency**: As significant changes occur

---

## Additional Resources

- [Project Documentation](./docs/)
- [API Documentation](./docs/api/)
- [Contributing Guidelines](./CONTRIBUTING.md)
- [Code of Conduct](./CODE_OF_CONDUCT.md)
- [License](./LICENSE)

---

**Note to AI Assistants**: This file should be updated as the project evolves. When you notice patterns, conventions, or important information that would help future AI assistants (or developers), please update this file accordingly.
