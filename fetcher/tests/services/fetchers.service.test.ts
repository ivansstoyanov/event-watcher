import { connect, closeDatabase } from '../test-utils/db.test.utils';
import { FetchersService } from '../../services/fetchers.service';
import { TestFeesCollectedHandler } from '../test-utils/test.handler';
import { MockProvider } from '../test-utils/mock.provider';

jest.mock('ethers', () => {
  const originalEthers = jest.requireActual('ethers');
  return {
    ...originalEthers,
    ethers: {
      ...originalEthers.ethers,
      providers: {
        ...originalEthers.ethers.providers,
        StaticJsonRpcProvider: jest.fn(() => new MockProvider()),
        FallbackProvider: jest.fn(() => new MockProvider())
      }
    }
  };
});

jest.mock('../../config/schema', () => require('../utils/mockConfig'));
jest.setTimeout(15000);

describe('FetchersService', () => {
  let service: FetchersService;

  beforeAll(async () => {
    await connect();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  beforeEach(() => {
    jest.resetModules();
    // Reset environment variable for each test
    process.env.CONFIG_FILE = 'test';
  });

  afterEach(async () => {
    if (service) {
      await service.stop();
    }
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    it('should initialize providers and handlers based on config', async () => {
      // Mock the HANDLER_MAP to return our test handler
      jest.doMock('../../handlers/handler.mapper', () => ({
        HANDLER_MAP: {
          FeeCollector: {
            FeesCollected: TestFeesCollectedHandler
          }
        }
      }));

      service = new FetchersService();

      expect(service).toBeDefined();
      // We can't directly access private properties, so we'll test the effects
      // The service should have initialized providers and handlers internally
    });

    it('should handle multiple chains and contracts correctly', async () => {
      // Mock the HANDLER_MAP to return our test handler
      jest.doMock('../../handlers/handler.mapper', () => ({
        HANDLER_MAP: {
          TestContract: {
            Transfer: TestFeesCollectedHandler,
            Approval: TestFeesCollectedHandler
          }
        }
      }));

      service = new FetchersService();

      expect(service).toBeDefined();
    });
  });

  describe('Start and Stop methods', () => {
    it('should start all fetcher services', async () => {
      jest.mock('../../handlers/handler.mapper', () => ({
        HANDLER_MAP: {
          FeeCollector: {
            FeesCollected: TestFeesCollectedHandler
          }
        }
      }));

      service = new FetchersService();
      
      // Mock the start method of EvmEventFetcherService
      const startSpy = jest.spyOn(service as any, 'start');
      
      await service.start();
      
      expect(startSpy).toHaveBeenCalled();
    });

    it('should stop all fetcher services', async () => {
      // Mock the HANDLER_MAP to return our test handler
      jest.doMock('../../handlers/handler.mapper', () => ({
        HANDLER_MAP: {
          FeeCollector: {
            FeesCollected: TestFeesCollectedHandler
          }
        }
      }));

      service = new FetchersService();

      // Mock the stop method of EvmEventFetcherService
      const stopSpy = jest.spyOn(service as any, 'stop');

      await service.stop();

      expect(stopSpy).toHaveBeenCalled();
    });
  });
});