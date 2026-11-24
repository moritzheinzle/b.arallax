# Git Workflow, Issues, Milestones & Kanban Guidelines

## Branching Model

| Branch | Purpose | Protection | Merge Method |
| :--- | :--- | :--- | :--- |
| `main` | Production / released snapshots only | Protected: PR required, `CI check` + `Release check` required, no force-push | Merge commit (from `dev` or `hotfix/*`) |
| `dev` | Default integration branch for ongoing work | Protected: PR required, `CI check` required, no force-push | Squash merge |
| `feat/<slug>` | New features (branched from `dev`) | Short-lived, auto-deleted on merge | — |
| `fix/<slug>` | Bug fixes (branched from `dev`) | Short-lived, auto-deleted on merge | — |
| `chore/<slug>`, `docs/<slug>`, `refactor/<slug>` | Tooling, docs, refactors (branched from `dev`) | Short-lived, auto-deleted on merge | — |
| `hotfix/<slug>` | Urgent production fix (branched from `main`) | Merged to `main` AND back-merged to `dev` | — |

## Issues, Labels & Milestones

### 1. Issue Templates
Use the structured templates in `.github/ISSUE_TEMPLATE/`:
- **Feature Request** (`feat: ...`, label `enhancement`)
- **Bug Report** (`fix: ...`, label `bug`)
- **Task / Chore** (`chore: ...`, label `chore`)

### 2. Labels
Every issue should have **one type label** and (optionally) a **priority** or **status** label:
- **Type:** `enhancement`, `bug`, `documentation`, `chore`, `refactor`, `perf`, `test`, `hotfix`
- **Priority:** `priority: high`, `priority: medium`, `priority: low`
- **State:** `blocked`, `help wanted`, `good first issue`, `question`, `duplicate`, `wontfix`

### 3. Milestones (Release Planning)
Milestones map 1:1 to Semantic Versioning releases (`v0.1.0`, `v0.2.0`, ...):
- Assign every planned issue to a target milestone (`--milestone "v0.1.0"`).
- A release is ready when all issues in its milestone are closed on `dev`.
- Close the milestone when the `dev` → `main` Release PR is merged and tagged `vX.Y.Z`.

## Kanban Board (GitHub Projects)

Use a **GitHub Projects (v2)** board linked to `moritzheinzle/b.arallax` with 5 columns:

| Column | Meaning | Trigger |
| :--- | :--- | :--- |
| **Backlog** | Triaged ideas / future milestones | New issue added |
| **Todo** | Committed to the active milestone (`vX.Y.Z`) | Moved manually or during sprint planning |
| **In Progress** | Active branch / implementation underway | Branch created or PR opened |
| **In Review** | PR open targeting `dev` or `main`, awaiting CI/merge | PR opened / ready for review |
| **Done** | Merged into `dev` (or `main` for releases) | PR merged / Issue closed (`Closes #n`) |

Enable GitHub Projects **built-in workflows** (`Item added to project` → `Backlog`, `Pull request linked` / `Item closed` → `Done`) so cards move automatically without manual upkeep.

## Day-to-Day Feature / Fix Flow

1. **Open an issue first** (unless one already exists):
   ```bash
   gh issue create --title "feat: short description" --label "enhancement" --milestone "v0.1.0"
   ```
2. **Start from an up-to-date `dev`:**
   ```bash
   git checkout dev
   git pull --ff-only origin dev
   git checkout -b feat/<short-slug>
   ```
3. **Commit using Conventional Commits:**
   - Format: `<type>(<scope>): <summary>` (e.g. `feat(sim): add camera calibration`, `fix(cli): handle missing config`, `docs: update workflow`, `chore: bump deps`).
   - Keep commits atomic and focused.
4. **Push & open a PR targeting `dev`** (`dev` is the default base branch):
   ```bash
   git push -u origin feat/<short-slug>
   gh pr create --base dev --fill
   ```
   Include `Closes #<issue-number>` in the PR body so the issue auto-closes on merge.
5. **Squash-merge once `CI check` passes** — GitHub auto-deletes the remote feature branch. Clean up locally:
   ```bash
   git checkout dev && git pull --ff-only origin dev
   git branch -d feat/<short-slug>
   ```

## Release Flow (`dev` → `main`)

Versions follow **Semantic Versioning** (`vMAJOR.MINOR.PATCH`, e.g. in `pyproject.toml` once configured).

1. **Verify milestone completion** on `dev` and bump the project version (e.g. in `pyproject.toml`):
   - `PATCH` (`0.1.0` → `0.1.1`): bug fixes only
   - `MINOR` (`0.1.0` → `0.2.0`): backwards-compatible features
   - `MAJOR` (`0.2.0` → `1.0.0`): breaking changes
2. **Open a Release PR from `dev` → `main`:**
   ```bash
   gh pr create --base main --head dev --title "release: vX.Y.Z" --body "Release vX.Y.Z"
   ```
3. **Wait for `CI check` and `Release check`** (verifies source branch is `dev` or `hotfix/*`).
4. **Merge using a Merge Commit** (preserves `dev` ↔ `main` history).
5. **Tag `main` to publish the release** and close the milestone:
   ```bash
   git checkout main && git pull --ff-only origin main
   git tag -a vX.Y.Z -m "Release vX.Y.Z"
   git push origin vX.Y.Z
   ```
   `.github/workflows/release.yml` runs on `v*` tags and publishes the GitHub Release with auto-generated notes.

## Hotfix Flow (Urgent `main` Fix)

1. Branch from `main`: `git checkout main && git pull --ff-only && git checkout -b hotfix/<slug>`
2. Fix the bug and bump `PATCH` version.
3. Open a PR to `main`, wait for CI, merge, and tag `vX.Y.Z`.
4. Sync `main` back into `dev` via a PR `main` → `dev` so the fix isn't lost.
