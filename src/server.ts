import app from './app';
import dotenv from 'dotenv';
import worker from './jobs/worker';
import logger from './config/logger';
import { checkRedisConnection } from './config/redis';
import { checkDatabaseConnection } from './config/db';

dotenv.config();

const PORT = process.env.PORT || 3000;

app.listen(PORT, async () => {
    const isRedisConnected = await checkRedisConnection();
    if (!isRedisConnected) {
        logger.error('Redis connection failed. Exiting process.');
        process.exit(1);
    }
    const isDataBaseConnected = await checkDatabaseConnection();
    if (!isDataBaseConnected) {
        logger.error('Database connection failed. Exiting process.');
        process.exit(1);
    }
    console.log(`Server is running on port ${PORT}`);
    worker.run().then(() => {
        logger.info('Worker started successfully');
    }).catch((error) => {
        logger.error(`Error starting worker: ${error}`);
        process.exit(1);
    });
});

async function shutdown() {
    logger.info("Shutting down worker…");

    try {
        await worker.close();
        logger.info("Worker closed cleanly");
    } catch (err) {
        logger.error(`Error during shutdown: ${err}`);
    } finally {
        process.exit(0);
    }
}

process.on('SIGINT', async () => {
    await shutdown();
});

process.on('SIGTERM', async () => {
    await shutdown();
});