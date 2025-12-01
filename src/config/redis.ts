import { ConnectionOptions } from 'bullmq';
import redis from 'ioredis';
import dotenv from 'dotenv';
import logger from './logger';

dotenv.config();

export const redisConfig: ConnectionOptions = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
};


export const checkRedisConnection = async () => {
    try {
        const redisClient = new redis(redisConfig);
        await redisClient.ping();
        logger.info('Redis connection successful');
        return true;
    } catch (error) {
        logger.error(`Redis connection error: ${error}`);
        return false;
    }
};