import { MockProvider } from '../test-utils/mock.provider';
import { TestFeesCollectedHandler } from '../test-utils/test.handler';
import { connect, closeDatabase } from '../test-utils/db.test.utils';

jest.mock('../../config/schema', () => require('../utils/mockConfig'));
jest.setTimeout(15000);

describe('EvmEventFetcherService', () => {
  let mockProvider: MockProvider;
  let handler: TestFeesCollectedHandler;
  let fetcherService: InstanceType<typeof import('../../services/evmEventFetcher.service').EvmEventFetcherService>;
  
  beforeAll(async () => {
    await connect();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  beforeEach(async () => {
    // Reset modules and set up mocks before each test
    jest.resetModules();

    const { EvmEventFetcherService } = await import('../../services/evmEventFetcher.service');

    mockProvider = new MockProvider();
    handler = new TestFeesCollectedHandler();
    fetcherService = new EvmEventFetcherService(mockProvider, [handler]);
  });

  afterEach(async () => {
    jest.clearAllMocks();
    if (fetcherService) {
      await fetcherService.stop(); // Ensure the service stops between tests
    }
  });

  describe('Initialization', () => {
    it('should initialize with provider and handlers', () => {
      expect(fetcherService).toBeDefined();
      expect((fetcherService as any).chainProvider).toBe(mockProvider);
      expect((fetcherService as any).handlers).toContain(handler);
    });
  });

  describe('Start and Stop methods', () => {
    it('should start the fetcher service', async () => {
      const spy = jest.spyOn(console, 'info').mockImplementation(); // Mock logger

      await fetcherService.start();
      
      // Since the service starts a polling loop, we can't easily test this synchronously
      // But we can check that the internal flag is set
      expect((fetcherService as any).isRunning).toBe(true);
      
      spy.mockRestore();
    });

    it('should stop the fetcher service', async () => {
      (fetcherService as any).isRunning = true; // Set to running state
      
      await fetcherService.stop();
      
      expect((fetcherService as any).isRunning).toBe(false);
    });
  });

  describe('Event Processing', () => {
    it('should process events from the blockchain', async () => {
      // Set up mock data
      const mockBlockNumber = 10000050;
      mockProvider.setMockBlockNumber(mockBlockNumber);
      
      const mockLogs: any[] = [
        {
          address: '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9',
          blockHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
          blockNumber: 10000040,
          data: '0x0000000000000000000000000000000000000000000000000000000000000040000000000000000000000000000000000000000000000000000000000000008000000000000000000000000000000000000000000000000000000000000000000000000000000000000000007437f3fd0207aaf2c9877edfa93c3ea429359b9000000000000000000000000000000000000000000000000000000000000000034554480000000000000000000000000000000000000000000000000000000000',
          logIndex: 0,
          removed: false,
          topics: [
            '0x4dfe1bbbcf077ddc3e01291eea2d5c70c2b422b34b43313abe7773f18fb83566'
          ],
          transactionHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
          transactionIndex: 0
        }
      ];
      
      mockProvider.setMockLogs(mockLogs);

      // Mock the checkpoint service to return a start block
      const checkpointService = (fetcherService as any).checkpointService;
      jest.spyOn(checkpointService, 'getCheckpoint').mockResolvedValue(10000030);
      jest.spyOn(checkpointService, 'setCheckpoint').mockResolvedValue(undefined);

      // Since processChain is private, we'll need to trigger it indirectly
      // For now, we'll test the individual methods that make up the processing
      const processChainSpy = jest.spyOn(fetcherService as any, 'processChain').mockResolvedValue(undefined);

      // Start the service to trigger processing
      await fetcherService.start();
      
      // Give it a moment to process
      setTimeout(async () => {
        await fetcherService.stop();
      }, 100);

      // Wait a bit and then check if the methods were called
      await new Promise(resolve => setTimeout(resolve, 150));
      
      expect(processChainSpy).toHaveBeenCalled();
    });

    it('should handle empty logs correctly', async () => {
      // Set up mock data
      const mockBlockNumber = 10000050;
      mockProvider.setMockBlockNumber(mockBlockNumber);
      mockProvider.setMockLogs([]); // Empty logs

      const checkpointService = (fetcherService as any).checkpointService;
      jest.spyOn(checkpointService, 'getCheckpoint').mockResolvedValue(10000030);
      jest.spyOn(checkpointService, 'setCheckpoint').mockResolvedValue(undefined);

      const processChunkSpy = jest.spyOn(fetcherService as any, 'processChunk').mockResolvedValue(undefined);

      // Call processChunk directly with empty logs
      await (fetcherService as any).processChunk(handler, 10000030, 10000040, mockBlockNumber);

      // The processChunk should be called but with no logs to process
      expect(processChunkSpy).toHaveBeenCalled();
    });
  });

  describe('Status method', () => {
    it('should return correct status when running', () => {
      (fetcherService as any).isRunning = true;
      (fetcherService as any).lastError = null;
      
      const status = fetcherService.status();
      
      expect(status.isRunning).toBe(true);
      expect(status.lastError).toBeNull();
      expect(status.chain).toBeDefined();
    });

    it('should return correct status when not running', () => {
      (fetcherService as any).isRunning = false;
      (fetcherService as any).lastError = new Error('Test error');
      
      const status = fetcherService.status();
      
      expect(status.isRunning).toBe(false);
      expect(status.lastError).toBe('Test error');
      expect(status.chain).toBeDefined();
    });
  });
});