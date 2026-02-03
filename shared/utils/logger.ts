import winston from 'winston';

interface LoggerOptions {
  serviceName: string;
  logLevel?: string;
}

export const createLogger = ({ serviceName, logLevel = process.env.LOG_LEVEL || 'info' }: LoggerOptions) => {
  return winston.createLogger({
    level: logLevel,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.splat(),
      winston.format.json()
    ),
    defaultMeta: { service: serviceName },
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.simple()
        )
      })
    ]
  });
};