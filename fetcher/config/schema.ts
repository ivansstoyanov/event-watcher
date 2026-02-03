import fs from 'fs';
import { cleanEnv, url, num, str } from 'envalid';

export interface ChainConfig {
  chainId: number;
  name: string;
  rpcUrls: string[];
  pollBlockChunkSize: number;
  pollIntervalMs: number;
  pollRetries: number;
}

export interface ContractConfig {
  chainId: number;
  address: string;
  name: string;
  events: string[];
  startBlock: number;
}

interface RawFileConfig {
  chains: ChainConfig[];
  contracts: ContractConfig[];
}

const rawFileConfig: RawFileConfig = JSON.parse(
  fs.readFileSync(`./config/${process.env.CONFIG_FILE || 'default'}.json`, 'utf8')
);

// Process configurations
export const chains: ChainConfig[] = rawFileConfig.chains.map((chain: ChainConfig) => ({
  chainId: chain.chainId,
  name: chain.name,
  rpcUrls: chain.rpcUrls,
  pollBlockChunkSize: chain.pollBlockChunkSize || 5000,
  pollIntervalMs: chain.pollIntervalMs || 15000,
  pollRetries: chain.pollRetries || 5,
}));

export const contracts: ContractConfig[] = rawFileConfig.contracts.map((contract: ContractConfig) => ({
  chainId: contract.chainId,
  address: contract.address,
  name: contract.name,
  events: contract.events,
  startBlock: contract.startBlock,
}));

// Use envalid for environment variables
export const env = cleanEnv(process.env, {
  // Database
  MONGODB_URI: url({ default: 'mongodb://mongo:27017/eventsdb' }),
  MONGODB_MAX_POOL_SIZE: num({ default: 10 }),

  // Operational
  LOG_LEVEL: str({ choices: ['error', 'warn', 'info', 'debug'], default: 'info' }),
  PORT: num({ default: 3000 }), // Add PORT for health server
});

// Existing helper functions, updated to use the new 'contracts' and 'chains' exports
export const getAllContractHandlerConfig = (): ContractConfig[] => {
  return contracts; // Directly use the parsed 'contracts' array
};

export const getChainConfig = (chainId: number): ChainConfig => {
  const chain = chains.find((c: ChainConfig) => c.chainId === chainId); // Directly use the parsed 'chains' array
  if (!chain) {
    throw new Error(`Chain configuration not found for chainId: ${chainId}`);
  }

  return chain;
};