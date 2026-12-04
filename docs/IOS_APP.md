# CYANIDE on iOS (TestFlight)

The iOS app is a **Capacitor 9 shell** around the web game. GitHub Actions builds it in the cloud on a macOS runner and uploads it to TestFlight. You don't need a Mac, Xcode, or any certificates or provisioning profiles in the repo.

The web game itself is not touched. `index.html` + `src/` stay exactly as they are, and https://cyanide-game.pages.dev/ deploys the same way as before. The app gets a **copy** of the shipped files at build time.

## What's where

| Path | What |
|---|---|
| `ios-app/package.json` (+ lock) | Capacitor: `@capacitor/core`, `cli`, `ios`, `haptics`, `status-bar`, `splash-screen` (Swift Package Manager, no CocoaPods) |
| `ios-app/capacitor.config.json` | appId `com.cyanidegame.game`, appName `CYANIDE`, webDir `www`, no scroll / bounce, splash + system-bar settings |
| `ios-app/ios/` | The generated Xcode project (committed). The native edits are listed below |
| `ios-app/www/` | **Staging folder (gitignored).** Holds the game copy that gets bundled. `tools/app_stage.mjs` fills it |
| `tools/app_stage.mjs` | Copies the SHIPPED game into `ios-app/www`, using the same SKIP rules as `tools/cfdeploy.mjs` (no `tools/`, `server/`, `*.md`, `images/reference`, dot / underscore paths, `ios-app/`). Adds the app-only `native.js` |
| `tools/app_art.py` | Rebuilds the app icon (1024, no alpha, from `images/icon_source.png`) and the splash (2732, `title_bg` + logo) |
| `.github/workflows/ios-testflight.yml` | The cloud build. Manual runs only |

`tools/cfdeploy.mjs` skips `ios-app/`, so none of the app shell reaches the website.

### Native touches (and why)

- **Bundled game.** No remote URL: the game runs from `capacitor://localhost` inside the app (see the App Store rule below).
- **Audio with the silent switch on.** `AppDelegate.swift` sets the `AVAudioSession` category to `.playback` with `.mixWithOthers`, so the player's own music keeps playing. `native.js` also sets WebKit's `navigator.audioSession.type = 'playback'`.
- **Fullscreen.** `App.swift` uses `.statusBarHidden(true)`, `.persistentSystemOverlays(.hidden)` (the home indicator fades out) and `.defersSystemGestures(on: .all)` (an edge swipe goes to the game first, and a second swipe reaches iOS). `Info.plist` sets `UIStatusBarHidden`, and `capacitor.config.json` sets `SystemBars.hidden`.
- **Orientation.** Portrait plus both landscapes on iPhone, all four on iPad. `UIRequiresFullScreen` is set, so the app never runs in iPad split view.
- **No bounce, no zoom.** `ios.scrollEnabled: false` and `contentInset: never`. The page's own viewport meta and gesture blockers do the rest.
- **Inline media.** Capacitor's WKWebView already sets `allowsInlineMediaPlayback = true` and `mediaTypesRequiringUserActionForPlayback = []`.
- **Haptics.** `native.js` replaces `navigator.vibrate` with Capacitor Haptics impacts (LIGHT / MEDIUM / HEAVY by duration). The game's `haptic()` (`src/09_combat.js`) already calls `navigator.vibrate` when it exists, so taps work with no game change.
- **Splash.** The native launch screen shows the CYANIDE logo over the darkened title art. `native.js` hides it once the page has loaded (6 s cap).
- **Export compliance.** `ITSAppUsesNonExemptEncryption = false`, so TestFlight doesn't ask the encryption question on every build.

## One-time setup (Colin)

1. **App Store Connect → Apps → + → New App.** Platform iOS, name CYANIDE, bundle ID `com.cyanidegame.game`, any SKU.
   - If the bundle ID isn't in the list, register it first at developer.apple.com → Certificates, IDs & Profiles → Identifiers → + → App IDs → `com.cyanidegame.game` (explicit).
   - The upload fails until this app record exists.
2. **App Store Connect → Users and Access → Integrations → App Store Connect API → Team Keys → +.**
   - Access: **Admin**. Cloud signing needs to create the cloud-managed distribution certificate and the profiles. App Manager is not enough unless it also has "Access to Cloud Managed Distribution Certificate".
   - Download the `AuthKey_XXXXXXXXXX.p8` file. Apple only lets you download it once.
3. **GitHub → colinwillow/jax → Settings → Secrets and variables → Actions → New repository secret.** Add four:

| Secret | Value |
|---|---|
| `ASC_KEY_ID` | The key's Key ID (10 characters, shown next to the key) |
| `ASC_ISSUER_ID` | The Issuer ID (a UUID, shown above the keys list) |
| `ASC_KEY_P8` | The **whole contents** of the `.p8` file, including the `-----BEGIN PRIVATE KEY-----` / `-----END PRIVATE KEY-----` lines |
| `APPLE_TEAM_ID` | Your 10-character Team ID (developer.apple.com → Membership) |

## Running a TestFlight build

GitHub → **Actions** tab → **iOS TestFlight** → **Run workflow** → Run.

- **What it does.** Checks the secrets (it fails in seconds, naming any missing ones), runs `npm ci`, stages the game, runs `cap sync`, archives with automatic cloud signing, then exports and uploads to App Store Connect.
- **Time.** About 10–15 minutes on the runner. Apple's processing takes another 5–30 minutes before the build appears in TestFlight.
- **Version.** `1.0.<game BUILD>` (read from `src/00_core.js`).
- **Build number.** The workflow's run number, so it always goes up.
- **Dry run.** Untick "Upload to TestFlight" to build and sign without uploading.
- **Installing.** In TestFlight, internal testers (you) get the build right away. Install the TestFlight app on the phone and open CYANIDE from there.
- **When a run fails.** The raw Xcode logs are attached to the run as the `xcode-logs` artifact. A worker can read the run with `gh api repos/colinwillow/jax/actions/runs/<id>/jobs` and then `.../actions/jobs/<job id>/logs`.

macOS runner minutes are billed at 10× for private repositories, which is why the workflow is manual only. It doesn't run on push.

## Local build (optional, on the Mac)

```sh
cd ios-app && npm ci && npm run sync    # stage the game + cap sync (needs Node 24+)
open ios/App/App.xcodeproj              # set your team under Signing & Capabilities, then Run on the phone
```

## Copying this to another game

1. Copy `ios-app/` (without `node_modules/` and `www/`), `tools/app_stage.mjs`, `tools/app_art.py` and `.github/workflows/ios-testflight.yml`.
2. Change the app's identity:
   - `ios-app/capacitor.config.json`: `appId`, `appName`, colours.
   - `ios-app/ios/App/App.xcodeproj/project.pbxproj`: `PRODUCT_BUNDLE_IDENTIFIER` (two places).
   - `Info.plist`: `CFBundleDisplayName`.
   - Then make a new App Store Connect app record for the new bundle ID.
3. In `app_stage.mjs`, match its `SKIP` to that game's deploy rules. Check the `index.html` anchor it injects `native.js` after, and the `haptic` comment.
4. In `app_art.py`, point it at that game's icon / title / logo art and run it.
5. In the workflow, change the `Versions` step: where the game's build number comes from (or hard-code it).
6. The four secrets are per-repository. The same API key works for every app on the team, so copy the same values into each repository.
7. Or regenerate the project from scratch: `npx cap add ios --packagemanager SPM`. This works on Linux with Node 24. Then re-apply the native edits above (`AppDelegate.swift`, `App.swift`, `Info.plist`, `LaunchScreen.storyboard`, the shared scheme in `xcshareddata/`).

## The App Store "not just a website" rule

App Review guideline **4.2 (Minimum Functionality)** rejects apps that are only a website in a wrapper. This app meets the rule in four ways:

- **The game is bundled.** All code, models, textures and audio ship inside the app and run offline, with nothing loaded from cyanide-game.pages.dev. The only network use is optional: online multiplayer, and the RAPIER physics toggle, which loads from a CDN.
- **Native touches.** Taptic haptics, a native splash, an audio session that respects how games behave, fullscreen with the home indicator hidden, and deferred edge gestures.
- **A real app icon and launch screen.** These come from the game's own art.
- **Games are judged on the experience.** A full 3D game with touch controls easily passes 4.2. The rule's risk is with thin web wrappers.

TestFlight internal testing doesn't go through App Review at all. External TestFlight testers and the App Store do.

## WKWebView gotchas to watch for

- **Audio unlock.** WebAudio still starts `suspended` until the first touch, even in an app, so the game's existing "resume on first tap" path is still needed. After a phone call or Siri, the AudioContext can come back `interrupted`: resume it on `visibilitychange` / the next touch. If sound dies after backgrounding, look here first.
- **Memory.** iOS kills the WebContent process with no warning when it goes over roughly 1–1.5 GB on most iPhones, and older devices have less. The app then shows a blank white or black view. WKWebView has no `performance.memory`, so watch texture sizes, keep the GLB count down, and dispose of what you unload. A blank screen after a big level load is almost always this. Capacitor reloads the page when the web process dies.
- **Safe areas.** `viewport-fit=cover` is already in the page, and the HUD uses `env(safe-area-inset-*)`. With the status bar hidden, the top inset is smaller than in Safari, and the landscape notch side still has an inset. Test both landscape directions.
- **Storage.** The game's `localStorage` (370+ uses) lives in the app's own WKWebView data store, separate from Safari's, so web saves don't carry into the app. iOS can evict it under storage pressure, though rarely for an installed app. Deleting the app wipes it. For saves that must survive, use `@capacitor/preferences` or a cloud save.
- **Origin.** The page origin is `capacitor://localhost`. Multiplayer WebSockets (`wss://…`) and HTTPS fetches work. Any server that checks the `Origin` header must allow `capacitor://localhost`.
- **The `fetch` + blob-module loader.** `index.html` fetches the `src/` parts and runs them from a blob URL. This works under the `capacitor://` scheme. Keep the URLs relative (`./`), and `base` keeps working.
- **Gestures.** Double-tap zoom and pinch are already blocked by the page. Long-press link previews are off (`allowsLinkPreview: false`).
- **Frame rate.** WKWebView runs `requestAnimationFrame` at 60 Hz by default. On ProMotion iPhones, 120 Hz needs `CADisableMinimumFrameDurationOnPhone = YES` in `Info.plist`. This is not set yet. It's worth trying for a smoother game, at a battery cost.
