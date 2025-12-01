import { Queue } from 'bullmq';
import { redisConfig } from '../config/redis';

export const importQueue = new Queue('csv-import-queue', {
    connection: redisConfig,
});
