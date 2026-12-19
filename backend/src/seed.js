import mongoose from 'mongoose';
import { config } from './config.js';
import { Area, AuthUser, Category, CollectionRequest, Payment, RecyclingCenter } from './models/index.js';
import { createUserWithPassword } from './lib/authAdmin.js';
import { computeFee } from './lib/utils.js';

const demo = process.argv.includes('--demo');
const env = process.env;

const categories = [
  { name: 'Plastic', slug: 'plastic', pricePerKg: 0.5, image: '/categories/plastic.svg', description: 'Bottles, containers and packaging that can be melted down and turned into new plastic products.', acceptedExamples: ['PET bottles', 'Milk jugs', 'Food containers', 'Shampoo bottles', 'Plastic packaging film'] },
  { name: 'Paper & Cardboard', slug: 'paper-cardboard', pricePerKg: 0.3, image: '/categories/paper.svg', description: 'Clean paper and cardboard that is pulped and re-pressed into recycled paper and packaging.', acceptedExamples: ['Newspapers', 'Cardboard boxes', 'Office paper', 'Magazines', 'Paper bags'] },
  { name: 'Glass', slug: 'glass', pricePerKg: 0.4, image: '/categories/glass.svg', description: 'Bottles and jars that can be recycled endlessly without losing quality.', acceptedExamples: ['Glass bottles', 'Jars', 'Beverage bottles'] },
  { name: 'Metal', slug: 'metal', pricePerKg: 0.9, image: '/categories/metal.svg', description: 'Aluminium and steel items that are shredded, melted and cast into new metal products.', acceptedExamples: ['Aluminium cans', 'Tin cans', 'Scrap metal', 'Metal lids', 'Foil trays'] },
  { name: 'Organic Waste', slug: 'organic-waste', pricePerKg: 0.2, image: '/categories/organic.svg', description: 'Food scraps and garden waste that are composted into nutrient-rich soil.', acceptedExamples: ['Fruit & vegetable scraps', 'Garden clippings', 'Coffee grounds', 'Leaves'] },
  { name: 'E-Waste', slug: 'e-waste', pricePerKg: 1.2, image: '/categories/ewaste.svg', description: 'Small electronics and cables that contain valuable metals recovered by specialists.', acceptedExamples: ['Phones', 'Chargers & cables', 'Keyboards', 'Small appliances', 'Remote controls'] },
];
const areas = [
  { name: 'Downtown', city: 'Metro City', description: 'Central business district and surrounding residential blocks.' },
  { name: 'Greenfield', city: 'Metro City', description: 'Residential neighbourhood on the north side.' },
  { name: 'Riverside', city: 'Metro City', description: 'Riverside apartments and small businesses.' },
  { name: 'Lakeview', city: 'Lakeshire', description: 'Lakeview estates and the surrounding commercial strip.' },
  { name: 'Old Town', city: 'Lakeshire', description: 'Historic centre with weekly collection routes.' },
  { name: 'Berlin', city: 'Germany', description: 'Scheduled pickups across Berlin.' },
  { name: 'Munich', city: 'Germany', description: 'Scheduled pickups across Munich.' },
  { name: 'Hamburg', city: 'Germany', description: 'Scheduled pickups across Hamburg.' },
  { name: 'London', city: 'United Kingdom', description: 'Scheduled pickups across London.' },
  { name: 'Paris', city: 'France', description: 'Scheduled pickups across Paris.' },
  { name: 'Madrid', city: 'Spain', description: 'Scheduled pickups across Madrid.' },
  { name: 'Rome', city: 'Italy', description: 'Scheduled pickups across Rome.' },
  { name: 'Amsterdam', city: 'Netherlands', description: 'Scheduled pickups across Amsterdam.' },
  { name: 'New York', city: 'United States', description: 'Scheduled pickups across New York.' },
  { name: 'Los Angeles', city: 'United States', description: 'Scheduled pickups across Los Angeles.' },
  { name: 'Toronto', city: 'Canada', description: 'Scheduled pickups across Toronto.' },
  { name: 'São Paulo', city: 'Brazil', description: 'Scheduled pickups across São Paulo.' },
  { name: 'Dhaka', city: 'Bangladesh', description: 'Scheduled pickups across Dhaka.' },
  { name: 'Chattogram', city: 'Bangladesh', description: 'Scheduled pickups across Chattogram.' },
  { name: 'Delhi', city: 'India', description: 'Scheduled pickups across Delhi.' },
  { name: 'Mumbai', city: 'India', description: 'Scheduled pickups across Mumbai.' },
  { name: 'Dubai', city: 'United Arab Emirates', description: 'Scheduled pickups across Dubai.' },
  { name: 'Singapore', city: 'Singapore', description: 'Scheduled pickups across Singapore.' },
  { name: 'Tokyo', city: 'Japan', description: 'Scheduled pickups across Tokyo.' },
  { name: 'Sydney', city: 'Australia', description: 'Scheduled pickups across Sydney.' },
  { name: 'Cairo', city: 'Egypt', description: 'Scheduled pickups across Cairo.' },
  { name: 'Nairobi', city: 'Kenya', description: 'Scheduled pickups across Nairobi.' },
];
const centers = [
  { name: 'GreenLoop Recycling Hub', address: '12 Industrial Park Road, Metro City' },
  { name: 'CircleWorks Processing Plant', address: '88 Harbour Lane, Lakeshire' },
  { name: 'ReNew Materials Center', address: '5 Eco Avenue, Metro City' },
];

async function ensureUser(name, email, phone, password, role) {
  const exists = await AuthUser.findOne({ email: email.toLowerCase() });
  if (exists) {
    console.log(`  = ${role} exists: ${email}`);
    return exists;
  }
  const u = await createUserWithPassword({ name, email, phone, password, role });
  console.log(`  + ${role} created: ${email}`);
  return AuthUser.findById(u.id);
}

async function seedDemoRequests(customer, operator) {
  if (await CollectionRequest.exists({ 'customerSnapshot.email': customer.email })) return console.log('  = demo requests already present');
  const cats = await Category.find().lean();
  const ar = await Area.find().lean();
  const ctr = await RecyclingCenter.find().lean();
  const byName = (n) => cats.find((c) => c.name === n);
  const mk = (n, w) => ({ category: byName(n)._id, categoryName: n, categoryImage: byName(n).image, unitPrice: byName(n).pricePerKg, estimatedWeight: w });
  const plans = [
    { m: 10, s: 'COMPLETED', items: [['Plastic', 20], ['Glass', 12]] },
    { m: 9, s: 'COMPLETED', items: [['Paper & Cardboard', 30]] },
    { m: 8, s: 'COMPLETED', items: [['Metal', 15], ['Plastic', 8]] },
    { m: 6, s: 'COMPLETED', items: [['E-Waste', 6], ['Metal', 10]] },
    { m: 5, s: 'COMPLETED', items: [['Organic Waste', 40]] },
    { m: 3, s: 'COMPLETED', items: [['Plastic', 25], ['Paper & Cardboard', 18]] },
    { m: 2, s: 'PAID', items: [['Glass', 14], ['Metal', 9]] },
    { m: 1, s: 'AWAITING_PAYMENT', items: [['Plastic', 12]] },
    { m: 1, s: 'SCHEDULED', items: [['Paper & Cardboard', 22]] },
    { m: 0, s: 'APPROVED', items: [['E-Waste', 4]] },
    { m: 0, s: 'REQUESTED', items: [['Organic Waste', 18], ['Glass', 6]] },
    { m: 0, s: 'REJECTED', items: [['Plastic', 5]] },
  ];
  let i = 0;
  for (const p of plans) {
    i++;
    const created = new Date();
    created.setUTCMonth(created.getUTCMonth() - p.m, 3 + i);
    const area = ar[i % ar.length];
    const items = p.items.map(([n, w]) => mk(n, w));
    const collected = ['COMPLETED', 'PAID', 'AWAITING_PAYMENT'].includes(p.s);
    if (collected) {
      items.forEach((it, k) => {
        it.actualWeight = Math.round(it.estimatedWeight * (0.9 + 0.05 * (k + 1)) * 10) / 10;
        if (['COMPLETED'].includes(p.s)) {
          it.recyclableWeight = Math.round(it.actualWeight * 0.8 * 10) / 10;
          it.nonRecyclableWeight = Math.round((it.actualWeight - it.recyclableWeight) * 10) / 10;
          const c = ctr[(i + k) % ctr.length];
          it.recyclingCenter = c._id;
          it.recyclingCenterName = c.name;
          it.processingStatus = 'PROCESSED';
          it.processedAt = created;
        }
      });
    }
    const total = collected ? Math.round(items.reduce((s, x) => s + x.actualWeight, 0) * 1000) / 1000 : 0;
    const finalFee = collected ? computeFee(items, 'actualWeight') : null;
    const doc = await CollectionRequest.create({
      requestNumber: `WC-DEMO-${String(i).padStart(4, '0')}`,
      customer: customer._id,
      customerSnapshot: { name: customer.name, email: customer.email, phone: customer.phone },
      operator: p.s === 'REQUESTED' || p.s === 'REJECTED' ? null : operator._id,
      operatorSnapshot: p.s === 'REQUESTED' || p.s === 'REJECTED' ? undefined : { name: operator.name, email: operator.email, phone: operator.phone },
      items,
      pickup: { address: `${10 + i} Maple Street, Apt ${i}`, area: area._id, areaName: area.name, city: area.city, preferredDate: created, preferredTimeSlot: '10:00 - 12:00', instructions: '' },
      schedule: ['SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'].includes(p.s) ? { date: created, timeSlot: '10:00 - 12:00', confirmedAt: created } : undefined,
      status: p.s,
      paymentStatus: ['PAID', 'COMPLETED'].includes(p.s) ? 'PAID' : 'UNPAID',
      estimatedFee: computeFee(items, 'estimatedWeight'),
      finalFee,
      finalFeeConfirmedAt: collected ? created : undefined,
      collectedAt: collected ? created : undefined,
      totalActualWeight: total,
      paidAt: ['PAID', 'COMPLETED'].includes(p.s) ? created : undefined,
      completedAt: p.s === 'COMPLETED' ? created : undefined,
      rejectionReason: p.s === 'REJECTED' ? 'Area not serviced on the requested date' : '',
      timeline: [{ status: 'REQUESTED', note: 'Request submitted', byRole: 'customer', byName: customer.name, at: created }, { status: p.s, note: 'Demo data', byRole: 'system', byName: 'Seed', at: created }],
      createdAt: created,
      updatedAt: created,
    });
    if (['PAID', 'COMPLETED'].includes(p.s)) {
      await Payment.create({ paymentRef: `PAY-DEMO-${i}`, request: doc._id, requestNumber: doc.requestNumber, customer: customer._id, amount: finalFee, currency: config.stripe.currency, method: 'card', status: 'PAID', stripeSessionId: `cs_demo_${i}`, transactionId: `pi_demo_${i}`, paidAt: created });
    }
  }
  console.log(`  + ${plans.length} demo requests (+ payments) created`);
}

async function main() {
  await mongoose.connect(config.mongoUri);
  console.log(`Seeding "${mongoose.connection.name}" on ${mongoose.connection.host} ...`);
  await Promise.all([Area, Category, CollectionRequest, Payment, RecyclingCenter].map((m) => m.createIndexes()));

  for (const c of categories) await Category.updateOne({ slug: c.slug }, { $setOnInsert: { ...c, isActive: true } }, { upsert: true });
  for (const a of areas) await Area.updateOne({ name: a.name, city: a.city }, { $setOnInsert: { ...a, isActive: true } }, { upsert: true });
  for (const c of centers) await RecyclingCenter.updateOne({ name: c.name }, { $setOnInsert: { ...c, isActive: true } }, { upsert: true });
  console.log('  categories, areas and recycling centers ready');

  // Secure initial setup of the Admin: credentials come from environment variables only.
  await ensureUser(env.ADMIN_NAME || 'Platform Admin', env.ADMIN_EMAIL || 'admin@ecocycle.test', '+10000000001', env.ADMIN_PASSWORD || 'Admin@12345', 'admin');
  const operator = await ensureUser('Omar Operator', env.OPERATOR_EMAIL || 'operator@ecocycle.test', '+10000000002', env.OPERATOR_PASSWORD || 'Operator@12345', 'operator');
  const customer = await ensureUser('Casey Customer', env.CUSTOMER_EMAIL || 'customer@ecocycle.test', '+10000000003', env.CUSTOMER_PASSWORD || 'Customer@12345', 'customer');
  if (demo) await seedDemoRequests(customer, operator);
  await mongoose.disconnect();
  console.log('Done.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
