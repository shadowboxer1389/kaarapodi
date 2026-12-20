# Karapodi: database, backend, customer site and admin

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor > New query > paste `supabase/schema.sql` > Run.
3. Project Settings > API: copy the Project URL and the `service_role` key.
   The service_role key is a secret. It only goes in the server's environment variables.

## 2. Run locally
```
cd server
cp .env.example .env   # fill in the values
npm install
npm run dev            # http://localhost:3000/api/health
```

Frontend dev: `cd client && npm install && npm run dev` (proxies /api to port 3000).

## 3. Deploy on Render (Web Service)
- Root directory: repo root
- Build command: `cd client && npm install && npm run build && cd ../server && npm install && npm run build`
- Start command: `cd server && npm start`
- Environment variables: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_PASSWORD, JWT_SECRET
The server serves the built React site, so one Render service runs everything.

## API
Public: GET /api/settings, /api/categories, /api/products?type=food|podi&featured=true,
POST /api/orders, GET /api/orders/:code
Admin (Bearer token from POST /api/admin/login): products, categories, upload, orders, settings

## Admin
Open `/admin` and log in with ADMIN_PASSWORD. First steps: Settings (hours, contact, payment), Categories, then Products.
