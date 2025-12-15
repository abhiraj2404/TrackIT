---
description: How to build an Android APK for sharing
---

# Build Android APK

Follow these steps to build an APK that you can share with your friends.

1.  **Install EAS CLI** (if not already installed):
    ```bash
    npm install -g eas-cli
    ```

2.  **Login to Expo**:
    ```bash
    eas login
    ```

3.  **Configure Project** (Run this once to link your project):
    ```bash
    eas build:configure
    ```
    - Select `Android` when prompted.

4.  **Build the APK**:
    ```bash
    eas build -p android --profile preview
    ```

5.  **Download**:
    - Wait for the build to finish.
    - Expo will provide a link to download the `.apk` file.
    - You can send this file to your friends!
