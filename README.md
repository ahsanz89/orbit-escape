# Bloomaround

Fly a little watering can around bare planets and make them bloom. One tap changes orbit: low waters the beds, high collects dew. For all ages, offline, with no ads or account.

Game 4 of 20; the original brief calls it "Orbit Escape". Built with React Native (Expo SDK 58) and TypeScript.

## How it plays
- **One control.** Tap to swap between two orbits. Spout circles on its own.
- **Loop.** Beds need three waterings to flower and the can holds six drops, so you keep climbing for dew. When every bed flowers, the planet joins your galaxy and Spout flies on to the next, a little faster.
- **Scoring.** Watering 10, a new flower 20, dew 2, close call 10, clean lap 50, each times your chain (up to ×5). A finished planet pays 100 plus 50 per star. Three clean laps earn three stars; finishing within five laps earns two.
- **Ending.** You carry three leaves. A bump costs one and spills two drops; a finished planet gives one back. No leaves left and Spout rests. One second chance per trip.
- **Power-ups.** A bubble takes one bump (10 s). A breeze gathers dew from either orbit (8 s).
- **Easy mode.** Slower, fewer rocks, the can refills itself, bumps never end the trip, and it finishes after five planets.
- **Rewards.** 24 planets to grow, 14 missions, 6 cans bought with dew.

## Fair by design
Speed is constant around a planet, so the game knows exactly when you will meet each rock. Stretches are built around a route that works, and the tests check the result with code that does not know that route:
- a solver tries every possible tap time and finds perfect laps (no bump, every bed watered) on each planet it is given;
- a pilot that sees only what is on screen flies 12 planets without a bump, and copes with 100 ms of timing error;
- nothing can be met before it has been visible, and rocks that hop between orbits settle over a second before you reach them.

## Run it
```bash
npm install
npm run check          # types, lint and tests (the fairness tests take about a minute)
npx expo run:android   # needs Android Studio, or use a development build
```

## Structure
- `src/engine` – pure rules: `config` (tuning), `game` (flight, layout, scoring), `planets` (the 24 looks), `meta` (missions, cans, payouts)
- `src/game/GameView.tsx` – draws and runs the game on the UI thread
- `src/app` – screens (Expo Router); `src/ui`, `src/state`, `src/storage`, `src/audio` – art and design kit, app state, saving, sound
- `__tests__/helpers/pilot.ts` – the pilot and the solver
- `scripts` – generate every sound, the music, the icons and the store graphic

Engine functions are worklets: helpers must be defined above the functions that call them.

## Android release
```bash
npx eas-cli@latest build -p android --profile preview      # APK to install and try
npx eas-cli@latest build -p android --profile production   # signed AAB for Google Play
```
EAS keeps the signing key; never commit a keystore. See `docs/RELEASE.md`.

## Licences
Code: no licence chosen yet (owner to decide). Art, sounds and music are original to this project. Fonts: Righteous and Figtree (SIL Open Font License).
