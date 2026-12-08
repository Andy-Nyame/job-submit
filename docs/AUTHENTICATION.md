# Authentication configuration

myExamPrep uses Supabase Auth for email/password and Google OAuth. Neon remains the application database and Vercel Blob remains private document storage.

## Application URLs

- Local application: `http://127.0.0.1:3000` (also allow `http://localhost:3000`)
- Production application: `https://myexamprep-andy-nyames-projects.vercel.app`
- Application callback route: `/auth/callback`
- Supabase provider callback: `https://<active-project-ref>.supabase.co/auth/v1/callback`

## Recover or select the Supabase project

1. Sign in to the owner's Supabase dashboard and open **Projects**.
2. Look for project reference `dyafrcxkpwpuuhuvrnvg`. Its hostname currently returns `NXDOMAIN`; restore it only if the dashboard confirms it is owner-controlled and recoverable.
3. Otherwise, select another active owner-controlled project that is dedicated to myExamPrep authentication. Do not use or alter a project shared with KINGSTEK or another application.
4. In **Project Settings → API**, copy the project URL and publishable/anon key into local `.env.local` and the `myexamprep` Vercel project's `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` variables.
5. Never place a service-role key, Google client secret, or other privileged credential in a `NEXT_PUBLIC_*` variable.

## Supabase URL configuration

In **Authentication → URL Configuration** set:

- Site URL: `https://myexamprep-andy-nyames-projects.vercel.app`
- Redirect URLs:
  - `http://127.0.0.1:3000/auth/callback**`
  - `http://localhost:3000/auth/callback**`
  - `https://myexamprep-andy-nyames-projects.vercel.app/auth/callback**`

The trailing wildcard permits the validated local `next` query parameter used after sign-in and the password-recovery destination.

## Google provider configuration

1. In Google Auth Platform, create or reuse an owner-authorized **Web application** OAuth client branded as **myExamPrep**.
2. Add these authorized JavaScript origins:
   - `http://127.0.0.1:3000`
   - `http://localhost:3000`
   - `https://myexamprep-andy-nyames-projects.vercel.app`
3. Add the active Supabase project's callback URL as the authorized redirect URI:
   - `https://<active-project-ref>.supabase.co/auth/v1/callback`
4. In **Supabase → Authentication → Sign In / Providers → Google**, enable Google and enter the client ID and client secret.
5. Keep the Google client secret only in Supabase. It is not an application or Vercel environment variable.

Supabase automatically links verified identities that use the same email address. myExamPrep additionally requires the stable Supabase user ID to match before it reuses an existing local profile.

## Administrator verification

`nyameandy8@gmail.com` receives `ADMIN` only after Supabase returns that exact normalized email with a confirmed identity. Role assignment runs on the server, and users cannot submit or edit roles from the browser.

After provider configuration, complete one real Google sign-in with this account, then verify that `/admin` opens. Complete a second sign-in with a non-owner test account and verify that `/admin` redirects to `/app`.
