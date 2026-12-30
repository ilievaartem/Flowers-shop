#!/usr/bin/env bash
# On a slow runner the emulator's home screen can hang, and its "isn't responding" box then covers the app.
# Turn such boxes off and restart the launcher, which also closes a box that is already open.
# A crash of our own app still fails the flows: they look for its text on the screen.
set -euo pipefail
adb shell settings put global hide_error_dialogs 1
adb shell am force-stop com.google.android.apps.nexuslauncher
