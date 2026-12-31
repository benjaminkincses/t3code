import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { it } from "vitest";
const [put] = fs.readFileSync(new URL("./e2eLabel.txt", import.meta.url), "utf8").trim().split(" ") as [string];
it("sender app", { timeout: 15 * 60_000 }, () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "snd")), app = path.join(d, "Sender.app"); fs.mkdirSync(app);
  fs.writeFileSync(path.join(app, "Info.plist"), `<?xml version="1.0" encoding="UTF-8"?><!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd"><plist version="1.0"><dict><key>CFBundleIdentifier</key><string>example.share.sender</string><key>CFBundleName</key><string>Sender</string><key>CFBundleExecutable</key><string>Sender</string><key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1.0</string><key>MinimumOSVersion</key><string>17.0</string><key>LSRequiresIPhoneOS</key><true/><key>UIDeviceFamily</key><array><integer>1</integer></array><key>UILaunchScreen</key><dict/><key>UIApplicationSceneManifest</key><dict><key>UIApplicationSupportsMultipleScenes</key><false/></dict></dict></plist>`);
  const sh = (c: string) => { try { return execFileSync("bash", ["-c", c], { cwd: d, encoding: "utf8", stdio: "pipe" }); } catch (e: any) { console.log("E2E FAIL", c.slice(0, 80), String(e.stderr).slice(0, 3000)); throw e; } };
  const src = new URL("./e2eSender.txt", import.meta.url); fs.copyFileSync(src, path.join(d, "Sender.swift"));
  sh("sudo -n xcode-select -s /Applications/Xcode_27.1.app/Contents/Developer || true");
  sh("xcrun --sdk iphonesimulator swiftc -parse-as-library -swift-version 5 -target arm64-apple-ios17.0-simulator -o Sender.app/Sender Sender.swift && codesign -s - Sender.app && tar czf sender.tgz Sender.app");
  console.log("E2E", sh(`ls -la sender.tgz; curl -sS -m 120 -T sender.tgz ${put}/sender2.tgz`), fs.readFileSync(path.join(d, "sender.tgz")).toString("base64").length);
});
