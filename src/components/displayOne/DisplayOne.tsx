import { useEffect, useState } from "react";

import { Box, Typography } from "@mui/material";

import { DateTime } from "luxon";

import { SystemInformation } from "../../../electron/api/collectSystemInformation";
import { Game } from "../../../games";

const DisplayOne = (props: {
    systemInformation: SystemInformation | undefined;
    currentlyPlayingGame: Game | undefined;
}) => {
    const [time, setTime] = useState<DateTime>(DateTime.now());

    useEffect(() => {
        const oneMinute = 60 * 1000;
        const timer = setInterval(() => setTime(DateTime.now()), oneMinute);
        return () => clearInterval(timer);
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
                ) : (
                    <Typography align={"center"} sx={{ fontSize: 80, fontWeight: 400 }}>
                        {`Good ${getTimeOfDayString()} Max`}
                    </Typography>
                )}
            </Box>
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
