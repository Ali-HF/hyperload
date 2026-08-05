import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.hyperload.trainer",
  appName: "Hyperload",
  webDir: "out",
  server: {
    // The Android shell loads the live app from the production URL.
    // Set to http://localhost:57045 for local testing against a dev server.
    url: process.env.CAP_SERVER_URL || "https://hyperload.vercel.app",
    cleartext: false,
    androidScheme: "https",
  },
  android: {
    backgroundColor: "#0f766e",
  },
};

export default config;
