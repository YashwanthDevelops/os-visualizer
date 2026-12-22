# L05 · CPU scheduling on Linux

Open [the scheduling lab](http://127.0.0.1:5173/os/practicals/L05?linux=1) with the development server running. Select the same jobs for each policy. Watch arrival order in FCFS, burst lengths in SJF, ranks in Priority and the quantum in Round Robin. Change a late arrival or shorten a burst, predict the next interval and step through the result.

Run `pnpm.cmd lab:access` from the repository root. Enter the one-hour code in Program or Terminal. Generating a fresh code replaces the previous one. Keep it private. The [browser-only practical](http://127.0.0.1:5173/os/practicals/L05) remains available without a guest.

Edit C and run it. Compare the actual intervals with the model. Try changing a printed process ID, then changing the output format. A wrong interval and an unreadable trace have different results. Save a record before editing again. Records include source, revision, diagnostics and comparison. The browser keeps up to 12 locally. Export JSON to retain a copy. Reopening a record does not execute code. Terminal sessions are temporary and separate from program runs.

## Pilot setup

The tested host uses Windows with Ubuntu-24.04 in WSL, KVM, Python 3.12, GCC 13, libc development headers, Ubuntu cron and PAM. Review the fetch and build scripts before provisioning. They use Ubuntu package metadata and local system files to create a private cache under `/var/cache/os-visualizer-l05`. Run from the repository root after installing project dependencies.

```powershell
wsl.exe -d Ubuntu-24.04 -u root -- python3 services/runner/fetch.py
wsl.exe -d Ubuntu-24.04 -u root -- python3 services/runner/build.py
pnpm.cmd dev
```

Rebuild after guest or runner changes. Use a second shell for the access command. Keep the server on loopback. The static build has no execution service. This single-user pilot needs deployment review before classroom or remote use.

## Execution limits

The development gateway checks origin and L05 access. A separate runner verifies the image and launches a fresh QEMU guest with one virtual CPU, 1 GiB RAM, no network, no shared host directory and no persistent disk. Student programs and the terminal run unprivileged inside the guest. One session can run at a time for up to 180 seconds. Compilation has 10 seconds and execution has 3 seconds with a 64 KiB output cap. Disconnecting ends the guest.

## Advanced practical trials

The shared test image used a 90.8 MiB initramfs. Four local starts took 3.1–5.7 seconds. Each new guest started clean. These measurements apply to the pilot host only.

| Practical | Animated preview | Execution trial |
| --- | --- | --- |
| L12 | Installer media and destination disk | Needs installer media and a disposable writable disk for reboot tests. |
| L13 | Clock and backup timestamp | Ubuntu cron ran a student startup job on two fresh boots. Scheduled backup and shutdown remain unverified. |
| L14 | Module and kernel | Matching kernel headers are missing. Module loading remains untested. |
| L15 | Source, spec and RPM package | The image includes an RPM applet. Offline build dependencies and rpmbuild are missing. |

## Verification

Run the following sequentially with the development server running, a fresh access code and no open lab session. Browser tests require Python Playwright and Chromium.

```powershell
pnpm.cmd check
wsl.exe -d Ubuntu-24.04 -- python3 tests/runner_failures.py
python tests/linux_guest.py
node tests/linux.mjs
python tests/linux_ui.py
python tests/student.py
```
