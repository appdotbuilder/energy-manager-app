
import { useState, useEffect, useCallback } from 'react';
import { trpc } from '@/utils/trpc';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Home, 
  Zap, 
  DollarSign, 
  Battery, 
  Thermometer, 
  Car, 
  Sun, 
  AlertTriangle,
  Power,
  Settings,
  TrendingUp,
  Calendar
} from 'lucide-react';
import type { 
  BrandConfig, 
  HouseholdEnergyOverview, 
  UrgentAction, 
  DeviceSummary, 
  Device,
  BillingPeriod,
  CostBreakdown,
  BillingHistory
} from '../../server/src/schema';

function App() {
  // State management
  const [activeTab, setActiveTab] = useState('home');
  const [brandConfig, setBrandConfig] = useState<BrandConfig | null>(null);
  const [householdOverview, setHouseholdOverview] = useState<HouseholdEnergyOverview | null>(null);
  const [urgentActions, setUrgentActions] = useState<UrgentAction[]>([]);
  const [deviceSummary, setDeviceSummary] = useState<DeviceSummary | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [billingSummary, setBillingSummary] = useState<BillingPeriod | null>(null);
  const [costBreakdown, setCostBreakdown] = useState<CostBreakdown | null>(null);
  const [billingHistory, setBillingHistory] = useState<BillingHistory | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load all data
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [
        brandResult,
        overviewResult,
        actionsResult,
        summaryResult,
        devicesResult,
        billingResult,
        costResult,
        historyResult
      ] = await Promise.all([
        trpc.getBrandConfig.query(),
        trpc.getHouseholdOverview.query(),
        trpc.getUrgentActions.query(),
        trpc.getDeviceSummary.query(),
        trpc.getDevices.query(),
        trpc.getBillingSummary.query(),
        trpc.getCostBreakdown.query(),
        trpc.getBillingHistory.query({ limit: 12 })
      ]);

      setBrandConfig(brandResult);
      setHouseholdOverview(overviewResult);
      setUrgentActions(actionsResult);
      setDeviceSummary(summaryResult);
      setDevices(devicesResult);
      setBillingSummary(billingResult);
      setCostBreakdown(costResult);
      setBillingHistory(historyResult);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Device control handler
  const handleDeviceControl = async (deviceId: number, controlType: string, controlValue: string) => {
    try {
      await trpc.controlDevice.mutate({
        device_id: deviceId,
        control_type: controlType,
        control_value: controlValue,
        applied_by: 'user'
      });
      // Reload devices to get updated status
      const updatedDevices = await trpc.getDevices.query();
      setDevices(updatedDevices);
    } catch (error) {
      console.error('Failed to control device:', error);
    }
  };

  // Apply brand styling
  const primaryColor = brandConfig?.primary_color || '#2563eb';
  const secondaryColor = brandConfig?.secondary_color || '#64748b';
  const fontFamily = brandConfig?.font_family || 'Inter';

  useEffect(() => {
    if (brandConfig) {
      document.documentElement.style.setProperty('--primary', primaryColor);
      document.documentElement.style.setProperty('--secondary', secondaryColor);
      document.documentElement.style.fontFamily = fontFamily;
    }
  }, [brandConfig, primaryColor, secondaryColor, fontFamily]);

  // Utility functions
  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'EV_CHARGER': return <Car className="w-5 h-5" />;
      case 'HVAC': return <Thermometer className="w-5 h-5" />;
      case 'SOLAR_PANEL': return <Sun className="w-5 h-5" />;
      case 'BATTERY': return <Battery className="w-5 h-5" />;
      case 'SMART_THERMOSTAT': return <Thermometer className="w-5 h-5" />;
      case 'WATER_HEATER': return <Zap className="w-5 h-5" />;
      case 'SMART_PLUG': return <Power className="w-5 h-5" />;
      default: return <Zap className="w-5 h-5" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ONLINE': return 'bg-green-500';
      case 'CHARGING': return 'bg-blue-500';
      case 'HEATING': return 'bg-red-500';
      case 'COOLING': return 'bg-blue-400';
      case 'GENERATING': return 'bg-yellow-500';
      case 'IDLE': return 'bg-gray-400';
      case 'OFFLINE': return 'bg-red-600';
      default: return 'bg-gray-400';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'CRITICAL': return 'border-red-500 bg-red-50';
      case 'HIGH': return 'border-orange-500 bg-orange-50';
      case 'MEDIUM': return 'border-yellow-500 bg-yellow-50';
      case 'LOW': return 'border-blue-500 bg-blue-50';
      default: return 'border-gray-300 bg-gray-50';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading energy dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20" style={{ fontFamily }}>
      {/* Header */}
      <div className="bg-white shadow-sm border-b sticky top-0 z-40">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-3">
            {brandConfig?.logo_url && (
              <img src={brandConfig.logo_url} alt="Logo" className="w-8 h-8" />
            )}
            <h1 className="text-xl font-bold" style={{ color: primaryColor }}>
              {brandConfig?.name || 'Energy Manager'}
            </h1>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm text-gray-600">Live</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* Home Tab */}
        <TabsContent value="home" className="p-4 space-y-6">
          {/* Urgent Actions */}
          {urgentActions.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-orange-500" />
                Urgent Actions
              </h2>
              {urgentActions.map((action: UrgentAction) => (
                <Alert key={action.device_id} className={getPriorityColor(action.priority)}>
                  <div className="flex items-start gap-3">
                    {getDeviceIcon(action.device_type)}
                    <div className="flex-1">
                      <AlertDescription className="font-medium">
                        {action.device_name}
                      </AlertDescription>
                      <AlertDescription className="text-sm mt-1">
                        {action.message}
                      </AlertDescription>
                    </div>
                    <Badge variant={action.priority === 'HIGH' ? 'destructive' : 'secondary'}>
                      {action.priority}
                    </Badge>
                  </div>
                </Alert>
              ))}
            </div>
          )}

          {/* Energy Overview */}
          {householdOverview && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Home className="w-5 h-5" />
                Household Overview
              </h2>
              
              <div className="grid grid-cols-2 gap-3">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Zap className="w-4 h-4 text-blue-500" />
                      <span className="text-sm font-medium">Current Power</span>
                    </div>
                    <p className="text-2xl font-bold">{(householdOverview.current_power / 1000).toFixed(1)} kW</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <TrendingUp className="w-4 h-4 text-green-500" />
                      <span className="text-sm font-medium">Daily Usage</span>
                    </div>
                    <p className="text-2xl font-bold">{householdOverview.daily_consumption.toFixed(1)} kWh</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <DollarSign className="w-4 h-4 text-yellow-500" />
                      <span className="text-sm font-medium">Daily Cost</span>
                    </div>
                    <p className="text-2xl font-bold">${householdOverview.daily_cost.toFixed(2)}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Sun className="w-4 h-4 text-orange-500" />
                      <span className="text-sm font-medium">Solar Generated</span>
                    </div>
                    <p className="text-2xl font-bold">{householdOverview.generated_today.toFixed(1)} kWh</p>
                  </CardContent>
                </Card>
              </div>

              {householdOverview.battery_level !== null && (
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Battery className="w-4 h-4 text-green-500" />
                        <span className="text-sm font-medium">Battery Level</span>
                      </div>
                      <span className="text-sm font-bold">{householdOverview.battery_level}%</span>
                    </div>
                    <Progress value={householdOverview.battery_level} className="h-2" />
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Device Summary */}
          {deviceSummary && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Device Summary</h2>
              <Card>
                <CardContent className="p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">{deviceSummary.online_devices}</p>
                      <p className="text-sm text-gray-600">Online</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-600">{deviceSummary.offline_devices}</p>
                      <p className="text-sm text-gray-600">Offline</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <p className="text-lg font-semibold">{deviceSummary.controllable_devices}</p>
                      <p className="text-sm text-gray-600">Controllable</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-semibold">{deviceSummary.high_consumption_devices}</p>
                      <p className="text-sm text-gray-600">High Usage</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Devices Tab */}
        <TabsContent value="devices" className="p-4 space-y-4">
          <h2 className="text-lg font-semibold">Connected Devices</h2>
          
          <div className="space-y-3">
            {devices.map((device: Device) => (
              <Card key={device.id} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getDeviceIcon(device.type)}
                      <div>
                        <h3 className="font-medium">{device.name}</h3>
                        <p className="text-sm text-gray-600">{device.location}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2 mb-1">
                        <div className={`w-2 h-2 rounded-full ${getStatusColor(device.status)}`}></div>
                        <span className="text-sm font-medium">{device.status}</span>
                      </div>
                      <p className="text-sm text-gray-600">{(device.current_power / 1000).toFixed(1)} kW</p>
                    </div>
                  </div>
                  
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-sm text-gray-600">
                      Daily: {device.daily_consumption.toFixed(1)} kWh
                    </span>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm"
                        >
                          <Settings className="w-4 h-4 mr-1" />
                          Control
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2">
                            {getDeviceIcon(device.type)}
                            {device.name}
                          </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4 text-sm">
                            <div>
                              <span className="text-gray-600">Status:</span>
                              <p className="font-medium">{device.status}</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Power:</span>
                              <p className="font-medium">{(device.current_power / 1000).toFixed(1)} kW</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Manufacturer:</span>
                              <p className="font-medium">{device.manufacturer}</p>
                            </div>
                            <div>
                              <span className="text-gray-600">Model:</span>
                              <p className="font-medium">{device.model}</p>
                            </div>
                          </div>
                          
                          {device.is_controllable && (
                            <div className="space-y-3">
                              <Separator />
                              <h4 className="font-medium">Controls</h4>
                              
                              {device.type === 'EV_CHARGER' && (
                                <div className="flex items-center justify-between">
                                  <span>Charging</span>
                                  <Switch 
                                    checked={device.status === 'CHARGING'}
                                    onCheckedChange={(checked: boolean) => 
                                      handleDeviceControl(
                                        device.id, 
                                        'power_state', 
                                        checked ? 'on' : 'off'
                                      )
                                    }
                                  />
                                </div>
                              )}
                              
                              {(device.type === 'HVAC' || device.type === 'SMART_THERMOSTAT') && (
                                <div className="space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span>System</span>
                                    <Switch 
                                      checked={device.status !== 'OFFLINE'}
                                      onCheckedChange={(checked: boolean) => 
                                        handleDeviceControl(
                                          device.id, 
                                          'power_state', 
                                          checked ? 'on' : 'off'
                                        )
                                      }
                                    />
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <span>Temperature</span>
                                    <div className="flex items-center gap-2">
                                      <Button 
                                        variant="outline" 
                                        size="sm"
                                        onClick={() => handleDeviceControl(device.id, 'temperature', '22')}
                                      >
                                        22°C
                                      </Button>
                                      <Button 
                                        variant="outline" 
                                        size="sm"
                                        onClick={() => handleDeviceControl(device.id, 'temperature', '24')}
                                      >
                                        24°C
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              )}
                              
                              {device.type === 'SMART_PLUG' && (
                                <div className="flex items-center justify-between">
                                  <span>Power</span>
                                  <Switch 
                                    checked={device.status === 'ONLINE'}
                                    onCheckedChange={(checked: boolean) => 
                                      handleDeviceControl(
                                        device.id, 
                                        'power_state', 
                                        checked ? 'on' : 'off'
                                      )
                                    }
                                  />
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Financials Tab */}
        <TabsContent value="financials" className="p-4 space-y-6">
          {/* Current Billing Period */}
          {billingSummary && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                Current Billing Period
              </h2>
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {billingSummary.start_date.toLocaleDateString()} - {billingSummary.end_date.toLocaleDateString()}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Total Consumption</p>
                      <p className="text-xl font-bold">{billingSummary.total_consumption.toFixed(1)} kWh</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total Cost</p>
                      <p className="text-xl font-bold">${billingSummary.total_cost.toFixed(2)}</p>
                    </div>
                  </div>
                  <Separator />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Daily Average</p>
                      <p className="text-lg font-semibold">${billingSummary.average_daily_cost.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Peak Demand</p>
                      <p className="text-lg font-semibold">{billingSummary.peak_demand.toFixed(1)} kW</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Cost Breakdown */}
          {costBreakdown && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Cost Breakdown</h2>
              
              {/* Time of Use */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Time of Use</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Peak Hours ({costBreakdown.time_of_use_costs.peak_percentage.toFixed(0)}%)</span>
                    <span className="font-semibold">${costBreakdown.time_of_use_costs.peak_hours_cost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Off-Peak Hours ({(100 - costBreakdown.time_of_use_costs.peak_percentage).toFixed(0)}%)</span>
                    <span className="font-semibold">${costBreakdown.time_of_use_costs.off_peak_hours_cost.toFixed(2)}</span>
                  </div>
                </CardContent>
              </Card>

              {/* Device Costs */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Device Costs</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {costBreakdown.device_costs.map((deviceCost) => (
                    <div key={deviceCost.device_id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getDeviceIcon(deviceCost.device_type)}
                        <div>
                          <p className="font-medium text-sm">{deviceCost.device_name}</p>
                          <p className="text-xs text-gray-600">{deviceCost.percentage_of_total.toFixed(0)}% of total</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">${deviceCost.monthly_cost.toFixed(2)}</p>
                        <p className="text-xs text-gray-600">${deviceCost.daily_cost.toFixed(2)}/day</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Billing History */}
          {billingHistory && (
            <div className="space-y-3">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Billing History
              </h2>
              <div className="space-y-2">
                {billingHistory.billing_periods.slice(0, 6).map((period: BillingPeriod) => (
                  <Card key={period.id}>
                    <CardContent className="p-3">
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-medium text-sm">
                            {period.start_date.toLocaleDateString()} - {period.end_date.toLocaleDateString()}
                          </p>
                          <p className="text-xs text-gray-600">{period.total_consumption.toFixed(1)} kWh</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold">${period.total_cost.toFixed(2)}</p>
                          <p className="text-xs text-gray-600">${period.average_daily_cost.toFixed(2)}/day</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg">
        <div className="flex justify-around py-2">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center py-2 px-4 rounded-lg transition-colors ${
              activeTab === 'home' 
                ? 'text-blue-600 bg-blue-50' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Home className="w-5 h-5 mb-1" />
            <span className="text-xs">Home</span>
          </button>
          
          <button
            onClick={() => setActiveTab('devices')}
            className={`flex flex-col items-center py-2 px-4 rounded-lg transition-colors ${
              activeTab === 'devices' 
                ? 'text-blue-600 bg-blue-50' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <Zap className="w-5 h-5 mb-1" />
            <span className="text-xs">Devices</span>
          </button>
          
          <button
            onClick={() => setActiveTab('financials')}
            className={`flex flex-col items-center py-2 px-4 rounded-lg transition-colors ${
              activeTab === 'financials' 
                ? 'text-blue-600 bg-blue-50' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            <DollarSign className="w-5 h-5 mb-1" />
            <span className="text-xs">Financials</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
