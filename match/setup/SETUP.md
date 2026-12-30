# Sangam Match: how it is set up

- **Database:** Supabase project "Sangam Match" (Mumbai). All tables and rules are in `schema.sql`; they are already loaded.
- **Site connection:** `match/js/config.js` holds the project address and its public key.
- **Google sign-in:** Supabase > Authentication > Sign In / Providers > Google. The site shows the Google button by itself once this is on, and "Opening soon" while it is off.
  - Callback address for Google: `https://matdbgsqqxsapgwmxwbu.supabase.co/auth/v1/callback`
  - Supabase > Authentication > URL Configuration: Site URL `https://mahanubhavsangam.in/match/`, redirect URL `https://mahanubhavsangam.in/**`

## Looking after it

- **Reports:** Table Editor > `reports`. Three different reporters hide a profile. To bring it back, set `hidden` to false in `profiles` and `status` to "closed" on its reports.
- **Words added through "Other":** Table Editor > `directory`. Set `hidden` to true to remove an unsuitable entry.
- **Post an update to the notification centre:** Table Editor > `notices` > Insert row. Fill in `title_en` and `body_en`, and `title_hi`, `body_hi`, `title_mr`, `body_mr` for the other languages (English shows if they are empty). `action` adds a button: `partner`, `birth`, `edit`, `naam`, `discover`, `foryou` or `me`; leave it empty for none. Members who joined before the update see it with a red number on the bell. Set `active` to false to take it down.
- **Ask every member for something new:** add a line to `private.needs()` in `schema.sql` and describe the pop-up in `NEEDS` in `js/notices.js`. The pop-up then opens for everyone who has not answered, each time they open the app.
- **Demo with made-up people:** works only on your own computer, at `localhost/match/?demo=1`.
