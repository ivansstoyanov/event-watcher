import { Request, Response, Router } from 'express';
import { createLogger } from '@evm-event-collector/sdk';
import { getModel } from '../models/model.mapper';
import { getAllContractHandlerConfig } from '../config/schema';

const logger = createLogger({ serviceName: 'evm-event-api-dynamic' });
const router = Router();

const contracts = getAllContractHandlerConfig();

for (const contract of contracts) {
  for (const eventName of contract.events) {
    const Model = getModel(eventName);
    const route = `/${contract.chainId}/${contract.name}/${eventName}`;

    logger.info(`Creating route: GET ${route}`);

    router.get(route, async (req: Request, res: Response) => {
      try {
        const page = Math.max(1, parseInt(req.query.page as string) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 25));
        const skip = (page - 1) * limit;

        const findQuery: any = { chainId: contract.chainId };

        // Allow filtering by any property in the model
        for (const key in req.query) {
            if (key !== 'page' && key !== 'limit') {
                findQuery[key] = req.query[key];
            }
        }

        const [events, total] = await Promise.all([
          Model.find(findQuery)
            .sort({ blockNumber: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
          Model.countDocuments(findQuery)
        ]);

        res.json({
          data: events,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit)
          },
          query: findQuery
        });
      } catch (error) {
        logger.error(`API error for route ${route}`, { error });
        res.status(500).json({ error: 'Internal server error' });
      }
    });
  }
}

export default router;
