export type Role = 'owner' | 'worker';
export type MovementType = 'in' | 'out';

export interface Profile {
  id: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface Warehouse {
  id: string;
  name: string;
  location: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  category_id: string | null;
  warehouse_id: string | null;
  unit: string;
  barcode: string | null;
  price: number;
  quantity: number;
  min_quantity: number;
  image_url: string | null;
  expiry_date: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  category?: Category | null;
}

export interface Movement {
  id: string;
  product_id: string;
  warehouse_id: string | null;
  user_id: string;
  type: MovementType;
  quantity: number;
  note: string | null;
  created_at: string;
  product?: { name: string; unit: string } | null;
  profile?: { full_name: string } | null;
}

export interface ProductInput {
  id?: string;
  name: string;
  category_id: string | null;
  warehouse_id: string | null;
  unit: string;
  barcode: string | null;
  price: number;
  min_quantity: number;
  image_url: string | null;
  expiry_date: string | null;
}
