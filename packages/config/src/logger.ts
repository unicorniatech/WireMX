export type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40
};

export interface StructuredLogger {
  debug(event: string, context?: Record<string, unknown>): void;
  info(event: string, context?: Record<string, unknown>): void;
  warn(event: string, context?: Record<string, unknown>): void;
  error(event: string, context?: Record<string, unknown>): void;
}

export function createLogger(level: LogLevel = "info"): StructuredLogger {
  const minPriority = LOG_PRIORITY[level];

  const log = (logLevel: LogLevel, event: string, context?: Record<string, unknown>): void => {
    if (LOG_PRIORITY[logLevel] < minPriority) {
      return;
    }

    const payload = {
      timestamp: new Date().toISOString(),
      level: logLevel,
      event,
      ...context
    };

    console.log(JSON.stringify(payload));
  };

  return {
    debug: (event, context) => log("debug", event, context),
    info: (event, context) => log("info", event, context),
    warn: (event, context) => log("warn", event, context),
    error: (event, context) => log("error", event, context)
  };
}
