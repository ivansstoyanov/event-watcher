# EVM Event Fetcher Service

This service is responsible for monitoring blockchain events and storing them in the database.

## 🚀 Getting Started

### Prerequisites

- Node.js >= 22.x
- npm
- MongoDB connection string

### Installation and Startup

1.  **Install dependencies:**
    ```bash
    npm install
    ```

2.  **Set up environment variables:**

    Create a `.env` file in this directory (`evm-event-fetcher/fetcher`) and add the following variables. You can also use the `.env.example` in the root directory as a reference.

    ```
    # MongoDB connection string
    MONGODB_URI=mongodb://localhost:27017/eventsdb

    # The name of the configuration file (without the .json extension)
    # from the `evm-event-fetcher/config` directory.
    CONFIG_FILE=default

    # (Optional) Port for the health check server
    # Default: 3000
    PORT=3001
    ```

3.  **Build the service:**
    ```bash
    npm run build
    ```

4.  **Start the service:**
    ```bash
    npm run start
    ```

    Alternatively, you can run the service in development mode, which will automatically restart on file changes:
    ```bash
    npm run dev
    ```

## ጤና Health Status

The fetcher service exposes a health check endpoint that provides the status of the underlying event fetching services.

-   **URL:** `/health`
-   **Method:** `GET`
-   **Port:** The port is configured via the `PORT` environment variable (defaults to 3000, but in the example above it is set to 3001).

### Example Response

```json
{
  "status": "ok",
  "services": [
    {
      "chain": {
        "chainId": 1,
        "currentBlock": 19134101
      },
      "isRunning": true,
      "lastError": null
    }
  ]
}
```
