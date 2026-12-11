import { BrowserWindow, Display, screen } from "electron";

export interface UIScreen {
    windowNumber: number;
    width: number;
    height: number;
}

export const UI_SCREENS: UIScreen[] = [
    { windowNumber: 1, width: 800, height: 480 },
    { windowNumber: 2, width: 1024, height: 600 }
];

/**
 * Electron reports display sizes in scaled pixels, so this converts back to the panel's real
 * resolution.
 */
const getResolution = (display: Display) => ({
    width: Math.round(display.size.width * display.scaleFactor),
    height: Math.round(display.size.height * display.scaleFactor)
});

const isUIScreen = (display: Display, uiScreen: UIScreen) => {
    const { width, height } = getResolution(display);
    const isLandscape = width === uiScreen.width && height === uiScreen.height;
    const isPortrait = width === uiScreen.height && height === uiScreen.width;
    return isLandscape || isPortrait;
};

export const findDisplayFor = (uiScreen: UIScreen) => {
    return screen.getAllDisplays().find((display) => isUIScreen(display, uiScreen));
};

export const allUIScreensConnected = () => UI_SCREENS.every(findDisplayFor);

const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

/**
 * Shows the window full screen on its UI screen. When that screen is not connected the window
 * opens at its normal size in the middle of the main monitor instead.
 *
 * Windows ignores moves while a window is full screen, and moving between monitors with
 * different scaling can resize the window on the first setBounds call, hence the extra steps.
 */
export const moveToUIScreen = async (window: BrowserWindow, uiScreen: UIScreen) => {
    const display = findDisplayFor(uiScreen);
    const currentDisplay = screen.getDisplayMatching(window.getBounds());
    if (display && window.isFullScreen() && currentDisplay.id === display.id) {
        return;
    }

    if (window.isFullScreen()) {
        window.setFullScreen(false);
        await wait(250);
    }

    if (!display) {
        window.setSize(uiScreen.width, uiScreen.height);
        window.center();
        return;
    }

    window.setBounds(display.bounds);
    window.setBounds(display.bounds);
    await wait(250);
    window.setFullScreen(true);
};
