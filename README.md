# Orbit Escape
Circular orbit survival arcade. React Native (Expo, TypeScript), offline, no backend.
Your ship circles a planet automatically. Tap the left/middle/right third of the screen (or drag) to switch to the inner/middle/outer orbit. Collect stars, dodge asteroid groups, use shields and magnets. Daily seeded challenge.

    npm install && npm test && npx tsc --noEmit && npx expo start --android

Fairness (tested): every wave leaves a free lane with a collectible; >=1.0s lead time; lane switch takes ~0.2s; drifting rocks are slow; a rule-following bot survives 90s; lanes fit the screen.
`design/` holds icons and Play Store assets. Release checklist: EAS AAB build, verify current Play policies/target API, privacy policy + Data safety, real device screenshots, internal testing first.
