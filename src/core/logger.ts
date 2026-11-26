type Level = "debug" | "info" | "warn" | "error";
type Context = Record<string, unknown>;

const order: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const threshold = order[(process.env.LOG_LEVEL as Level) ?? "info"] ?? order.info;

function serialise(value: unknown): unknown {
  if (value instanceof Error) {
    return { name: value.name, message: value.message, stack: value.stack, cause: serialise(value.cause) };
  }
  return value;
}

function write(level: Level, message: string, context: Context = {}) {
  if (order[level] < threshold) return;

  const entry = {
    level,
    time: new Date().toISOString(),
    msg: message,
    ...Object.fromEntries(Object.entries(context).map(([k, v]) => [k, serialise(v)])),
  };

  // One JSON object per line in production so log drains can index fields.
  const line = process.env.NODE_ENV === "production" ? JSON.stringify(entry) : entry;
  (level === "error" ? console.error : level === "warn" ? console.warn : console.log)(line);
}

export const logger = {
  debug: (msg: string, ctx?: Context) => write("debug", msg, ctx),
  info: (msg: string, ctx?: Context) => write("info", msg, ctx),
  warn: (msg: string, ctx?: Context) => write("warn", msg, ctx),
  error: (msg: string, ctx?: Context) => write("error", msg, ctx),
};
