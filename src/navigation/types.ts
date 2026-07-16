import type { MovementType } from '@/types/db';

export type RootStackParamList = {
  OwnerTabs: undefined;
  WorkerTabs: undefined;
  ProductDetail: { productId: string };
  ProductForm: { productId?: string; scannedBarcode?: string } | undefined;
  StockOperation: { type: MovementType; productId?: string; scannedBarcode?: string };
  Scanner: { returnTo: 'ProductForm' | 'StockOperation' };
  Workers: undefined;
  Reports: undefined;
};

export type OwnerTabParamList = {
  Dashboard: undefined;
  Products: undefined;
  Stock: undefined;
  Movements: undefined;
  Settings: undefined;
};

export type WorkerTabParamList = {
  WorkerHome: undefined;
  WorkerProducts: undefined;
  WorkerMovements: undefined;
  WorkerSettings: undefined;
};
