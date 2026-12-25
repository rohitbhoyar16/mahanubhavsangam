# Opening Sangam Match to real members

Until these steps are done, `/match/` shows "Opening soon" and a demo with made-up people.

1. **Create the database.** On supabase.com make a new project. Choose the Mumbai region.
2. **Load the tables and rules.** In Supabase open SQL Editor, paste all of `schema.sql` from this folder, and press Run.
3. **Turn on Google sign-in.**
   - In Google Cloud Console, create an OAuth client of type "Web application".
   - As its redirect address, use the callback URL shown in Supabase under Authentication > Providers > Google.
   - Paste the client ID and secret from Google into that same Supabase page.
4. **Allow your website.** In Supabase under Authentication > URL Configuration, add `https://YOUR-DOMAIN/match/` to the redirect URLs.
5. **Connect the site.** Copy the project URL and the public (anon / publishable) key into `match/js/config.js`, then push. Never use the secret or service_role key there.

## Looking after it

- **Reports:** Table Editor > `reports`. Three different reporters hide a profile. To bring it back, set `hidden` to false in `profiles` and `status` to "closed" on its reports.
- **Words added through "Other":** Table Editor > `directory`. Set `hidden` to true to remove an unsuitable entry.
- **Demo:** add `?demo=1` to the address.
