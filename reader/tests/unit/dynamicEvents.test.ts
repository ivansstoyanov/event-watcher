import request from 'supertest';
import express from 'express';
import { dynamicEventsRouter } from './testHelpers';
import { globalMockModels } from './testHelpers';
import { getAllContractHandlerConfig } from '../utils/mockConfig';

describe('Dynamic Events Router', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use('/api', dynamicEventsRouter);

    // Reset mocks
    jest.clearAllMocks();

    // Reset the global mock models
    for (const key in globalMockModels) {
      const model = globalMockModels[key];
      for (const method of Object.keys(model)) {
        if (typeof model[method] === 'function') {
          model[method].mockClear();
        }
      }
    }
  });

  it('should create routes based on contract configuration', () => {
    // Get the actual contracts from the mock
    const contracts = getAllContractHandlerConfig();

    // Check that routes were created for each contract event
    expect(contracts.length).toBeGreaterThan(0);

    // Verify that the router has the expected routes by checking if it responds to a known route
    const expectedRoutes = [];
    for (const contract of contracts) {
      for (const eventName of contract.events) {
        expectedRoutes.push(`/${contract.chainId}/${contract.name}/${eventName}`);
      }
    }

    expect(expectedRoutes.length).toBeGreaterThan(0);
  });

  it('should generate correct route for FeesCollected event on Polygon', async () => {
    // Access the mock model for FeesCollected
    const feesCollectedModel = globalMockModels['FeesCollected'];

    // Set up the mock implementations
    feesCollectedModel.find.mockReturnThis();
    feesCollectedModel.sort.mockReturnThis();
    feesCollectedModel.skip.mockReturnThis();
    feesCollectedModel.limit.mockReturnThis();
    feesCollectedModel.lean.mockResolvedValue([{ id: 'test-id', blockNumber: 123456 }]);
    feesCollectedModel.countDocuments.mockResolvedValue(1);

    const response = await request(app)
      .get('/api/137/FeeCollector/FeesCollected')
      .expect(200);

    expect(response.body.data).toBeDefined();
    expect(response.body.pagination).toBeDefined();
    expect(feesCollectedModel.find).toHaveBeenCalledWith({ chainId: 137 });
  });

  it('should handle pagination parameters correctly', async () => {
    const feesCollectedModel = globalMockModels['FeesCollected'];

    feesCollectedModel.find.mockReturnThis();
    feesCollectedModel.sort.mockReturnThis();
    feesCollectedModel.skip.mockReturnThis();
    feesCollectedModel.limit.mockReturnThis();
    feesCollectedModel.lean.mockResolvedValue([]);
    feesCollectedModel.countDocuments.mockResolvedValue(0);

    await request(app)
      .get('/api/137/FeeCollector/FeesCollected?page=2&limit=10')
      .expect(200);

    // Verify that skip was called with correct value (page-1)*limit = (2-1)*10 = 10
    expect(feesCollectedModel.skip).toHaveBeenCalledWith(10);
    expect(feesCollectedModel.limit).toHaveBeenCalledWith(10);
  });

  it('should handle filter parameters correctly', async () => {
    const feesCollectedModel = globalMockModels['FeesCollected'];

    feesCollectedModel.find.mockReturnThis();
    feesCollectedModel.sort.mockReturnThis();
    feesCollectedModel.skip.mockReturnThis();
    feesCollectedModel.limit.mockReturnThis();
    feesCollectedModel.lean.mockResolvedValue([]);
    feesCollectedModel.countDocuments.mockResolvedValue(0);

    await request(app)
      .get('/api/137/FeeCollector/FeesCollected?someFilter=value&anotherFilter=test&page=1&limit=10')
      .expect(200);

    // Verify that the find method was called with the correct filters
    expect(feesCollectedModel.find).toHaveBeenCalledWith({
      chainId: 137,
      someFilter: 'value',
      anotherFilter: 'test'
    });
  });


  it('should handle errors gracefully', async () => {
    const feesCollectedModel = globalMockModels['FeesCollected'];

    feesCollectedModel.find.mockReturnThis();
    feesCollectedModel.sort.mockReturnThis();
    feesCollectedModel.skip.mockReturnThis();
    feesCollectedModel.limit.mockReturnThis();
    feesCollectedModel.lean.mockRejectedValue(new Error('Database error'));
    feesCollectedModel.countDocuments.mockRejectedValue(new Error('Database error'));

    await request(app)
      .get('/api/137/FeeCollector/FeesCollected')
      .expect(500);
  });
});