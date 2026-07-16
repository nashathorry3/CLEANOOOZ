-- =====================================================================
-- تطبيق إدارة المستودع — سكربت إنشاء قاعدة البيانات (Supabase / PostgreSQL)
-- يتضمن: الجداول، الدوال، المشغّلات (Triggers)، وسياسات أمان الصفوف (RLS)
-- شغّل هذا الملف كاملاً في SQL Editor داخل لوحة تحكم Supabase
-- =====================================================================

-- ---------- الأنواع (Enums) ----------
create type public.user_role as enum ('owner', 'worker');
create type public.movement_type as enum ('in', 'out');

-- ---------- الجداول ----------

-- الملفات الشخصية (مرتبطة بجدول auth.users)
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default 'مستخدم جديد',
  role        public.user_role not null default 'worker',
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- المستودعات (يدعم تعدد المستودعات)
create table public.warehouses (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  location    text,
  created_at  timestamptz not null default now()
);

-- الفئات
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  created_at  timestamptz not null default now()
);

-- الأصناف
create table public.products (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  category_id   uuid references public.categories (id) on delete set null,
  warehouse_id  uuid references public.warehouses (id) on delete set null,
  unit          text not null default 'قطعة',
  barcode       text unique,
  price         numeric(12,2) not null default 0 check (price >= 0),
  quantity      numeric(12,2) not null default 0 check (quantity >= 0),
  min_quantity  numeric(12,2) not null default 0 check (min_quantity >= 0),
  image_url     text,
  expiry_date   date,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index products_name_idx on public.products (name);
create index products_barcode_idx on public.products (barcode);
create index products_category_idx on public.products (category_id);

-- سجل الحركات (إدخال / إخراج)
create table public.movements (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  warehouse_id  uuid references public.warehouses (id) on delete set null,
  user_id       uuid not null references public.profiles (id),
  type          public.movement_type not null,
  quantity      numeric(12,2) not null check (quantity > 0),
  note          text,
  created_at    timestamptz not null default now()
);

create index movements_product_idx on public.movements (product_id);
create index movements_user_idx on public.movements (user_id);
create index movements_created_idx on public.movements (created_at desc);

-- سجل النشاط (Audit Log)
create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references public.profiles (id),
  action      text not null,          -- مثل: product.create / stock.in / worker.disable
  entity      text not null,          -- اسم الجدول أو الكيان
  entity_id   uuid,
  details     jsonb,
  created_at  timestamptz not null default now()
);

create index audit_log_created_idx on public.audit_log (created_at desc);

-- ---------- الدوال المساعدة ----------

-- هل المستخدم الحالي مالك نشِط؟
create or replace function public.is_owner()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner' and is_active
  );
$$;

-- هل المستخدم الحالي نشِط (مالك أو عامل)؟
create or replace function public.is_active_user()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active
  );
$$;

-- إنشاء ملف شخصي تلقائياً عند تسجيل مستخدم جديد في Auth
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', 'مستخدم جديد'),
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'worker')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- تحديث حقل updated_at تلقائياً
create or replace function public.touch_updated_at()
returns trigger language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger products_touch_updated_at
  before update on public.products
  for each row execute function public.touch_updated_at();

-- تسجيل تغييرات الأصناف في سجل النشاط تلقائياً
create or replace function public.audit_products()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_log (user_id, action, entity, entity_id, details)
    values (auth.uid(), 'product.create', 'products', new.id, jsonb_build_object('name', new.name));
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.audit_log (user_id, action, entity, entity_id, details)
    values (auth.uid(), 'product.update', 'products', new.id,
            jsonb_build_object('name', new.name, 'old_quantity', old.quantity, 'new_quantity', new.quantity));
    return new;
  else
    insert into public.audit_log (user_id, action, entity, entity_id, details)
    values (auth.uid(), 'product.delete', 'products', old.id, jsonb_build_object('name', old.name));
    return old;
  end if;
end;
$$;

create trigger products_audit
  after insert or update or delete on public.products
  for each row execute function public.audit_products();

-- ---------- العملية الجوهرية: إدخال / إخراج بضاعة ----------
-- تُنفَّذ داخل معاملة واحدة (Transaction) مع قفل صف الصنف لضمان الدقة،
-- وتمنع الكمية السالبة عند الإخراج، وتسجّل الحركة وسجل النشاط تلقائياً.
create or replace function public.perform_stock_movement(
  p_product_id uuid,
  p_type       public.movement_type,
  p_quantity   numeric,
  p_note       text default null
)
returns public.movements
language plpgsql security definer set search_path = public
as $$
declare
  v_product  public.products%rowtype;
  v_movement public.movements%rowtype;
begin
  -- التحقق من أن المستخدم نشِط
  if not public.is_active_user() then
    raise exception 'الحساب غير مفعّل. راجع مالك المستودع.';
  end if;

  if p_quantity is null or p_quantity <= 0 then
    raise exception 'الكمية يجب أن تكون أكبر من صفر.';
  end if;

  -- قفل صف الصنف لمنع التعارض بين عمليتين متزامنتين
  select * into v_product
  from public.products
  where id = p_product_id
  for update;

  if not found then
    raise exception 'الصنف غير موجود.';
  end if;

  if p_type = 'out' and v_product.quantity < p_quantity then
    raise exception 'الكمية المتوفرة (%) غير كافية للإخراج المطلوب (%).',
      v_product.quantity, p_quantity;
  end if;

  update public.products
  set quantity = case when p_type = 'in'
                      then quantity + p_quantity
                      else quantity - p_quantity end
  where id = p_product_id;

  insert into public.movements (product_id, warehouse_id, user_id, type, quantity, note)
  values (p_product_id, v_product.warehouse_id, auth.uid(), p_type, p_quantity, p_note)
  returning * into v_movement;

  insert into public.audit_log (user_id, action, entity, entity_id, details)
  values (
    auth.uid(),
    case when p_type = 'in' then 'stock.in' else 'stock.out' end,
    'movements',
    v_movement.id,
    jsonb_build_object('product', v_product.name, 'quantity', p_quantity, 'note', p_note)
  );

  return v_movement;
end;
$$;

grant execute on function public.perform_stock_movement(uuid, public.movement_type, numeric, text) to authenticated;

-- ---------- تفعيل أمان الصفوف (RLS) ----------
alter table public.profiles   enable row level security;
alter table public.warehouses enable row level security;
alter table public.categories enable row level security;
alter table public.products   enable row level security;
alter table public.movements  enable row level security;
alter table public.audit_log  enable row level security;

-- profiles: كل مستخدم يرى ملفه، والمالك يرى ويدير الجميع
create policy "profiles_select_own"  on public.profiles for select using (id = auth.uid());
create policy "profiles_select_all_owner" on public.profiles for select using (public.is_owner());
create policy "profiles_update_owner" on public.profiles for update using (public.is_owner());

-- warehouses / categories: قراءة لكل مستخدم نشِط، وإدارة للمالك فقط
create policy "warehouses_select" on public.warehouses for select using (public.is_active_user());
create policy "warehouses_all_owner" on public.warehouses for all using (public.is_owner()) with check (public.is_owner());

create policy "categories_select" on public.categories for select using (public.is_active_user());
create policy "categories_all_owner" on public.categories for all using (public.is_owner()) with check (public.is_owner());

-- products: قراءة لكل مستخدم نشِط (العامل يحتاج البحث ورؤية الكمية)،
-- أما الإضافة/التعديل/الحذف فللمالك فقط.
-- تعديل الكمية من قِبل العامل يتم حصراً عبر دالة perform_stock_movement.
create policy "products_select" on public.products for select using (public.is_active_user());
create policy "products_insert_owner" on public.products for insert with check (public.is_owner());
create policy "products_update_owner" on public.products for update using (public.is_owner());
create policy "products_delete_owner" on public.products for delete using (public.is_owner());

-- movements: المالك يرى كل الحركات، والعامل يرى حركاته فقط.
-- لا يوجد insert مباشر — الإدراج يتم عبر الدالة الآمنة فقط.
create policy "movements_select_owner" on public.movements for select using (public.is_owner());
create policy "movements_select_own"   on public.movements for select using (user_id = auth.uid());

-- audit_log: للمالك فقط
create policy "audit_select_owner" on public.audit_log for select using (public.is_owner());

-- ---------- ملاحظة مهمة ----------
-- بعد إنشاء أول مستخدم (عبر Authentication في لوحة Supabase أو من التطبيق)،
-- اجعله مالكاً بتنفيذ:
--   update public.profiles set role = 'owner' where id = 'USER-UUID-HERE';
