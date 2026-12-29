# Club certificate emails

1. Ask the university domain administrator to verify srmap.edu.in for sending in Resend. The sender is fixed to club.igniter@srmap.edu.in. Confirm the club mailbox receives replies.
2. Create a sending-only Resend API key restricted to this domain. Save it as RESEND_API_KEY in Vercel → uic-website → Settings → Environment Variables → Production. Never prefix it with VITE_ or put it in Git. Redeploy the production branch.
3. In Admin → Certificates → Personalized email, select an event. Select a recipient and use Test to club. Check the PDF and links in the club inbox. A configured key by itself does not prove domain verification.
4. Choose all certificate recipients or winners only. Add optional notes to individual messages. Notes are temporary. The final send button sends every eligible certificate in that group, one separate message per certificate. Keep this page open. Stop after current email pauses further submissions.
5. Provider acceptance is not inbox delivery. Check Resend for bounces. On rejection, correct the configuration and retry pending or failed recipients. If the status stays sending, verify provider activity before having an administrator reconcile the record. Do not issue a replacement certificate to retry email.

UIC-2026-00023 through UIC-2026-00027 were mailed manually and are excluded. No historical email status is overwritten during deployment.
