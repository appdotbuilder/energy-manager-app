
import { serial, text, pgTable, timestamp, numeric, integer, boolean, pgEnum } from 'drizzle-orm/pg-core';

// Enums
export const deviceTypeEnum = pgEnum('device_type', ['EV_CHARGER', 'HVAC', 'SOLAR_PANEL', 'BATTERY', 'SMART_THERMOSTAT', 'WATER_HEATER', 'SMART_PLUG']);
export const deviceStatusEnum = pgEnum('device_status', ['ONLINE', 'OFFLINE', 'CHARGING', 'HEATING', 'COOLING', 'GENERATING', 'IDLE']);

// Brand configuration table
export const brandConfigTable = pgTable('brand_config', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  logo_url: text('logo_url'),
  primary_color: text('primary_color').notNull(),
  secondary_color: text('secondary_color').notNull(),
  font_family: text('font_family').notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Devices table
export const devicesTable = pgTable('devices', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  type: deviceTypeEnum('type').notNull(),
  status: deviceStatusEnum('status').notNull(),
  current_power: numeric('current_power', { precision: 10, scale: 2 }).notNull(),
  daily_consumption: numeric('daily_consumption', { precision: 10, scale: 4 }).notNull(),
  is_controllable: boolean('is_controllable').notNull(),
  location: text('location'),
  manufacturer: text('manufacturer'),
  model: text('model'),
  firmware_version: text('firmware_version'),
  last_seen: timestamp('last_seen').defaultNow().notNull(),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Energy consumption table
export const energyConsumptionTable = pgTable('energy_consumption', {
  id: serial('id').primaryKey(),
  device_id: integer('device_id'),
  timestamp: timestamp('timestamp').notNull(),
  power_consumption: numeric('power_consumption', { precision: 10, scale: 2 }).notNull(),
  energy_consumed: numeric('energy_consumed', { precision: 10, scale: 4 }).notNull(),
  cost: numeric('cost', { precision: 10, scale: 2 }).notNull(),
  rate_per_kwh: numeric('rate_per_kwh', { precision: 10, scale: 4 }).notNull()
});

// Billing periods table
export const billingPeriodsTable = pgTable('billing_periods', {
  id: serial('id').primaryKey(),
  start_date: timestamp('start_date').notNull(),
  end_date: timestamp('end_date').notNull(),
  total_consumption: numeric('total_consumption', { precision: 10, scale: 4 }).notNull(),
  total_cost: numeric('total_cost', { precision: 10, scale: 2 }).notNull(),
  average_daily_cost: numeric('average_daily_cost', { precision: 10, scale: 2 }).notNull(),
  peak_demand: numeric('peak_demand', { precision: 10, scale: 2 }).notNull(),
  created_at: timestamp('created_at').defaultNow().notNull()
});

// Device controls table
export const deviceControlsTable = pgTable('device_controls', {
  id: serial('id').primaryKey(),
  device_id: integer('device_id').notNull(),
  control_type: text('control_type').notNull(),
  control_value: text('control_value').notNull(),
  applied_at: timestamp('applied_at').defaultNow().notNull(),
  applied_by: text('applied_by')
});

// Export all tables for relation queries
export const tables = {
  brandConfig: brandConfigTable,
  devices: devicesTable,
  energyConsumption: energyConsumptionTable,
  billingPeriods: billingPeriodsTable,
  deviceControls: deviceControlsTable
};
