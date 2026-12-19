import { app, ipcMain, screen, BrowserWindow } from "electron";
import path from "path";

import getWindowNumber from "./api/getWindowNumber";
import collectSystemInformation from "./api/collectSystemInformation";
import collectLiveSystemData from "./api/collectLiveSystemData";
import getCurrentlyPlayingGame from "./api/getCurrentlyPlayingGame";
import { allUIScreensConnected, moveToUIScreen, UI_SCREENS, UIScreen } from "./displays";
import { closeRGBController } from "./rgbController";
import { startSensorReader, stopSensorReader } from "./sensors";
import { getPrintStatus, startPrinterReader, stopPrinterReader } from "./printer";

// Load printer settings from .env.
try {
    process.loadEnvFile(path.join(app.getAppPath(), ".env"));
} catch {
    console.log("No .env file found");
}

interface WindowInformation {
    window: BrowserWindow;
    windowNumber: number;
}

export const windows: WindowInformation[] = [];

/** Set by vite-plugin-electron while running `npm run dev`. */
const devServerUrl = process.env.VITE_DEV_SERVER_URL;

const createWindow = (uiScreen: UIScreen) => {
    const window = new BrowserWindow({
        show: false,
        autoHideMenuBar: true,
        skipTaskbar: !devServerUrl,
        backgroundColor: "#121212",
        webPreferences: { preload: path.join(__dirname, "preload.js") }
    });

    window.once("ready-to-show", async () => {
        await moveToUIScreen(window, uiScreen);
        window.show();
    });

    if (devServerUrl) {
        window.loadURL(devServerUrl);
    } else {
        window.loadFile(path.join(__dirname, "..", "index.html"));
    }

    const windowInformation = { window, windowNumber: uiScreen.windowNumber };
    windows.push(windowInformation);
    window.on("closed", () => windows.splice(windows.indexOf(windowInformation), 1));
};

const moveAllWindows = () => {
    windows.forEach(({ window, windowNumber }) => {
        const uiScreen = UI_SCREENS.find((uiScreen) => uiScreen.windowNumber === windowNumber)!;
        moveToUIScreen(window, uiScreen);
    });
};

/** After boot the UI screens can show up a few seconds after the app starts. */
const waitForUIScreens = async (timeoutInSeconds: number) => {
    for (let second = 0; second < timeoutInSeconds && !allUIScreensConnected(); second++) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
};

if (!app.requestSingleInstanceLock()) {
    app.quit();
}

app.on("ready", async () => {
    ipcMain.handle("getWindowNumber", getWindowNumber);
    ipcMain.handle("collectSystemInformation", collectSystemInformation);
    ipcMain.handle("collectLiveSystemData", collectLiveSystemData);
    ipcMain.handle("getCurrentlyPlayingGame", getCurrentlyPlayingGame);
    ipcMain.handle("getPrintStatus", getPrintStatus);

    startSensorReader();
    startPrinterReader();
    await waitForUIScreens(30);
    UI_SCREENS.forEach(createWindow);

    let moveTimeout: NodeJS.Timeout | undefined;
    const moveAllWindowsSoon = () => {
        clearTimeout(moveTimeout);
        moveTimeout = setTimeout(moveAllWindows, 1000);
    };
    screen.on("display-added", moveAllWindowsSoon);
    screen.on("display-removed", moveAllWindowsSoon);
    screen.on("display-metrics-changed", moveAllWindowsSoon);
});

app.on("window-all-closed", () => {
    app.quit();
    closeRGBController();
    stopSensorReader();
    stopPrinterReader();
});
app.on("activate", () => {
    if (windows.length === 0) {
        UI_SCREENS.forEach(createWindow);
    }
});
