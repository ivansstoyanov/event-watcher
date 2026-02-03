// Test helper to set up mocks before importing the router
import { createMockModel } from '../utils/mockModelMapper';

// Create a global mock model that can be accessed by tests
export const globalMockModels: { [key: string]: any } = {};

// Apply mocks before importing the router
jest.mock('../../config/schema', () => require('../utils/mockConfig'));
jest.mock('../../models/model.mapper', () => {
  return {
    __esModule: true,
    getModel: (eventName: string) => {
      // If we already have a mock model for this event, return it
      if (globalMockModels[eventName]) {
        return globalMockModels[eventName];
      }
      // Otherwise, create a new one and store it
      const model = createMockModel();
      globalMockModels[eventName] = model;
      return model;
    },
  };
});

// Now import the router after the mocks are set up
import dynamicEventsRouter from '../../api/dynamicEvents';

export { dynamicEventsRouter };