// Edge Function: إنشاء حساب عامل جديد
// يستدعيها المالك من شاشة "إدارة العمال" داخل التطبيق.
// النشر: supabase functions deploy create-worker
import { createClient } from 'jsr:@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json' },
    });

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // 1) التحقق من هوية المستدعي وأنه مالك نشِط
    const authHeader = req.headers.get('Authorization') ?? '';
    const caller = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await caller.auth.getUser();
    if (userErr || !userData.user) return json({ error: 'غير مصرّح.' }, 401);

    const { data: isOwner } = await caller.rpc('is_owner');
    if (!isOwner) return json({ error: 'هذه العملية متاحة للمالك فقط.' }, 403);

    // 2) إنشاء حساب العامل بمفتاح الخدمة
    const { email, password, full_name } = await req.json();
    if (!email || !password || !full_name) {
      return json({ error: 'البريد وكلمة المرور والاسم مطلوبة.' }, 400);
    }
    if (String(password).length < 6) {
      return json({ error: 'كلمة المرور يجب ألا تقل عن 6 أحرف.' }, 400);
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role: 'worker' },
    });
    if (createErr) return json({ error: createErr.message }, 400);

    // 3) تسجيل العملية في سجل النشاط
    await admin.from('audit_log').insert({
      user_id: userData.user.id,
      action: 'worker.create',
      entity: 'profiles',
      entity_id: created.user.id,
      details: { email, full_name },
    });

    return json({ ok: true, user_id: created.user.id });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'خطأ غير متوقع.' }, 500);
  }
});
