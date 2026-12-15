import { defineConfig } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const baseURL = "http://127.0.0.1:3158";
const mongo = process.env.MONGOD_BINARY ||
  (existsSync("C:/Program Files/MongoDB/Server/9.0/bin/mongod.exe")
    ? "C:/Program Files/MongoDB/Server/9.0/bin/mongod.exe" : "mongod");
const dbPath = resolve("node_modules/.cache/orderx-test-db");
mkdirSync(dbPath, { recursive: true });

// The Playwright workers inherit this per-run key. The actual app has no test provider.
const key = process.env.ORDERX_TEST_KEY ??= randomBytes(32).toString("hex");
const mongoUri = "mongodb://127.0.0.1:31871/orderx_test";

export default defineConfig({
  testDir: "./tests",
  use: { baseURL, channel: process.env.ORDERX_BROWSER || "chrome" },
  webServer: [
    {
      command: `"${mongo}" --bind_ip 127.0.0.1 --port 31871 --dbpath "${dbPath}" --quiet --logpath "${dbPath}/mongod.log"`,
      port: 31871,
      timeout: 60_000,
    },
    {
      command: "node --require ./tests/eden-fixture.cjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3158",
      url: baseURL,
      timeout: 60_000,
      env: {
        NEXTAUTH_URL: baseURL, NEXTAUTH_SECRET: key,
        AUTH_GOOGLE_ID: "test.apps.googleusercontent.com", AUTH_GOOGLE_SECRET: "fixture",
        MONGODB_URI: mongoUri, EDENAI_API_KEY: "isolated-test-key", EDENAI_MODEL: "olala-v1.0-mini-7a1b",
      },
    },
  ],
});
