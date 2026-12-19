import mongoose from 'mongoose';
import { REQUEST_STATUSES, PAYMENT_STATUSES } from '../lib/utils.js';

const { Schema } = mongoose;

/** Better Auth owns the `user` collection. We read/update it through a loose model. */
export const AuthUser = mongoose.models.AuthUser || // strictQuery must be off here: this schema declares no fields, so the global strictQuery=true would
// silently drop filters such as { role: 'operator' } and match every user.
mongoose.model('AuthUser', new Schema({}, { strict: false, strictQuery: false, collection: 'user' }));

export const Category = mongoose.model(
  'Category',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      slug: { type: String, required: true, unique: true },
      description: { type: String, required: true, trim: true },
      image: { type: String, required: true },
      imagePublicId: String,
      pricePerKg: { type: Number, required: true, min: 0 },
      acceptedExamples: [String],
      isActive: { type: Boolean, default: true, index: true },
    },
    { timestamps: true }
  )
);

export const Area = mongoose.model(
  'Area',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      description: { type: String, trim: true, default: '' },
      isActive: { type: Boolean, default: true, index: true },
    },
    { timestamps: true }
  )
);

export const RecyclingCenter = mongoose.model(
  'RecyclingCenter',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      address: { type: String, trim: true, default: '' },
      isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

const itemSchema = new Schema(
  {
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    categoryName: { type: String, required: true },
    categoryImage: String,
    unitPrice: { type: Number, required: true }, // price per kg saved at request time
    estimatedWeight: { type: Number, required: true, min: 0.1 },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    actualWeight: { type: Number, default: null },
    // recycling
    recyclableWeight: { type: Number, default: null },
    nonRecyclableWeight: { type: Number, default: null },
    recyclingCenter: { type: Schema.Types.ObjectId, ref: 'RecyclingCenter', default: null },
    recyclingCenterName: { type: String, default: '' },
    processingNotes: { type: String, default: '' },
    processingStatus: { type: String, enum: ['PENDING', 'PROCESSED'], default: 'PENDING' },
    processedAt: Date,
  },
  { _id: false }
);

const timelineSchema = new Schema(
  {
    status: String,
    note: String,
    at: { type: Date, default: Date.now },
    byRole: String,
    byName: String,
  },
  { _id: false }
);

const requestSchema = new Schema(
  {
    requestNumber: { type: String, required: true, unique: true },
    customer: { type: Schema.Types.ObjectId, required: true, index: true },
    customerSnapshot: { name: String, email: String, phone: String },
    operator: { type: Schema.Types.ObjectId, default: null, index: true },
    operatorSnapshot: { name: String, email: String, phone: String },
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    pickup: {
      address: { type: String, required: true },
      area: { type: Schema.Types.ObjectId, ref: 'Area', required: true },
      areaName: String,
      city: String,
      preferredDate: { type: Date, required: true },
      preferredTimeSlot: { type: String, required: true },
      instructions: { type: String, default: '' },
    },
    schedule: { date: Date, timeSlot: String, confirmedAt: Date },
    status: { type: String, enum: REQUEST_STATUSES, default: 'REQUESTED', index: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'UNPAID', index: true },
    estimatedFee: { type: Number, required: true },
    finalFee: { type: Number, default: null },
    finalFeeConfirmedAt: Date,
    collectionNotes: { type: String, default: '' },
    collectionProof: { type: String, default: '' },
    collectedAt: Date,
    totalActualWeight: { type: Number, default: 0 },
    rejectionReason: { type: String, default: '' },
    cancelReason: { type: String, default: '' },
    paidAt: Date,
    completedAt: Date,
    timeline: [timelineSchema],
  },
  { timestamps: true }
);
requestSchema.index({ createdAt: -1 });
export const CollectionRequest = mongoose.model('CollectionRequest', requestSchema);

const paymentSchema = new Schema(
  {
    paymentRef: { type: String, required: true, unique: true },
    request: { type: Schema.Types.ObjectId, ref: 'CollectionRequest', required: true, index: true },
    requestNumber: String,
    customer: { type: Schema.Types.ObjectId, required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'usd' },
    method: { type: String, default: 'card' },
    gateway: { type: String, default: 'stripe' },
    status: { type: String, enum: ['PENDING', 'PAID', 'FAILED', 'CANCELLED'], default: 'PENDING', index: true },
    stripeSessionId: { type: String, required: true, unique: true },
    transactionId: { type: String }, // Stripe PaymentIntent id (set only after verification)
    paidAt: Date,
    failureReason: String,
    receiptUrl: String,
  },
  { timestamps: true }
);
// Only ONE successful payment may ever exist per collection request
paymentSchema.index({ request: 1 }, { unique: true, partialFilterExpression: { status: 'PAID' }, name: 'one_paid_per_request' });
// A gateway transaction can only be recorded once
paymentSchema.index({ transactionId: 1 }, { unique: true, partialFilterExpression: { transactionId: { $type: 'string' } }, name: 'unique_txn' });
export const Payment = mongoose.model('Payment', paymentSchema);

export const Notification = mongoose.model(
  'Notification',
  new Schema(
    {
      user: { type: Schema.Types.ObjectId, required: true, index: true },
      title: { type: String, required: true },
      message: { type: String, required: true },
      type: { type: String, default: 'info' },
      link: String,
      isRead: { type: Boolean, default: false },
    },
    { timestamps: true }
  )
);
