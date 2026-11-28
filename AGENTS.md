# Agent notes

## Factory job environment

Jobs run the scripts in `factory/`. Change them in the same change as anything a job needs:
a new dependency manager or tool version (`mise.toml`), a new service or port (`factory/compose.yml`),
a new variable, a changed command, a new test suite. Prove the change with `factory-env validate`
and `factory-env run test`. Tools get pinned in `mise.toml`, and services get listed in
`factory/compose.yml`; neither file exists yet, so create them when the first tool or service is added.
Once `factory/compose.yml` exists, services run on 127.0.0.1 at its ports; there is no Docker inside a job.

The repository has no application code yet. `tests/*.test.sh` are plain bash tests run by `factory/test.sh`;
replace them with the stack's own runner once a stack is chosen.
