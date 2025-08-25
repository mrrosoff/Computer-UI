import { Client as RGBClient, utils } from "openrgb-sdk";

import { Game } from "../games";

const WHITE = utils.color(255, 255, 255);
const CPU_COOLER_WHITE = utils.color(110, 125, 255)

const client = new RGBClient("RGBController", 6742, "localhost");
const previousColors = {};

export const updateLedsForGameName = async (game: Game | undefined) => {
    if (!client.isConnected) {
        try {
            await client.connect();
        } catch (err: unknown) {
            console.log("Waiting For OpenRGB...");
        }
    }
    const controllerCount = await client.getControllerCount();
    for (let deviceId = 0; deviceId < controllerCount; deviceId++) {
        const controllerData = await client.getControllerData(deviceId);

        const color = getColorForGame(game, controllerData);
        if (color === previousColors[controllerData.deviceId]) {
            continue;
        }

        // Motherboard
        if (game && controllerData.type === 0) {
            Object.keys(color).forEach((key) => (color[key] = Math.max(0, color[key] - 20)));
        }

        // Fans
        if (game && controllerData.type === 1) {
            Object.keys(color).forEach((key) => (color[key] = Math.max(0, color[key] - 80)));
        }

        const colorLEDArray = Array(controllerData.colors.length).fill(color);
        if (controllerData.type === 0 && color === WHITE) {
            const cpuCoolerLight = controllerData.leds.map((led) => led.name).indexOf("JRAINBOW1");
            if (cpuCoolerLight >= 0) {
                colorLEDArray[cpuCoolerLight] = CPU_COOLER_WHITE;
            }
        }

        // @ts-ignore
        await client.updateMode(deviceId, "Direct");
        await client.updateLeds(deviceId, colorLEDArray);

        previousColors[controllerData.deviceId] = color;
    }
};

const getColorForGame = (game: Game | undefined, device: any) => {
    if (!game || game.type === "client") {
        return WHITE;
    }
    if (game.secondaryColor && device.type === 0) {
        return utils.hexColor(game.secondaryColor);
    }
    return utils.hexColor(game.primaryColor);
};

export async function closeRGBController() {
    await client.disconnect();
}
