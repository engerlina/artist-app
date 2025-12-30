# CC Long-Run Setup (Stop Hooks + Ralph Loop)

Goal: make Claude Code run unattended by looping on Stop, running validators, and only exiting when "done" conditions are met.

---

## Part 0 - Pre-flight (do this once per repo)

### 0.1 Create a safe working branch
- Create a new branch for autonomous runs (never run loops on main/prod branches).
- Ensure secrets are not in the working tree (no real prod credentials in local env).

### 0.2 Add a deterministic task list
Create `todo.md` in the repo root with small, testable steps.

Template:

- [ ] Describe the goal in 1 sentence at the top of this file
- [ ] Implement smallest slice of the feature/fix
- [ ] Add unit tests
- [ ] Run unit tests
- [ ] Fix failures until green
- [ ] Run lint/typecheck
- [ ] Update docs
- [ ] Final validation: run full test suite
- [ ] DONE: write "COMPLETION_PROMISE_MET" at the end of this file

Important:
- Keep each checkbox to a single “unit of work”.
- Include at least one validator step (tests/lint/typecheck).
- Keep a final, explicit completion marker: COMPLETION_PROMISE_MET

---

## Part 1 - Fast path: install Ralph Wiggum plugin (preferred)

Reference install flow and commands:
- /plugin marketplace add anthropics/claude-code
- /plugin install ralph-wiggum@claude-code-plugins
Then restart Claude Code.
Source: https://paddo.dev/blog/ralph-wiggum-autonomous-loops/

### 1.1 Install the plugin
In Claude Code, run:

/plugin marketplace add anthropics/claude-code
/plugin install ralph-wiggum@claude-code-plugins

Restart Claude Code.

### 1.2 Start a long run with a hard cap + completion promise
Run this (adjust N):

/ralph-loop "Read todo.md and complete unchecked items one-by-one. After each item, run: (unit tests) then (lint/typecheck). If any check fails, fix it before continuing. Keep going until todo.md contains COMPLETION_PROMISE_MET and all tests pass. When finished, output exactly: COMPLETION_PROMISE_MET" --max-iterations 50 --completion-promise "COMPLETION_PROMISE_MET"

Notes:
- Always set --max-iterations.
- completion promise must be an exact string.

### 1.3 If /ralph-loop errors about multiline bash commands
There are active reports that some versions of ralph-loop fail with a security error about newlines in bash blocks.
Sources:
- https://github.com/anthropics/claude-code/issues/15712
- https://github.com/anthropics/claude-code/issues/15708

If you hit this, use Part 2 (manual Stop hook loop) while the plugin is being fixed.

---

## Part 2 - Manual path: Stop hook loop (works even without the plugin)

Claude Code supports hooks via the /hooks UI.
Docs:
- Hooks guide: https://code.claude.com/docs/en/hooks-guide
- Hooks reference: https://code.claude.com/docs/en/hooks

### 2.1 Create a validator script
Create a script at: `.claude/hooks/validate.sh`

Content (edit the commands for your stack):
- Run unit tests
- Run lint
- Run typecheck
- Exit 0 only if all checks pass

Example structure (replace commands):
1) echo "RUNNING: unit tests"
2) run unit tests
3) echo "RUNNING: lint"
4) run lint
5) echo "RUNNING: typecheck"
6) run typecheck

Make it executable:
- chmod +x .claude/hooks/validate.sh

### 2.2 Configure a Stop hook that runs validators and re-prompts
In Claude Code:
1) Run: /hooks
2) Select event: Stop
3) Add a command hook that runs: .claude/hooks/validate.sh
4) Add a prompt-based Stop hook that enforces this policy:

Prompt-based Stop hook policy (paste into the Stop hook prompt field):

"When Claude attempts to stop:
- If todo.md does NOT contain COMPLETION_PROMISE_MET, block stopping and instruct Claude to continue by completing the next unchecked item in todo.md.
- If validators failed in the previous output, block stopping and instruct Claude to fix the failures first, then re-run validators.
- Only allow stopping when todo.md contains COMPLETION_PROMISE_MET and the most recent validators output shows all checks passed."

Important:
- Prompt-based hooks are supported for Stop hooks (per hooks reference).
- This creates the same persistence effect as Ralph, but fully under your control.

### 2.3 Add a PreToolUse safety hook (recommended)
In /hooks:
- Select event: PreToolUse
- Add rules to block dangerous commands:
  - rm -rf
  - deleting .env or secrets
  - git push (optional)
  - anything touching prod deploy scripts

PreToolUse hooks can block tool calls while telling Claude what to do instead (per hooks guide).

---

## Part 3 - How to run a long session (the exact prompt)

Use this as your opening prompt in Claude Code:

"Open todo.md. Work through unchecked items one-by-one. After each checkbox you complete, run validators (unit tests, lint, typecheck). If anything fails, fix it before moving on. Keep todo.md updated by checking items as they are completed. Do not stop until you have written COMPLETION_PROMISE_MET into todo.md and all validators pass."

---

## Part 4 - Suggested iteration caps
- Small feature: max-iterations 20-40
- Medium refactor: max-iterations 40-80
- Large migration: break into multiple todo.md phases, each 50-80 iterations

---

## Part 5 - Quick sanity checklist
Before you walk away:
- todo.md is small-step and test-first
- validators exist and run fast
- Stop hook policy prevents exiting early
- max iterations is set (if using Ralph)
- safety hook blocks destructive commands
