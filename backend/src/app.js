/**
 * Express Application Setup
 */
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const healthRoutes = require('./routes/health.routes');
const buildingRoutes = require('./routes/building.routes');
const hazardRoutes = require('./routes/hazard.routes');
const evacuationRoutes = require('./routes/evacuation.routes');
const floorplanRoutes = require('./routes/floorplan.routes');
const ownerRoutes = require('./routes/owner.routes');
const publicRoutes = require('./routes/public.routes');
const realtimeRoutes = require('./routes/realtime.routes');

const errorHandler = require('./middleware/error.middleware');
const { errorResponse } = require('./utils/response');

const app = express();

// Middleware
const corsOrigin = process.env.CLIENT_URL || '*';
app.use(cors({
  origin: corsOrigin,
  credentials: true
}));

app.use(express.json({ limit: '35mb' }));
app.use(express.urlencoded({ extended: true, limit: '35mb' }));

// Mount API Routes
app.use('/api/health', healthRoutes);
app.use('/api', buildingRoutes);
app.use('/api/hazards', hazardRoutes);
app.use('/api/evacuation', evacuationRoutes);
app.use('/api/floorplan', floorplanRoutes);
app.use('/api/owner', ownerRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/realtime', realtimeRoutes);

// 404 Route Handler
app.use((req, res, next) => {
  res.status(404).json(
    errorResponse('NOT_FOUND', `Cannot ${req.method} ${req.originalUrl}`)
  );
});

// Central Error Handler
app.use(errorHandler);

module.exports = app;
