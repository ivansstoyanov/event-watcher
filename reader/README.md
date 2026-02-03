# EVM Event Reader Service

This service provides a RESTful API for querying the blockchain events that have been collected by the `fetcher` service.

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

    Create a `.env` file in this directory (`evm-event-fetcher/reader`) and add the following variables. You can also use the `.env.example` in the root directory as a reference.

    ```
    # MongoDB connection string
    MONGODB_URI=mongodb://localhost:27017/eventsdb

    # The name of the configuration file (without the .json extension)
    # from the `evm-event-fetcher/config` directory.
    CONFIG_FILE=default

    # Port for the API server
    # Default: 3000
    PORT=3000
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

## 📖 API Documentation (Swagger)

The reader service includes dynamically generated API documentation via Swagger. Once the service is running, you can access the Swagger UI at:

-   **URL:** `/api-docs`

This interface allows you to explore and interact with all the available API endpoints.

## ጤና Health Status

The reader service has a health check endpoint to confirm its operational status.

-   **URL:** `/api/health`
-   **Method:** `GET`

### Example Response

```json
{
  "status": "healthy",
  "timestamp": "2023-01-01T00:00:00.000Z",
  "service": "evm-event-reader",
  "errors": []
}
```
