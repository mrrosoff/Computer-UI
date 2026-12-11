import { IpcMainInvokeEvent } from "electron";

import { getLatestSensors, Sensor } from "../sensors";

export interface LiveSystemData {
    memory: Sensor[];
    load: Sensor[];
    temperature: Sensor[];
    clock: Sensor[];
}

const collectLiveSystemData = (_event: IpcMainInvokeEvent): LiveSystemData => {
    const sensors = getLatestSensors();
    const sensorsOfType = (type: string) => sensors.filter((sensor) => sensor.SensorType === type);

    return {
        memory: sensorsOfType("Data"),
        load: sensorsOfType("Load"),
        temperature: sensorsOfType("Temperature"),
        clock: sensorsOfType("Clock")
    };
};

export default collectLiveSystemData;
