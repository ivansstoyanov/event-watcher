import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { Express } from 'express';
import { getAllContractHandlerConfig } from './config/schema';
import { getModel } from './models/model.mapper';

type SchemaProperty = {
  type: string;
  description: string;
};

type Properties = {
  type: string;
};


const contracts = getAllContractHandlerConfig();

const swaggerDefinition: {
  openapi: string;
  info: {
    title: string;
    version: string;
    description: string;
  };
  servers: {
    url: string;
    description: string;
  }[];
  paths: { [key: string]: any };
  components: {
    schemas: { [key: string]: any };
  };
} = {
  openapi: '3.0.0',
  info: {
    title: 'EVM Event Reader API',
    version: '1.0.0',
    description: 'API to read events from the EVM event collector',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server',
    },
  ],
  paths: {},
  components: {
    schemas: {},
  },
};

for (const contract of contracts) {
  for (const eventName of contract.events) {
    const Model = getModel(eventName);
    const route = `/api/${contract.chainId}/${contract.name}/${eventName}`;
    const schemaName = eventName;
    const schemaProperties: { [key: string]: SchemaProperty } = {};
    for (const path in Model.schema.paths) {
      if (path !== '_id' && path !== '__v') {
        const schemaPath = Model.schema.paths[path];
        if (schemaPath.instance) {
          schemaProperties[path] = {
            type: schemaPath.instance.toLowerCase(),
            description: `Filter by ${path}`,
          };
        }
      }
    }

    swaggerDefinition.paths[route] = {
      get: {
        summary: `Get ${eventName} events for ${contract.name} on chain ${contract.chainId}`,
        parameters: [
          {
            in: 'query',
            name: 'page',
            schema: {
              type: 'integer',
              default: 1,
            },
            description: 'Page number',
          },
          {
            in: 'query',
            name: 'limit',
            schema: {
              type: 'integer',
              default: 25,
            },
            description: 'Number of events per page',
          },
          ...Object.keys(schemaProperties).map((key) => ({
            in: 'query',
            name: key,
            schema: {
              type: schemaProperties[key].type,
            },
            description: schemaProperties[key].description,
          })),
        ],
        responses: {
          '200': {
            description: 'A list of events',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: {
                      type: 'array',
                      items: {
                        $ref: `#/components/schemas/${schemaName}`,
                      },
                    },
                    pagination: {
                      type: 'object',
                      properties: {
                        page: { type: 'integer' },
                        limit: { type: 'integer' },
                        total: { type: 'integer' },
                        totalPages: { type: 'integer' },
                      },
                    },
                    query: {
                      type: 'object',
                    },
                  },
                },
              },
            },
          },
        },
      },
    };

    const properties: { [key: string]: Properties } = {};
    for (const path in Model.schema.paths) {
      if (path !== '_id' && path !== '__v') {
        const schemaPath = Model.schema.paths[path];
        if (schemaPath.instance) {
          properties[path] = {
            type: schemaPath.instance.toLowerCase(),
          };
        }
      }
    }

    swaggerDefinition.components.schemas[schemaName] = {
      type: 'object',
      properties,
    };
  }
}

const options = {
  swaggerDefinition,
  apis: ['./api/*.ts'],
};

const swaggerSpec = swaggerJSDoc(options);

export const setupSwagger = (app: Express) => {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
};
