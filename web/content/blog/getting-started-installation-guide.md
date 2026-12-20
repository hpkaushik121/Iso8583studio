---
title: "Getting Started: How to Install ISO8583Studio on Windows, macOS, and Linux"
description: "Step-by-step install for ISO8583Studio on Windows, Mac, and Linux: downloads, first launch, permissions, and a quick UI tour."
date: "2025-01-20"
updated: "2026-12-17"
tags: [installation, cross-platform, desktop app, ISO8583Studio, setup]
category: "Getting Started"
author: "Sourabh Kaushik"
read_time: "5 min read"
tools: [/tools/app]
---

ISO8583Studio is a free, open-source (AGPL v3) desktop app for payment testing: host, HSM, HSM console, POS and APDU simulators plus calculators for EMV, cryptography and keys. This guide installs version **1.0.18** on Windows, macOS or Linux, verifies the download, and gets you to a first useful result. Everything below comes from the [download page](/download), which always offers the current installers.

## Which file to download

| System | File | Size | Requirements |
|---|---|---|---|
| Windows | `ISO8583Studio-1.0.18.exe` | about 250 MB | Windows 10 or later, 64-bit |
| macOS, Apple silicon (M1 and later) | `ISO8583Studio-1.0.18-arm64.dmg` | about 270 MB | macOS 10.14 or later |
| macOS, Intel (also runs on Apple silicon) | `ISO8583Studio-1.0.18.dmg` | about 270 MB | macOS 10.14 or later |
| Debian, Ubuntu and derivatives (amd64) | `ISO8583Studio-1.0.18.deb` | about 230 MB | 64-bit x86 |

The Java runtime is bundled, so nothing else needs installing. Plan for 512 MB of free memory (2 GB if you run load tests) and about 100 MB of disk once installed.

On a Mac with Apple silicon, take the arm64 build: it runs natively and starts faster. The Intel build also works there, through Rosetta.

## Worked example: verify the download

The download page lists a SHA-256 checksum for each installer. Checking it confirms the file arrived complete and is the published one. The values below are for 1.0.18 and serve as the example; every release has its own, so compare against the table on the [download page](/download) for the version you downloaded.

| File | SHA-256 |
|---|---|
| `ISO8583Studio-1.0.18.exe` | `8a0c9e4e8909bc62791da47cead8da8654d7db7decaf4da82e51d64a0146fcd1` |
| `ISO8583Studio-1.0.18.dmg` | `39ba0a33dc3aa9c7e788bfe4394d94bc47bf8bbf407b391df7de5603aa5af919` |
| `ISO8583Studio-1.0.18-arm64.dmg` | `6ad8ccdab4b5f4d60d8c6416f565e750aa6f52cd3baedf6a257bf1e9341247ba` |
| `ISO8583Studio-1.0.18.deb` | `227ae6b2b91eb2407ffd0d81238eb79208833ea575d1a6a696fee45262bc7de7` |

**Windows (PowerShell):**

```powershell
Get-FileHash .\ISO8583Studio-1.0.18.exe -Algorithm SHA256
```

```text
Algorithm  Hash                                                              Path
---------  ----                                                              ----
SHA256     8A0C9E4E8909BC62791DA47CEAD8DA8654D7DB7DECAF4DA82E51D64A0146FCD1  C:\Users\...\ISO8583Studio-1.0.18.exe
```

PowerShell prints the hash in capitals; compare it ignoring case.

**macOS (Terminal):**

```bash
shasum -a 256 ~/Downloads/ISO8583Studio-1.0.18-arm64.dmg
```

```text
6ad8ccdab4b5f4d60d8c6416f565e750aa6f52cd3baedf6a257bf1e9341247ba  /Users/you/Downloads/ISO8583Studio-1.0.18-arm64.dmg
```

**Linux:**

```bash
echo "227ae6b2b91eb2407ffd0d81238eb79208833ea575d1a6a696fee45262bc7de7  ISO8583Studio-1.0.18.deb" | sha256sum -c
```

```text
ISO8583Studio-1.0.18.deb: OK
```

If the hash does not match, delete the file and download it again. Do not install a file whose checksum fails.

## Windows

1. Run `ISO8583Studio-1.0.18.exe` and follow the installer.
2. The installer is not code-signed, so SmartScreen may show "Windows protected your PC". Click **More info**, check the file name, then **Run anyway**.
3. Start ISO8583Studio from the Start menu.
4. The first time you start a simulator that listens on a port, Windows Firewall asks whether to allow it. Allow it on private networks if terminals or other machines on your network will connect; for tests on the same machine it does not matter.

## macOS

1. Open the `.dmg` and drag **ISO8583Studio** into **Applications**.
2. The app is not notarized, so the first launch is blocked by Gatekeeper. Either right-click the app in Applications and choose **Open**, then **Open** again in the dialog, or try to open it once and then go to **System Settings → Privacy & Security** and click **Open Anyway**.
3. After the first launch it opens normally.
4. If you save or load files in Desktop or Documents, macOS asks for folder access the first time. Allow it for the folders you use.

## Linux

On Debian, Ubuntu and derivatives:

```bash
sudo dpkg -i ISO8583Studio-1.0.18.deb
```

If `dpkg` reports missing dependencies, run `sudo apt-get install -f` to fetch them. The app then appears in your application menu.

For other distributions (Fedora, Arch and others) there is no package yet. Build from source with JDK 17 or later:

```bash
git clone https://github.com/hpkaushik121/Iso8583studio.git
cd Iso8583studio
./gradlew run                          # run directly
./gradlew :composeApp:packageDeb       # or build a package
```

## First launch

The first time the app starts, it asks **Share anonymous usage analytics?** It lists what would be reported (which tools you open, success or failure of calculations, app and OS version, approximate location, a random device ID) and what is never collected: card numbers, PINs, keys, cryptograms, message contents, hostnames or file paths. Choose **Enable analytics** or **No thanks**. You can change it later under **Settings**.

The home screen groups the tools into **Payment Simulators**, **EMV & Card Tools**, **Cryptographic Tools**, **Key Management**, **Payment Utilities** and **Data Converters**, with a search box. Tools open in tabs, so you can keep a simulator running while you use a calculator next to it.

## A first useful result in five minutes

Pick the one that matches your work:

- **Integrating a terminal or switch:** open **Host Simulator**, create a configuration in Server mode on a free port, add a 0200 rule and point your client at it. The [setup guide](/blogs/host-simulator-setup-guide) gives the exact settings and a test message.
- **Calling an HSM:** open **HSM Simulator**, start it on port 8080, generate an LMK on **Key Management**, and send `0000NO00`. The [HSM introduction](/blogs/hsm-simulator-introduction) decodes the reply.
- **Chip cards:** open **APDU Simulator** with the built-in Visa test profile in loopback mode and send a SELECT. See [APDU commands](/blogs/apdu-simulator-smart-card-commands).
- **Just a calculation:** many of the calculators also run in the browser at [/tools/app](/tools/app), for example the [bitmap calculator](/tools/app/bitmap-calculator) or the [PIN block calculator](/tools/app/pin-block-calculator), with no install.

## Updating

Download the new installer from the [download page](/download) and install it over the old version. On Linux, `sudo dpkg -i` with the new `.deb` upgrades in place. Before upgrading, export any simulator configurations you care about from their configuration lists, so you have a copy.

## Common mistakes

- **Intel `.dmg` on an Apple silicon Mac by accident.** It works, but slower; use the arm64 build.
- **Skipping the checksum.** A truncated download can install and then fail in odd ways.
- **Dismissing the firewall prompt on Windows.** Remote clients then cannot connect to simulators. Allow the app in Windows Defender Firewall settings.
- **Expecting an AppImage or RPM.** Only a `.deb` is published for Linux; other distributions build from source.
- **Using real card data or production keys.** The simulators log clear values for debugging. Use test data.

## FAQ

### Is ISO8583Studio free?

Yes. It is free and open source under the AGPL v3, with no account or licence key.

### Does it need internet access?

No. Simulators and calculators work offline. If you enable analytics, usage events are sent when a connection is available.

### Which Java version do I need?

None for the installers: the runtime is bundled. Building from source needs JDK 17 or later.

### Where is the version number?

The current release is shown on the [download page](/download) and in the app's About dialog. This guide covers 1.0.18.

### Can I run it on Windows on ARM or Linux on ARM?

There are no ARM installers for Windows or Linux. Building from source with a JDK for your platform may work but is not a published configuration.
