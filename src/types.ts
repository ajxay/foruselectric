export type User = {
  id: string;
  name: string;
  email: string;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  category: string;
  lowStockThreshold: number;
  weightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  isLowStock: boolean;
};

export type OrderLine = {
  sku: string;
  name: string;
  requestedQty: number;
  fulfilledQty: number;
  backorderedQty: number;
  status: 'fulfilled' | 'partial' | 'backordered';
};

export type AuditEntry = {
  at: string;
  action: string;
  detail: string;
};

export type Order = {
  id: string;
  orderNumber: string;
  customerName: string;
  destinationPincode: string;
  status: string;
  lines: OrderLine[];
  auditLog: AuditEntry[];
  createdAt: string;
};

export type Warehouse = {
  _id: string;
  code: string;
  name: string;
  pincode: string;
  zone: { code: string; name: string };
};

export type ShippingQuote = {
  quoteId?: string;
  warehouseCode: string;
  originZoneCode: string;
  destinationZoneCode: string;
  actualWeightKg: number;
  volumetricWeightKg: number;
  billableWeightKg: number;
  totalCost: number;
  justification: string;
  vehicles: Array<{
    vehicleCode: string;
    vehicleName: string;
    billableWeightKg: number;
    dispatchFee: number;
    freightCost: number;
    lineItems: { sku: string; qty: number }[];
  }>;
  alternatives: Array<{ vehicleCode: string; totalCost: number; vehicleCount: number }>;
};

export type DashboardStats = {
  totalProducts: number;
  totalUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockItems: Array<{
    id: string;
    sku: string;
    name: string;
    quantity: number;
    lowStockThreshold: number;
    category: string;
  }>;
};

export const CATEGORIES = [
  'electronics',
  'hardware',
  'packaging',
  'consumables',
  'other',
] as const;
