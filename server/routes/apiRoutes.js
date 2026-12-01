import express from 'express';
import {
  analyzeImage,
  analyzeImageStream,
  analyzeLocation,
  generateRecommendations,
  getHealth,
  listAnalyses,
  runAgents,
  updateVerificationStatus,
} from '../controllers/analysisController.js';
import { exportCsv, exportGeoJson } from '../controllers/exportController.js';
import { uploadImageMiddleware } from '../utils/fileHandler.js';

const router = express.Router();

router.get('/health', getHealth);
router.get('/analyses', listAnalyses);
router.post('/analyses/:id/verification', updateVerificationStatus);
router.post('/analyze', uploadImageMiddleware.single('image'), analyzeImage);
router.post('/analyze/stream', uploadImageMiddleware.single('image'), analyzeImageStream);
router.post('/agents/run', runAgents);
router.post('/location/analyze', analyzeLocation);
router.post('/recommendations', generateRecommendations);
router.post('/export/csv', exportCsv);
router.post('/export/geojson', exportGeoJson);

export default router;
