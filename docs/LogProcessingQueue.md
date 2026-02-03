# Log Processing Queue System

The EVM Event Fetcher now uses a sophisticated queue-based system for processing blockchain event logs. This system improves performance, reliability, and fault tolerance when handling large volumes of events.

## Overview

Instead of processing logs sequentially as they are fetched, the system now adds them to a processing queue that handles multiple logs concurrently with the following characteristics:

- **Maximum Concurrency**: 3 logs are processed simultaneously
- **Failure Handling**: Failed logs are placed in a dead letter queue
- **Retry Mechanism**: Failed logs are retried up to 3 times before being permanently moved to the dead letter queue

## Architecture

```
Blockchain Events → Chunk Processing → Log Processing Queue → Handler Execution
                                          ↓
                                    Dead Letter Queue ← Failed Logs (after 3 retries)
```

## Configuration

The queue system has the following default settings:

- **Max Concurrency**: 3 concurrent log processing operations
- **Max Retries**: 3 retry attempts for failed logs
- **Dead Letter Queue**: Stores logs that exceed retry limits

## Benefits

1. **Improved Performance**: Concurrent processing of up to 3 logs at a time
2. **Better Resource Utilization**: More efficient use of system resources
3. **Enhanced Reliability**: Failed logs are retried automatically
4. **Fault Isolation**: Individual log failures don't affect others in the queue
5. **Graceful Degradation**: System continues operating even with partial failures

## Monitoring

The queue status is exposed through the health check endpoint (`/health`) and includes:

- `queueLength`: Number of logs waiting in the main queue
- `processingCount`: Number of logs currently being processed
- `deadLetterQueueLength`: Number of logs in the dead letter queue
- `isRunning`: Whether the queue processor is active

Example health check response:
```json
{
  "status": "ok",
  "services": [
    {
      "isRunning": true,
      "lastError": null,
      "queue": {
        "queueLength": 0,
        "processingCount": 2,
        "deadLetterQueueLength": 0,
        "isRunning": true
      },
      "chain": {
        "chainId": 1,
        "currentBlock": 12345678
      }
    }
  ]
}
```

## Graceful Shutdown

During shutdown, the system waits for all currently processing logs to complete before terminating, ensuring no data loss.

## Error Handling

- **Transient Errors**: Network issues, temporary RPC failures, etc. are retried automatically
- **Permanent Errors**: Invalid data, contract issues, etc. eventually end up in the dead letter queue after retries are exhausted
- **Logging**: All processing attempts and failures are logged with detailed context