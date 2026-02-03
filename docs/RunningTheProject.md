# How to Run the Project

This document provides detailed instructions for various methods of running the `fetcher` and `reader` services, from local development to different Docker configurations.

---

## Method 1: Running Services Locally

Running the services locally is ideal for development and debugging. You have full control over the environment and can see logs in real-time.

### Prerequisites
- Node.js >= 22.x
- npm
- Access to a MongoDB instance

### Steps:

1.  **Install Dependencies:**
    Run `npm install` in the `fetcher`, `reader`, and `shared` directories.
    ```bash
    cd shared && npm install && cd ..
    cd fetcher && npm install && cd ..
    cd reader && npm install && cd ..
    ```

2.  **Set Up Environment Variables:**
    For each service (`fetcher` and `reader`), create a `.env` file. You can start by copying `.env.example`.

    **Key Variables:**
    -   `CONFIG_FILE`: The name of the configuration file (without `.json`) from the `config/` directory to use (e.g., `default`).
    -   `MONGODB_URI`: The connection string for your MongoDB instance.
        -   **For a local MongoDB:** `mongodb://localhost:27017/eventsdb`
        -   **For a live/remote MongoDB:** `mongodb+srv://<user>:<password>@<cluster-url>/<db-name>`

3.  **Start the Services:**
    Open two separate terminal windows.

    -   **In the first terminal, start the `fetcher`:**
        ```bash
        cd fetcher
        npm run dev
        ```
    -   **In the second terminal, start the `reader`:**
        ```bash
        cd reader
        npm run dev
        ```

The `npm run dev` command uses `ts-node-dev` to automatically restart the service when you make changes to the code. For production-like local execution, use `npm run start` (after running `npm run build`).

---

## Method 2: Running a Single Service with Docker

You can run any service in isolation using a `docker run` command. This is useful for testing a single component.

### Example: Running the `fetcher` service

First, you need to build the Docker image for the service. The image name `evm-event-fetcher` is defined in the `docker-compose.yml` file. If you haven't run `docker-compose build` you may need to build it manually.

```bash
# Build the fetcher image
docker build -t my-fetcher-image -f fetcher/Dockerfile.fetcher .
```

Now, you can run the container:

```bash
docker run -it --rm \
  --name my-running-fetcher \
  -v ./config:/app/config \
  -e "CONFIG_FILE=polygon.FeeCollector.one" \
  -e "MONGODB_URI=mongodb://my-mongo-host:27017/eventsdb" \
  -e "LOG_LEVEL=debug" \
  -p 3001:3001 \
  my-fetcher-image
```

**Command Breakdown:**
-   `-v ./config:/app/config`: Mounts your local configuration directory into the container.
-   `-e "CONFIG_FILE=..."`: Sets the `CONFIG_FILE` environment variable to use the `polygon.FeeCollector.one.json` config.
-   `-e "MONGODB_URI=..."`: Sets the MongoDB connection string.
-   `-p 3001:3001`: Maps the health check port from the container to your host machine.

---

## Method 3: Running with Docker Compose

`Docker Compose` is the recommended way to run the entire application stack.

### Standard Setup

The standard `docker-compose.yml` file starts the `fetcher`, `reader`, and a `mongo` database service.

-   **To start:**
    ```bash
    docker-compose up -d --build
    ```
-   **To stop:**
    ```bash
    docker-compose down
    ```

### Using a Different Configuration

By default, the services use `config/default.json`. To use a different configuration (e.g., `ethereum.FeeCollector.one.json`), you can edit the `environment` section for the `fetcher` and `reader` in `docker-compose.yml`:

```yaml
# docker-compose.yml
services:
  fetcher:
    ...
    environment:
      CONFIG_FILE: ethereum.FeeCollector.one # <-- Change this
      ...
```
Then, restart the services with `docker-compose up -d --build`.

### Advanced: Running Multiple Fetchers

For high-throughput or multi-chain scenarios, you might want to run multiple `fetcher` instances, each with its own configuration. The `docker-compose.multi-fetcher.yml` file provides an example of this.

In this setup:
-   `fetcher-eth` is one service instance configured for Ethereum.
-   `fetcher-polygon` is a second instance configured for Polygon.
-   The `reader` service remains as a single instance, providing a unified API.

To run this configuration, use the `-f` flag with `docker-compose`:
```bash
docker-compose -f docker-compose.multi-fetcher.yml up -d --build
```
This command tells Docker Compose to use the specified file instead of the default `docker-compose.yml`.
