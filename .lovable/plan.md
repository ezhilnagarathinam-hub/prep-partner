# Plan: WhatsApp two-way chat inside each student portal

Uses the official **WhatsApp Cloud API** (Meta). This is the only way to both send and receive real WhatsApp messages inside the app — WhatsApp Web cannot be embedded in a page.

## What you get

- A new **WhatsApp** tab in each student's portal showing the full conversation with that student's phone number (incoming + outgoing), newest at the bottom, in a chat bubble layout.
- Send box: text now; images/files can follow later.
- One-click "Send today's task plan" that pushes the existing consolidated task text into the chat.
- Incoming replies arrive live (realtime) without refreshing.
- Full history stored in the database, visible to the assigned prep manager and to admin.

## What you need to supply (one-time)

1. A Meta Business account with WhatsApp Business Platform enabled.
2. A WhatsApp sender phone number → gives a **Phone Number ID**.
3. A permanent **Access Token** (System User token).
4. I'll generate a **Verify Token** for the webhook and give you the webhook URL to paste into the Meta app config.

Important WhatsApp rule: you can only send free-form messages within 24 hours of the student's last message. Outside that window, only pre-approved template messages send. The UI will show a "24h window closed" notice and let you send an approved template instead.

## Build steps

**Database**
- `whatsapp_messages` table: `id, student_id, user_id (owning PM), wa_message_id, direction ('in'|'out'), from_number, to_number, body, media_path, media_type, status ('sent'|'delivered'|'read'|'failed'), error_text, sent_at, created_at`.
- RLS: the student's owning PM (via `students.user_id`) and admins can read; PMs insert only for their own students. GRANTs for `authenticated` + `service_role`.
- Add to realtime publication so new inbound messages appear instantly.
- Add `whatsapp_number` to `students` (defaults to existing `phone`, normalized to E.164).

**Edge functions**
- `whatsapp-send` (JWT-validated): validates body with Zod, checks the caller owns the student, calls the Cloud API `/messages` endpoint, stores the outgoing row.
- `whatsapp-webhook` (public, no JWT): handles Meta's `GET` verification challenge, verifies the `X-Hub-Signature-256` on `POST`, stores inbound messages matched to the student by phone number, and updates delivery statuses.

**Frontend**
- `src/components/student/WhatsAppPanel.tsx` — thread view, send box, 24h-window banner, "Send task plan" button, realtime subscription.
- `src/pages/StudentPortal.tsx` — new `WhatsApp` tab next to Monitoring.
- Reuses the existing chat bubble styling from `ChatPanel.tsx` for visual consistency; dd/mm/yyyy timestamps.

**Secrets to add:** `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`.

## Order of work

1. Migration + realtime.
2. Both edge functions.
3. WhatsApp tab UI.
4. I give you the webhook URL + verify token to paste in Meta; then we test a live send/receive.

If you don't have the Meta credentials yet, I can build everything and it will sit inert until the secrets are added.
