import { Worker, Job } from 'bullmq';
import { redisConfig } from '../config/redis';
import prisma from '../config/db';
import fs from 'fs';
import { parse } from "csv-parse/sync";
import { csvRowSchema, CsvRow } from '../utils/validation';
import { UnitStatus } from '@prisma/client';
import logger from '../config/logger';


const processRow = async (row: CsvRow, jobId: string) => {
    try {
        const builder = await prisma.builder.upsert({
            where: {
                name: row.builder_name,
            },
            update: {},
            create: {
                name: row.builder_name,
            },
        });
        const project = await prisma.project.upsert({
            where: {
                name_builderId: {
                    name: row.project_name,
                    builderId: builder.id,
                },
            },
            update: {
                city: row.city,
                latitude: row.latitude,
                longitude: row.longitude,
                pricing_min: row.pricing_min,
                pricing_max: row.pricing_max,
            },
            create: {
                name: row.project_name,
                builderId: builder.id,
                city: row.city,
                latitude: row.latitude,
                longitude: row.longitude,
                pricing_min: row.pricing_min,
                pricing_max: row.pricing_max,
            },
        });

        const tower = await prisma.tower.upsert({
            where: {
                name_projectId: {
                    name: row.tower_name,
                    projectId: project.id,
                },
            },
            update: {},
            create: {
                name: row.tower_name,
                projectId: project.id,
            },
        });

        const unit = await prisma.unit.upsert({
            where: {
                number_towerId: {
                    number: row.unit_number,
                    towerId: tower.id,
                },
            },
            update: {
                bhk: row.bhk,
                size: row.size_sqft,
                price: row.price,
                facing: row.facing,
                floor: row.floor,
                status: row.availability.trim().toLowerCase() == 'available' ? UnitStatus.AVAILABLE : UnitStatus.BOOKED,
            },
            create: {
                towerId: tower.id,
                number: row.unit_number,
                bhk: row.bhk,
                size: row.size_sqft,
                price: row.price,
                facing: row.facing,
                floor: row.floor,
                status: row.availability.trim().toLowerCase() == 'available' ? UnitStatus.AVAILABLE : UnitStatus.BOOKED,
            },
        });

    } catch (error: any) {
        await prisma.jobLog.create({
            data: {
                jobId,
                level: 'ERROR',
                message: error.message || 'Unknown error processing row',
                data: {
                    row: row,
                    error: error,
                }
            },
        });
    }
};

const worker = new Worker(
    'csv-import-queue',
    async (job: Job) => {
        const { jobId, filePath }: { jobId: string, filePath: string } = job.data;

        await prisma.job.update({
            where: { id: jobId },
            data: { status: 'PROCESSING' },
        });
        try {
            const data = fs.readFileSync(filePath);
            const rows: CsvRow[] = parse(data, {
                columns: true,
                skip_empty_lines: true,
                bom: true
            });
            try {
                for (const row of rows) {
                    logger.debug(`Processing row ${JSON.stringify(row)}`);
                    const result = csvRowSchema.safeParse(row);
                    if (result.success) {
                        await processRow(result.data, jobId);
                        await prisma.jobLog.create({
                            data: {
                                jobId,
                                level: 'INFO',
                                message: 'Row processed successfully',
                                data: {
                                    jobId: jobId,
                                    row: row,
                                }
                            },
                        });
                    } else {
                        await prisma.jobLog.create({
                            data: {
                                jobId,
                                level: 'ERROR',
                                message: 'Validation Error: ' + result.error.message,
                                data: {
                                    jobId: jobId,
                                    row: row,
                                    error: result.error.format(),
                                }
                            },
                        });
                    }
                }

                await prisma.job.update({
                    where: { id: jobId },
                    data: { status: 'COMPLETED' },
                });

                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }

            } catch (error: any) {
                console.error('Worker error:', error);
                await prisma.job.update({
                    where: { id: jobId },
                    data: { status: 'FAILED' },
                });
            }
        } catch (error: any) {
            logger.error(`Error processing job ${jobId}: ${error}`);
            await prisma.jobLog.create({
                data: {
                    jobId,
                    level: 'ERROR',
                    message: 'Error processing job',
                    data: {
                        jobId: jobId,
                        error: error,
                    }
                },
            });
            await prisma.job.update({
                where: { id: jobId },
                data: { status: 'FAILED' },
            });
        }
    },
    {
        connection: redisConfig,
        concurrency: 5,
        autorun: false,
    }
);

export default worker;
