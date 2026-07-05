const timestamp = () => new Date().toISOString();

export const logger = {
  info: (msg) => console.log(`[${timestamp()}] INFO  ${msg}`),
  warn: (msg) => console.warn(`[${timestamp()}] WARN  ${msg}`),
  error: (msg) => console.error(`[${timestamp()}] ERROR ${msg}`),
  debug: (msg) => {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[${timestamp()}] DEBUG ${msg}`);
    }
  },
};
