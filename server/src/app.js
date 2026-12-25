import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import inventoryRoutes from './routes/inventory.js';
import userRoutes from './routes/users.js';
import shopRoutes from './routes/shop.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || ['http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true }));
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'NOELIQ API' }));
  app.use('/api/auth', authRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/inventory', inventoryRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/shop', shopRoutes);
  app.use('/api', (_req, res) => res.status(404).json({ message: 'Không tìm thấy API' }));

  // Phục vụ client đã build (npm run build trong client/)
  const dist = path.join(__dirname, '../../client/dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON không hợp lệ' });
    if (err.status) return res.status(err.status).json({ message: err.message, errors: err.errors });
    if (String(err.code || '').startsWith('SQLITE_CONSTRAINT')) {
      console.error('[constraint]', err.message);
      return res.status(409).json({ message: 'Dữ liệu vi phạm ràng buộc (trùng lặp hoặc không hợp lệ)' });
    }
    console.error(err);
    res.status(500).json({ message: 'Lỗi hệ thống' });
  });
  return app;
}
