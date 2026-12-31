# Verification

## Local results

- Kotlin compiler and JUnit 4.13.2 ran the four standalone caption tests. They cover normalized crop bounds, corrections, duplicates, brief gaps, revision changes, sustained updates and cache key separation.
- Kotlin syntax parsing and XML checks are separate from compilation. The offline Gradle assemble attempt stopped at Android plugin resolution. The Android SDK and ML Kit artifacts were unavailable. No signed build or device test is claimed.
- TypeScript and Vite production builds passed using locally available dependency copies. A fresh npm install was unavailable. The Three.js module is deferred and exceeds the default Vite chunk warning threshold.
- Chromium exercised the built site using local asset routing and a self-contained HTML preview at 360, 768 and 1440 pixels. Checked overflow, reduced motion, Telugu selection, pointer dragging, keyboard movement and resizing, playback controls, reset, FAQ and pending download state. External fonts were blocked during testing. Touch hardware, remote hosting and an actual APK download remain untested.

## Before release

1. Run the builds in the README on a connected development machine. Check permission denial, settings return, screen-off, revocation, missing models, no network and process termination.
2. On Android 10 and Android 14+, test full display and single app where available. Rotate, resize, change font scale and use split screen. Select the same caption using presets and custom handles. Confirm no overlay text returns to the reader.
3. Play a changing French subtitle. Verify rolling corrections, manual source, Hebrew or Telugu output layout, changing languages after stop, pause during model download and no stale output on resume. Test static pages, dark frames and protected content. Check for frame starvation, thermal load and leaks during sustained use.
4. Verify notification Stop and overlay Stop independently. Check the debug lab only with consent. Ensure camera and player are released on exit. Confirm release manifests have no camera or microphone permission.
5. Use Android Studio Generate Signed Bundle / APK. Store the keystore and credentials outside the repository. Back up the signing key securely. Verify the signing certificate using apksigner verify --print-certs and compare with your trusted fingerprint. Test the APK before preparing downloads.
6. Compute SHA-256 with Get-FileHash or sha256sum. From web run `node prepare-release.mjs /path/to/verified.apk 0.1.0-beta VERIFIED_SHA256` with the actual path, version and checksum. Use the debug suffix for debug builds. The script checks the digest and package structure. Signing and version checks are the release operator’s responsibility.
7. Rebuild the site. Serve the APK and release.json together over HTTPS. Compare the downloaded bytes and SHA-256 with the manifest and test installation. Keep release.json null for an unavailable build. No public distribution URL or QR code is configured.
