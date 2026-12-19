/// <reference types="vite/client" />

import { Game } from "../games";
import { SystemInformation } from "../electron/api/collectSystemInformation";
import { LiveSystemData } from "../electron/api/collectLiveSystemData";
import { PrintStatus } from "../electron/printer";

interface ImportMetaEnv {
    readonly VITE_SYSTEM_SYNC_TIME_INTERVAL: number;
    readonly VITE_GAME_SYNC_TIME_INTERVAL: number;
}

declare global {
    interface ImportMeta {
        readonly env: ImportMetaEnv;
    }

    interface Window {
        readonly ipcAPI: {
            getWindowNumber(): Promise<number | undefined>;
            collectSystemInformation(): Promise<SystemInformation>;
            collectLiveSystemData(): Promise<LiveSystemData>;
            getCurrentlyPlayingGame(): Promise<Game | undefined>;
            getPrintStatus(): Promise<PrintStatus | undefined>;
        };
    }
}
