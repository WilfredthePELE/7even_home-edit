# Room Studio validation — 18 September 2026

Implemented in the existing Supabase application. No Firebase services or credentials added. Changes are local; the web application and native builds still need deployment/release.

## Capture behavior

Open Host → Properties → the property's tour → Scan a room. Choose a room, allow camera access, stand in one spot, rotate slowly and pause. The shutter automatically captures a stable, sufficiently bright, detailed view. Subsequent captures require overlap with the last view and movement in the same direction. Stationary footage does not accumulate duplicate photos. Pause, resume, undo, reconnect, import, discard and review are available. Review after completing your sweep; at 24 views the scanner opens review automatically.

This is a horizontal panorama assembled with translation registration and feathered overlaps. It is not LiDAR, a 3D room model, unattended motorized capture, or a guaranteed seamless full-sphere 360 image. The user must move the phone. Perspective changes, nearby objects, moving people, repetitive walls and exposure changes can prevent alignment or cause visible seams. Bad overlap is rejected; every panorama must be reviewed. The progress ring counts photos, not measured degrees or room coverage.

New scans are marked with the URL fragment #projection=flat and displayed at their natural proportions. Ordinary and unmarked legacy photos are no longer falsely wrapped onto a sphere. An explicitly marked #projection=equirectangular 2:1 image uses Marzipano. Existing legacy images need their actual projection established before being marked spherical.

Nothing uploads before Save. If image upload succeeds but saving the room fails, retry reuses that upload. Closing the scanner stops tracks, including a permission request that resolves after closing. Backgrounding pauses capture. API ownership checks remain in place.

## Automated evidence

- npm test: 24 passing tests, including registration in both directions, stable capture, stationary duplicate prevention, same-direction overlap and dark/featureless/vertical-drift rejection.
- npm run test:camera against the local web app: simulated MediaStream passed through the actual video element and canvas pipeline; three views captured automatically; pause/resume; natural 1440 × 540 stitched output; preview before any upload; save failure/retry without uploading twice; permission denial; camera track cleanup after a late permission grant; mobile overflow check; guest viewer preserves panorama proportions; no uncaught browser errors.
- Desktop setup/capture/review and 390px phone setup screenshots reviewed in tests/.artifacts. Host workspace screenshot: host-room-studio.png.
- Root TypeScript and Vite/server production build passed. Vite reports an existing large shared bundle warning.
- Native Expo host TypeScript and Android Metro/Hermes export passed (2,890 modules). These are compilation/bundling checks, not a device camera test.

Browser tests use isolated API/storage fixtures and a generated camera stream. They do not write to production Supabase. To repeat: run the app on port 3018, then npm run test:camera. TEST_BASE_URL can select another preview origin.

## Device and release limits

No physical Android/iPhone camera or Flutter SDK was available here. Real-device rear-camera selection, autofocus, exposure, rotation, app lifecycle, iOS permissions and panoramic seam quality are not yet certified. Live Supabase upload/persistence was not exercised with host credentials. Browser fixtures do not prove production storage configuration.

Expo host now opens the shared scanner UI and requests Android camera permission; iOS has a camera purpose string and prompts for web capture. Flutter host now declares camera access and handles Android runtime camera permission requests for its trusted origin; iOS keeps the system WebKit prompt and enables inline camera video playback. Flutter dependency resolution and builds remain unverified and require flutter pub get and device builds. Permission changes require a new native binary, and the shared scanner page requires web deployment.

Before release, use a real furnished room on Android Chrome/host app and iPhone Safari/host app: deny then allow camera; perform a complete slow turn; background/resume; review seam quality; save with authorized Supabase credentials; reopen the tour as a guest; test loss of network and retry. A genuine spherical capture requirement needs a dedicated spherical-camera/import or multi-row stitching pipeline.

Permission references: [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia), [Flutter WebViewController permissions](https://pub.dev/documentation/webview_flutter/latest/webview_flutter/WebViewController/WebViewController.html), [permission_handler](https://pub.dev/packages/permission_handler).
