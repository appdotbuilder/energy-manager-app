
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { devicesTable } from '../db/schema';
import { type CreateDeviceInput } from '../schema';
import { getDeviceSummary } from '../handlers/get_device_summary';

// Test device fixtures
const onlineDevice: CreateDeviceInput = {
  name: 'Online EV Charger',
  type: 'EV_CHARGER',
  status: 'ONLINE',
  current_power: 7200, // High consumption
  is_controllable: true,
  location: 'Garage',
  manufacturer: 'Tesla',
  model: 'Wall Connector',
  firmware_version: '2.1.0'
};

const offlineDevice: CreateDeviceInput = {
  name: 'Offline HVAC',
  type: 'HVAC',
  status: 'OFFLINE',
  current_power: 0,
  is_controllable: true,
  location: 'Living Room',
  manufacturer: 'Nest',
  model: 'Learning Thermostat',
  firmware_version: '5.9.3'
};

const lowPowerDevice: CreateDeviceInput = {
  name: 'Smart Plug',
  type: 'SMART_PLUG',
  status: 'ONLINE',
  current_power: 50, // Low consumption
  is_controllable: false,
  location: 'Kitchen',
  manufacturer: 'TP-Link',
  model: 'Kasa HS100',
  firmware_version: '1.5.6'
};

const highPowerDevice: CreateDeviceInput = {
  name: 'Water Heater',
  type: 'WATER_HEATER',
  status: 'HEATING',
  current_power: 4500, // High consumption
  is_controllable: false,
  location: 'Basement',
  manufacturer: 'Rheem',
  model: 'Performance Platinum',
  firmware_version: '3.2.1'
};

describe('getDeviceSummary', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return zero counts when no devices exist', async () => {
    const result = await getDeviceSummary();

    expect(result.total_devices).toEqual(0);
    expect(result.online_devices).toEqual(0);
    expect(result.offline_devices).toEqual(0);
    expect(result.high_consumption_devices).toEqual(0);
    expect(result.controllable_devices).toEqual(0);
  });

  it('should count devices correctly with mixed statuses', async () => {
    // Insert test devices with automatic daily_consumption calculation
    await db.insert(devicesTable).values([
      {
        ...onlineDevice,
        current_power: onlineDevice.current_power.toString(),
        daily_consumption: '24.5' // Will be calculated automatically in real app
      },
      {
        ...offlineDevice,
        current_power: offlineDevice.current_power.toString(),
        daily_consumption: '0'
      },
      {
        ...lowPowerDevice,
        current_power: lowPowerDevice.current_power.toString(),
        daily_consumption: '1.2'
      },
      {
        ...highPowerDevice,
        current_power: highPowerDevice.current_power.toString(),
        daily_consumption: '108.0'
      }
    ]).execute();

    const result = await getDeviceSummary();

    expect(result.total_devices).toEqual(4);
    expect(result.online_devices).toEqual(3); // All except OFFLINE status
    expect(result.offline_devices).toEqual(1); // Only OFFLINE status
    expect(result.high_consumption_devices).toEqual(2); // >= 1000W devices
    expect(result.controllable_devices).toEqual(2); // Only controllable devices
  });

  it('should handle devices with exactly 1000W power consumption', async () => {
    // Test boundary condition for high consumption threshold
    const boundaryDevice: CreateDeviceInput = {
      name: 'Boundary Device',
      type: 'BATTERY',
      status: 'ONLINE',
      current_power: 1000, // Exactly at threshold
      is_controllable: true,
      location: 'Garage',
      manufacturer: 'Tesla',
      model: 'Powerwall',
      firmware_version: '1.0.0'
    };

    await db.insert(devicesTable).values({
      ...boundaryDevice,
      current_power: boundaryDevice.current_power.toString(),
      daily_consumption: '24.0'
    }).execute();

    const result = await getDeviceSummary();

    expect(result.total_devices).toEqual(1);
    expect(result.online_devices).toEqual(1);
    expect(result.high_consumption_devices).toEqual(1); // Should include 1000W device
  });

  it('should count different device statuses correctly', async () => {
    // Test with various device statuses
    const chargingDevice: CreateDeviceInput = {
      name: 'Charging EV',
      type: 'EV_CHARGER',
      status: 'CHARGING',
      current_power: 7200,
      is_controllable: true,
      location: 'Driveway',
      manufacturer: 'ChargePoint',
      model: 'Home Flex',
      firmware_version: '1.8.2'
    };

    const generatingDevice: CreateDeviceInput = {
      name: 'Solar Panel',
      type: 'SOLAR_PANEL',
      status: 'GENERATING',
      current_power: 3000,
      is_controllable: false,
      location: 'Roof',
      manufacturer: 'SunPower',
      model: 'Maxeon 3',
      firmware_version: '4.1.0'
    };

    const nonControllableOfflineDevice: CreateDeviceInput = {
      name: 'Offline Sensor',
      type: 'SMART_PLUG',
      status: 'OFFLINE',
      current_power: 0,
      is_controllable: false, // Not controllable
      location: 'Bedroom',
      manufacturer: 'Generic',
      model: 'Basic Sensor',
      firmware_version: '1.0.0'
    };

    await db.insert(devicesTable).values([
      {
        ...chargingDevice,
        current_power: chargingDevice.current_power.toString(),
        daily_consumption: '86.4'
      },
      {
        ...generatingDevice,
        current_power: generatingDevice.current_power.toString(),
        daily_consumption: '36.0'
      },
      {
        ...nonControllableOfflineDevice,
        current_power: nonControllableOfflineDevice.current_power.toString(),
        daily_consumption: '0'
      }
    ]).execute();

    const result = await getDeviceSummary();

    expect(result.total_devices).toEqual(3);
    expect(result.online_devices).toEqual(2); // CHARGING and GENERATING (not OFFLINE)
    expect(result.offline_devices).toEqual(1); // Only OFFLINE
    expect(result.high_consumption_devices).toEqual(2); // Both >= 1000W
    expect(result.controllable_devices).toEqual(1); // Only charging device is controllable
  });
});
