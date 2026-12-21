You are editing the Counterspell repository. Do only the work below, then stop.

1. Create `.kiro/steering/spec-lifecycle.md` with YAML frontmatter that sets `inclusion: always`. Follow the frontmatter style of the other files in `.kiro/steering/` (include a short `name` and `description` if those files do). The body must be concise bullets, in the same voice as the existing steering docs, and must include all of these rules:

- Work one spec at a time on one branch.
- Finish every task in the spec (strict TDD, and tick a task only with evidence).
- When the spec is complete, commit, push, open a pull request, merge it into main, then delete the branch locally and remotely.
- After the merge, the assistant verifies visuals on the live site or a local site.
- Never start a new spec or branch while one is unmerged.
- Leave no uncommitted or unpushed work at the end of any session.
- HUMAN tasks are listed for Brighton; they are not skipped silently.

2. Add a short reference in `AGENTS.md` pointing at `.kiro/steering/spec-lifecycle.md` and the one-spec-at-a-time lifecycle rule.

Do not change any other files. Do not tick tasks. Do not commit. Do not run tests, deploys, or other tools except reading existing steering files and writing these two files.
