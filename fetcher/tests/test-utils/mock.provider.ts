import { ethers } from 'ethers';

export class MockProvider extends ethers.providers.BaseProvider {
  private mockLogs: ethers.providers.Log[] = [];
  private mockBlockNumber: number = 0;

  constructor(network?: ethers.providers.Networkish) {
    super(network || { name: 'test', chainId: 1 });
  }

  setMockLogs(logs: ethers.providers.Log[]) {
    this.mockLogs = logs;
  }

  setMockBlockNumber(blockNumber: number) {
    this.mockBlockNumber = blockNumber;
  }

  async getLogs(filter: ethers.providers.Filter): Promise<ethers.providers.Log[]> {
    // Filter logs based on the provided filter criteria
    return this.mockLogs.filter(log => {
      if (filter.address && log.address.toLowerCase() !== filter.address.toLowerCase()) {
        return false;
      }
      
      if (filter.topics && filter.topics.length > 0) {
        for (let i = 0; i < filter.topics.length; i++) {
          if (filter.topics[i] && log.topics[i] !== filter.topics[i]) {
            return false;
          }
        }
      }
      
      if (filter.fromBlock && log.blockNumber < Number(filter.fromBlock)) {
        return false;
      }
      
      if (filter.toBlock && log.blockNumber > Number(filter.toBlock)) {
        return false;
      }
      
      return true;
    });
  }

  async getBlockNumber(): Promise<number> {
    return this.mockBlockNumber;
  }

  // Override other methods as needed for testing
  async getNetwork(): Promise<ethers.providers.Network> {
    return { name: 'test', chainId: 1 };
  }

  async getBlock(): Promise<ethers.providers.Block> {
    return {
      hash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      parentHash: '0x0000000000000000000000000000000000000000000000000000000000000000',
      number: this.mockBlockNumber,
      timestamp: Math.floor(Date.now() / 1000),
      nonce: '0x0000000000000000',
      difficulty: 0,
      _difficulty: ethers.BigNumber.from(0),
      gasLimit: ethers.BigNumber.from('0x1fffffffffffff'),
      gasUsed: ethers.BigNumber.from('0x1fffffffffffff'),
      miner: '0x0000000000000000000000000000000000000000',
      extraData: '0x',
      transactions: [],
      baseFeePerGas: null
    };
  }

  async waitForTransaction(transactionHash: string): Promise<ethers.providers.TransactionReceipt> {
    return {
      to: '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9',
      from: '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9',
      contractAddress: '0xbD6C7B0d2f68c2b7805d88388319cfB6EcB50eA9',
      transactionIndex: 0,
      root: '0x',
      gasUsed: ethers.BigNumber.from(100000),
      logsBloom: '0x',
      blockHash: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      transactionHash,
      logs: [],
      blockNumber: this.mockBlockNumber,
      confirmations: 1,
      cumulativeGasUsed: ethers.BigNumber.from(100000),
      effectiveGasPrice: ethers.BigNumber.from(20000000000),
      byzantium: true,
      type: 0,
      status: 1
    };
  }
}