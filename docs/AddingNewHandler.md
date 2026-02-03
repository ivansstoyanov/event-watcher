# How to Add a New Event Handler

This guide provides a step-by-step walkthrough for adding a new event handler to the `fetcher` service. This allows you to monitor and process events from a new smart contract.

Let's assume we want to add a handler for a `TokensMinted` event from a new `MyToken` contract.

---

### Step 1: Add the Contract ABI to the `shared` Library

The ABI (Application Binary Interface) is necessary for the service to understand the contract's events.

1.  **Place the ABI JSON:**
    Put your contract's ABI file, `MyToken.json`, into the `shared/assets/abis/` directory.

2.  **Convert the ABI to a TypeScript Module:**
    The project includes a script to convert the JSON ABI into a format that TypeScript can easily use. From the `shared` directory, run:
    ```bash
    npm run convert-abis
    ```
    This will generate a new file, `shared/abis/MyToken.ts`, which exports the ABI as a constant.

---

### Step 2: Create the Event Model in the `shared` Library

Each event type needs a corresponding model to define how its data is stored in MongoDB.

1.  **Create a New Model File:**
    Create a new file at `shared/models/myTokenEvent.model.ts`.

2.  **Define the Schema:**
    Using `@typegoose/typegoose`, define a class that represents the structure of your event data. The properties of this class will become the fields in your MongoDB document.

    ```typescript
    // shared/models/myTokenEvent.model.ts
    import { getModelForClass, prop, index } from '@typegoose/typegoose';

    @index({ to: 1 })
    @index({ txHash: 1, logIndex: 1 }, { unique: true })
    export class MyTokenEvent {
      @prop({ required: true, index: true })
      public to!: string;

      @prop({ required: true })
      public amount!: string; // Using string for large numbers

      @prop({ required: true })
      public txHash!: string;

      @prop({ required: true })
      public logIndex!: number;

      @prop({ required: true })
      public blockNumber!: number;
    }

    export const MyTokenEventModel = getModelForClass(MyTokenEvent, {
      schemaOptions: {
        timestamps: true,
        collection: 'my_token_events',
      },
    });
    ```

---

### Step 3: Implement the Handler Logic in the `fetcher` Service

This is where you'll define the logic for processing the raw event data and saving it to the database.

1.  **Create a New Handler File:**
    Create a file at `fetcher/handlers/myToken.handler.ts`.

2.  **Implement the Handler:**
    The handler class must extend `BaseEventHandler` and implement the `processLog` method. Note that handlers now operate within a queue system that processes up to 3 logs concurrently, with failed logs being retried up to 3 times before being placed in a dead letter queue.

    ```typescript
    // fetcher/handlers/myToken.handler.ts
    import { BaseEventHandler, DecodedEvent } from './base.handler';
    import { myTokenABI } from '@evm-event-collector/sdk/abis'; // <-- Import ABI from shared
    import { MyTokenEventModel } from '@evm-event-collector/sdk/models'; // <-- Import Model from shared
    import { ethers } from 'ethers';

    export class TokensMintedHandler extends BaseEventHandler {
      contractName = 'MyToken'; // Define the contract name property
      eventName = 'TokensMinted'; // Define the event name property
      abiFragment: any[]; // Define the ABI fragment property

      private interface: ethers.utils.Interface; // Store the contract interface

      constructor(
        public chainId: number, // Public properties for the base class
        public contractAddress: string,
        public startBlock: number,
      ) {
        super();
        this.abiFragment = myTokenABI;
        try {
          this.interface = new ethers.utils.Interface(this.abiFragment);
        } catch (err) {
          console.error('Invalid ABI fragment', { err });
          throw new Error('ABI initialization failed');
        }
      }

      getEventTopic(): string {
        return this.interface.getEventTopic(this.eventName);
      }

      decodeLog(log: ethers.providers.Log): DecodedEvent {
        const parsed = this.interface.parseLog(log);

        return {
          to: parsed.args.to,
          amount: parsed.args.amount.toString(),
        };
      }

      async processLog(log: ethers.providers.Log): Promise<void> {
        const decoded = this.decodeLog(log);

        // Use the saveEvent helper method from BaseEventHandler
        await this.saveEvent(
          MyTokenEventModel,
          {
            ...decoded
          },
          log
        );
      }
    }
    ```

---

### Step 4: Add the New Handler to the Mapper

The final step is to register the new handler in the `handler.mapper.ts` file. This allows the service to dynamically instantiate your handler based on the contract's name from the JSON configuration.

1.  **Open the Mapper File:**
    Navigate to `fetcher/handlers/handler.mapper.ts`.

2.  **Import and Map the Handler:**
    -   Import your new handler class.
    -   Add a new entry to the `HANDLER_MAP`. The key (`MyToken`) is what you will use in your JSON configuration file. The value is an object where keys are event names and values are the handler classes.

    ```typescript
    // fetcher/handlers/handler.mapper.ts
    import { FeesCollectedHandler } from './feesCollected.handler';
    import { TokensMintedHandler } from './myToken.handler'; // <-- Import your handler

    export const HANDLER_MAP = {
      // Existing handlers
      FeeCollector: {
        FeesCollected: FeesCollectedHandler,
      },
      // Add your new contract and its event handlers here
      MyToken: { // <-- This name must match the 'name' in your config.json
        TokensMinted: TokensMintedHandler, // <-- Maps the event to your handler class
      },
    };
    ```

With these steps completed, you can now add a new entry for the `MyToken` contract in your `config/*.json` file, and the `fetcher` service will start monitoring and processing its `TokensMinted` events.
