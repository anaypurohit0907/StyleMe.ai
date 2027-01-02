#!/usr/bin/env python3
"""Patch onnxruntime-react-native's JSI helper CMake for 16 KB page alignment.

T-417 (2027-01-02): byte-level audit of the Play AAB showed
`libonnxruntimejsihelper.so` (onnxruntime-react-native 1.23.2) has LOAD
segments aligned 0x1000 (4 KB), while Google Play requires 16 KB page support
for apps targeting API 35+. The library's CMakeLists.txt sets no linker page
size; append `-Wl,-z,max-page-size=16384` to its target so the built .so gets
0x4000 LOAD alignment (all other 37 bundled libs already are).

Runs in CI after `npm ci`, before Gradle builds (idempotent; marker-guarded).
"""
from __future__ import annotations

import sys
from pathlib import Path

HERE = Path(__file__).resolve()
CANDIDATES = [
    HERE.parent.parent / "node_modules" / "onnxruntime-react-native" / "android" / "CMakeLists.txt",
    HERE.parent.parent.parent.parent / "node_modules" / "onnxruntime-react-native" / "android" / "CMakeLists.txt",
]
TARGET = "onnxruntimejsihelper"
MARKER = "T-417-16kb"
SNIPPET = f"""
# {MARKER}: force 16 KB page-aligned LOAD segments (Google Play API 35+ requirement).
target_link_options({TARGET} PRIVATE "-Wl,-z,max-page-size=16384")
"""

path = next((p for p in CANDIDATES if p.exists()), None)
if path is None:
    sys.exit("patch-ort-16kb: onnxruntime-react-native/android/CMakeLists.txt not found")
src = path.read_text()
if MARKER in src:
    print(f"patch-ort-16kb: already patched ({path})")
    sys.exit(0)
if f"add_library(\n        {TARGET}" not in src and f"add_library({TARGET}" not in src and f"{TARGET}" not in src:
    sys.exit(f"patch-ort-16kb: target {TARGET} not found in {path}")
path.write_text(src.rstrip() + "\n" + SNIPPET)
print(f"patch-ort-16kb: patched {path}")
