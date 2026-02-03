# JSON Configuration File In-Depth

The core of the event collector's behavior is defined by a JSON configuration file. This file, specified by the `CONFIG_FILE` environment variable, dictates which blockchains to monitor, which contracts to target, and which events to process.

The configuration file has two main top-level keys: `chains` and `contracts`.

```json
{
  "chains": [
    {
      "chainId": 1,
      "name": "ethereum",
      "rpcUrls": [
        "https://rpc.ankr.com/eth",
        "https://eth.public-rpc.com"
      ],
      "pollBlockChunkSize": 5000,
      "pollIntervalMs": 15000,
      "pollRetries": 5
    }
  ],
  "contracts": [
    {
      "chainId": 1,
      "address": "0x...",
      "name": "FeeCollector",
      "events": ["FeesCollected"],
      "startBlock": 19000000
    }
  ]
}
```

---

## The `chains` Array

The `chains` array defines the blockchain networks the `fetcher` service will connect to.

### Chain Object Properties:

-   `chainId` (number, required): The unique identifier for the blockchain (e.g., `1` for Ethereum Mainnet, `137` for Polygon).
-   `name` (string, required): A human-readable name for the chain (e.g., "ethereum").
-   `rpcUrls` (array of strings, required): This is a crucial feature for resilience. The service will create a **Fallback Provider** using this list of RPC URLs.
    -   If the primary RPC endpoint (the first in the list) becomes unresponsive, the service will automatically fail over to the next one in the list. This ensures high availability and reduces downtime due to RPC issues.
-   `pollBlockChunkSize` (number, optional, default: `5000`): The number of blocks to process in a single batch.
-   `pollIntervalMs` (number, optional, default: `15000`): The time in milliseconds to wait between polling for new blocks.
-   `pollRetries` (number, optional, default: `5`): The number of times to retry a failed RPC request before moving to the next provider.

## The `contracts` Array

The `contracts` array specifies which smart contracts to monitor on the configured chains.

### Contract Object Properties:

-   `chainId` (number, required): This must match the `chainId` of one of the chains defined in the `chains` array. It tells the service which blockchain this contract is on.
-   `address` (string, required): The Ethereum address of the smart contract.
-   `name` (string, required): This is a critical field used for mapping the contract to its corresponding event handlers. The value of `name` **must** match a key in the `HANDLER_MAP` object located in `evm-event-fetcher/fetcher/handlers/handler.mapper.ts`.
-   `events` (array of strings, required): A list of the specific event names you want to monitor for this contract. These event names must exist in the contract's ABI.
-   `startBlock` (number, required): The block number from which the `fetcher` service should begin monitoring for events. This allows you to ignore historical events if they are not relevant.
