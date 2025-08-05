
import { initTRPC } from '@trpc/server';
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import 'dotenv/config';
import cors from 'cors';
import superjson from 'superjson';
import { z } from 'zod';

// Import schemas
import { 
  updateBrandConfigInputSchema,
  updateDeviceInputSchema,
  deviceControlInputSchema
} from './schema';

// Import handlers
import { getBrandConfig } from './handlers/get_brand_config';
import { updateBrandConfig } from './handlers/update_brand_config';
import { getDevices } from './handlers/get_devices';
import { getDeviceDetails } from './handlers/get_device_details';
import { updateDevice } from './handlers/update_device';
import { controlDevice } from './handlers/control_device';
import { getHouseholdOverview } from './handlers/get_household_overview';
import { getUrgentActions } from './handlers/get_urgent_actions';
import { getDeviceSummary } from './handlers/get_device_summary';
import { getBillingSummary } from './handlers/get_billing_summary';
import { getCostBreakdown } from './handlers/get_cost_breakdown';
import { getBillingHistory } from './handlers/get_billing_history';

const t = initTRPC.create({
  transformer: superjson,
});

const publicProcedure = t.procedure;
const router = t.router;

const appRouter = router({
  healthcheck: publicProcedure.query(() => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  }),

  // Brand configuration endpoints
  getBrandConfig: publicProcedure
    .query(() => getBrandConfig()),
  updateBrandConfig: publicProcedure
    .input(updateBrandConfigInputSchema)
    .mutation(({ input }) => updateBrandConfig(input)),

  // Device management endpoints
  getDevices: publicProcedure
    .query(() => getDevices()),
  getDeviceDetails: publicProcedure
    .input(z.object({ deviceId: z.number() }))
    .query(({ input }) => getDeviceDetails(input.deviceId)),
  updateDevice: publicProcedure
    .input(updateDeviceInputSchema)
    .mutation(({ input }) => updateDevice(input)),
  controlDevice: publicProcedure
    .input(deviceControlInputSchema)
    .mutation(({ input }) => controlDevice(input)),

  // Home screen data endpoints
  getHouseholdOverview: publicProcedure
    .query(() => getHouseholdOverview()),
  getUrgentActions: publicProcedure
    .query(() => getUrgentActions()),
  getDeviceSummary: publicProcedure
    .query(() => getDeviceSummary()),

  // Financials screen endpoints
  getBillingSummary: publicProcedure
    .query(() => getBillingSummary()),
  getCostBreakdown: publicProcedure
    .query(() => getCostBreakdown()),
  getBillingHistory: publicProcedure
    .input(z.object({ limit: z.number().optional() }).optional())
    .query(({ input }) => getBillingHistory(input?.limit)),
});

export type AppRouter = typeof appRouter;

async function start() {
  const port = process.env['SERVER_PORT'] || 2022;
  const server = createHTTPServer({
    middleware: (req, res, next) => {
      cors()(req, res, next);
    },
    router: appRouter,
    createContext() {
      return {};
    },
  });
  server.listen(port);
  console.log(`Energy Management TRPC server listening at port: ${port}`);
}

start();
