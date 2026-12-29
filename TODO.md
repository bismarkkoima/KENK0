# Kenko: steps to version 1

Status: **approved, in progress** on the `v1-liquid-glass` branch.

**Version 1 means:** the current features work reliably on a real phone, the app has the liquid
glass look, and a production build is ready to submit to the stores.

**Design target:** `../COMPARISOn/WhatsApp Image 2026-12-29 at 16.00.03.jpeg`
**Current look:** `../COMPARISOn/WhatsApp Image 2026-12-29 at 15.57.13.jpeg`

Each step is meant to be one small commit. Items marked (code) were found by reading the code and
still need to be reproduced on a phone before fixing.

## A. Get a solid base

- [x] 1. Install Node.js 22.13+ and the Microsoft Visual C++ x64 runtime on this PC. Lint can't
      run without the C++ runtime.
- [x] 2. Update Expo packages to the SDK 58 patch versions (`npx expo install --fix`; 27 are
      behind), then re-run typecheck, lint, expo-doctor and all three bundles.
- [x] 3. Review the `npm audit` findings and apply fixes that don't break Expo.

## B. Liquid glass look

- [x] 4. Add `@shopify/react-native-skia` (included in Expo Go). Build one prototype: the Daily
      boost tile with wavy edge, bright rim, inner refraction and bubbles. **Check it on your
      phone and agree on the look before continuing.**
- [x] 5. New background: deep green water with soft light patterns and a few bubbles.
- [x] 6. Turn the prototype into a shared glass surface and use it in `Tile` and `Card`.
- [x] 7. Glass orbs (fire, food, water...) and droplet-shaped icons for steps, minutes, calories.
- [x] 8. Glass-tube activity rings.
- [x] 9. Glass category bar, buttons, chips and header icons.
- [x] 10. Glass bottom tab bar with the wavy top edge. The native tab bar can't take this shape,
      so it needs a custom one.
- [x] 11. Gradient glass text for the wordmark, greeting and quote; body text stays plain.
- [x] 12. Apply it to the other screens: Activity, Food, Mind, Trends, Health, Settings, modals,
      workout timer and meditation player.
- [x] 13. Design the light-mode version (the target only shows dark).
- [ ] 14. Check text contrast, "reduce motion" and scrolling speed on your Android phone. Use a
      simpler static glass where it is slow.

## C. Fix what can lose data or break

- [x] 15. Save a running workout as it goes, so closing the app doesn't lose it (code).
- [x] 16. Ask before Discard, and handle Android's back button during a workout (code).
- [x] 17. Make tapping the live workout notification return to that workout. It carries a link
      that nothing handles (code).
- [x] 18. Meditation: keep the screen on and use real timestamps, so the timer doesn't stall when
      the phone locks (code).
- [x] 19. Food search: retry and show a clear message when Open Food Facts is busy (3 of 5 test
      searches returned error 503).
- [x] 20. Bring back undo for water. The function exists but no screen uses it.
- [x] 21. Reschedule reminders after restoring a backup or transferring phones (code).
- [x] 22. Warn before saving the profile replaces goals set by hand (code).
- [x] 23. Samsung import: a non-numeric date stops the whole import; skip bad rows instead.
- [x] 24. Show an error with a retry when a screen's data fails to load, instead of nothing (code).

## D. Finish and test

- [ ] 25. Small text fixes: "1 steps", the extra space after the name in the greeting, and "Steps
      are recorded on iPhone" in Trends (Android counts too, while the app is open).
- [ ] 26. Show the hourly steps chart on iPhone, or remove the claim from the README.
- [ ] 27. Remove unused code (old water and mood cards) and unused packages.
- [ ] 28. Add automated tests for calories, goals, streaks, badges, importers and backup/restore,
      and run them with typecheck and lint on GitHub.
- [ ] 29. Test on real phones: camera scan, steps, reminders, live notification, speech, file
      export/import. None of these can be checked in a browser.

## E. Release

- [ ] 30. You: create an Expo account and run `eas init` (the project isn't linked yet).
- [ ] 31. Build the Android preview APK and use it for a few days.
- [ ] 32. Publish the privacy policy at a public address and take new store screenshots.
- [ ] 33. Update the README, build for production and submit. Google Play costs US$25 once; Apple
      costs US$99 a year, so iPhone can follow later.

## After version 1

- Web: opening a different Kenko address in the same tab can give a blank page, because Chrome's
  cached page still holds the database. The README lists web as preview-only.
- Live Apple Health / Health Connect sync, GPS routes, recorded meditation audio, accounts and
  cloud sync.
