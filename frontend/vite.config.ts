import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // xfwd passes the visitor's address along, so the rate limits can see it
      "/api": { target: "http://localhost:4000", xfwd: true },
    },
  },
})