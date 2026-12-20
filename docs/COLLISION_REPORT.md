# Collision and navigation report

## Implemented

- **Player:** `src/entities/Player.js` extends `Phaser.Physics.Arcade.Sprite`. The body is sized and offset toward the feet; movement is set through normalized velocity (diagonal capped), easing and Arcade's world bounds. Existing water multiplier, sprint, keyboard, and virtual-stick input feed this controller.
- **Room boundaries:** `src/systems/collisionMap.js` partitions room rectangles at each unique x/y edge, joins occupied cells, and emits only exposed edges. `GameScene.buildPhysicsMap()` creates fixed Arcade bodies around this perimeter. Shared room/connector edges are not walled off.
- **Obstacles:** existing authored `obstacles` rectangles become static Arcade bodies. The player and creature collide against these, perimeter walls, and doors.
- **Doors:** seven static bodies are mounted at the pool, locker, flume, lower, drain, service, and pipe connectors. They initialize open; E toggles the body and a state drawing. This preserves route access on a new run while making closed-door collision testable at runtime.
- **Creature:** the existing patrol/investigate/chase state machine and water-aware zone-graph routing now drive an Arcade sprite body using velocity; walls/obstacles/doors physically block it. Its existing water-state gate remains.
- **Debug:** F3 toggles Arcade debug geometry for actor, boundary, obstacle, and door bodies.

## Unit coverage

`tests/collisionMap.test.js` verifies an adjoining-room union has no internal edge, perimeter segment output and wall-body geometry, floor inclusion, AABB intersection, and the door body's enable-state transition. Existing water tests cover whether dry zones block the creature. Full 11-test output is recorded in `TESTING.md`.

## Not yet validated in a live game

These are code-level/unit-test results, not browser evidence. The following need visual/manual play in a real browser: foot-body alignment while walking; collision behavior at every corner and door jamb; static-group contact separation; diagonal/sprint feel; creature detouring around large obstacles and closed doors; and that all zone transitions remain reachable in every randomized water profile. Room-boundary tests exercise the geometry function only, not Phaser's runtime Arcade integration. Use F3 to inspect body alignment during manual QA.
