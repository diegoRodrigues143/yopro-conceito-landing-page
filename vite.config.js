import { defineConfig } from "vite";
export default defineConfig({ server: { port: 3400, strictPort: true }, preview: { port: 3401, strictPort: true }, build: { chunkSizeWarningLimit: 800 } });
