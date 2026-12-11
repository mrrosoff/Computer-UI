import { IpcMainInvokeEvent } from "electron";
import si from "systeminformation";

import games from "../../games";
import { updateLedsForGame } from "../rgbController";

const getCurrentlyPlayingGame = async (_event: IpcMainInvokeEvent) => {
    const processList = (await si.processes()).list;
    const processNameList = processList.map((process) => process.name);
    const game = games.find((game) => processNameList.includes(game.application));
    updateLedsForGame(game);
    return game;
};

export default getCurrentlyPlayingGame;
