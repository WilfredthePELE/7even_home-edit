# Android packages for the rebuilt web app

This project creates two standalone, locally signed APKs from the current root dist web build. The user and host flavors bundle the same tested HTML/CSS/JavaScript and open / and /host/login respectively. They do not need Expo Go or Metro.

The embedded content uses the existing HTTPS origin https://7even-homes-beta.vercel.app. Only bundled UI files are intercepted; /api requests go to the existing server. The local server on port 3019 is not exposed or used by the phone. Deploying backend updates remains separate: the currently deployed catalog lacks the new pagination response, and local booking/payment migration fixes are not published by creating an APK.

Packages: com.sevenhomes.web.user and com.sevenhomes.web.host. These are separate from the previous React Native/Flutter packages. Android 8 or newer and an up-to-date Android System WebView are required. Camera access is prompted at runtime and limited to the app origin. File selection uses the system picker. No JavaScript/native bridge, unrestricted file access, mixed HTTP content or SSL bypass is enabled.

Build: rebuild the root web app, then run Gradle 8.8 with JDK 17 from this directory: assembleUserRelease assembleHostRelease. Android SDK platform 34 and build-tools 34.0.0 are required. The preBuild task copies only web assets from the root dist folder; server code and environment files are excluded.

Preserve sevenhomes-local.jks and signing.properties securely for future updates. Both are ignored by Git; this entire wrapper directory is excluded from EAS upload. Do not publish these signing files or regenerate the key for updates of these package IDs.

Cloud Expo builds were attempted using the configured projects but rejected because the account's monthly Android allowance was exhausted. This native WebView wrapper was built locally as an alternative for the requested web app. The existing React Native and Flutter projects were not replaced.

Physical device camera behavior and end-to-end production payments are not certified by packaging/signature checks. See ../../GLOBAL_READINESS_REPORT.md and ../../CAMERA_REPORT.md for web/backend validation boundaries.
