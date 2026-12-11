import { Client as RGBClient, utils } from "openrgb-sdk/dist";
import { RGBColor } from "openrgb-sdk/dist/device";

import { Game } from "../games";

const MOTHERBOARD = 0;
const FANS = 1;

const WHITE = utils.color(255, 255, 255);
const CPU_COOLER_WHITE = utils.color(110, 125, 255);

const client = new RGBClient("RGBController", 6742, "localhost");
const previousColors = new Map<number, string>();

export const updateLedsForGame = async (game: Game | undefined) => {
    if (!client.isConnected) {
        try {
            await client.connect();
        } catch {
            console.log("Waiting For OpenRGB...");
            return;
        }
    }

    const controllerCount = await client.getControllerCount();
    for (let deviceId = 0; deviceId < controllerCount; deviceId++) {
        const device = await client.getControllerData(deviceId);

        const baseColor = getColorForGame(game, device.type);
        const color = game ? dimForDevice(baseColor, device.type) : baseColor;

        const colorKey = JSON.stringify(color);
        if (previousColors.get(deviceId) === colorKey) {
            continue;
        }

        const ledColors: RGBColor[] = Array(device.colors.length).fill(color);
        if (device.type === MOTHERBOARD && baseColor === WHITE) {
            const cpuCoolerLight = device.leds.findIndex((led) => led.name === "JRAINBOW1");
            if (cpuCoolerLight >= 0) {
                ledColors[cpuCoolerLight] = CPU_COOLER_WHITE;
            }
        }

        await client.updateMode(deviceId, "Direct");
        await client.updateLeds(deviceId, ledColors);

        previousColors.set(deviceId, colorKey);
    }
};

const getColorForGame = (game: Game | undefined, deviceType: number) => {
    if (!game || game.type === "client") {
        return WHITE;
    }
    if (game.secondaryColor && deviceType === MOTHERBOARD) {
        return utils.hexColor(game.secondaryColor);
    }
    return utils.hexColor(game.primaryColor);
};

const dimForDevice = (color: RGBColor, deviceType: number) => {
    if (deviceType === MOTHERBOARD) {
        return darken(color, 20);
    }
    if (deviceType === FANS) {
        return darken(color, 80);
    }
    return color;
};

const darken = (color: RGBColor, amount: number): RGBColor => ({
    red: Math.max(0, color.red - amount),
    green: Math.max(0, color.green - amount),
    blue: Math.max(0, color.blue - amount)
});

export const closeRGBController = async () => {
    await client.disconnect();
};
