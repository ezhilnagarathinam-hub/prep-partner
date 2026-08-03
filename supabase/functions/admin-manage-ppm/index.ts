import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'

const url = Deno.env.get('SUPABASE_URL')!
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

export function buildUsername(name: string) {
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '')
  return `${slug}@eadreamss.com`
}

export function buildPassword(name: string, dob: string) {
  const letters = name.trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 5)
  const day = String(new Date(dob).getDate()).padStart(2, '0')
  return `${letters}@${day}`
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    if (!authHeader) return json({ error: 'Missing authorization' }, 401)

    const admin = createClient(url, serviceKey)
    const caller = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } })
    const { data: userData } = await caller.auth.getUser()
    const callerUser = userData?.user
    if (!callerUser) return json({ error: 'Unauthorized' }, 401)

    const { data: isAdmin } = await admin.rpc('has_role', { _user_id: callerUser.id, _role: 'admin' })
    if (!isAdmin) return json({ error: 'Admin access required' }, 403)

    const body = await req.json().catch(() => ({}))
    const action = body.action as string

    if (action === 'create_ppm') {
      const { name, dob, phone } = body
      if (!name || !dob) return json({ error: 'Name and date of birth are required' }, 400)
      const email = buildUsername(name)
      const password = buildPassword(name, dob)
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name, dob, phone: phone ?? null },
      })
      if (error) return json({ error: error.message }, 400)
      const uid = data.user.id
      await admin.from('profiles').upsert({ id: uid, email, full_name: name, phone: phone ?? null })
      await admin.from('user_roles').upsert({ user_id: uid, role: 'preparation_manager' }, { onConflict: 'user_id,role' })
      return json({ success: true, id: uid, email, password })
    }

    if (action === 'update_credentials') {
      const { ppmId, name, dob, password: rawPassword } = body
      if (!ppmId) return json({ error: 'ppmId required' }, 400)
      const payload: Record<string, unknown> = {}
      let email: string | undefined
      let password: string | undefined
      if (name) {
        email = buildUsername(name)
        payload.email = email
        payload.user_metadata = { full_name: name, dob: dob ?? null }
      }
      if (rawPassword) password = rawPassword
      else if (name && dob) password = buildPassword(name, dob)
      if (password) payload.password = password
      const { error } = await admin.auth.admin.updateUserById(ppmId, payload)
      if (error) return json({ error: error.message }, 400)
      if (email || name) {
        await admin.from('profiles').update({ ...(email ? { email } : {}), ...(name ? { full_name: name } : {}) }).eq('id', ppmId)
      }
      return json({ success: true, email, password })
    }

    if (action === 'export_ppm_data' || action === 'delete_ppm') {
      const { ppmId } = body
      if (!ppmId) return json({ error: 'ppmId required' }, 400)

      const [{ data: profile }, { data: students }, { data: tasks }, { data: reports }, { data: monitoring }, { data: reminders }, { data: progress }, { data: adminMsgs }, { data: chatMsgs }] = await Promise.all([
        admin.from('profiles').select('*').eq('id', ppmId).maybeSingle(),
        admin.from('students').select('*').eq('user_id', ppmId),
        admin.from('tasks').select('*').eq('user_id', ppmId),
        admin.from('reports').select('*').eq('user_id', ppmId),
        admin.from('monitoring_entries').select('*').eq('user_id', ppmId),
        admin.from('reminders').select('*').eq('user_id', ppmId),
        admin.from('student_syllabus_progress').select('*').eq('user_id', ppmId),
        admin.from('admin_messages').select('*').or(`sender_id.eq.${ppmId},recipient_id.eq.${ppmId}`),
        admin.from('chat_messages').select('*').or(`sender_id.eq.${ppmId},recipient_id.eq.${ppmId}`),
      ])

      const archive = {
        exported_at: new Date().toISOString(),
        profile, students, tasks, reports, monitoring, reminders,
        syllabus_progress: progress,
        admin_messages: adminMsgs,
        chat_messages: chatMsgs,
      }

      if (action === 'export_ppm_data') return json({ success: true, archive })

      if (!body.confirmed) return json({ error: 'Confirmation required' }, 400)
      if ((students?.length ?? 0) > 0 && !body.force) {
        return json({ error: 'This manager still has students. Transfer them first or pass force.' }, 400)
      }
      const { error } = await admin.auth.admin.deleteUser(ppmId)
      if (error) return json({ error: error.message }, 400)
      return json({ success: true, archive })
    }

    if (action === 'transfer_students') {
      const { studentIds, toPpmId } = body
      if (!Array.isArray(studentIds) || studentIds.length === 0 || !toPpmId) {
        return json({ error: 'studentIds and toPpmId required' }, 400)
      }
      const { data: target } = await admin.rpc('has_role', { _user_id: toPpmId, _role: 'preparation_manager' })
      if (!target) return json({ error: 'Target user is not a preparation manager' }, 400)

      for (const table of ['students', 'tasks', 'monitoring_entries', 'reports', 'reminders', 'student_syllabus_progress'] as const) {
        if (table === 'students') {
          await admin.from('students').update({ user_id: toPpmId }).in('id', studentIds)
        } else {
          await admin.from(table).update({ user_id: toPpmId }).in('student_id', studentIds)
        }
      }
      return json({ success: true, moved: studentIds.length })
    }

    if (action === 'ppm_detail') {
      const { ppmId } = body
      if (!ppmId) return json({ error: 'ppmId required' }, 400)
      const [{ data: profile }, { data: students }, { data: tasks }, { data: reports }, { data: monitoring }, { data: adminMsgs }, { data: chatMsgs }] = await Promise.all([
        admin.from('profiles').select('*').eq('id', ppmId).maybeSingle(),
        admin.from('students').select('*').eq('user_id', ppmId).order('created_at', { ascending: false }),
        admin.from('tasks').select('*').eq('user_id', ppmId),
        admin.from('reports').select('*').eq('user_id', ppmId).order('generated_at', { ascending: false }),
        admin.from('monitoring_entries').select('*').eq('user_id', ppmId).order('timestamp', { ascending: false }).limit(300),
        admin.from('admin_messages').select('*').or(`sender_id.eq.${ppmId},recipient_id.eq.${ppmId}`).order('created_at', { ascending: false }).limit(200),
        admin.from('chat_messages').select('*').or(`sender_id.eq.${ppmId},recipient_id.eq.${ppmId}`).order('created_at', { ascending: false }).limit(200),
      ])
      return json({ success: true, profile, students, tasks, reports, monitoring, adminMessages: adminMsgs, chatMessages: chatMsgs })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})