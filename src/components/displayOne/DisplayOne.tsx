import { useEffect, useState } from "react";

import { Box, LinearProgress, Typography } from "@mui/material";

import { DateTime } from "luxon";

import { SystemInformation } from "../../../electron/api/collectSystemInformation";
import { Game } from "../../../games";
import { PrintStatus } from "../../../electron/printer";

const PRINT_SYNC_TIME_INTERVAL = 5 * 1000;

const DisplayOne = (props: {
    systemInformation: SystemInformation | undefined;
    currentlyPlayingGame: Game | undefined;
}) => {
    const [time, setTime] = useState<DateTime>(DateTime.now());
    const [printStatus, setPrintStatus] = useState<PrintStatus>();

    useEffect(() => {
        const oneMinute = 60 * 1000;
        const timer = setInterval(() => setTime(DateTime.now()), oneMinute);
        return () => clearInterval(timer);
    }, []);

    useEffect(() => {
        const collectPrintStatus = async () => {
            setPrintStatus(await window.ipcAPI.getPrintStatus());
        };

        collectPrintStatus();
        const interval = setInterval(collectPrintStatus, PRINT_SYNC_TIME_INTERVAL);
        return () => clearInterval(interval);
    }, []);

    const getTimeOfDayString = () => {
        if (time.hour > 5 && time.hour < 12) {
            return "Morning";
        } else if (time.hour >= 12 && time.hour < 17) {
            return "Afternoon";
        } else {
            return "Evening";
        }
    };

    const game = props.currentlyPlayingGame;

    const getTitle = () => {
        if (!game && printStatus) {
            return PRINT_STATE_LABELS[printStatus.state] ?? "Printing";
        }
        if (!game) {
            return props.systemInformation?.osInfo.hostName;
        }
        return game.type === "client" ? "Getting Ready For" : "Currently Playing";
    };

    return (
        <Box sx={{ p: 3, display: "flex", flexDirection: "column", height: "100%" }}>
            <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography sx={{ fontSize: 45, fontWeight: 500 }}>{getTitle()}</Typography>
                <Box sx={{ pl: 3, pr: 3 }}>
                    <Typography sx={{ fontSize: 60, fontWeight: 500 }}>
                        {time.toLocaleString(DateTime.TIME_SIMPLE)}
                    </Typography>
                </Box>
            </Box>
            <Box
                sx={{
                    p: game?.name ? 5 : 0,
                    flexGrow: 1,
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center"
                }}
            >
                {game ? (
                    <GameStatus gameImage={game.icon} gameName={game.name} />
                ) : printStatus ? (
                    <PrintProgress status={printStatus} />
                ) : (
                    <Typography align={"center"} sx={{ fontSize: 80, fontWeight: 400 }}>
                        {`Good ${getTimeOfDayString()} Max`}
                    </Typography>
                )}
            </Box>
        </Box>
    );
};

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const parts = [];
    if (hours > 0) {
        parts.push(plural(hours, "Hour"));
    }
    if (minutes % 60 > 0 || hours === 0) {
        parts.push(plural(minutes % 60, "Minute"));
    }
    return parts.join(" ");
};

const PRINT_STATE_LABELS: Record<string, string> = {
    PREPARE: "Preparing Print",
    SLICING: "Slicing",
    PAUSE: "Print Paused"
};

const PrintProgress = (props: { status: PrintStatus }) => {
    const { status } = props;
    const finishTime = DateTime.now().plus({ minutes: status.remainingMinutes });

    return (
        <Box sx={{ width: "100%", px: 3, display: "flex", flexDirection: "column", gap: 2.5 }}>
            <Typography noWrap sx={{ fontSize: 30, opacity: 0.8 }}>
                {status.fileName}
            </Typography>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Typography color="primary" sx={{ fontSize: 110, fontWeight: 500, lineHeight: 1 }}>
                    {`${status.percent}%`}
                </Typography>
                {status.remainingMinutes > 0 && (
                    <Box sx={{ textAlign: "right" }}>
                        <Typography sx={{ fontSize: 32, fontWeight: 500 }}>
                            {`${formatDuration(status.remainingMinutes)} Left`}
                        </Typography>
                        <Typography sx={{ fontSize: 26, opacity: 0.7 }}>
                            {`Finishes At ${finishTime.toLocaleString(DateTime.TIME_SIMPLE)}`}
                        </Typography>
                    </Box>
                )}
            </Box>
            <LinearProgress
                variant="determinate"
                value={status.percent}
                sx={{ height: 18, borderRadius: 9 }}
            />
            {status.totalLayers > 0 && (
                <Typography align="center" sx={{ fontSize: 26, opacity: 0.7 }}>
                    {`Layer ${status.layer} Of ${status.totalLayers}`}
                </Typography>
            )}
        </Box>
    );
};

const GameStatus = (props: { gameImage?: string; gameName: string | undefined }) => {
    return (
        <Box sx={{ display: "flex", alignItems: "center" }}>
            {props.gameImage && (
                <img
                    src={props.gameImage}
                    alt="Game Logo"
                    style={{
                        height: props.gameName ? 150 : 200,
                        objectFit: "cover",
                        border: "none"
                    }}
                />
            )}
            {props.gameName && (
                <Typography sx={{ fontSize: 85, fontWeight: 500, ml: 8 }}>
                    {props.gameName.includes("Client")
                        ? props.gameName.substring(props.gameName.indexOf(")") + 1).trim()
                        : props.gameName}
                </Typography>
            )}
        </Box>
    );
};

export default DisplayOne;
