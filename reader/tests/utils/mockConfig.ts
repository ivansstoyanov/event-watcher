// Mock configuration for testing
export const mockConfig = {
  chains: [
    {
      chainId: 137,
      name: 'polygon',
      rpcUrls: ['https://polygon-rpc.com/'],
      pollBlockChunkSize: 10,
      pollIntervalMs: 15000,
      pollRetries: 5
    },
    {
      chainId: 1,
      name: 'ethereum',
      rpcUrls: ['https://eth-rpc.com/'],
      pollBlockChunkSize: 10,
      pollIntervalMs: 15000,
      pollRetries: 5
    }
  ],
  contracts: [
    {
      chainId: 137,
      address: '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9',
      name: 'FeeCollector',
      events: ['FeesCollected'],
      startBlock: 78600000
    },
    {
      chainId: 1,
      address: '0xSomeEthereumAddress',
      name: 'FeeCollector',
      events: ['FeesCollected', 'Transfer'],
      startBlock: 12345678
    }
  ]
};

// Mock functions to replace the actual config functions
export const getAllContractHandlerConfig = jest.fn().mockReturnValue(mockConfig.contracts);
export const getChainConfig = jest.fn().mockImplementation((chainId: number) => {
  const chain = mockConfig.chains.find(c => c.chainId === chainId);
  if (!chain) {
    throw new Error(`Chain configuration not found for chainId: ${chainId}`);
  }
  return chain;
});

// Mock environment variables
export const mockEnv = {
  MONGODB_URI: 'mongodb://localhost:27017/test',
  MONGODB_MAX_POOL_SIZE: 10,
  LOG_LEVEL: 'info',
  PORT: 3001,
};