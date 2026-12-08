import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  appendMarketRecord,
  getEmergencyAdvisory,
  getLongTermAdvisory,
  getMetaCatalog,
  loadData,
} from './server/mlEngine.ts';
import {
  loginFarmer,
  registerFarmer,
  updateFarmerLanguage,
} from './server/farmerAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  // Warm up CSV data on startup
  loadData();

  app.get('/api/meta', (_req, res) => {
    try {
      res.json(getMetaCatalog());
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load catalog' });
    }
  });

  app.get('/api/emergency', (req, res) => {
    try {
      const crop = String(req.query.crop || 'Tomato');
      const mandi = String(req.query.mandi || '');
      const qty = Math.max(1, Math.min(1000, Number(req.query.qty) || 10));
      res.json(getEmergencyAdvisory(crop, mandi, qty));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Emergency query failed' });
    }
  });

  app.get('/api/forecast', (req, res) => {
    try {
      const crop = String(req.query.crop || 'Tomato');
      const mandi = String(req.query.mandi || '');
      const horizon = Math.max(7, Math.min(28, Number(req.query.horizon) || 21));
      const qty = Math.max(1, Math.min(1000, Number(req.query.qty) || 10));
      res.json(getLongTermAdvisory(crop, mandi, horizon, qty));
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Forecast query failed' });
    }
  });

  app.post('/api/retrain', (_req, res) => {
    try {
      const reloaded = loadData(true);
      res.json({
        success: true,
        totalRecords: reloaded.prices.length,
        lastLoadedAt: reloaded.lastLoadedAt,
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Retrain failed' });
    }
  });

  app.post('/api/data/add', (req, res) => {
    try {
      const { date, crop, mandi, modalPrice, minPrice, maxPrice, arrivalsTonnes, rainfallMm } = req.body ?? {};
      if (!date || !crop || !mandi || !Number.isFinite(Number(modalPrice))) {
        res.status(400).json({ error: 'date, crop, mandi, and valid modalPrice are required.' });
        return;
      }
      const result = appendMarketRecord({
        date: String(date),
        crop: String(crop),
        mandi: String(mandi),
        modalPrice: Number(modalPrice),
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        arrivalsTonnes: arrivalsTonnes !== undefined ? Number(arrivalsTonnes) : undefined,
        rainfallMm: rainfallMm !== undefined ? Number(rainfallMm) : undefined,
      });
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to append record' });
    }
  });

  app.post('/api/farmer/login', (req, res) => {
    try {
      const { mode, mobile, aadhaar, pin, faceDescriptor } = req.body ?? {};
      const resolvedMode =
        mode === 'aadhaar' || mode === 'face' ? mode : 'mobile';
      const farmer = loginFarmer({
        mode: resolvedMode,
        mobile: mobile ? String(mobile) : undefined,
        aadhaar: aadhaar ? String(aadhaar) : undefined,
        pin: pin ? String(pin) : undefined,
        faceDescriptor: Array.isArray(faceDescriptor) ? faceDescriptor.map(Number) : undefined,
      });
      res.json({ farmer });
    } catch (error) {
      res.status(401).json({ error: error instanceof Error ? error.message : 'Login failed' });
    }
  });

  app.post('/api/farmer/register', (req, res) => {
    try {
      const { name, registrationType, mobile, aadhaar, pin, faceDescriptor, state, preferredLanguage } = req.body ?? {};
      const farmer = registerFarmer({
        name: String(name || ''),
        registrationType: registrationType === 'aadhaar' ? 'aadhaar' : 'mobile',
        mobile: mobile ? String(mobile) : undefined,
        aadhaar: aadhaar ? String(aadhaar) : undefined,
        pin: String(pin || ''),
        faceDescriptor: Array.isArray(faceDescriptor) ? faceDescriptor.map(Number) : null,
        state: state ? String(state) : undefined,
        preferredLanguage: preferredLanguage ? String(preferredLanguage) : undefined,
      });
      res.json({ farmer });
    } catch (error) {
      res.status(400).json({ error: error instanceof Error ? error.message : 'Registration failed' });
    }
  });

  app.patch('/api/farmer/language', (req, res) => {
    try {
      const { farmerId, mobile, language } = req.body ?? {};
      const key = farmerId || mobile;
      if (key && language) {
        updateFarmerLanguage(String(key), String(language));
      }
      res.json({ success: true });
    } catch {
      res.status(500).json({ error: 'Unable to update language preference' });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sasyantra server listening on http://localhost:${PORT}`);
  });
}

startServer();
