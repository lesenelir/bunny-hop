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
- The scenery changes every 150 meters. Your best height, total carrots, outfits and sound setting are saved in the current browser. Different browsers, URLs and the offline file may each keep separate saves.
- Click the pause button or press P or Esc to pause. The game also pauses when you switch tabs. On the results screen, press Space to play again.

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
