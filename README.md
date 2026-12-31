# Luma

Stay in the conversation. Select a caption block and read a translation over an Android app.

[Download Luma 0.1.0 debug APK](https://github.com/Tharunkunamalla/Luma-Live-Translation-/releases/download/v0.1.0-preview.1/Luma-0.1.0-debug.apk) · Android 10+ · No sign-in or ZIP required. Open the downloaded file on the phone to install. This is a testing preview.

## Optional build archives

Open [Luma builds](https://github.com/Tharunkunamalla/Luma-Live-Translation-/actions/workflows/verify.yml) while signed in to GitHub. Select a successful run and scroll to Artifacts. Each download is a ZIP.

- **Luma-Android-debug** contains app-debug.apk and SHA256SUMS. Extract the archive, compare the APK hash with SHA256SUMS and open the APK on an Android 10+ test phone. CI builds use temporary debug keys. A different key prevents an in-place upgrade. Use a separate test device or profile to preserve existing app data.
- **Luma-site-with-APK** contains the built React website, the same APK and its generated metadata. Extract the ZIP and run `python -m http.server 4173 --bind 127.0.0.1` inside the folder containing index.html. Open [the local site](http://127.0.0.1:4173/). The download button checks the file size before appearing.
- **Luma-React** contains just the website with its interactive simulation. Without a bundled APK, both download buttons use the public preview.
- **Android-sample-screens** contains screenshots from the emulator when available. No personal screen data is used in this test.

Workflow artifacts expire. Run the build again to generate fresh archives. No Play Store or public website deployment is configured.

## Android preview

Use Android Studio, JDK 17 and SDK platform 36. Gradle needs access to Google Maven, Maven Central and the Gradle plugin portal. Open the android directory. Set ANDROID_HOME to the SDK directory or let Studio create local.properties. Use a physical Android 10+ phone with USB debugging enabled.

Windows PowerShell from the repository root

    cd android
    .\gradlew.bat testDebugUnitTest assembleDebug
    .\gradlew.bat installDebug

WSL with a Linux JDK and SDK

    cd android
    ./gradlew testDebugUnitTest assembleDebug
    adb install -r app/build/outputs/apk/debug/app-debug.apk

1. Pick a target. Try French → English first. Download models in Settings or allow the first translation to fetch them.
2. Tap Select caption area. Allow display over other apps and use Android’s sharing dialog. Prefer a single app. Only share content you have permission to process.
3. Open your player and enable subtitles. Tap Select area, then draw or adjust the rectangle on the still preview. Tap Translate.
4. Drag the language label to move the panel. Tap it to minimize. Tap the result for the original, copy, font size and shade. Scroll for long results. Keep the panel outside the source area.
5. Pause suspends new reads. Sharing remains active and a model download already handed to the SDK may continue. Use Stop to end the service. To change language, stop and start again.

## Data and compatibility

The system supplies the shared surface. The selection preview is held temporarily in RAM. During reading, Luma copies only selected pixel rows for Latin-script OCR. ML Kit identifies the language and translates on the phone. Model downloads need internet initially. English, Telugu and Hindi are targets. Telugu script input is outside this OCR model. A short or mixed-language phrase may require manual source selection.

No account, app server, cloud translation key, screenshot archive or persistent transcript. Target language is stored in DataStore. Android and SDK services manage permissions, telemetry and downloaded models. Copy places text on the system clipboard. Protected windows may be blank. The overlay uses FLAG_SECURE to reduce feedback. Full-screen capture can still obscure the selected pixels under the panel.

Debug builds also contain an input lab. CameraX reads the preview with zoom, torch and text freeze. Voice hands a single utterance to the system recognizer, which may send audio online. Media3 translates embedded text cues. These prototypes need device validation. Continuous speech, internal audio, camera-aligned replacement text, direct burned-in video OCR, custom Android font packaging and full subtitle-only controls remain unfinished. Release builds hide the lab.

## Website

Use Node 22.12+ and npm. In PowerShell or WSL

    cd web
    npm install
    npm run dev

For a production check

    npm run build
    npx playwright install chromium
    npm run preview -- --host 127.0.0.1 --port 4173 --strictPort

In a second shell inside web, run `npm test`. Deploy the contents of web/dist at the root of an HTTPS static site when ready. The demo is a local simulation. It cannot access your screen. The web fonts load from Google Fonts with system fallbacks. A valid bundled APK takes precedence over the public preview.

See [verification and release notes](docs/verification.md).
