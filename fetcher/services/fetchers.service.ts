import { ethers } from 'ethers';
import { createLogger } from '@evm-event-collector/sdk';
import { EvmEventFetcherService } from './evmEventFetcher.service';
import { ContractConfig, getAllContractHandlerConfig, getChainConfig } from '../config/schema';
import { BaseEventHandler } from '../handlers/base.handler';
import { HANDLER_MAP } from '../handlers/handler.mapper';

const logger = createLogger({ serviceName: 'evm-event-fetcher' });

export class FetchersService {
  private chainProviders = new Map<number, ethers.providers.BaseProvider>(); // Changed to BaseProvider to accommodate both JsonRpcProvider and FallbackProvider
  private contractHandlersByChain = new Map<number, BaseEventHandler[]>();
  private fetcherServices: EvmEventFetcherService[] = [];

  constructor() {
    // Initialize providers and handlers for each chain and contract
    const contractHandlerConfigs = getAllContractHandlerConfig();
    for (const config of contractHandlerConfigs) {
      // create provider for this chain
      this.initProvider(config.chainId);

      // Create contract handlers for each event in the contract
      this.initContractHandlers(config);
    }

    // Initialize fetcher services for each chain
    for (const chainId of this.chainProviders.keys()) {
      this.initEvmFetcher(chainId);
    }
  }

  private initProvider(chainId: number): void {
    if (!this.chainProviders.has(chainId)) {
      const chainConfig = getChainConfig(chainId);

      // Create providers array from rpcUrls with priorities
      const providers: ethers.providers.FallbackProviderConfig[] = [];
      for (const [index, rpcUrl] of chainConfig.rpcUrls!.entries()) {
        const staticProvider = new ethers.providers.StaticJsonRpcProvider(
          { url: rpcUrl, timeout: 120000 },
          chainId
        );

        // Add to providers array with priority and weight
        providers.push({
          provider: staticProvider,
          priority: index, // Lower index = higher priority
          weight: 1,       // Equal weight for all providers
          stallTimeout: 1000 // Stall timeout in ms
        });

        // Handle RPC errors gracefully
        staticProvider.on('error', (error) => {
          logger.error('RPC provider error', { chainId, rpcUrl, error });
        });
      }

      // Create fallback provider with all RPC URLs
      const provider = new ethers.providers.FallbackProvider(
        providers,
        1 // quorum - minimum number of providers that must agree
      );

      // Handle fallback provider errors
      provider.on('error', (error) => {
        logger.error('Fallback provider error', { chainId, error });
      });

      this.chainProviders.set(chainId, provider);
      this.contractHandlersByChain.set(chainId, []);
    }
  }

  private initContractHandlers(contract: ContractConfig): void {
    const chainHandlers = this.contractHandlersByChain.get(contract.chainId)!;
    const contractHandlers = HANDLER_MAP[contract.name];
    if (!contractHandlers) {
      logger.warn(`No handlers found for contract: ${contract.name}`);
      return;
    }

    for (const eventName of contract.events) {
      const HandlerClass = contractHandlers[eventName];
      if (HandlerClass) {
        const handler = new HandlerClass(
          contract.chainId,
          contract.address,
          contract.startBlock,
        );
        chainHandlers.push(handler);
      } else {
        logger.warn(`No handler for event: ${eventName} in contract: ${contract.name}`);
      }
    }
  }

  private initEvmFetcher(chainId: number): void {
    const provider = this.chainProviders.get(chainId);
    const handlers = this.contractHandlersByChain.get(chainId) || [];
    if (provider && handlers.length > 0) {
      this.fetcherServices.push(new EvmEventFetcherService(
        provider,
        handlers,
      ));
      logger.info(`Initialized EVM fetcher for chainId: ${chainId}`);
    } else {
      logger.warn(`Cannot initialize EVM fetcher for chainId: ${chainId}. Missing provider or handlers.`);
    }
  }

  async start(): Promise<void> {
    for (const fetcherService of this.fetcherServices) {
      await fetcherService.start();
    }
  }

  async stop(): Promise<void> {
    for (const fetcherService of this.fetcherServices) {
      await fetcherService.stop();
    }
  }

  async fetchersStatus(): Promise<{ chain: {chainId: number, currentBlock: number}; isRunning: boolean; lastError: string | null; queue: any }[]> {
    return this.fetcherServices.map(service => service.status());
  }
}