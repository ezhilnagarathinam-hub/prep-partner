import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders })
  if (request.method !== 'POST') return json(405, { success: false })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  const launchPassword = Deno.env.get('LAUNCH_ADMIN_PASSWORD')
  if (!supabaseUrl || !serviceRoleKey || !launchPassword) {
    return json(500, { success: false, error: 'Launch setup is unavailable' })
  }

  const token = request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]
  if (!token) return json(401, { success: false })

  const admin = createClient(supabaseUrl, serviceRoleKey)
  const { data: callerData, error: callerError } = await admin.auth.getUser(token)
  if (callerError || !callerData.user) return json(401, { success: false })

  const { data: callerIsAdmin, error: roleCheckError } = await admin.rpc('has_role', {
    _user_id: callerData.user.id,
    _role: 'admin',
  })
  if (roleCheckError || !callerIsAdmin) return json(403, { success: false })

  const launchEmail = 'eadreamssindia@gmail.com'
  const { data: usersPage, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
  if (usersError) return json(500, { success: false, error: 'Could not verify account state' })

  let launchUser = usersPage.users.find((candidate) => candidate.email?.toLowerCase() === launchEmail)
  if (launchUser) {
    const { error } = await admin.auth.admin.updateUserById(launchUser.id, {
      password: launchPassword,
      email_confirm: true,
      ban_duration: 'none',
    })
    if (error) return json(500, { success: false, error: 'Could not prepare administrator account' })
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email: launchEmail,
      password: launchPassword,
      email_confirm: true,
      user_metadata: { full_name: 'EA Dreamss India' },
    })
    if (error || !data.user) return json(500, { success: false, error: 'Could not create administrator account' })
    launchUser = data.user
  }

  const { data: existingAdminRole, error: adminRoleLookupError } = await admin
    .from('user_roles')
    .select('id')
    .eq('user_id', launchUser.id)
    .eq('role', 'admin')
    .maybeSingle()
  if (adminRoleLookupError) return json(500, { success: false, error: 'Could not verify administrator access' })

  if (!existingAdminRole) {
    const { error } = await admin.from('user_roles').insert({ user_id: launchUser.id, role: 'admin' })
    if (error) return json(500, { success: false, error: 'Could not grant administrator access' })
  }

  const demoUsers = usersPage.users.filter((candidate) =>
    ['admin@prepmanager.com', 'demo@prepmanager.com'].includes(candidate.email?.toLowerCase() ?? '')
  )
  for (const demoUser of demoUsers) {
    const { error: banError } = await admin.auth.admin.updateUserById(demoUser.id, { ban_duration: '876000h' })
    if (banError) return json(500, { success: false, error: 'Could not disable demo sign-in' })
  }

  const demoAdmin = demoUsers.find((candidate) => candidate.email?.toLowerCase() === 'admin@prepmanager.com')
  if (demoAdmin) {
    const { error } = await admin.from('user_roles').delete().eq('user_id', demoAdmin.id).eq('role', 'admin')
    if (error) return json(500, { success: false, error: 'Could not disable demo administrator access' })
  }

  return json(200, { success: true, email: launchEmail })
})