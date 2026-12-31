# Verification

## Verified preview

[Build 52945524472](https://github.com/Tharunkunamalla/-Luma-Live-Translation-Anywhere./actions/runs/52945524472) passed all four jobs on 31 December 2026.

- Android compiled debug and release Kotlin, passed the caption unit tests, assembled the debug APK and verified its signature. The tests exercise crop bounds, corrections, duplicates, brief gaps, revision changes, sustained updates and translation cache keys.
- The Android 14 emulator installed the APK, opened Caption lens, displayed the static French to English sample, opened Settings and reset preferences. This does not verify OCR or translation over another app.
- A fresh npm install, TypeScript, Vite and Chromium passed. The site was checked at 360, 768 and 1440 pixels with Telugu selection, resizing, pointer and keyboard movement, playback controls, reset, FAQ and the pending state. External fonts were blocked in the browser tests.
- The packaging job served the built site locally, fetched its generated release manifest, downloaded the APK over HTTP and compared every byte with the Android job output. The APK hash for this specific run is `187da30b67d5ef9c6e0ffb4d30615188eb9933eba4e3cd4a31f29e5549309ef5`. New builds can differ.

## Before release

1. Run the builds in the README on a connected development machine. Check permission denial, settings return, screen-off, revocation, missing models, no network and process termination.
2. On Android 10 and Android 14+, test full display and single app where available. Rotate, resize, change font scale and use split screen. Select the same caption using presets and custom handles. Confirm no overlay text returns to the reader.
3. Play a changing French subtitle. Verify rolling corrections, manual source, Hebrew or Telugu output layout, changing languages after stop, pause during model download and no stale output on resume. Test static pages, dark frames and protected content. Check for frame starvation, thermal load and leaks during sustained use.
4. Verify notification Stop and overlay Stop independently. Check the debug lab only with consent. Ensure camera and player are released on exit. Confirm release manifests have no camera or microphone permission.
5. Use Android Studio Generate Signed Bundle / APK. Store the keystore and credentials outside the repository. Back up the signing key securely. Verify the signing certificate using apksigner verify --print-certs and compare with your trusted fingerprint. Test the APK before preparing downloads.
6. Compute SHA-256 with Get-FileHash or sha256sum. From web run `node prepare-release.mjs /path/to/verified.apk 0.1.0-beta VERIFIED_SHA256` with the actual path, version and checksum. Use the debug suffix for debug builds. The script checks the digest and package structure. Signing and version checks are the release operator’s responsibility.
7. Rebuild the site. Serve the APK and release.json together over HTTPS. Compare the downloaded bytes and SHA-256 with the manifest and test installation. Keep release.json null for an unavailable build. No public distribution URL or QR code is configured.
