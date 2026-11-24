# Project Guidelines (`b.arallax`)

## Git, Issue & Release Workflow
Follow [CONTRIBUTING.md](CONTRIBUTING.md) strictly:
1. **Issues, Labels & Milestones first:**
   - Open or reference a GitHub issue (`gh issue create`) with a type label (`enhancement`, `bug`, `chore`, `documentation`, etc.) and target milestone (`v0.1.0`, `v0.2.0`, ...).
   - Move/track work on the GitHub Projects Kanban board (`Backlog` → `Todo` → `In Progress` → `In Review` → `Done`).
2. **Always start from an up-to-date `dev`:**
   - Branch from `dev` using `feat/<slug>`, `fix/<slug>`, `chore/<slug>`, `docs/<slug>`, or `refactor/<slug>`.
   - Never commit directly to or force-push `main` or `dev`.
3. **Use Conventional Commits:**
   - `feat(<scope>):`, `fix(<scope>):`, `docs:`, `refactor(<scope>):`, `test(<scope>):`, `chore:`.
4. **Open a PR to `dev`** (`Closes #<n>`) and wait for `CI check` to pass; squash-merge into `dev`.
5. **Releases (`dev` → `main`):**
   - Bump the project version (e.g. `pyproject.toml`), open a Release PR from `dev` → `main`, merge with a merge commit, push tag `vX.Y.Z` to trigger `.github/workflows/release.yml`, and close the milestone.
