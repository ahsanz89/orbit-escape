# Release checklist

Google's requirements were checked for this set of games on 22 December 2026. Check again before submitting.

| Requirement | Status |
|---|---|
| Target Android 16 (API 36), required for new apps since 31 Aug 2026 ([source](https://support.google.com/googleplay/android-developer/answer/11926878)) | React Native 0.88 defaults to 36; confirm in the built bundle |
| Signed AAB | Not built yet |
| Icon 512×512, feature graphic 1024×500, screenshots ([source](https://support.google.com/googleplay/android-developer/answer/9866151)) | In `design/store`. Screenshots come from the real game code running in a browser with sample progress; retake them on a phone |
| Families policy, because children are part of the audience ([source](https://support.google.com/googleplay/android-developer/answer/9893335)) | No ads, analytics or identifiers today. Any future ads must come from a Families self-certified SDK and must not be personalised |
| Privacy policy URL | https://ahsanz89.github.io/games-legal/bloomaround.html (also linked in Settings) |
| Data safety | Draft below |
| Content rating, target age groups, ads declaration | Owner confirms in Play Console |
| Closed test: 12 testers for 14 days in a row, only for personal accounts created after 13 Nov 2023 ([source](https://support.google.com/googleplay/android-developer/answer/14151465)) | Depends on the account |
| Public release | Only with the owner's explicit approval |

**Data safety draft:** no data collected, no data shared. The app makes no network requests. Progress is saved only in app storage (Android's own backup may copy it to the player's Google account).

**Name:** our search found no game called Bloomaround; that is not a trademark check. The application ID is `com.bloomaround.game` and can never change after the first upload, so decide on it before then.

## Store listing draft
- **Title:** Bloomaround: Planet Garden
- **Short description:** Fly a little watering can around bare planets and make them bloom.
- **Full description:**
  Spout is a watering can with leaves for wings, and there are 24 bare little planets to garden.
  Spout circles on its own. You choose the orbit, with one tap. Fly low to water the beds. Fly high to collect dew and refill. Mind the sleepy rocks that drift through both.
  Every lap makes the planet greener. Water each bed three times and the whole planet blooms, then joins your garden galaxy for good.
  For everyone: a tutorial you fly rather than read, and an Easy mode that never ends early because of a bump. For high scorers: three-star planets, watering chains, close calls, and a flight that gets faster with each planet.
  Collect dew to fly as a ladybird, a moonlight can and more.
  No ads. No account. Plays offline.
- **Category:** Arcade

## Manual check on a phone
- [ ] A new player collects dew within 10 seconds and finishes the tutorial in about a minute
- [ ] A tap changes orbit at once; play stays smooth for three minutes on a low or mid-range phone, with 5 or more rocks in view
- [ ] A child of about 5 can finish a planet on Easy
- [ ] Rocks, dew and beds are easy to tell apart in grey (system colour filter)
- [ ] Bubble takes one bump; breeze gathers dew from the low orbit; both blink before they end
- [ ] Sound, music and vibration switches each work; the music loops without a click
- [ ] "Fewer effects" stops shaking, sparkles and the turning planet on the home screen
- [ ] Back button pauses, then leaves; switching apps or locking the phone pauses; Resume counts down from 3
- [ ] "Keep going" works once; dew is not paid twice
- [ ] A finished planet is in the galaxy even if the app is closed mid-trip
- [ ] Best score, dew, cans and settings survive closing the app
- [ ] Airplane mode; large text; TalkBack on menus; phone, foldable and tablet
