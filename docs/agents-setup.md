# Setting up your AI coding agent

**Default for this course: GitHub Copilot with the Student Developer Pack.** It is free for verified
students, works in VS Code and Codespaces, and reads [`AGENTS.md`](../AGENTS.md) through
`.github/copilot-instructions.md`. Other agents read AGENTS.md too, so you may use one you already
have, but the course instructions and help assume Copilot. Offers change: check current terms.

## GitHub Copilot (default)

1. Apply for the **GitHub Student Developer Pack** (education.github.com/pack) with your
   `@akademiata.edu.pl` email. Approval takes from a few hours to a few days.
2. Once approved, enable free Copilot Pro in GitHub → Settings → Copilot, then sign out and back in
   to GitHub in VS Code.
3. Use **Copilot Chat in Agent mode** in VS Code or a Codespace.
4. **Copilot coding agent**: assign an issue to `Copilot` on GitHub, it works in the cloud and opens a
   PR. You still review it and you own it.
5. **Copilot code review**: request `Copilot` as a reviewer on your PR for a first pass.

**Waiting for approval?** Start with **Copilot Free** (same setup, no pack needed). It has a small
monthly limit on chat and agent requests (around 50), so plan first and keep prompts focused. It
switches to Pro by itself once your pack is approved.

Instructions file: `.github/copilot-instructions.md` (points to AGENTS.md).

## Other agents (optional, your own plan)

All of these read AGENTS.md, so the project rules still apply:

- **Cursor**: rules file `.cursor/rules/agents.mdc`. Check cursor.com for a student offer.
- **Claude Code**: reads `CLAUDE.md`, which imports AGENTS.md.
- **Codex** and others: read AGENTS.md directly.
- **Gemini CLI / Code Assist**: config `.gemini/settings.json`. Note: the free Google *student* offer
  (Google AI Plus) covers the Gemini app, not Gemini's coding tools, and Google has been changing the
  free coding tier. Don't count on it as your only agent.

## The loop (any tool)

1. Paste the issue. Ask: *"Read AGENTS.md. Make a plan only: files, events, tests. Don't write code yet."*
2. Correct the plan.
3. *"Implement the plan. Write the test first. Run npm run check."*
4. Read the diff. Ask the agent to explain anything you don't understand.
5. Commit, push, open the PR.

## Rules

- You own every line. In review you must explain any line.
- Never paste secrets or real student data into a prompt.
- If the agent is stuck in a loop: stop, make the task smaller, start a new chat.
