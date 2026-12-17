# Bunny Hop

English | [简体中文](README.zh-CN.md)

A cozy endless jumper: hop from one floating island to the next and see how high you can climb.

Run `pnpm install` and `pnpm build`, then double-click the generated `dist/index.html` to play offline. The file contains all the code, styles and artwork, so you can also host it on any static site. Use the globe button on the home, pause or results screen to switch between Simplified Chinese, English and Japanese. The game starts in Simplified Chinese and remembers your choice.

## How to play

Click **Play** or press Space. The bunny bounces on its own; land on higher platforms to keep climbing. Hold ← / → or A / D to move, and release to brake. With touch or a mouse, hold the left or right half of the screen, and slide to the other side to change direction.

- Land on a red mushroom cap to jump higher. Winged platforms move, and cracked platforms hold for only one landing.
- Aim for the gold landing mark. Every 3 consecutive center landings on new, higher islands earn 1 extra carrot. Bonus carrots count toward outfits and the dash you get every 8 carrots in a run.
- The flag and dashed line mark your best height before the run. Beat it to trigger a confetti burst.
- On narrow screens, smaller side islands offer a second way up. Release the controls to brake or change direction in midair.
- Climb through eight worlds at 150-meter intervals. Star River continues indefinitely from 1,050 meters. Your best height, total carrots, outfits and sound setting are saved in the current browser. Different browsers, URLs and the offline file may each keep separate saves.
- Click the pause button or press P or Esc to pause. The game also pauses when you switch tabs. On the results screen, press Space to play again.

## Daily Challenge, badges and outfits in v1.3

Choose **Daily Challenge** (the calendar on small screens) to see the target, your best height for that day and the time until the next route. All devices use the same map each UTC day. The route and goal change at 00:00 UTC. You can retry as often as you like. A run that crosses midnight counts toward its original date.

The first clear of the day earns **20 extra carrots** for your wardrobe. This reward leaves your dash meter unchanged. Daily and regular runs have separate records and both count toward achievements. Practice stays separate.

Open **Badges** to see progress toward 12 achievements. Tap an earned medal to wear its title on the home and results screens. Tap it again to remove it. The seven-day badge counts distinct days, with no streak required.

| New outfit              | How to unlock it                                        |
| ----------------------- | ------------------------------------------------------- |
| Berry, Honeybee, Dragon | Collect 160, 300 and 500 lifetime carrots respectively. |
| Sunny                   | Clear a daily goal.                                     |
| Snowcap                 | Reach 450 m.                                            |
| Astro                   | Reach 1,050 m.                                          |

Both the wardrobe and badge collection have two pages. Existing saves keep their outfits, record and carrots. Earlier records and totals count toward badges. New statistics such as combo records start tracking with v1.3. Daily challenges work offline using your device clock. Saves stay in the current browser.

## Worlds and items in v1.2

Select **Worlds** on the home screen to practice in any one world. Practice starts at zero, stays in that world and leaves your best height and carrot balance untouched. Return home and choose **Play** for a regular run.

| Start   | World              | What to watch for                                                          |
| ------- | ------------------ | -------------------------------------------------------------------------- |
| 0 m     | Windmill Valley    | Red mushroom caps launch you higher.                                       |
| 150 m   | Cherry Blossom Sky | Pink arrows mark petal updrafts.                                           |
| 300 m   | Aurora Peak        | Golden stars give two carrots each.                                        |
| 450 m   | Ice Kingdom        | Release a little earlier on slippery ice.                                  |
| 600 m   | Mushroom Grove     | Giant caps extend your leap and vine platforms change width.               |
| 750 m   | Thunderclouds      | Ride a moving cloud when its lightning bolt lights up for extra lift.      |
| 900 m   | Sky Ruins          | Star gates carry you up two rows. Faded side platforms cannot support you. |
| 1,050 m | Star River         | Low gravity gives you more air time to reach rotating asteroids.           |

Pickups activate on contact. The magnet pulls in nearby carrots for seven seconds. A shield saves you from one fall. The balloon lifts you slowly and the jetpack flies you up quickly. You can still steer while flying. The rings under the counters show time remaining.

## Development

Built with TypeScript, Canvas 2D and Web Audio. Tested with Node.js 24 and pnpm 12.

```sh
pnpm install
pnpm dev
```

- `pnpm check` checks types.
- `pnpm test` runs the fixed-timestep physics, random route and long-distance simulation tests.
- `pnpm build` regenerates the standalone `dist/index.html`.

[src/game.ts](src/game.ts) handles physics and platform generation. [src/scene.ts](src/scene.ts) handles the camera, scenery and particles. [src/rabbit.ts](src/rabbit.ts) draws the bunny and its outfits. See [ART.md](ART.md) for the artwork and the prompts used to generate it.

## License

[MIT](LICENSE)
