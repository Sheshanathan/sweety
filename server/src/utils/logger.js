const isTest = () => process.env.NODE_ENV === 'test';

function formatLog(level, message, meta) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
  };
  if (meta !== undefined) {
    entry.meta = meta;
  }
  return JSON.stringify(entry);
}

const logger = {
  info(message, meta) {
    if (!isTest()) {
      console.log(formatLog('info', message, meta));
    }
  },
  warn(message, meta) {
    if (!isTest()) {
      console.warn(formatLog('warn', message, meta));
    }
  },
  error(message, meta) {
    if (!isTest()) {
      console.error(formatLog('error', message, meta));
    }
  },
};

module.exports = logger;
