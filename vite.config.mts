import { defineConfig } from "vite";

import react from "@vitejs/plugin-react";
import electron from "vite-plugin-electron";

// https://vitejs.dev/config

const electronBuildOptions = { build: { outDir: "dist/electron", emptyOutDir: false } };

export default defineConfig({
    plugins: [
        electron([
            { entry: "electron/main.ts", vite: electronBuildOptions },
            {
                entry: "electron/preload.ts",
                vite: electronBuildOptions,
                onstart: ({ reload }) => reload()
            }
        ]),
        react()
    ],
    server: {
        port: 3000,
        strictPort: true
    }
});
