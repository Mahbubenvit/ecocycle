import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.js';
import { UPLOAD_DIR } from './lib/upload.js';
import { errorHandler, notFoundHandler, asyncHandler } from './lib/errors.js';
import { getStripe } from './lib/stripe.js';
import { settleSession } from './lib/payments.js';
import publicRoutes from './routes/public.js';
import commonRoutes from './routes/common.js';
import aiRoutes from './routes/ai.js';
import customerRoutes from './routes/customer.js';
import operatorRoutes from './routes/operator.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin || config.corsOrigins.includes(origin)) return cb(null, true);
        cb(new Error(`CORS blocked for origin ${origin}`));
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );
  if (!config.isProd) app.use(morgan('dev'));

  // Stripe webhook needs the RAW body – must be registered BEFORE express.json()
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    asyncHandler(async (req, res) => {
      let event;
      try {
        event = getStripe().webhooks.constructEvent(req.body, req.headers['stripe-signature'], config.stripe.webhookSecret);
      } catch (e) {
        return res.status(400).json({ success: false, message: `Webhook signature verification failed` });
      }
      const types = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed', 'checkout.session.expired'];
      if (types.includes(event.type)) {
        try {
          await settleSession(event.data.object.id); // re-verifies with Stripe, idempotent
        } catch (e) {
          console.error('[webhook] settle failed', e.message);
          return res.status(500).json({ received: false });
        }
      }
      res.json({ received: true });
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use('/uploads', express.static(UPLOAD_DIR));
  app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false }));

  app.get('/', (req, res) => res.json({ name: 'EcoCycle API', status: 'ok', docs: '/api/health' }));
  app.get('/api/health', (req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));

  app.use('/api', publicRoutes);
  app.use('/api', commonRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/customer', customerRoutes);
  app.use('/api/operator', operatorRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
