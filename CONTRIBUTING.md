# Contributing — GitHub flow

```
issue ──▶ branch ──▶ agent plan ──▶ code + tests ──▶ npm run check ──▶ PR ──▶ CI + reviews ──▶ squash merge
```

## 1. Pick an issue

- Take an issue from your team's label (`team:messaging`, `team:attendance`, …) or `good first issue`.
- Assign yourself. One person per issue. If it is too big, split it into new issues first.

## 2. Branch

```bash
git switch main && git pull
git switch -c feat/12-attendance-checkin
```

## 3. Work with your agent

1. Give the agent the issue text and ask for a **plan only** (files, events, tests).
2. Review the plan, ask the agent to revise it as needed, and approve it before letting it write code.
3. Read every line it wrote. You must be able to explain it in review.
4. `npm run check` must pass.

## 4. Pull request

- Push and open a PR. Fill in the template. Link the issue (`Closes #12`).
- Keep it small: under ~300 changed lines.
- Say which agent you used and paste your `npm run check` result.

## 5. Review

- CI must be green.
- **One approval from someone in another team** (CODEOWNERS adds the owners automatically).
- Ask Copilot for a review as a first pass, but a human approval is required.
- Reviewer may ask "explain this line". No explanation, no merge.

## 6. Merge

- Squash merge. Delete the branch.
- Changes to `packages/events` need a Platform team approval.

## Commit messages

Conventional Commits: `feat(api): …`, `fix(web): …`, `docs: …`, `test(events): …`.
