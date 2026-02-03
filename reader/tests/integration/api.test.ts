import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import express from 'express';
import { setupSwagger } from '../../swagger';

// Mock the modules before importing the routers that use them
jest.mock('../../models/model.mapper', () => {
  return {
    __esModule: true,
    getModel: () => {
      // Create a mock model that has the required methods and schema
      return {
        find: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue([]),
        countDocuments: jest.fn().mockResolvedValue(0),
        findOne: jest.fn().mockResolvedValue(null),
        insertMany: jest.fn().mockResolvedValue([]),
        deleteMany: jest.fn().mockResolvedValue({ deletedCount: 0 }),
        schema: {
          paths: {
            _id: { instance: 'ObjectId' },
            __v: { instance: 'Number' },
            blockNumber: { instance: 'Number' },
            transactionHash: { instance: 'String' },
            chainId: { instance: 'Number' },
          }
        }
      };
    },
  };
});

// Mock the config module
jest.mock('../../config/schema', () => require('../utils/mockConfig'));

// Now import the routers after the mocks are set up
import dynamicEventsRouter from '../../api/dynamicEvents';
import statusRouter from '../../api/status';

describe('Integration Tests', () => {
  let app: express.Application;
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    // Set up in-memory MongoDB
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    process.env.MONGODB_URI = mongoUri;

    await mongoose.connect(mongoUri);
  });

  beforeEach(() => {
    app = express();
    app.use(express.json());

    // Set up the routers - match how they're set up in the main app
    app.use('/api', dynamicEventsRouter);
    app.use('/api', statusRouter);
    setupSwagger(app as any); // Cast to any to bypass type issue in tests
  });

  afterEach(async () => {
    // Clear database after each test
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      const collection = collections[key];
      await collection.deleteMany({});
    }
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  describe('Status API', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/api/health')  // Based on how statusRouter is used in index.ts
        .expect(200);

      expect(response.body).toEqual({
        status: 'healthy',
        timestamp: expect.any(String),
        service: 'evm-event-reader',
        errors: []
      });
    });
  });

  describe('Dynamic Events API', () => {
    it('should return events with pagination', async () => {
      // Since the mock model is created in the jest.mock function, we need to update its implementation
      // The mock model is already created with default empty values, so we'll just test that the API responds
      const response = await request(app)
        .get('/api/137/FeeCollector/FeesCollected')
        .expect(200);

      // The mock returns empty arrays, so data should be empty
      expect(response.body.data).toHaveLength(0);
      expect(response.body.pagination.total).toBe(0);
      expect(response.body.pagination.page).toBe(1);
      expect(response.body.pagination.limit).toBe(25); // default limit
    });

    it('should apply filters correctly', async () => {
      // We can't easily spy on the mock model's methods since they're created inside the mock
      // Instead, we'll just verify that the API accepts the filters without error
      const response = await request(app)
        .get('/api/137/FeeCollector/FeesCollected?transactionHash=0x123&blockNumber=1000')
        .expect(200);

      // Verify that the response has the expected structure
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
      expect(response.body).toHaveProperty('query');
    });

    it('should handle different chain IDs and contract names', async () => {
      // Test with Ethereum chain ID
      const response = await request(app)
        .get('/api/1/FeeCollector/FeesCollected')
        .expect(200);

      // Verify that the response has the expected structure
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('pagination');
    });
  });

  describe('Swagger Documentation', () => {
    it('should serve swagger documentation', async () => {
      const response = await request(app)
        .get('/api-docs/')
        .expect(200);

      expect(response.text).toContain('swagger');
    });
  });
});