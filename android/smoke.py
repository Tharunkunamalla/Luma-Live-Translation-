"""Smoke test on a fresh CI emulator using only synthetic sample captions."""
import pathlib
import re
import subprocess
import time
import xml.etree.ElementTree as ET

def adb(*args):
    return subprocess.check_output(["adb", *args], timeout=25)

def find(label, scroll=False):
    for attempt in range(7):
        try:
            adb("shell", "uiautomator", "dump", "/sdcard/luma.xml")
            root = ET.fromstring(adb("exec-out", "cat", "/sdcard/luma.xml"))
            for node in root.iter("node"):
                if label in node.get("text", ""):
                    print("Found", label)
                    return [int(x) for x in re.findall(r"\d+", node.get("bounds"))]
        except (ET.ParseError, subprocess.CalledProcessError):
            pass
        if scroll and attempt >= 1:
            adb("shell", "input", "swipe", "500", "1500", "500", "480", "460")
        time.sleep(1)
    raise AssertionError("Missing " + label)

def tap(label, scroll=False):
    left, top, right, bottom = find(label, scroll)
    adb("shell", "input", "tap", str((left+right)//2), str((top+bottom)//2))

def shot(name):
    pathlib.Path(name+".png").write_bytes(adb("exec-out", "screencap", "-p"))

adb("install", "-r", "apk/app-debug.apk")
adb("shell", "wm", "size", "1080x2200")
adb("shell", "wm", "density", "380")
adb("shell", "am", "start", "-W", "-n", "app.luma.lens/.MainActivity")
find("Caption lens")
shot("home")
tap("Try a sample", True)
find("The last train leaves at midnight.")
shot("sample")
tap("Done")
tap("Settings & offline languages", True)
find("Reset preferences", True)
tap("Reset preferences")
find("Settings & offline languages", True)
