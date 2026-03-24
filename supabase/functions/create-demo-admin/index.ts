import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const DEMO_ADMIN_EMAIL = 'admin@prepmanager.com'
  const DEMO_ADMIN_PASSWORD = 'admin123456'

  const { data: existingUsers } = await supabase.auth.admin.listUsers()
  const existing = existingUsers?.users?.find((u: any) => u.email === DEMO_ADMIN_EMAIL)

  let userId: string

  if (existing) {
    userId = existing.id
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: DEMO_ADMIN_EMAIL,
      password: DEMO_ADMIN_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: 'Demo Admin' }
    })
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 400 })
    userId = data.user.id
  }

  // Ensure admin role
  const { data: roleExists } = await supabase
    .from('user_roles')
    .select('id')
    .eq('user_id', userId)
    .eq('role', 'admin')
    .maybeSingle()

  if (!roleExists) {
    await supabase.from('user_roles').insert({ user_id: userId, role: 'admin' })
  }

  return new Response(JSON.stringify({ success: true, email: DEMO_ADMIN_EMAIL }), {
    headers: { 'Content-Type': 'application/json' }
  })
})
