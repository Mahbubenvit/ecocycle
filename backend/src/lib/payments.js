import crypto from 'node:crypto';
import { config } from '../config.js';
import { CollectionRequest, Payment } from '../models/index.js';
import { getStripe } from './stripe.js';
import { notify, notifyAdmins } from './notify.js';
import { badRequest, conflict, forbidden, notFound } from './errors.js';

const newRef = () => `PAY-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

/** Creates (or re-creates, for retries) a Stripe Checkout session for an AWAITING_PAYMENT request. */
export async function createCheckout(user, requestId) {
  const stripe = getStripe();
  const request = await CollectionRequest.findOne({ _id: requestId, customer: user._id });
  if (!request) throw notFound('Request not found');
  if (request.paymentStatus === 'PAID' || request.status === 'PAID' || request.status === 'COMPLETED') {
    throw conflict('This request has already been paid');
  }
  if (request.status !== 'AWAITING_PAYMENT') throw badRequest('This request is not ready for payment yet');
  if (!request.finalFee || request.finalFee <= 0) throw badRequest('Final fee is not available');
  const amountMinor = Math.round(request.finalFee * 100);
  if (amountMinor < 50) throw badRequest('Final amount is below the payment gateway minimum (0.50)');

  // Re-verify any earlier open sessions first – if one was actually paid we must not charge twice.
  const open = await Payment.find({ request: request._id, status: 'PENDING' });
  for (const p of open) {
    try {
      await settleSession(p.stripeSessionId);
    } catch (e) {
      /* ignore – handled below */
    }
  }
  const fresh = await CollectionRequest.findById(request._id);
  if (fresh.paymentStatus === 'PAID') throw conflict('This request has already been paid');

  // Retire previous pending sessions
  for (const p of await Payment.find({ request: request._id, status: 'PENDING' })) {
    try {
      await stripe.checkout.sessions.expire(p.stripeSessionId);
    } catch (e) {
      /* already expired/complete */
    }
    p.status = 'CANCELLED';
    p.failureReason = 'Superseded by a new payment attempt';
    await p.save();
  }

  const paymentRef = newRef();
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    customer_email: user.email,
    client_reference_id: String(request._id),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: config.stripe.currency,
          unit_amount: amountMinor,
          product_data: { name: `Waste collection ${request.requestNumber}`, description: 'EcoCycle collection fee (actual weight x price per kg)' },
        },
      },
    ],
    metadata: { requestId: String(request._id), paymentRef, customerId: user.id },
    success_url: `${config.frontendUrl}/dashboard/payments/result?status=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${config.frontendUrl}/dashboard/payments/result?status=cancelled&session_id={CHECKOUT_SESSION_ID}`,
  });

  await Payment.create({
    paymentRef,
    request: request._id,
    requestNumber: request.requestNumber,
    customer: user._id,
    amount: request.finalFee,
    currency: config.stripe.currency,
    stripeSessionId: session.id,
    status: 'PENDING',
  });
  await CollectionRequest.updateOne({ _id: request._id, paymentStatus: { $ne: 'PAID' } }, { $set: { paymentStatus: 'PENDING' } });
  return { url: session.url, sessionId: session.id };
}

async function markFailed(payment, status, reason) {
  const updated = await Payment.findOneAndUpdate(
    { _id: payment._id, status: 'PENDING' },
    { $set: { status, failureReason: reason } },
    { new: true }
  );
  if (updated) {
    await CollectionRequest.updateOne(
      { _id: payment.request, paymentStatus: { $in: ['PENDING', 'UNPAID', 'FAILED'] } },
      { $set: { paymentStatus: status === 'FAILED' ? 'FAILED' : 'UNPAID' } }
    );
  }
  return updated || (await Payment.findById(payment._id));
}

/**
 * The ONLY place where a payment can become PAID.
 * It asks Stripe (server to server) for the real state of the session, validates amount / currency /
 * ownership, and then performs atomic, idempotent updates so webhooks + the success page can race safely.
 */
export async function settleSession(sessionId, { expectCustomerId } = {}) {
  const payment = await Payment.findOne({ stripeSessionId: sessionId });
  if (!payment) throw notFound('Payment session not found');
  if (expectCustomerId && String(payment.customer) !== String(expectCustomerId)) throw forbidden('Not your payment');
  if (payment.status === 'PAID') return payment; // already processed – idempotent

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent.latest_charge'] });

  // --- integrity checks against our own records
  const request = await CollectionRequest.findById(payment.request);
  if (!request) throw notFound('Request not found');
  const sameMeta = session.metadata?.requestId === String(payment.request) && session.metadata?.paymentRef === payment.paymentRef;
  const sameAmount = session.amount_total === Math.round(payment.amount * 100) && session.currency === payment.currency;
  const feeUnchanged = Math.round((request.finalFee || 0) * 100) === Math.round(payment.amount * 100);
  if (!sameMeta || !sameAmount || !feeUnchanged) {
    return markFailed(payment, 'FAILED', 'Gateway verification mismatch (amount, currency or reference)');
  }

  if (session.payment_status === 'paid') {
    const intent = typeof session.payment_intent === 'object' ? session.payment_intent : null;
    const txnId = intent?.id || (typeof session.payment_intent === 'string' ? session.payment_intent : null);
    if (!txnId) return markFailed(payment, 'FAILED', 'Gateway returned no transaction id');
    const charge = intent?.latest_charge && typeof intent.latest_charge === 'object' ? intent.latest_charge : null;
    const paidAt = new Date();
    let claimed;
    try {
      const set = {
        status: 'PAID',
        transactionId: txnId,
        paidAt,
        method: charge?.payment_method_details?.type || session.payment_method_types?.[0] || 'card',
      };
      if (charge?.receipt_url) set.receiptUrl = charge.receipt_url;
      claimed = await Payment.findOneAndUpdate(
        { _id: payment._id, status: { $in: ['PENDING', 'FAILED', 'CANCELLED'] } },
        { $set: set, $unset: { failureReason: '' } },
        { new: true }
      );
    } catch (e) {
      if (e?.code === 11000) {
        // Another payment is already PAID for this request (or the same txn was recorded) -> duplicate charge
        await Payment.updateOne({ _id: payment._id }, { $set: { status: 'FAILED', failureReason: 'Duplicate payment detected – refund issued' } });
        try {
          if (txnId) await stripe.refunds.create({ payment_intent: txnId });
        } catch (re) {
          console.error('[payments] duplicate refund failed', re.message);
        }
        return Payment.findById(payment._id);
      }
      throw e;
    }
    if (!claimed) return Payment.findById(payment._id);

    const updated = await CollectionRequest.findOneAndUpdate(
      { _id: payment.request, paymentStatus: { $ne: 'PAID' }, status: 'AWAITING_PAYMENT' },
      {
        $set: { status: 'PAID', paymentStatus: 'PAID', paidAt },
        $push: { timeline: { status: 'PAID', note: `Payment verified (${payment.paymentRef})`, byRole: 'system', byName: 'Payment gateway' } },
      },
      { new: true }
    );
    if (updated) {
      await notify(updated.customer, {
        title: 'Payment completed',
        message: `Your payment for ${updated.requestNumber} was verified. Thank you for recycling!`,
        type: 'payment',
        link: `/dashboard/requests/${updated._id}`,
      });
      if (updated.operator) {
        await notify(updated.operator, {
          title: 'Request paid – ready for recycling',
          message: `${updated.requestNumber} has been paid. Please record the sorting and recycling details.`,
          type: 'payment',
          link: '/operator/recycling',
        });
      }
      await notifyAdmins({ title: 'Payment received', message: `${updated.requestNumber} was paid (${payment.amount.toFixed(2)}).`, type: 'payment', link: `/admin/requests?q=${updated.requestNumber}` });
    }
    return claimed;
  }

  if (session.status === 'expired') return markFailed(payment, 'FAILED', 'Payment session expired');
  // still open / unpaid
  return payment;
}

export async function cancelSession(sessionId, customerId) {
  const payment = await Payment.findOne({ stripeSessionId: sessionId, customer: customerId });
  if (!payment) throw notFound('Payment session not found');
  if (payment.status !== 'PENDING') return payment;
  // A cancel redirect is NOT proof of non-payment – confirm with the gateway first.
  const settled = await settleSession(sessionId, { expectCustomerId: customerId });
  if (settled.status !== 'PENDING') return settled;
  try {
    await getStripe().checkout.sessions.expire(sessionId);
  } catch (e) {
    /* ignore */
  }
  return markFailed(payment, 'CANCELLED', 'Cancelled by customer');
}
