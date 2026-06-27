import fs from "node:fs";
import path from "node:path";

const secretKeyPattern = /(authorization|api[_-]?key|token|secret)/i;

export function createFileLogger({ logRoot = path.resolve(process.cwd(), "logs"), now = () => new Date() } = {}) {
  return {
    info(event, data = {}) {
      writeLog({ level: "info", event, data, logRoot, now });
    },
    error(event, data = {}) {
      writeLog({ level: "error", event, data, logRoot, now });
    },
  };
}

export const noopLogger = {
  info() {},
  error() {},
};

function writeLog({ level, event, data, logRoot, now }) {
  const timestamp = now();
  const date = formatDate(timestamp);
  const dir = path.join(logRoot, date);
  const file = path.join(dir, "app.log");
  const entry = {
    timestamp: timestamp.toISOString(),
    level,
    event,
    data: redact(data),
  };

  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(file, `${JSON.stringify(entry)}\n`, "utf8");
}

function formatDate(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function redact(value) {
  if (Array.isArray(value)) {
    return value.map((item) => redact(item));
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, secretKeyPattern.test(key) ? "[REDACTED]" : redact(item)]),
    );
  }

  return value;
}
