[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Moodymue2903/rubiks-cube-solver-01-run-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Moodymue2903/rubiks-cube-solver-01-run-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

# Rubik's Cube solver

The entry uses a six-view, premove-enabled two-phase search. It verifies
every candidate move sequence against the original cube before writing it.
Fixed search budgets keep the answers deterministic. When any incumbent
needs at least 18 moves, the solver builds a short-distance table for
phase-one pruning and splits the remaining search among those cubes.

With the competition's Node 22.23.4 runtime, the official local grader
scored 823,193 and reproduced all 10 answers byte for byte. Both runs
finished in under 23 seconds against the competition's 60-second limit.

See NOTICE for source attribution.
