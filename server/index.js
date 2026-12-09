import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import helmet from 'helmet';
import { connectDatabase } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.js';
import profileRoutes from './routes/profile.js';
import schemeRoutes from './routes/schemes.js';
import recommendationRoutes from './routes/recommendations.js';
import savedRoutes from './routes/saved.js';
import assistantRoutes from './routes/assistant.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet());
app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'udyamsetu-api', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/schemes', schemeRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/saved', savedRoutes);
app.use('/api/assistant', assistantRoutes);

app.use(errorHandler);

async function startServer() {
  if (process.env.MONGODB_URI) {
    await connectDatabase(process.env.MONGODB_URI);
  } else {
    console.warn('Warning: MONGODB_URI not set. Database routes will fail until configured.');
  }

  app.listen(PORT, () => {
    console.log(`UdyamSetu API server listening on http://localhost:${PORT}`);
  });
}

startServer();
