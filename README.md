# EVM Event Fetcher

EVM event fetcher with an extensible architecture for tracking smart contract events. Split into two separate microservices: a `fetcher` for event monitoring and a `reader` for providing a query API.

## 🌟 Features

- **Microservices architecture**: Separate `fetcher` and `reader` services.
- **Multi-chain support**: Easily configurable for all EVM chains like Polygon, Ethereum, etc.
- **Modular event handlers**: A plug-and-play pattern for adding new event types.
- **Checkpoint-based block tracking**: Ensures robust and idempotent processing.
- **Chunked block fetching**: Minimizes load on RPC endpoints.
- **Queue-based log processing**: Concurrent processing with failure handling and retries.
- **Production-grade**: Features include error handling, monitoring, and graceful shutdowns.
- **Type-safe MongoDB models**: Uses Typegoose for schema management.
- **Docker-optimized**: Designed for containerized deployments.

## 🏗️ Architecture

### Services

-   **Fetcher**: Monitors blockchain events based on the provided configuration and stores them in the database.
-   **Reader**: Provides RESTful API endpoints for querying the collected events.

### File Structure
```
.
├── config/                  # Shared configuration files for different environments/chains
│   ├── default.json
│   └── ...
├── fetcher/                 # Event monitoring service
│   ├── src/                 # Source code for the fetcher
│   ├── .env                 # Environment variables for the fetcher
│   ├── Dockerfile.fetcher
│   ├── package.json
│   └── README.md            # Service-specific documentation
├── reader/                  # API service
│   ├── src/                 # Source code for the reader
│   ├── .env                 # Environment variables for the reader
│   ├── Dockerfile.reader
│   ├── package.json
│   └── README.md            # Service-specific documentation
├── shared/                  # Shared library with common code (ABIs, models, etc.)
├── docker-compose.yml       # Multi-service orchestration for Docker
└── README.md                # This file
```

## 📋 Prerequisites

-   Docker & Docker Compose
-   Node.js >= 22.x and npm (for local development)
-   Access to an RPC endpoint for the desired blockchain.
-   A MongoDB instance.

## 🚀 Running the Project

This project can be run in various ways, including locally for development, as standalone Docker containers, or fully orchestrated with Docker Compose. For detailed instructions on each method, please refer to our comprehensive guide:

### QUICK Prod Start
```
docker-compose -f docker-compose-prod.yml up -d --build
```

-   [How to Run the Project (Detailed)](./docs/RunningTheProject.md)

## 🔧 Configuration

The event fetcher is configured using JSON files located in the `./config` directory. You can specify which configuration file to use by setting the `CONFIG_FILE` environment variable for the `fetcher` and `reader` services.

For a detailed explanation of how the JSON configuration files work, please see the [JSON Configuration In-Depth documentation](./docs/Configuration.md).

## 🧬 Extending the Service

The `fetcher` service is designed to be easily extensible with new event handlers. To add support for a new contract or event, follow the detailed guide:

-   [How to Add a New Event Handler](./docs/AddingNewHandler.md)

## 📄 License

[MIT](LICENSE)