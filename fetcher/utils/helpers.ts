import { createLogger } from '@evm-event-collector/sdk';
const logger = createLogger({ serviceName: 'evm-event-fetcher' });

export const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

export const withRetry = async <T>(
  fn: () => Promise<T>,
  operationName: string,
  maxRetries: number = 5,
  backoffMs: number = 2000
): Promise<T> => {
  let lastError: Error | undefined;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      logger.warn(`Attempt ${attempt}/${maxRetries} failed for ${operationName}`, { 
        error: error instanceof Error ? error.message : error,
        attempt 
      });
      
      if (attempt < maxRetries) {
        const delay = backoffMs * Math.pow(2, attempt - 1); // Exponential backoff
        logger.debug(`Waiting ${delay}ms before retry`, { operation: operationName });
        await sleep(delay);
      }
    }
  }
  
  if (lastError) {
    logger.error(`All ${maxRetries} attempts failed for ${operationName}`, { 
      error: lastError instanceof Error ? lastError.message : lastError 
    });
    throw lastError;
  } else {
    throw new Error('Unexpected error: Retry function completed without success but no error captured');
  }
};