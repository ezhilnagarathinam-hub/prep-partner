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

const ddmmyyyy = (v?: string | null) => {
  if (!v) return '-'
  const d = new Date(v)
  if (isNaN(d.getTime())) return String(v)
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
}

async function aiSuggest(prompt: string): Promise<string> {
  const key = Deno.env.get('LOVABLE_API_KEY')
  if (!key) return ''
  try {
    const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'You are an exam-preparation performance analyst. Give concise, concrete, actionable observations. No markdown headings, plain short paragraphs and bullets.' },
          { role: 'user', content: prompt },
        ],
        max_tokens: 900,
      }),
    })
    if (!res.ok) return ''
    const data = await res.json()
    return data?.choices?.[0]?.message?.content ?? ''
  } catch {
    return ''
  }
}

function buildAnalytics(payload: {
  students: any[]; tasks: any[]; monitoring: any[]; reports: any[]; progress: any[]; tests: any[]
}) {
  const { students, tasks, monitoring, reports, progress, tests } = payload
  const perStudent = students.map((s) => {
    const st = tasks.filter((t) => t.student_id === s.id)
    const mon = monitoring.filter((m) => m.student_id === s.id)
    const rep = reports.filter((r) => r.student_id === s.id)
    const prog = progress.filter((p) => p.student_id === s.id)

    const byDate: Record<string, any[]> = {}
    for (const t of st) {
      const key = t.schedule_date || (t.created_at ? String(t.created_at).slice(0, 10) : 'unscheduled')
      ;(byDate[key] = byDate[key] || []).push(t)
    }
    const dailySchedule = Object.keys(byDate).sort().map((date) => ({
      date: ddmmyyyy(date),
      tasks: byDate[date].map((t) => ({
        title: t.title,
        subject: t.subject_id ?? null,
        topic: t.topic_id ?? null,
        micro_topic: t.micro_topic_id ?? null,
        priority: t.priority,
        status: t.status,
        estimated_minutes: t.estimated_time ?? 0,
        actual_minutes: t.actual_time ?? null,
        rescheduled_from: t.original_schedule_date ? ddmmyyyy(t.original_schedule_date) : null,
      })),
      total_estimated_minutes: byDate[date].reduce((a, t) => a + (t.estimated_time || 0), 0),
      completed: byDate[date].filter((t) => t.status === 'completed').length,
      pending: byDate[date].filter((t) => t.status !== 'completed').length,
    }))

    const rescheduled = st.filter((t) => t.original_schedule_date && t.original_schedule_date !== t.schedule_date)
    const rescheduleFrequency: Record<string, number> = {}
    for (const t of rescheduled) rescheduleFrequency[t.title] = (rescheduleFrequency[t.title] || 0) + 1

    const completedTopics = prog.filter((p) => p.is_completed)
    const pendingTopics = prog.filter((p) => !p.is_completed)
    const coverage = prog.length ? Math.round((completedTopics.length / prog.length) * 100) : 0

    const moodByDate = mon
      .slice()
      .sort((a, b) => String(a.entry_date).localeCompare(String(b.entry_date)))
      .map((m) => ({
        date: ddmmyyyy(m.entry_date),
        time: m.entry_time ?? null,
        mood: m.mood ?? null,
        hours_worked: m.hours_worked ?? null,
        status: m.status,
        notes: m.notes,
      }))
    const moodCounts: Record<string, number> = {}
    for (const m of mon) if (m.mood) moodCounts[m.mood] = (moodCounts[m.mood] || 0) + 1

    const studentTests = tests.filter((t) => String(t.student_id) === String(s.id))

    return {
      student: { id: s.id, name: s.name, email: s.email, phone: s.phone, status: s.status, category: s.category, exams: s.exam_ids ?? (s.exam_id ? [s.exam_id] : []), enrolled_on: ddmmyyyy(s.enrollment_date) },
      daily_schedule: dailySchedule,
      reschedule_frequency: rescheduleFrequency,
      rescheduled_task_count: rescheduled.length,
      topics_completed: completedTopics.map((p) => ({ subject: p.subject_name, topic: p.topic_name, micro_topic: p.micro_topic_name, completed_on: ddmmyyyy(p.completed_at) })),
      topics_pending: pendingTopics.map((p) => ({ subject: p.subject_name, topic: p.topic_name, micro_topic: p.micro_topic_name })),
      coverage_percentage: coverage,
      task_summary: {
        total: st.length,
        completed: st.filter((t) => t.status === 'completed').length,
        pending: st.filter((t) => t.status !== 'completed').length,
        completion_percentage: st.length ? Math.round((st.filter((t) => t.status === 'completed').length / st.length) * 100) : 0,
        total_estimated_minutes: st.reduce((a, t) => a + (t.estimated_time || 0), 0),
        total_actual_minutes: st.reduce((a, t) => a + (t.actual_time || 0), 0),
      },
      mood_tracker: { datewise: moodByDate, totals: moodCounts },
      tests: studentTests,
      reports: rep.map((r) => ({ generated_on: ddmmyyyy(r.generated_at), completion_rate: r.completion_rate, status: r.status, ai_analysis: r.ai_analysis, ppm_review: r.ppm_review })),
    }
  })

  const ppmPerformance = {
    students: students.length,
    active_students: students.filter((s) => s.status === 'active').length,
    tasks_created: tasks.length,
    tasks_completed: tasks.filter((t) => t.status === 'completed').length,
    overall_task_completion_percentage: tasks.length ? Math.round((tasks.filter((t) => t.status === 'completed').length / tasks.length) * 100) : 0,
    reports_generated: reports.length,
    monitoring_entries: monitoring.length,
    avg_monitoring_entries_per_student: students.length ? Math.round((monitoring.length / students.length) * 10) / 10 : 0,
    total_estimated_minutes_planned: tasks.reduce((a, t) => a + (t.estimated_time || 0), 0),
    avg_syllabus_coverage_percentage: perStudent.length ? Math.round(perStudent.reduce((a, s) => a + s.coverage_percentage, 0) / perStudent.length) : 0,
  }

  return { perStudent, ppmPerformance }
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

      const studentIdList = (students ?? []).map((s: any) => String(s.id))
      let tests: any[] = []
      if (studentIdList.length) {
        const { data: assignments } = await admin
          .from('test_assignments')
          .select('*, test_papers(title, test_mode, total_marks), test_results(*)')
          .in('student_id', studentIdList)
        tests = assignments ?? []
      }

      const { perStudent, ppmPerformance } = buildAnalytics({
        students: students ?? [], tasks: tasks ?? [], monitoring: monitoring ?? [],
        reports: reports ?? [], progress: progress ?? [], tests,
      })

      let aiOverview = ''
      if (body.includeAi !== false) {
        aiOverview = await aiSuggest(
          `Analyse this preparation manager's performance and each aspirant under them. For every student give: strengths, risks, and 2-3 next-step suggestions. Then give an overall verdict on the manager.\n\nManager performance: ${JSON.stringify(ppmPerformance)}\n\nStudents (trimmed): ${JSON.stringify(perStudent.map((s) => ({ student: s.student, coverage: s.coverage_percentage, tasks: s.task_summary, reschedules: s.rescheduled_task_count, moods: s.mood_tracker.totals, pending_topics: s.topics_pending.slice(0, 30), tests: s.tests.length }))).slice(0, 60000)}`,
        )
      }

      const archive = {
        exported_at: new Date().toISOString(),
        profile, students, tasks, reports, monitoring, reminders,
        syllabus_progress: progress,
        admin_messages: adminMsgs,
        chat_messages: chatMsgs,
        tests,
        analytics: { per_student: perStudent, manager_performance: ppmPerformance },
        ai_overall_suggestion: aiOverview,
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

    if (action === 'delete_student') {
      const { studentId } = body
      if (!studentId) return json({ error: 'studentId required' }, 400)
      if (!body.confirmed) return json({ error: 'Confirmation required' }, 400)

      const [{ data: student }, { data: tasks }, { data: monitoring }, { data: reports }, { data: progress }, { data: reminders }, { data: events }] = await Promise.all([
        admin.from('students').select('*').eq('id', studentId).maybeSingle(),
        admin.from('tasks').select('*').eq('student_id', studentId),
        admin.from('monitoring_entries').select('*').eq('student_id', studentId),
        admin.from('reports').select('*').eq('student_id', studentId),
        admin.from('student_syllabus_progress').select('*').eq('student_id', studentId),
        admin.from('reminders').select('*').eq('student_id', studentId),
        admin.from('calendar_events').select('*').eq('student_id', studentId),
      ])
      if (!student) return json({ error: 'Student not found' }, 404)

      const archive = { exported_at: new Date().toISOString(), student, tasks, monitoring, reports, syllabus_progress: progress, reminders, calendar_events: events }

      await admin.from('calendar_events').update({ student_id: null }).eq('student_id', studentId)
      await admin.from('reminders').delete().eq('student_id', studentId)
      await admin.from('monitoring_entries').delete().eq('student_id', studentId)
      await admin.from('reports').delete().eq('student_id', studentId)
      await admin.from('student_syllabus_progress').delete().eq('student_id', studentId)
      await admin.from('tasks').delete().eq('student_id', studentId)
      const { error } = await admin.from('students').delete().eq('id', studentId)
      if (error) return json({ error: error.message }, 400)
      return json({ success: true, archive })
    }

    if (action === 'set_contact_email') {
      const { ppmId, contactEmail } = body
      if (!ppmId || !contactEmail) return json({ error: 'ppmId and contactEmail required' }, 400)
      const { error } = await admin.from('profiles').update({ contact_email: contactEmail }).eq('id', ppmId)
      if (error) return json({ error: error.message }, 400)
      return json({ success: true })
    }

    if (action === 'send_credentials') {
      const { ppmId, contactEmail, password: newPassword } = body
      if (!ppmId) return json({ error: 'ppmId required' }, 400)
      const { data: profile } = await admin.from('profiles').select('*').eq('id', ppmId).maybeSingle()
      if (!profile) return json({ error: 'Manager not found' }, 404)
      const to = contactEmail || profile.contact_email
      if (!to) return json({ error: 'No contact email on file for this manager' }, 400)
      if (contactEmail && contactEmail !== profile.contact_email) {
        await admin.from('profiles').update({ contact_email: contactEmail }).eq('id', ppmId)
      }
      if (newPassword) {
        const { error } = await admin.auth.admin.updateUserById(ppmId, { password: newPassword })
        if (error) return json({ error: error.message }, 400)
      }

      const subject = 'Your EA Dreamss preparation manager login'
      const text = `Hello ${profile.full_name || 'there'},\n\nYour preparation manager account is ready.\n\nPortal: ${body.portalUrl || ''}\nUsername: ${profile.email}\nPassword: ${newPassword || '(the password shared by your admin)'}\n\nPlease sign in and keep these details confidential. Contact your admin if you need the password reset.\n\n— EA Dreamss Admin Team`

      let sent = false
      let sendError: string | null = null
      try {
        const { error } = await admin.functions.invoke('send-transactional-email', {
          body: {
            templateName: 'ppm-credentials',
            recipientEmail: to,
            idempotencyKey: `ppm-credentials-${ppmId}-${Date.now()}`,
            templateData: { name: profile.full_name, username: profile.email, password: newPassword ?? '', portalUrl: body.portalUrl ?? '' },
          },
        })
        if (error) sendError = error.message
        else sent = true
      } catch (e) {
        sendError = (e as Error).message
      }

      return json({ success: true, sent, sendError, to, subject, text })
    }

    if (action === 'list_exam_editors') {
      const { data: roles } = await admin.from('user_roles').select('user_id').eq('role', 'exam_editor')
      const ids = (roles ?? []).map((r: any) => r.user_id)
      if (!ids.length) return json({ success: true, editors: [] })
      const { data: profiles } = await admin.from('profiles').select('id,email,full_name,contact_email,created_at').in('id', ids)
      return json({ success: true, editors: profiles ?? [] })
    }

    if (action === 'create_exam_editor') {
      const { name, email, password } = body
      if (!name || !email || !password) return json({ error: 'Name, email and password are required' }, 400)
      if (String(password).length < 6) return json({ error: 'Password must be at least 6 characters' }, 400)
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name },
      })
      if (error) return json({ error: error.message }, 400)
      const uid = data.user.id
      await admin.from('profiles').upsert({ id: uid, email, full_name: name })
      await admin.from('user_roles').delete().eq('user_id', uid).eq('role', 'preparation_manager')
      await admin.from('user_roles').upsert({ user_id: uid, role: 'exam_editor' }, { onConflict: 'user_id,role' })
      return json({ success: true, id: uid, email, password })
    }

    if (action === 'grant_exam_editor' || action === 'revoke_exam_editor') {
      const { userId } = body
      if (!userId) return json({ error: 'userId required' }, 400)
      if (action === 'grant_exam_editor') {
        const { error } = await admin.from('user_roles').upsert({ user_id: userId, role: 'exam_editor' }, { onConflict: 'user_id,role' })
        if (error) return json({ error: error.message }, 400)
      } else {
        const { error } = await admin.from('user_roles').delete().eq('user_id', userId).eq('role', 'exam_editor')
        if (error) return json({ error: error.message }, 400)
      }
      return json({ success: true })
    }

    if (action === 'update_exam_editor') {
      const { userId, name, password } = body
      if (!userId) return json({ error: 'userId required' }, 400)
      const payload: Record<string, unknown> = {}
      if (password) payload.password = password
      if (name) payload.user_metadata = { full_name: name }
      if (Object.keys(payload).length) {
        const { error } = await admin.auth.admin.updateUserById(userId, payload)
        if (error) return json({ error: error.message }, 400)
      }
      if (name) await admin.from('profiles').update({ full_name: name }).eq('id', userId)
      return json({ success: true })
    }

    if (action === 'delete_exam_editor') {
      const { userId } = body
      if (!userId) return json({ error: 'userId required' }, 400)
      await admin.from('user_roles').delete().eq('user_id', userId).eq('role', 'exam_editor')
      const { error } = await admin.auth.admin.deleteUser(userId)
      if (error) return json({ error: error.message }, 400)
      return json({ success: true })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})