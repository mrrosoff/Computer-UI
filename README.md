# Computer-UI

### A Custom UI (Or Two) For My Computer

## About Project

This repository contains the source code for some custom electron windows showcasing system stats on my computer. I have wired two displays up through motherboard power and run them off of the main graphics card. They are then mounted to my case. Reach out to me for more details on how you can set this up for your project.

## Installation

Install [Open Hardware Monitor](https://openhardwaremonitor.org/) and [OpenRGB](https://openrgb.org/) (with its SDK server running), then copy `.env.example` to `.env`.

To show 3D print progress, fill in the `PRINTER_*` values in `.env` with your Bambu Lab printer's IP address, serial number and access code.

```bash
npm install
npm run dev     # Development, with hot reload
npm run build   # Production build
npm start       # Run the production build
```

## Running At Startup

Schedule `startup/windowsStartup.ps1` with Task Scheduler at logon, using `powershell.exe` with the arguments `-WindowStyle Hidden -ExecutionPolicy Bypass -File C:\path\to\Computer-UI\startup\windowsStartup.ps1`. It builds the app, then starts it. Output is logged to `%LOCALAPPDATA%\Computer-UI\computer-ui.log`.

## Displays

Window one goes to the 800x480 screen and window two to the 1024x600 screen (see `electron/displays.ts`), so where the screens sit in Windows Display Settings does not matter. If a screen is missing, its window opens on the main monitor instead.
