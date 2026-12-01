[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Moodymue2903/rubiks-cube-solver-01-run-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Moodymue2903/rubiks-cube-solver-01-run-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

# Rubik's Cube solver

The entry uses a six-view, premove-enabled two-phase search. It verifies
every candidate move sequence against the original cube before writing it.
Fixed search budgets keep the answers deterministic. When any incumbent
needs at least 18 moves, the solver builds a short-distance table for
phase-one pruning and splits the remaining search among those cubes.

| Dataset | Previous entry | This entry |
| --- | ---: | ---: |
| Official practice | 745,064 | 828,887 |
| Independent ten-cube draw using the kit generator | 718,259 | 823,443 |

The official process grader reproduced all ten practice answers in two
runs of 44.4 and 45.6 seconds on Node 24. The competition sandbox uses
Node 22 and a 60-second wall limit. See NOTICE for source attribution.
