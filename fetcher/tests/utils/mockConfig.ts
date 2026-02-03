
export const getChainConfig = jest.fn().mockReturnValue({
  chainId: 1,
  name: 'ethereum',
  rpcUrls: ['https://mainnet.infura.io/v3/test'],
  pollBlockChunkSize: 100,
  pollIntervalMs: 100,
  pollRetries: 3,
});

export const getAllContractHandlerConfig = jest.fn().mockReturnValue([
  {
    chainId: 1,
    address: '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9',
    name: 'FeeCollector',
    events: ['FeesCollected'],
    startBlock: 10000000,
  },
]);

export const env = {
  MONGODB_URI: 'mongodb://mongo:27017/eventsdb',
  MONGODB_MAX_POOL_SIZE: 10,
  LOG_LEVEL: 'info',
  PORT: 3000,
};
