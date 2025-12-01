import { Router } from 'express';
import multer from 'multer';
import { addNewJob, getImportStatus as getJobStatus, retryFailedJobs } from '../controllers/projectController';
import path from 'path';
import fs from 'fs';

const router = Router();

const uploadDir = 'uploads/';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    },
});

const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'text/csv') {
            cb(null, true);
        } else {
            cb(null, false);
        }
    }
});

router.post('/import', upload.single('file'), addNewJob);
router.get('/:id/status', getJobStatus);
router.post('/retry', retryFailedJobs);

export default router;
