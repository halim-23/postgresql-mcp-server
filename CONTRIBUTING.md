# Contributing to PostgreSQL MCP Server

Thank you for your interest in contributing to the PostgreSQL MCP Server! This document provides guidelines for contributing to the project.

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/your-username/postgresql-mcp-server.git
   cd postgresql-mcp-server
   ```
3. **Install dependencies**:
   ```bash
   npm install
   ```
4. **Verify the setup**:
   ```bash
   npm run verify
   npm test
   ```

## Development Workflow

### Branch Naming
- `feature/feature-name` for new features
- `bugfix/issue-description` for bug fixes
- `docs/documentation-update` for documentation changes
- `refactor/component-name` for refactoring

### Making Changes

1. **Create a new branch**:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes** following the coding standards

3. **Test your changes**:
   ```bash
   npm run verify
   npm test
   ```

4. **Commit your changes**:
   ```bash
   git commit -m "feat: add new feature description
   
   - Detailed description of changes
   - Any breaking changes noted
   - Closes #issue-number if applicable"
   ```

### Commit Message Format

We follow the [Conventional Commits](https://conventionalcommits.org/) specification:

- `feat:` new feature
- `fix:` bug fix
- `docs:` documentation changes
- `style:` formatting, missing semicolons, etc.
- `refactor:` code refactoring
- `test:` adding tests
- `chore:` maintenance tasks

## Code Standards

### JavaScript/Node.js Guidelines
- Use ES6+ modules (`import`/`export`)
- Follow async/await patterns
- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Handle errors appropriately
- Use parameterized queries for database operations

### File Organization
```
src/
  server.js          # Main MCP server implementation
test/
  test-client.js     # Test client and validation
scripts/
  *.js              # Setup and utility scripts
docs/
  *.md              # Documentation files
config/
  examples/         # Configuration examples
```

## Testing

### Running Tests
```bash
# Run all verification tests
npm run verify

# Run integration tests
npm test

# Test server startup
npm start
```

### Adding Tests
- Add test cases to `test/test-client.js`
- Ensure tests cover both success and error scenarios
- Test with and without database connections
- Validate tool input/output schemas

## Documentation

### README Updates
- Keep the main README.md current
- Update examples when adding new features
- Ensure installation instructions are accurate

### API Documentation
- Update `docs/API.md` when modifying tools
- Include parameter descriptions and examples
- Document error conditions and responses

### Code Comments
- Add JSDoc comments for all public methods
- Explain complex logic with inline comments
- Document any workarounds or edge cases

## Security Considerations

### Database Security
- Always use parameterized queries
- Validate input parameters
- Handle connection errors securely
- Don't expose sensitive connection details

### Code Security
- Avoid eval() or similar dynamic execution
- Sanitize user inputs
- Use secure defaults for configurations
- Handle timeouts and resource limits

## Performance Guidelines

### Database Operations
- Use connection pooling efficiently
- Implement query timeouts
- Consider pagination for large result sets
- Add appropriate database indexes

### Memory Management
- Clean up resources properly
- Avoid memory leaks in long-running processes
- Handle large result sets appropriately

## Pull Request Process

1. **Ensure your PR**:
   - Follows the coding standards
   - Includes tests for new functionality
   - Updates relevant documentation
   - Passes all existing tests

2. **PR Description should include**:
   - Clear description of changes
   - Motivation and context
   - Screenshots if UI changes
   - Checklist of completed items

3. **Review Process**:
   - All PRs require review
   - Address feedback promptly
   - Keep PR scope focused and small
   - Squash commits when merging

## Issue Guidelines

### Bug Reports
Include:
- PostgreSQL version
- Node.js version
- Operating system
- Steps to reproduce
- Expected vs actual behavior
- Error messages and logs

### Feature Requests
Include:
- Use case description
- Proposed API or interface
- Examples of usage
- Benefits and motivation

## Community Guidelines

- Be respectful and inclusive
- Help others learn and contribute
- Focus on constructive feedback
- Follow the project's code of conduct

## Getting Help

- **Issues**: Report bugs or request features
- **Discussions**: Ask questions or discuss ideas
- **Discord/Slack**: Join community chat (if available)
- **Email**: Contact maintainers directly

## Recognition

Contributors will be recognized in:
- CONTRIBUTORS.md file
- Release notes
- GitHub contributor graph
- Project documentation

Thank you for contributing to PostgreSQL MCP Server! 🎉