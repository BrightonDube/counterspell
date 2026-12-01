---
inclusion: always
name: Spec lifecycle
description: One spec at a time on one branch, from first task to merged pull request and visual check.
---
# Spec lifecycle

Counterspell delivers one spec at a time, from a single branch, through a pull request into `main`.

- Work one spec at a time on one branch.
- Finish every task in the spec. Use strict TDD, and tick a task only with evidence from a check you ran.
- When the spec is complete, commit, push, open a pull request, merge it into `main`, then delete the branch locally and remotely.
- After the merge, verify the visuals on the live site, or on a local site if the live site does not show the change yet.
- Never start a new spec or branch while one is unmerged.
- Leave no uncommitted or unpushed work at the end of any session.
- List every HUMAN task for Brighton in the summary. Do not skip one silently.
