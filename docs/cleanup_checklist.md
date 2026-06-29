# AeroGuard Public Release Cleanup Checklist

Before making the repository public on GitHub, perform this audit to ensure no secrets, user logs, or unnecessary generated files are committed.

---

## 🔒 1. Secrets & Credentials Audit

*   [ ] **Backend `.env` file**: 
    *   **Action**: Ensure `server/.env` is NOT tracked by Git (verify that it is listed in the root `.gitignore`).
    *   **Action**: Confirm `server/.env.example` contains only placeholder values and no actual keys.
*   [ ] **Docker Compose Secrets**:
    *   **Location**: [docker-compose.yml](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/docker-compose.yml#L26)
    *   **Current Value**: `JWT_SECRET=production-secret-key-air-quality-2026`
    *   **Action**: Remove the hardcoded secret from the Compose file before push. Update it to reference a host shell environment variable:
        ```yaml
        JWT_SECRET: ${JWT_SECRET:-change_this_in_production}
        ```
*   [ ] **Seeding Tokens**:
    *   **Location**: [scripts/seed.js](file:///d:/antigravity/Air%20Quality%20Monitoring%20Platform/scripts/seed.js#L70)
    *   **Action**: The dummy device key `sec_tok_snenv301x` is safe for seeding local development/memory test databases, but document that developers should generate secure, random UUIDs for production environments.

---

## 🗑️ 2. Unnecessary & Generated Files

*   [ ] **Dependency Directories (`node_modules/`)**:
    *   **Action**: Verify that `node_modules/` in the root, `client/node_modules/`, and `server/node_modules/` are untracked by Git.
*   [ ] **Build Distribution Output (`dist/`)**:
    *   **Action**: Verify that the React client build directory `client/dist/` is untracked by Git.
*   [ ] **OS Metadata & Editor Temp Files**:
    *   **Action**: Search and remove OS-specific metadata files (e.g., `.DS_Store` on macOS, `Thumbs.db` on Windows) and editor-specific directories (like `.idea/` or local `.vscode/settings.json`).
*   [ ] **Local Logs**:
    *   **Action**: Search for and delete any debug logs, e.g., `npm-debug.log`, `yarn-error.log`, or other log outputs.

---

## 📊 3. Generated Telemetry Datasets

*   [ ] **Simulated Telemetry Output**:
    *   **Location**: `data/sample_sensor_data.json` and `data/sample_sensor_data.csv`
    *   **Decision**: Keep these files in the repository as they serve as static sample references for the documentation. However, if they are recreated during local runs, make sure their contents are reset before staging so git diffs remain clean.

---

## 🛠️ 4. Git Ingestion Command Verification

Execute these commands in the terminal root to audit untracked and staged files:

1.  **Check Untracked Files**:
    ```bash
    git status
    ```
    Ensure no files listed in Section 1 and 2 show up as untracked.
2.  **Dry Run Git Add**:
    ```bash
    git add --all --dry-run
    ```
    This shows what files *would* be added if you staged everything, ensuring that nothing unintended will be included.
3.  **Search for Hardcoded Secrets (TruffleHog / GitGuardian / Grep)**:
    Ensure you run a secret scan or a quick grep search for keys:
    ```bash
    # Search for JWT or secrets in code (run in server/src)
    git grep -i "secret"
    ```
