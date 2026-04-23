// ===========================================
// Winston Logger Setup
// ===========================================
// WHY NOT console.log? In production you need:
//   1. Log levels (info, warn, error) - so you can filter by severity
//   2. Timestamps - to know when things happened
//   3. File logging - console output is lost when the process restarts
//   4. Structured format - JSON logs can be parsed by log management tools
//
// HOW: Winston creates a logger with multiple "transports" (destinations).
//   - Console: for development (colorized, easy to read)
//   - File: for production (JSON format, persisted)

import winston from 'winston';

// Define the log format for console output (human-readable)
const consoleFormat = winston.format.combine(
  winston.format.colorize(),                // Colors: red for error, yellow for warn, etc.
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message }) => {
    return `[${timestamp}] ${level}: ${message}`;
  })
);

// Define the log format for file output (machine-readable JSON)
const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.json()                     // { timestamp, level, message } as JSON
);

// Create the logger with transports (destinations)
export const logger = winston.createLogger({
  // Default log level: 'info' means info, warn, and error are logged
  // 'debug' would include everything (too verbose for production)
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',

  transports: [
    // Console transport - always active, but formatted differently per environment
    new winston.transports.Console({
      format: consoleFormat,
    }),

    // File transport - errors go to a separate file for easy monitoring
    new winston.transports.File({
      filename: 'logs/error.log',
      level: 'error',                      // Only errors go here
      format: fileFormat,
    }),

    // File transport - all logs (info, warn, error) go here
    new winston.transports.File({
      filename: 'logs/combined.log',
      format: fileFormat,
    }),
  ],
});
