import { Client as RGBClient, utils } from "openrgb-sdk/dist";
import Device, { RGBColor } from "openrgb-sdk/dist/device";

import { Game } from "../games";

const MOTHERBOARD = 0;
const FANS = 1;

const WHITE = utils.color(255, 255, 255);
const CPU_COOLER_WHITE = utils.color(110, 125, 255);

// Resend colors every minute in case something else reset the lights.
const RESEND_INTERVAL_MS = 60 * 1000;

// openrgb-sdk misreads resizable zones under protocol 5, so stay on 4.
const client = new RGBClient("RGBController", 6742, "localhost", { forceProtocolVersion: 4 });
client.on("error", (error: Error) => console.error("OpenRGB connection error:", error.message));

const lastSent = new Map<number, { colorKey: string; time: number }>();
let isUpdating = false;

export const updateLedsForGame = async (game: Game | undefined) => {
    if (isUpdating) {
        return;
    }
    isUpdating = true;
    try {
        await sendLedsForGame(game);
    } catch (error) {
        console.error("Failed to update LEDs:", error);
        lastSent.clear();
        client.disconnect();
    } finally {
        isUpdating = false;
    }
};

const sendLedsForGame = async (game: Game | undefined) => {
    if (!client.isConnected) {
        try {
            await client.connect();
        } catch {
            console.log("Waiting For OpenRGB...");
            return;
        }
        lastSent.clear();
    }

    const controllerCount = await client.getControllerCount();
    for (let deviceId = 0; deviceId < controllerCount; deviceId++) {
        const device = await sizeWaterblockZones(deviceId, await client.getControllerData(deviceId));

        const baseColor = getColorForGame(game, device.type);
        const color = game ? dimForDevice(baseColor, device.type) : baseColor;

        const ledColors: RGBColor[] = Array(device.colors.length).fill(color);
        if (device.type === MOTHERBOARD && baseColor === WHITE) {
            const cpuCoolerLight = device.leds.findIndex((led) => led.name === "JRAINBOW1");
            if (cpuCoolerLight >= 0) {
                ledColors[cpuCoolerLight] = CPU_COOLER_WHITE;
            }
        }

        const directMode = device.modes.findIndex((mode) => mode.name === "Direct");
        if (directMode < 0) {
            continue;
        }

        const colorKey = JSON.stringify(ledColors);
        const previous = lastSent.get(deviceId);
        const deviceMatches =
            device.activeMode === directMode && JSON.stringify(device.colors) === colorKey;
        const sentRecently = previous && Date.now() - previous.time < RESEND_INTERVAL_MS;
        if (previous?.colorKey === colorKey && deviceMatches && sentRecently) {
            continue;
        }

        await client.updateMode(deviceId, directMode);
        await client.updateLeds(deviceId, ledColors);

        lastSent.set(deviceId, { colorKey, time: Date.now() });
    }
};

// Both waterblocks plug into the motherboard: the CPU's into JRAINBOW1, the GPU's into JRAINBOW2.
const WATERBLOCK_ZONES = ["JRAINBOW1", "JRAINBOW2"];

/**
 * OpenRGB can start with the waterblock zones sized to 0 LEDs, which leaves them on their
 * default color, so give each one LED.
 */
const sizeWaterblockZones = async (deviceId: number, device: Device) => {
    if (device.type !== MOTHERBOARD) {
        return device;
    }
    const emptyZones = device.zones.filter(
        (zone) => WATERBLOCK_ZONES.includes(zone.name) && zone.ledsCount === 0
    );
    if (emptyZones.length === 0) {
        return device;
    }
    emptyZones.forEach((zone) => client.resizeZone(deviceId, zone.id, 1));
    lastSent.delete(deviceId);
    return client.getControllerData(deviceId);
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

export const closeRGBController = () => {
    client.disconnect();
};
