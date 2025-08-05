
import { type Device } from '../schema';

export const getDevices = async (): Promise<Device[]> => {
  // This is a placeholder declaration! Real code should be implemented here.
  // The goal of this handler is fetching all connected smart devices for the Devices screen.
  // Should return a list of all devices with their current status and basic information.
  const mockDevices: Device[] = [
    {
      id: 1,
      name: "Tesla Model 3 Charger",
      type: "EV_CHARGER",
      status: "CHARGING",
      current_power: 7200,
      daily_consumption: 24.5,
      is_controllable: true,
      location: "Garage",
      manufacturer: "Tesla",
      model: "Wall Connector",
      firmware_version: "v2.1.3",
      last_seen: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    },
    {
      id: 2,
      name: "Main HVAC System",
      type: "HVAC",
      status: "COOLING",
      current_power: 3500,
      daily_consumption: 18.2,
      is_controllable: true,
      location: "Central",
      manufacturer: "Nest",
      model: "Learning Thermostat",
      firmware_version: "v5.9.3",
      last_seen: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    }
  ];
  
  return mockDevices;
};
