import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { createApp } from "./app.js";
import { createFileLogger } from "./logger.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const port = Number(process.env.PORT || 8787);
const staticDir = path.resolve(__dirname, "..", "dist");
const logger = createFileLogger({ logRoot: path.resolve(__dirname, "..", "logs") });

const app = createApp({ env: process.env, staticDir, logger });

app.listen(port, "127.0.0.1", () => {
  console.log(`AI topic evaluator API listening on http://127.0.0.1:${port}`);
  logger.info("server_started", { port, staticDir });
});
