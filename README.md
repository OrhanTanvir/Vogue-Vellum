# Vogue & Vellum

A full stack affiliate marketing website for a fashion and beauty affiliate company.

## Run locally

```powershell
npm start
```

Open `http://localhost:3000`.

The app runs with sample in-memory data if Supabase is not configured. To store data in Supabase:

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL editor.
3. Copy `.env.example` to `.env`.
4. Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
5. Restart the server.

## Data stored

- Affiliate products and campaigns
- Partner applications
- Lead captures
- Click tracking events
- Brand inquiries

The server talks to Supabase through its REST API, so there are no package dependencies to install.
