# Project Guidelines (`b.arallax`)

## Git & PR Workflow
Follow [CONTRIBUTING.md](CONTRIBUTING.md) strictly:
1. **Always start from an up-to-date `dev`:**
   - Open or reference a GitHub issue (`gh issue create`) for features/fixes.
   - Branch from `dev` using `feat/<slug>`, `fix/<slug>`, `chore/<slug>`, `docs/<slug>`, or `refactor/<slug>`.
   - Never commit directly to or force-push `main` or `dev`.
2. **Use Conventional Commits:**
   - `feat(<scope>):`, `fix(<scope>):`, `docs:`, `refactor(<scope>):`, `test(<scope>):`, `chore:`.
3. **Open a PR to `dev`** (`Closes #<n>`) and wait for `CI check` to pass; squash-merge into `dev`.
4. **Releases (`dev` → `main`):**
   - Bump the project version (e.g. `pyproject.toml`), open a Release PR from `dev` → `main`, merge with a merge commit, and push tag `vX.Y.Z` to trigger `.github/workflows/release.yml`.
