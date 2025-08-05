
import { z } from 'zod';

// Brand configuration schema
export const brandConfigSchema = z.object({
  id: z.number(),
  name: z.string(),
  logo_url: z.string().nullable(),
  primary_color: z.string(),
  secondary_color: z.string(),
  font_family: z.string(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type BrandConfig = z.infer<typeof brandConfigSchema>;

// Device types enum
export const deviceTypeEnum = z.enum(['EV_CHARGER', 'HVAC', 'SOLAR_PANEL', 'BATTERY', 'SMART_THERMOSTAT', 'WATER_HEATER', 'SMART_PLUG']);
export type DeviceType = z.infer<typeof deviceTypeEnum>;

// Device status enum
export const deviceStatusEnum = z.enum(['ONLINE', 'OFFLINE', 'CHARGING', 'HEATING', 'COOLING', 'GENERATING', 'IDLE']);
export type DeviceStatus = z.infer<typeof deviceStatusEnum>;

// Device schema
export const deviceSchema = z.object({
  id: z.number(),
  name: z.string(),
  type: deviceTypeEnum,
  status: deviceStatusEnum,
  current_power: z.number(), // in watts
  daily_consumption: z.number(), // in kWh
  is_controllable: z.boolean(),
  location: z.string().nullable(),
  manufacturer: z.string().nullable(),
  model: z.string().nullable(),
  firmware_version: z.string().nullable(),
  last_seen: z.coerce.date(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Device = z.infer<typeof deviceSchema>;

// Energy consumption schema
export const energyConsumptionSchema = z.object({
  id: z.number(),
  device_id: z.number().nullable(),
  timestamp: z.coerce.date(),
  power_consumption: z.number(), // in watts
  energy_consumed: z.number(), // in kWh for the period
  cost: z.number(), // in currency units
  rate_per_kwh: z.number()
});

export type EnergyConsumption = z.infer<typeof energyConsumptionSchema>;

// Billing period schema
export const billingPeriodSchema = z.object({
  id: z.number(),
  start_date: z.coerce.date(),
  end_date: z.coerce.date(),
  total_consumption: z.number(), // in kWh
  total_cost: z.number(),
  average_daily_cost: z.number(),
  peak_demand: z.number(), // in kW
  created_at: z.coerce.date()
});

export type BillingPeriod = z.infer<typeof billingPeriodSchema>;

// Device control schema
export const deviceControlSchema = z.object({
  id: z.number(),
  device_id: z.number(),
  control_type: z.string(), // e.g., 'temperature', 'charging_rate', 'power_state'
  control_value: z.string(), // JSON string for flexibility
  applied_at: z.coerce.date(),
  applied_by: z.string().nullable() // user identifier or 'system'
});

export type DeviceControl = z.infer<typeof deviceControlSchema>;

// Input schemas for creating/updating
export const createDeviceInputSchema = z.object({
  name: z.string(),
  type: deviceTypeEnum,
  status: deviceStatusEnum,
  current_power: z.number().nonnegative(),
  is_controllable: z.boolean(),
  location: z.string().nullable(),
  manufacturer: z.string().nullable(),
  model: z.string().nullable(),
  firmware_version: z.string().nullable()
});

export type CreateDeviceInput = z.infer<typeof createDeviceInputSchema>;

export const updateDeviceInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  status: deviceStatusEnum.optional(),
  current_power: z.number().nonnegative().optional(),
  location: z.string().nullable().optional(),
  firmware_version: z.string().nullable().optional()
});

export type UpdateDeviceInput = z.infer<typeof updateDeviceInputSchema>;

export const deviceControlInputSchema = z.object({
  device_id: z.number(),
  control_type: z.string(),
  control_value: z.string(),
  applied_by: z.string().nullable()
});

export type DeviceControlInput = z.infer<typeof deviceControlInputSchema>;

export const updateBrandConfigInputSchema = z.object({
  id: z.number(),
  name: z.string().optional(),
  logo_url: z.string().nullable().optional(),
  primary_color: z.string().optional(),
  secondary_color: z.string().optional(),
  font_family: z.string().optional()
});

export type UpdateBrandConfigInput = z.infer<typeof updateBrandConfigInputSchema>;

// Analytics and dashboard schemas
export const householdEnergyOverviewSchema = z.object({
  current_power: z.number(), // current total household power consumption in watts
  daily_consumption: z.number(), // today's consumption in kWh
  daily_cost: z.number(), // today's cost
  monthly_consumption: z.number(), // this month's consumption in kWh
  monthly_cost: z.number(), // this month's cost
  peak_demand_today: z.number(), // peak demand today in kW
  generated_today: z.number(), // solar generation today in kWh
  battery_level: z.number().nullable() // battery charge level percentage
});

export type HouseholdEnergyOverview = z.infer<typeof householdEnergyOverviewSchema>;

export const urgentActionSchema = z.object({
  device_id: z.number(),
  device_name: z.string(),
  device_type: deviceTypeEnum,
  action_type: z.string(), // e.g., 'charge_complete', 'high_consumption', 'offline'
  message: z.string(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  created_at: z.coerce.date()
});

export type UrgentAction = z.infer<typeof urgentActionSchema>;

export const deviceSummarySchema = z.object({
  total_devices: z.number(),
  online_devices: z.number(),
  offline_devices: z.number(),
  high_consumption_devices: z.number(),
  controllable_devices: z.number()
});

export type DeviceSummary = z.infer<typeof deviceSummarySchema>;

// Billing history and cost breakdown schemas
export const billingHistorySchema = z.object({
  billing_periods: z.array(billingPeriodSchema),
  total_periods: z.number()
});

export type BillingHistory = z.infer<typeof billingHistorySchema>;

export const costBreakdownSchema = z.object({
  device_costs: z.array(z.object({
    device_id: z.number(),
    device_name: z.string(),
    device_type: deviceTypeEnum,
    daily_cost: z.number(),
    monthly_cost: z.number(),
    percentage_of_total: z.number()
  })),
  time_of_use_costs: z.object({
    peak_hours_cost: z.number(),
    off_peak_hours_cost: z.number(),
    peak_percentage: z.number()
  })
});

export type CostBreakdown = z.infer<typeof costBreakdownSchema>;
