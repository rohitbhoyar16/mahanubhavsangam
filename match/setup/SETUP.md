# Sangam Match: how it is set up

- **Database:** Supabase project "Sangam Match" (Mumbai). All tables and rules are in `schema.sql`; they are already loaded.
- **Site connection:** `match/js/config.js` holds the project address and its public key.
- **Google sign-in:** Supabase > Authentication > Sign In / Providers > Google. The site shows the Google button by itself once this is on, and "Opening soon" while it is off.
  - Callback address for Google: `https://matdbgsqqxsapgwmxwbu.supabase.co/auth/v1/callback`
  - Supabase > Authentication > URL Configuration: Site URL `https://mahanubhavsangam.in/match/`, redirect URL `https://mahanubhavsangam.in/**`

## Looking after it

- **Reports:** Table Editor > `reports`. Three different reporters hide a profile. To bring it back, set `hidden` to false in `profiles` and `status` to "closed" on its reports.
- **Words added through "Other":** Table Editor > `directory`. Set `hidden` to true to remove an unsuitable entry.
- **Demo with made-up people:** works only on your own computer, at `localhost/match/?demo=1`.
