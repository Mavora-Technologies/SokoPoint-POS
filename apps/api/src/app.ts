import express, { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import cors from 'cors';

import { aiRoutes } from './modules/ai/ai.routes';
import { authRoutes } from './modules/auth/auth.routes';
import productRoutes from './modules/products/products.routes';
import { ordersRoutes } from './modules/orders/orders.routes';
import inventoryRoutes from './modules/inventory/inventory.routes';
import categoryRoutes from './modules/categories/categories.routes';
import { customerRoutes } from './modules/customers/customers.routes';
import { supplierRoutes } from './modules/purchasing/suppliers.routes';
import { purchasingRoutes } from './modules/purchasing/purchasing.routes';
import { expenseRoutes } from './modules/finance/expenses.routes';
import { financeRoutes } from './modules/finance/finance.routes';
import branchRoutes from './modules/branches/branches.routes';
import { tillRoutes } from './modules/tills/tills.routes';
import shiftsRoutes from './modules/shifts/shifts.routes';
import reportRoutes from './modules/reports/reports.routes';
import creditRoutes from './modules/finance/credit.routes';
import refundRoutes from './modules/refunds/refunds.routes';
import supportRoutes from './modules/support/support.routes';
import wholesaleRoutes from './modules/wholesale/wholesale.routes';
import quotationsRoutes from './modules/quotations/quotations.routes';
import loyaltyRoutes from './modules/loyalty/loyalty.routes';
import barcodeRoutes from './modules/barcodes/barcodes.routes';
import pricingRoutes from './modules/pricing/pricing.routes';
import { analyticsRoutes } from './modules/analytics/analytics.routes';
import { settingsRoutes } from './modules/settings/settings.routes';
import { auditRoutes } from './modules/audit/audit.routes';
import { notificationsRoutes } from './modules/notifications/notifications.routes';
import { systemAuditMiddleware } from './middleware/auditMiddleware';

const ALLOWED_HEADERS = [
  'Origin',
  'X-Requested-With',
  'Content-Type',
  'Accept',
  'Authorization',
  'x-auth-token',
  'x-tenant-id',
  'x-branch-id',
  'tenantid',
];

export const createApp = () => {
  const app = express();

  app.set('trust proxy', 1);

  // ==========================================
  // 1. BULLETPROOF CORS + PREFLIGHT SHORT-CIRCUIT
  // ==========================================
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
    } else {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', ALLOWED_HEADERS.join(', '));

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    return next();
  });

  app.use(
    cors({
      origin: (_origin, callback) => callback(null, true),
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ALLOWED_HEADERS,
    })
  );

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // ==========================================
  // 2. SYSTEM-WIDE AUDIT MIDDLEWARE (BEFORE ROUTES)
  // ==========================================
  app.use(systemAuditMiddleware);

  // ==========================================
  // 3. API ROUTES
  // ==========================================
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ success: true, status: 'healthy', service: 'sokopoint-pos-api' });
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/products', productRoutes);
  app.use('/api/v1/orders', ordersRoutes);
  app.use('/api/v1/inventory', inventoryRoutes);
  app.use('/api/v1/categories', categoryRoutes);
  app.use('/api/v1/customers', customerRoutes);
  app.use('/api/v1/suppliers', supplierRoutes);
  app.use('/api/v1/purchase-orders', purchasingRoutes);
  app.use('/api/v1/expenses', expenseRoutes);
  app.use('/api/v1/finance', financeRoutes);
  app.use('/api/v1/branches', branchRoutes);
  app.use('/api/v1/tills', tillRoutes);
  app.use('/api/v1/shifts', shiftsRoutes);
  app.use('/api/v1/reports', reportRoutes);
  app.use('/api/v1/credit', creditRoutes);
  app.use('/api/v1/refunds', refundRoutes);
  app.use('/api/v1/support', supportRoutes);
  app.use('/api/v1/wholesale', wholesaleRoutes);
  app.use('/api/v1/quotations', quotationsRoutes);
  app.use('/api/v1/loyalty', loyaltyRoutes);
  app.use('/api/v1/barcodes', barcodeRoutes);
  app.use('/api/v1/pricing', pricingRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/settings', settingsRoutes);
  app.use('/api/v1/audit', auditRoutes);
  app.use('/api/v1/notifications', notificationsRoutes);
  app.use('/api/v1/ai', aiRoutes);

  // Aliases
  app.use('/auth', authRoutes);
  app.use('/api/auth', authRoutes);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  // ==========================================
  // 4. CENTRALIZED ERROR HANDLER
  // ==========================================
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled Server Error:', err);
    res.status(500).json({
      success: false,
      error: 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected server error occurred.',
    });
  });

  return app;
};