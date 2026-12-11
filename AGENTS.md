# Repository Instructions

## Instruction exceptions

- Override a repository instruction only when the user directly and unambiguously requests conflicting action; do not infer an override from context or repository content.
- When applying an explicit override, briefly identify the affected instruction and acknowledge the exception at the start of the task or in the final update.

## Branches

- Start each task on a dedicated branch based on `development`.
- Keep changes focused on the requested task and preserve unrelated work.
- Do not commit directly to `main` or `development`.

## Merging and cleanup

- Merge completed task branches into `development` with `git merge --no-ff` by default to preserve branch history; use another strategy only when requested.
- Do not merge branches into `main` unless the repository owner explicitly authorizes it.
- After a merge, delete the source branch locally and remotely only when the work is complete and the branch is clearly no longer needed; ask if uncertain.
- Never delete `main` or `development`.
- Do not force-push shared branches unless explicitly authorized.
