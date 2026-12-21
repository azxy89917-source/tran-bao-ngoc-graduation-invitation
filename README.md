# Graduation Garden Invitation

A responsive Vietnamese graduation invitation with an animated curtain welcome, personalized guest greeting, event details, location map, RSVP form, and an authenticated RSVP dashboard.

The invitation is currently personalized for **Trần Bảo Ngọc**, at **10:00 on 28 February 2027**, at **Trường THCS Hồ Sơn, Hữu Lũng, Lạng Sơn**.

## Personalize the invitation

Edit `config.js` before publishing:

- `graduateName`, `classYear`, and `graduateBio`
- `portraitUrl` (replace `portrait-placeholder.svg` with your local image path or a public image URL)
- `eventDate` in ISO 8601 format with its local UTC offset, and `eventEndTime`
- `rsvpDeadline`, `venueName`, and `venueAddress`
- `contactName`, `contactEmail`, and `contactPhone`

The RSVP guest-name field accepts any name; it is not checked against an invite list. Do not put private information or service-role credentials in `config.js`. The Supabase URL and public anon key are intended for browser use; Row Level Security protects the data.

## Set up persistent RSVPs and the private admin page

1. Create a Supabase project at [supabase.com](https://supabase.com/).
2. In the Supabase SQL Editor, run `supabase/schema.sql`.
3. In **Project Settings → API**, copy the Project URL and `anon`/publishable key into `supabaseUrl` and `supabaseAnonKey` in `config.js`. Never use the `service_role` key in this website.
4. In **Authentication → Users**, create an account for the site owner. Disable public sign-ups in **Authentication → Settings**.
5. In the SQL Editor, add only that owner's Auth user UUID to the admin allow-list:

   ```sql
   insert into public.rsvp_admins (user_id)
   values ('PASTE-THE-OWNER-AUTH-USER-UUID-HERE');
   ```

6. Publish the site, then open `/admin.html` and sign in with that owner's email and password.

The database accepts public RSVP inserts, but does not permit public reads. Only authenticated users explicitly listed in `rsvp_admins` can read responses. The owner allow-list has no browser read/write policy and must be managed from the Supabase SQL Editor. The database supplies each RSVP timestamp.

## Publish a public website link

The repository includes a GitHub Actions workflow that publishes the static site to GitHub Pages on pushes to `main`. For a free public GitHub Pages link, the repository must be public. Once published, the website is available at:

`https://azxy89917-source.github.io/tran-bao-ngoc-graduation-invitation/`

RSVP saving and admin login remain disabled until a Supabase project is configured.

## Run locally

Serve this directory over HTTP (ES modules do not work from a `file://` URL):

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. Configure Supabase first to test RSVP submission and admin access end-to-end.
