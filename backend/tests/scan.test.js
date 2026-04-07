const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const jwt = require('jsonwebtoken');

const visitorRoutes = require('../routes/visitor');
const scanRoutes = require('../routes/scan');
const authRoutes = require('../routes/auth');
const User = require('../models/User');
const Visitor = require('../models/Visitor');
const EntryLog = require('../models/EntryLog');

let mongod;
let app;
let token;

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret';
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);

  app = express();
  app.use(express.json({ limit: '2mb' }));
  app.use('/api/visitor', visitorRoutes);
  app.use('/api/scan', scanRoutes);
  app.use('/api/auth', authRoutes);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Visitor.deleteMany({}),
    EntryLog.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Admin',
    email: 'prince7079@gmail.com',
    password: 'Prince7079@',
    role: 'admin',
    department: 'IT',
  });
  token = jwt.sign({ id: admin._id.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
});

describe('scan endpoints', () => {
  test('face verification succeeds with matching descriptor', async () => {
    const descriptor = Array(128).fill(0.1);
    const visitor = await Visitor.create({
      name: 'Face Match',
      email: 'face@test.com',
      phone: '9999999999',
      purpose: 'meeting',
      personToMeet: 'Dr. Who',
      qrCode: 'qr-face-1',
      faceDescriptor: descriptor,
      status: 'approved',
    });

    const res = await request(app)
      .post('/api/scan/verify/face')
      .set('Authorization', `Bearer ${token}`)
      .send({ faceDescriptor: descriptor });

    expect(res.status).toBe(200);
    expect(res.body.verified).toBe(true);
    expect(res.body.visitor._id).toBe(visitor._id.toString());
  });

  test('entry allows thumbprint method', async () => {
    const visitor = await Visitor.create({
      name: 'Thumb Tester',
      email: 'thumb@test.com',
      phone: '8888888888',
      purpose: 'official',
      personToMeet: 'Dean',
      qrCode: 'qr-thumb-1',
      status: 'approved',
    });

    const res = await request(app)
      .post('/api/scan/entry')
      .set('Authorization', `Bearer ${token}`)
      .send({ qrCode: visitor.qrCode, visitorId: visitor._id.toString(), entryMethod: 'thumbprint' });

    expect(res.status).toBe(201);
    expect(res.body.entryLog.entryMethod).toBe('thumbprint');
  });
});
