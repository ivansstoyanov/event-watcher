import { CheckpointService } from '../../services/checkpoint.service';
import { TestFeesCollectedHandler } from '../test-utils/test.handler';
import { connect, closeDatabase, clearDatabase } from '../test-utils/db.test.utils';
import { CheckpointModel } from '../../models/checkpoint.model';

describe('CheckpointService', () => {
  let checkpointService: CheckpointService;
  let handler: TestFeesCollectedHandler;

  beforeAll(async () => {
    await connect();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  beforeEach(async () => {
    checkpointService = new CheckpointService();
    handler = new TestFeesCollectedHandler();
    await clearDatabase(); // Clear database before each test
  });

  afterEach(async () => {
    jest.clearAllMocks();
    await clearDatabase(); // Clean up after each test
  });

  describe('getCheckpoint', () => {
    it('should return the stored checkpoint if it exists', async () => {
      const key = handler.checkpointKey;
      const expectedBlock = 12345;
      
      // Create a checkpoint in the database
      await new CheckpointModel({ key, lastBlock: expectedBlock }).save();
      
      const result = await checkpointService.getCheckpoint(handler);
      
      expect(result).toBe(expectedBlock);
    });

    it('should initialize checkpoint with startBlock - 1 if none exists', async () => {
      const result = await checkpointService.getCheckpoint(handler);
      
      expect(result).toBe(handler.startBlock - 1); // startBlock - 1
      
      // Verify it was saved to the database
      const savedCheckpoint = await CheckpointModel.findOne({ key: handler.checkpointKey }).lean();
      expect(savedCheckpoint).toBeDefined();
      expect(savedCheckpoint?.lastBlock).toBe(handler.startBlock - 1);
    });

    it('should handle errors appropriately', async () => {
      // Mock an error scenario
      const mockQuery = {
        lean: jest.fn().mockRejectedValueOnce(new Error('Database error'))
      };
      jest.spyOn(CheckpointModel, 'findOne').mockReturnValueOnce(mockQuery as any);

      await expect(checkpointService.getCheckpoint(handler)).rejects.toThrow('Database error');
    });
  });

  describe('setCheckpoint', () => {
    it('should save the checkpoint to the database', async () => {
      const key = handler.checkpointKey;
      const blockNumber = 12345;
      
      await checkpointService.setCheckpoint(key, blockNumber);
      
      const savedCheckpoint = await CheckpointModel.findOne({ key }).lean();
      expect(savedCheckpoint).toBeDefined();
      expect(savedCheckpoint?.lastBlock).toBe(blockNumber);
    });

    it('should not save if block number is negative', async () => {
      const key = handler.checkpointKey;
      const blockNumber = -1;
      
      await checkpointService.setCheckpoint(key, blockNumber);
      
      const savedCheckpoint = await CheckpointModel.findOne({ key }).lean();
      expect(savedCheckpoint).toBeNull(); // Should not have saved anything
    });

    it('should handle errors appropriately', async () => {
      // Mock an error scenario
      const mockQuery = {
        lean: jest.fn().mockResolvedValue(null)
      };
      jest.spyOn(CheckpointModel, 'findOne').mockReturnValueOnce(mockQuery as any);
      jest.spyOn(CheckpointModel, 'findOneAndUpdate').mockRejectedValueOnce(new Error('Database error'));

      await expect(checkpointService.setCheckpoint(handler.checkpointKey, 12345)).rejects.toThrow('Database error');
    });
  });
});