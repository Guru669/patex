const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../src/app');

jest.setTimeout(60000);

let mongo;
let app;
let token;
let companyId;
let orderId;
let materialId;
let workerId;
let batchId;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-please-change';
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('owner setup, login and protected APIs', async () => {
  const status = await request(app).get('/api/auth/status');
  expect(status.body.needsSetup).toBe(true);

  const setup = await request(app).post('/api/auth/setup').send({
    name: 'Owner',
    email: 'owner@patex.test',
    password: 'password123'
  });
  expect(setup.status).toBe(201);
  token = setup.body.token;

  const login = await request(app).post('/api/auth/login').send({
    email: 'owner@patex.test',
    password: 'password123'
  });
  expect(login.status).toBe(200);
  token = login.body.token;

  const denied = await request(app).get('/api/companies');
  expect(denied.status).toBe(401);
});

test('companies are not hardcoded and can live in different locations', async () => {
  const auth = { Authorization: `Bearer ${token}` };
  const a = await request(app).post('/api/companies').set(auth).send({
    name: 'North Textiles',
    country: 'India',
    state: 'Tamil Nadu',
    district: 'Tiruppur',
    city: 'Tiruppur',
    area: 'Kangeyam Road'
  });
  const b = await request(app).post('/api/companies').set(auth).send({
    name: 'Coastal Wear Co',
    country: 'India',
    state: 'Kerala',
    district: 'Ernakulam',
    city: 'Kochi',
    area: 'Kalamassery'
  });
  expect(a.status).toBe(201);
  expect(b.status).toBe(201);
  companyId = a.body._id;
  const list = await request(app).get('/api/companies').set(auth);
  expect(list.body.total).toBe(2);
});

test('order, receipt, inventory, stitching, packing and dispatch workflow', async () => {
  const auth = { Authorization: `Bearer ${token}` };

  const material = await request(app).post('/api/materials').set(auth).send({
    name: 'Cut fabric bundles',
    category: 'fabric',
    unit: 'pieces',
    minStock: 10
  });
  materialId = material.body._id;

  const worker = await request(app).post('/api/workers').set(auth).send({
    name: 'Ramesh Unit',
    defaultRatePerDozen: 60
  });
  workerId = worker.body._id;

  const order = await request(app).post('/api/orders').set(auth).send({
    company: companyId,
    orderDate: new Date().toISOString(),
    status: 'Confirmed',
    lines: [{ style: 'Trunk Classic', size: 'L', colour: 'Navy', pieces: 120, rate: 40 }]
  });
  expect(order.status).toBe(201);
  orderId = order.body._id;

  await request(app).put('/api/settings').set(auth).send({ incompleteDozenRule: 'proportional' });

  const receipt = await request(app).post('/api/receipts').set(auth).send({
    order: orderId,
    receiptDate: new Date().toISOString(),
    source: 'Client cutting section',
    items: [{ material: materialId, unit: 'pieces', quantity: 120, totalPieces: 120, bundles: 10 }]
  });
  expect(receipt.status).toBe(201);
  const confirmed = await request(app).post(`/api/receipts/${receipt.body._id}/confirm`).set(auth);
  expect(confirmed.status).toBe(200);

  const balances = await request(app).get('/api/inventory/balances').set(auth);
  expect(balances.body.items[0].onHand).toBe(120);

  const batch = await request(app).post('/api/stitching').set(auth).send({
    order: orderId,
    worker: workerId,
    issuedPieces: 120,
    ratePerDozen: 60,
    materials: [{ material: materialId, quantity: 120, unit: 'pieces' }]
  });
  expect(batch.status).toBe(201);
  batchId = batch.body._id;

  const returned = await request(app).post(`/api/stitching/${batchId}/return`).set(auth).send({
    completedPieces: 120,
    rejectedPieces: 0,
    materialReturns: [{ material: materialId, returnedQuantity: 0, consumedQuantity: 120, damagedQuantity: 0 }]
  });
  expect(returned.status).toBe(200);
  expect(returned.body.chargeAmount).toBe(600);

  const packing = await request(app).post('/api/packing').set(auth).send({
    order: orderId,
    piecesPacked: 120,
    piecesPerPackage: 12
  });
  expect(packing.status).toBe(201);

  const overDispatch = await request(app).post('/api/dispatches').set(auth).send({
    order: orderId,
    pieces: 200
  });
  expect(overDispatch.status).toBe(400);

  const dispatch = await request(app).post('/api/dispatches').set(auth).send({
    order: orderId,
    pieces: 60,
    packages: 5
  });
  expect(dispatch.status).toBe(201);

  const orderAfter = await request(app).get(`/api/orders/${orderId}`).set(auth);
  expect(orderAfter.body.quantities.dispatchedPieces).toBe(60);
  expect(orderAfter.body.status).toBe('Partially Dispatched');

  const dashboard = await request(app).get('/api/dashboard').set(auth);
  expect(dashboard.body.totals.companies).toBe(2);
  expect(dashboard.body.totals.dispatchedPieces).toBe(60);
});

test('exact stock count setting and direct stock override', async () => {
  const auth = { Authorization: `Bearer ${token}` };

  // Set exact stock count via /inventory/adjust
  const adj = await request(app).post('/api/inventory/adjust').set(auth).send({
    material: materialId,
    type: 'adjustment',
    quantity: 360,
    isExactCount: true,
    notes: 'Setting count to 360'
  });
  expect(adj.status).toBe(201);

  let balances = await request(app).get('/api/inventory/balances').set(auth);
  const mat = balances.body.items.find((i) => i._id === materialId);
  expect(mat.onHand).toBe(360);

  // Direct stock override via PUT /materials/:id
  const putMat = await request(app).put(`/api/materials/${materialId}`).set(auth).send({
    onHand: 500
  });
  expect(putMat.status).toBe(200);

  balances = await request(app).get('/api/inventory/balances').set(auth);
  const matAfter = balances.body.items.find((i) => i._id === materialId);
  expect(matAfter.onHand).toBe(500);
});

test('payslip and vouchers stream cleanly even with deleted or null relations', async () => {
  const auth = { Authorization: `Bearer ${token}` };
  const charges = await request(app).get('/api/charges').set(auth);
  expect(charges.body.items.length).toBeGreaterThan(0);
  const chargeId = charges.body.items[0]._id;

  // Should succeed normally
  const res1 = await request(app).get(`/api/charges/${chargeId}/payslip`).set(auth);
  expect(res1.status).toBe(200);
  expect(res1.headers['content-type']).toBe('application/pdf');

  // Should succeed even if referenced company/order/worker are deleted
  const StitchingCharge = require('../src/models/StitchingCharge');
  await StitchingCharge.findByIdAndUpdate(chargeId, {
    $set: {
      worker: new mongoose.Types.ObjectId(),
      company: new mongoose.Types.ObjectId(),
      order: new mongoose.Types.ObjectId()
    }
  });

  const res2 = await request(app).get(`/api/charges/${chargeId}/payslip`).set(auth);
  expect(res2.status).toBe(200);
  expect(res2.headers['content-type']).toBe('application/pdf');
});

