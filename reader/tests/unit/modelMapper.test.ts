import { getModel } from '../../models/model.mapper';
import { getModelForClass } from '@typegoose/typegoose';
import { FeesCollectedEvent } from '@evm-event-collector/sdk';

// Mock the typegoose functions
jest.mock('@typegoose/typegoose', () => ({
  getModelForClass: jest.fn(),
  mongoose: {
    connection: {}
  }
}));

describe('Model Mapper', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return the correct model for FeesCollected event', () => {
    // Create a mock model that has the required methods
    const mockModel: any = {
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

    (getModelForClass as jest.MockedFunction<typeof getModelForClass>).mockReturnValue(mockModel);

    const model = getModel('FeesCollected');

    expect(getModelForClass).toHaveBeenCalledWith(FeesCollectedEvent, { existingConnection: {} });
    expect(model).toBe(mockModel);
  });

  it('should throw an error for unknown event types', () => {
    expect(() => {
      getModel('UnknownEvent');
    }).toThrow('Model for event UnknownEvent not found.');
  });

  it('should handle different event types', () => {
    // Add more event types to the model mapper and test them
    // For now, we only have FeesCollected, but the function should work for any registered event

    const mockModel: any = {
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

    (getModelForClass as jest.MockedFunction<typeof getModelForClass>).mockReturnValue(mockModel);

    // This would work if we had other event types registered in the model mapper
    const model = getModel('FeesCollected');
    expect(model).toBe(mockModel);
  });
});