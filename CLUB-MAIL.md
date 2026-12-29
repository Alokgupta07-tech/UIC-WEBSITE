# Club certificate emails via Gmail

Use the existing Google Cloud project 531534231222. Enable Gmail API and register https://uic-website-seven.vercel.app as an authorized JavaScript origin on the existing web client. Allow gmail.send for the club account in Google Workspace. No DNS changes are needed.

1. Open Admin → Certificates → Personalized email. Choose Connect Gmail and sign in with club.igniter@srmap.edu.in. Only email identity and send permission are requested. The connection expires after about an hour or on page reload. Disconnect Gmail clears the local session.
2. Select an event and recipient, then use Test to club and check the attachment. 

3. Choose all certificate recipients or winners only. Add optional notes to individual messages. Notes are temporary. The final send button sends every eligible certificate in that group, one separate message per certificate. Keep this page open. Stop after current email pauses further submissions.
4. Provider acceptance is not inbox delivery. Check Gmail for bounces. On rejection, correct the configuration and retry pending or failed recipients. If the status stays sending, verify provider activity before having an administrator reconcile the record. Do not issue a replacement certificate to retry email.

UIC-2026-00023 through UIC-2026-00027 were mailed manually and are excluded. No historical email status is overwritten during deployment.
