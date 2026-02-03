import { FeesCollectedEvent } from '@evm-event-collector/sdk';

// Mock model class for testing
export class MockFeesCollectedEvent extends FeesCollectedEvent {}

// Create a mock model that can be used in tests
export const createMockModel = () => {
  // Return a mock model object with the methods we need for testing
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
  };
};

// Mock the getModel function
export const mockGetModel = jest.fn().mockImplementation(() => {
  // Support all event types that might be configured
  return createMockModel();
});