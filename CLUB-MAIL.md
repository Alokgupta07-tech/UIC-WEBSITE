# Club certificate emails via Gmail

Use the existing Google Cloud project 189617303537. Enable Gmail API and register https://uic-website-seven.vercel.app as an authorized JavaScript origin on the existing web client. Allow gmail.send for the club account in Google Workspace. No DNS changes are needed.

In Vercel Production set GMAIL_CLIENT_SECRET to the matching web client secret. Keep GMAIL_STORAGE_KEY (32 random bytes as 64 hex digits) and SUPABASE_SERVICE_ROLE_KEY server-only. Redeploy after adding variables. Never put secrets in Git, chat, or VITE_ variables.

1. In Admin → Certificates → Personalized email, choose Save Gmail connection and approve sending as club.igniter@srmap.edu.in. The encrypted refresh token is tied to the current admin ID in Supabase app metadata. The server checks the admin role on each send. Forget saved Gmail removes that admin’s stored grant. To revoke app access entirely use Google Account → Security → Third-party connections. Changing the encryption key requires reconnection. Google External apps in Testing usually expire after seven days with Gmail scopes. Use an approved Internal or Production configuration for longer access. Google can revoke consent. The session-only option expires on reload or after about one hour.
2. Select an event and recipient, then use Test to club and check the attachment. 

3. Choose all certificate recipients or winners only. Add optional notes to individual messages. Notes are temporary. The final send button sends every eligible certificate in that group, one separate message per certificate. Keep this page open. Stop after current email pauses further submissions.
4. Provider acceptance is not inbox delivery. Check Gmail for bounces. On rejection, correct the configuration and retry pending or failed recipients. If the status stays sending, verify provider activity before having an administrator reconcile the record. Do not issue a replacement certificate to retry email.

UIC-2026-00023 through UIC-2026-00027 were mailed manually and are excluded. No historical email status is overwritten during deployment.
