import { defineConfig } from "vite";

// Only public, read-only media endpoints are needed in local previews.
const proxy = {
  "^/api/(now-playing|youtube-playlist)$": {
    target: "https://ai-radio.cc",
    changeOrigin: true
  }
};
export default defineConfig({ server: { proxy }, preview: { proxy } });
