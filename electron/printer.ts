import mqtt, { MqttClient } from "mqtt";

// Reads print progress from a Bambu Lab printer on the local network.

export interface PrintStatus {
    state: string;
    percent: number;
    remainingMinutes: number;
    layer: number;
    totalLayers: number;
    fileName: string;
    nozzleTemperature: number;
    bedTemperature: number;
}

// Printer states that mean a print is in progress.
const ACTIVE_STATES = ["PREPARE", "SLICING", "RUNNING", "PAUSE"];

type PrintReport = Record<string, unknown>;

let client: MqttClient | undefined;
// The printer only sends fields that changed, so updates are merged.
let report: PrintReport = {};

export const startPrinterReader = () => {
    const { PRINTER_IP, PRINTER_SERIAL, PRINTER_ACCESS_CODE } = process.env;
    if (!PRINTER_IP || !PRINTER_SERIAL || !PRINTER_ACCESS_CODE) {
        console.log("Printer not configured, skipping print status");
        return;
    }

    client = mqtt.connect(`mqtts://${PRINTER_IP}:8883`, {
        username: "bblp",
        password: PRINTER_ACCESS_CODE,
        rejectUnauthorized: false,
        reconnectPeriod: 10 * 1000,
        connectTimeout: 10 * 1000
    });

    client.on("connect", () => {
        report = {};
        client!.subscribe(`device/${PRINTER_SERIAL}/report`);
        // Request the full status right away.
        client!.publish(
            `device/${PRINTER_SERIAL}/request`,
            JSON.stringify({ pushing: { sequence_id: "0", command: "pushall" } })
        );
    });

    client.on("message", (_topic, payload) => {
        try {
            const message = JSON.parse(payload.toString());
            if (message.print) {
                report = { ...report, ...message.print };
            }
        } catch {
            console.error("Failed to read printer report");
        }
    });

    client.on("close", () => {
        report = {};
    });
    client.on("error", (error) => console.error("Printer connection error:", error.message));
};

export const stopPrinterReader = () => {
    client?.end(true);
};

export const getPrintStatus = (): PrintStatus | undefined => {
    const state = report.gcode_state as string | undefined;
    if (!state || !ACTIVE_STATES.includes(state)) {
        return undefined;
    }

    const number = (key: string) => Number(report[key]) || 0;
    return {
        state,
        percent: number("mc_percent"),
        remainingMinutes: number("mc_remaining_time"),
        layer: number("layer_num"),
        totalLayers: number("total_layer_num"),
        fileName: String(report.subtask_name || "").replace(/\.(gcode\.)?3mf$/i, ""),
        nozzleTemperature: number("nozzle_temper"),
        bedTemperature: number("bed_temper")
    };
};
