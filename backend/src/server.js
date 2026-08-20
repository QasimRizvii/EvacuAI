/**
 * Server Entrypoint
 */
const app = require('./app');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  logger.info(`EvacuAI Backend listening on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
});

module.exports = server;
