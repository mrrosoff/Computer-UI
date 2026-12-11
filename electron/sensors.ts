import { ChildProcess, spawn } from "child_process";
import { createInterface } from "readline";

export interface Sensor {
    Identifier: string;
    Name: string;
    Parent: string;
    SensorType: string;
    Value: number;
}

/**
 * Open Hardware Monitor publishes its sensors over WMI. WMIC no longer ships with Windows, so
 * one long-running PowerShell process reads the sensors every second and prints them as a line
 * of JSON.
 */
const READ_SENSORS_SCRIPT = `
$ProgressPreference = "SilentlyContinue"
while ($true) {
    $sensors = Get-CimInstance -Namespace root/OpenHardwareMonitor -ClassName Sensor -ErrorAction SilentlyContinue |
        Select-Object Identifier, Name, Parent, SensorType, Value
    [Console]::Out.WriteLine((ConvertTo-Json -InputObject @($sensors) -Compress))
    Start-Sleep -Seconds 1
}`;

let latestSensors: Sensor[] = [];
let sensorReader: ChildProcess | undefined;
let isStopping = false;

export const getLatestSensors = () => latestSensors;

export const startSensorReader = () => {
    const encodedScript = Buffer.from(READ_SENSORS_SCRIPT, "utf16le").toString("base64");
    sensorReader = spawn("powershell.exe", ["-NoProfile", "-EncodedCommand", encodedScript], {
        windowsHide: true
    });

    createInterface({ input: sensorReader.stdout! }).on("line", (line) => {
        try {
            latestSensors = JSON.parse(line);
        } catch {
            console.error("Failed to read sensors", line);
        }
    });
    sensorReader.stderr!.on("data", (data) => console.error("Sensor reader:", data.toString()));
    sensorReader.on("exit", () => {
        if (!isStopping) {
            setTimeout(startSensorReader, 5000);
        }
    });
};

export const stopSensorReader = () => {
    isStopping = true;
    sensorReader?.kill();
};
