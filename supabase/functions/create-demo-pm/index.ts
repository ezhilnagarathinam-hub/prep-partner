import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const supabase = createClient(supabaseUrl, serviceRoleKey)

  const EMAIL = 'demo@prepmanager.com'
  const PASSWORD = 'demo123456'

  const { data: existingUsers } = await supabase.auth.admin.listUsers()
  const existing = existingUsers?.users?.find((u: any) => u.email === EMAIL)

  if (existing) {
    return new Response(JSON.stringify({ success: true, email: EMAIL, message: 'Already exists' }), {
      headers: { 'Content-Type': 'application/json' }
    })
  }

  const { data, error } = await supabase.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: 'Demo Prep Manager' }
  })

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 400 })

  return new Response(JSON.stringify({ success: true, email: EMAIL }), {
    headers: { 'Content-Type': 'application/json' }
  })
})
