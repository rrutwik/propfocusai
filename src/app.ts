import express from 'express';
import cors from 'cors';
import jobRoutes from './routes/jobRoutes';

const app = express();

app.use(cors());
app.use(express.json());

app.use('/job', jobRoutes);

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
});

export default app;
