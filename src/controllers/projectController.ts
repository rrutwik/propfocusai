import { Request, Response } from 'express';
import { importQueue } from '../jobs/queue';
import prisma from '../config/db';
import logger from '../config/logger';
import { JobStatus } from '@prisma/client';

export const addNewJob = async (req: Request, res: Response) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
    }

    try {
        const jobRecord = await prisma.job.create({
            data: {
                filePath: req.file.path
            },
        });

        await importQueue.add('csv-import', {
            jobId: jobRecord.id,
            filePath: req.file.path,
        });

        return res.status(200).json({
            import_id: jobRecord.id,
            status: jobRecord.status
        });
    } catch (error) {
        logger.error(`Error creating import job: ${error}`);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const getImportStatus = async (req: Request, res: Response) => {
    const { id } = req.params;

    try {
        const job = await prisma.job.findUnique({
            where: { id },
        });

        if (!job) {
            return res.status(404).json({ error: 'Job not found' });
        }

        return res.json({
            import_id: job.id,
            status: job.status,
            created_at: job.createdAt,
            updated_at: job.updatedAt,
        });
    } catch (error) {
        logger.error(`Error fetching job status: ${error}`);
        return res.status(500).json({ error: 'Internal server error' });
    }
};

export const retryFailedJobs = async (req: Request, res: Response) => {
    try {
        const failedJobs = await prisma.job.findMany({
            where: {
                status: JobStatus.FAILED,
            },
        });

        for (const job of failedJobs) {
            await importQueue.add('csv-import', {
                jobId: job.id,
                filePath: job.filePath,
            });
        }

        return res.json({
            count: failedJobs.length,
        });
    } catch (error) {
        logger.error(`Error retrying failed jobs: ${error}`);
        return res.status(500).json({ error: 'Internal server error' });
    }
};  