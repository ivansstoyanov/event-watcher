import { TestFeesCollectedHandler } from '../test-utils/test.handler';
import { connect, closeDatabase, clearDatabase } from '../test-utils/db.test.utils';
import { FeesCollectedEvent } from '@evm-event-collector/sdk/models/feesCollectedEvent.model';
import { getModelForClass, mongoose, ReturnModelType } from '@typegoose/typegoose';

export const FeesCollectedEventModel: ReturnModelType<typeof FeesCollectedEvent> = getModelForClass(
  FeesCollectedEvent,
  {
    existingConnection: mongoose.connection,
  }
);

// Increase timeout for database operations
jest.setTimeout(30000);

describe('BaseEventHandler', () => {
  let handler: TestFeesCollectedHandler;

  beforeAll(async () => {
    await connect();
  });

  afterAll(async () => {
    await closeDatabase();
  });

  beforeEach(async () => {
    handler = new TestFeesCollectedHandler();
    await clearDatabase();
  });

  afterEach(async () => {
    jest.clearAllMocks();
    await clearDatabase();
  });

  describe('checkpointKey', () => {
    it('should generate the correct checkpoint key format', () => {
      const expectedKey = `${handler.chainId}-${handler.contractAddress.toLowerCase()}-${handler.eventName}`;
      expect(handler.checkpointKey).toBe(expectedKey);
    });
  });

  describe('getEventTopic', () => {
    it('should return the correct event topic', () => {
      // The event signature for "FeesCollected(address,address,uint256,uint256)" 
      // should generate a specific keccak256 hash
      const eventTopic = handler.getEventTopic();
      
      // Verify it's a valid keccak256 hash (64 hex chars + 0x prefix)
      expect(eventTopic).toMatch(/^0x[a-fA-F0-9]{64}$/);
    });
  });

  describe('saveEvent', () => {
    it('should save an event to the database', async () => {
      const mockLog: any = {
        blockNumber: 12345,
        blockHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        transactionHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
        logIndex: 0,
        removed: false
      };

      const eventData = {
        token: '0x1234567890123456789012345678901234567890',
        integrator: '0xabcdEf1234567890AbCdEf1234567890aBcDeF12', // Valid 40-char hex address
        integratorFee: '1000000000000000000',
        lifiFee: '500000000000000000'
      };

      const result = await (handler as any).saveEvent(FeesCollectedEventModel, eventData, mockLog);

      expect(result).toBeDefined();

      // Verify the event was saved to the database
      const savedEvent = await FeesCollectedEventModel.findOne({
        transactionHash: mockLog.transactionHash,
        logIndex: mockLog.logIndex
      }).lean();

      expect(savedEvent).toBeDefined();
      expect(savedEvent?.chainId).toBe(handler.chainId);
      expect(savedEvent?.blockNumber).toBe(mockLog.blockNumber);
      expect(savedEvent?.token).toBe(eventData.token);
      expect(savedEvent?.integrator).toBe(eventData.integrator.toLowerCase()); // Should be lowercased due to schema
    });

    it('should handle duplicate events gracefully', async () => {
      const mockLog: any = {
        blockNumber: 12345,
        blockHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        transactionHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
        logIndex: 0,
        removed: false
      };

      const eventData = {
        token: '0x1234567890123456789012345678901234567890',
        integrator: '0xabcdEf1234567890AbCdEf1234567890aBcDeF12', // Valid 40-char hex address
        integratorFee: '1000000000000000000',
        lifiFee: '500000000000000000'
      };

      // Save the event first time
      await (handler as any).saveEvent(FeesCollectedEventModel, eventData, mockLog);

      // Try to save the same event again (should be treated as duplicate)
      const result = await (handler as any).saveEvent(FeesCollectedEventModel, eventData, mockLog);

      // Should return same event without throwing an error
      expect(result).toBeDefined();
      expect(result?.chainId).toBe(handler.chainId);
      expect(result?.blockNumber).toBe(mockLog.blockNumber);
      expect(result?.token).toBe(eventData.token);
      expect(result?.integrator).toBe(eventData.integrator.toLowerCase()); // Should be lowercased due to schema

      // But there should still be only one record in the database
      const allEvents = await FeesCollectedEventModel.find({
        transactionHash: mockLog.transactionHash,
        logIndex: mockLog.logIndex
      });
      
      expect(allEvents.length).toBe(1);
    });
  });

  describe('decodeLog', () => {
    it('should decode log data correctly', () => {
      // This test depends on having a properly formatted log
      const handlerInstance = new TestFeesCollectedHandler();
      const mockLog: any = {
        address: '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9',
        blockHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        blockNumber: 12345,
        data: '0x' +
              '0000000000000000000000001234567890123456789012345678901234567890' + // _token address
              '000000000000000000000000abcdEf1234567890AbCdEf1234567890aBcDeF12' + // _integrator address
              '0000000000000000000000000000000000000000000000000de0b6b3a7640000' + // _integratorFee (1 ETH in wei)
              '000000000000000000000000000000000000000000000000038d7ea4c6800000',  // _lifiFee (0.5 ETH in wei)
        logIndex: 0,
        removed: false,
        topics: [
          handlerInstance.getEventTopic(), // Event signature
          '0x0000000000000000000000001234567890123456789012345678901234567890', // indexed _token
          '0x000000000000000000000000abcdEf1234567890AbCdEf1234567890aBcDeF12'  // indexed _integrator
        ],
        transactionHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        transactionIndex: 0
      };

      const decoded = (handler as any).decodeLog(mockLog);

      // Verify that decoded data has the expected fields
      expect(decoded).toHaveProperty('token');
      expect(decoded).toHaveProperty('integrator');
      expect(decoded).toHaveProperty('integratorFee');
      expect(decoded).toHaveProperty('lifiFee');
    });
  });

  describe('processLog', () => {
    it('should process a log and save the event', async () => {
      const handlerInstance = new TestFeesCollectedHandler();
      const mockLog: any = {
        address: '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9',
        blockHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        blockNumber: 12345,
        data: '0x' +
              '0000000000000000000000001234567890123456789012345678901234567890' + // _token address
              '000000000000000000000000abcdEf1234567890AbCdEf1234567890aBcDeF12' + // _integrator address
              '0000000000000000000000000000000000000000000000000de0b6b3a7640000' + // _integratorFee (1 ETH in wei)
              '000000000000000000000000000000000000000000000000038d7ea4c6800000',  // _lifiFee (0.5 ETH in wei)
        logIndex: 0,
        removed: false,
        topics: [
          handlerInstance.getEventTopic(), // Event signature
          '0x0000000000000000000000001234567890123456789012345678901234567890', // indexed _token
          '0x000000000000000000000000abcdEf1234567890AbCdEf1234567890aBcDeF12'  // indexed _integrator
        ],
        transactionHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
        transactionIndex: 0
      };

      await handler.processLog(mockLog);

      // Verify the event was saved to the database
      const savedEvent = await FeesCollectedEventModel.findOne({
        transactionHash: mockLog.transactionHash,
        logIndex: mockLog.logIndex
      }).lean();
      
      expect(savedEvent).toBeDefined();
      expect(savedEvent?.chainId).toBe(handler.chainId);
      expect(savedEvent?.blockNumber).toBe(mockLog.blockNumber);
    });
  });
});