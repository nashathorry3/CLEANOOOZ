import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import type {
  Category,
  Movement,
  MovementType,
  Product,
  ProductInput,
  Profile,
  Warehouse,
} from '@/types/db';

const PRODUCT_SELECT = '*, category:categories(id, name)';
const MOVEMENT_SELECT = '*, product:products(name, unit), profile:profiles(full_name)';

function throwIfError<T>(data: T | null, error: { message: string } | null): T {
  if (error) throw new Error(error.message);
  return data as T;
}

// ---------- الأصناف ----------
export function useProducts(search = '', categoryId: string | null = null) {
  return useQuery({
    queryKey: ['products', search, categoryId],
    queryFn: async (): Promise<Product[]> => {
      let query = supabase.from('products').select(PRODUCT_SELECT).order('name');
      if (search.trim()) query = query.ilike('name', `%${search.trim()}%`);
      if (categoryId) query = query.eq('category_id', categoryId);
      const { data, error } = await query;
      return throwIfError(data, error) as unknown as Product[];
    },
  });
}

export function useProduct(id: string | undefined) {
  return useQuery({
    queryKey: ['product', id],
    enabled: !!id,
    queryFn: async (): Promise<Product> => {
      const { data, error } = await supabase
        .from('products')
        .select(PRODUCT_SELECT)
        .eq('id', id!)
        .single();
      return throwIfError(data, error) as unknown as Product;
    },
  });
}

export async function findProductByBarcode(barcode: string): Promise<Product | null> {
  const { data } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('barcode', barcode)
    .maybeSingle();
  return (data as unknown as Product) ?? null;
}

export function useSaveProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ProductInput) => {
      const { id, ...fields } = input;
      if (id) {
        const { error } = await supabase.from('products').update(fields).eq('id', id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('products').insert(fields);
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

// ---------- الفئات والمستودعات ----------
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async (): Promise<Category[]> => {
      const { data, error } = await supabase.from('categories').select('*').order('name');
      return throwIfError(data, error);
    },
  });
}

export function useWarehouses() {
  return useQuery({
    queryKey: ['warehouses'],
    queryFn: async (): Promise<Warehouse[]> => {
      const { data, error } = await supabase.from('warehouses').select('*').order('name');
      return throwIfError(data, error);
    },
  });
}

// ---------- الحركات ----------
export interface MovementFilters {
  type?: MovementType | null;
  productId?: string | null;
  userId?: string | null;
}

export function useMovements(filters: MovementFilters = {}, limit = 100) {
  return useQuery({
    queryKey: ['movements', filters, limit],
    queryFn: async (): Promise<Movement[]> => {
      let query = supabase
        .from('movements')
        .select(MOVEMENT_SELECT)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (filters.type) query = query.eq('type', filters.type);
      if (filters.productId) query = query.eq('product_id', filters.productId);
      if (filters.userId) query = query.eq('user_id', filters.userId);
      const { data, error } = await query;
      return throwIfError(data, error) as unknown as Movement[];
    },
  });
}

export function usePerformMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      productId: string;
      type: MovementType;
      quantity: number;
      note?: string;
    }) => {
      const { error } = await supabase.rpc('perform_stock_movement', {
        p_product_id: input.productId,
        p_type: input.type,
        p_quantity: input.quantity,
        p_note: input.note?.trim() || null,
      });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product'] });
      qc.invalidateQueries({ queryKey: ['movements'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

// ---------- لوحة التحكم ----------
export interface DashboardStats {
  productsCount: number;
  stockValue: number;
  lowStock: Product[];
  todayMovements: number;
}

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async (): Promise<DashboardStats> => {
      const { data, error } = await supabase.from('products').select(PRODUCT_SELECT);
      const products = throwIfError(data, error) as unknown as Product[];

      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const { count } = await supabase
        .from('movements')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', startOfDay.toISOString());

      return {
        productsCount: products.length,
        stockValue: products.reduce((sum, p) => sum + p.price * p.quantity, 0),
        lowStock: products.filter((p) => p.quantity <= p.min_quantity),
        todayMovements: count ?? 0,
      };
    },
  });
}

// ---------- العمال ----------
export function useWorkers() {
  return useQuery({
    queryKey: ['workers'],
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'worker')
        .order('created_at', { ascending: false });
      return throwIfError(data, error);
    },
  });
}

export function useToggleWorker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: input.is_active })
        .eq('id', input.id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workers'] }),
  });
}

export function useCreateWorker() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { email: string; password: string; full_name: string }) => {
      const { data, error } = await supabase.functions.invoke('create-worker', {
        body: input,
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workers'] }),
  });
}
