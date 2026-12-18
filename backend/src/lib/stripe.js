import Stripe from 'stripe';
import { config } from '../config.js';

let client;
export function getStripe() {
  if (!config.stripe.secretKey) {
    const e = new Error('Payment gateway is not configured');
    e.status = 503;
    throw e;
  }
  if (!client) client = new Stripe(config.stripe.secretKey);
  return client;
}
