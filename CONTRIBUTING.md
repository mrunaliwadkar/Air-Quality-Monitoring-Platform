# Contributing to AeroGuard

First off, thank you for taking the time to contribute! Contributions are what make the open-source community an amazing place to learn, inspire, and create. 

We welcome bug reports, feature requests, documentation improvements, and code changes.

---

## 🗺️ How Can I Contribute?

### 🐛 Reporting Bugs
*   **Search Existing Issues**: Before opening a new issue, check if the bug has already been reported.
*   **Use the Template**: Provide a clear title, description of the bug, steps to reproduce, expected behavior, and screenshots if applicable.
*   **Environment Details**: State your OS, Node.js version, MongoDB version, and browser (if the issue is frontend-related).

### 💡 Suggesting Enhancements
*   Explain the *why* and *how* of the feature.
*   Describe how it fits into the current system design (e.g., telemetry, database, API, or UI layout).

### ✍️ Submitting Code Changes
1.  **Fork the repository** and clone it locally.
2.  Create a branch from `main` using a descriptive name:
    *   `feature/add-slack-alerts`
    *   `bugfix/fix-token-validation`
    *   `docs/update-api-examples`
3.  Implement your changes. Keep them focused and follow the project's [Coding Standards](#-coding-standards).
4.  Write or update tests for your changes. Ensure the server tests pass locally:
    ```bash
    npm run test:server
    ```
5.  Submit a Pull Request (PR) against our `main` branch.

---

## 🛠️ Coding Standards

*   **TypeScript / JavaScript**:
    *   Frontend uses **TypeScript (Vite + React 19)**. Use proper interfaces and typings. Avoid using `any`.
    *   Backend uses **CommonJS Node.js Modules**. Follow standard Express routing conventions.
*   **Formatting**: We recommend using Prettier. Maintain clean spacing, 2-space indentation, and single quotes.
*   **API Design**:
    *   Maintain consistent API responses using JSON format.
    *   Use Joi validation schemas for all incoming payloads.
*   **Commit Messages**: Keep commit messages clear, concise, and written in the imperative mood (e.g., `feat: integrate WebSockets alert toast notifications`).

---

## 🔄 Pull Request Review Process

*   All PRs are reviewed by maintainers before merging.
*   Automated checks must pass:
    *   Project must build successfully (`npm run build`).
    *   Backend test suite must pass (`npm run test:server`).
*   Please address review comments promptly to keep the PR moving forward.

---

Thank you again for contributing! Happy coding! 🚀
