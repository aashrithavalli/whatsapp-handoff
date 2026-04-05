# WhatsApp Business Agent Handoff System
> MVP v1.0 — Built with Node.js, React, and Supabase. Fully free-tier deployable.

## 🏗 Project Structure
```
whatsapp-handoff/
├── backend/          # Node.js Express API
├── frontend/         # React + Vite Agent Console
├── database/         # SQL schema + seed data
└── .github/          # CI/CD pipeline
```

## ⚡ Quick Start (Local Dev)

### Prerequisites
- Node.js 20+
- A free [Supabase](https://supabase.com) project
- (Optional) WhatsApp Cloud API credentials from [Meta Developers](https://developers.facebook.com)

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd whatsapp-handoff

# Backend
cd backend
npm install
cp .env.example .env
# → Fill in your values in .env

# Frontend
cd ../frontend
npm install
cp .env.example .env
# → Fill in VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_URL
```

### 2. Set Up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Copy your Project URL and anon/service role keys into `.env` files
3. Open Supabase SQL Editor, paste and run `database/schema.sql`
4. Run `database/seed.sql` to add default handoff rules
5. Enable Realtime for `conversations` and `messages` tables

### 3. Create Your First Admin User

1. In Supabase Dashboard → Authentication → Users → Add User
2. Set email + password
3. Copy the UUID from the Users list
4. In SQL Editor run:
```sql
INSERT INTO agents (id, full_name, email, role, status)
VALUES ('PASTE-UUID-HERE', 'Your Name', 'your@email.com', 'admin', 'online');
```

### 4. Run Locally

```bash
# Terminal 1 — Backend
cd backend && npm run dev
# Runs on http://localhost:3001

# Terminal 2 — Frontend
cd frontend && npm run dev
# Runs on http://localhost:5173
```

### 5. Test Without WhatsApp

The backend works in **mock mode** if `WA_ACCESS_TOKEN` is not set — it logs messages to console instead of sending them. You can simulate inbound messages using curl:

```bash
curl -X POST http://localhost:3001/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "object": "whatsapp_business_account",
    "entry": [{
      "changes": [{
        "field": "messages",
        "value": {
          "messages": [{"id":"test123","from":"919876543210","type":"text","text":{"body":"agent"}}],
          "contacts": [{"profile":{"name":"Test User"}}]
        }
      }]
    }]
  }'
```

## 🚀 Deploy to Production (Free)

### Backend → Railway.app
1. Create account at [railway.app](https://railway.app) → connect GitHub
2. New Project → Deploy from GitHub → select `/backend` as root
3. Add all env vars from `backend/.env.example` in Railway Variables tab

### Frontend → Vercel
1. Create account at [vercel.com](https://vercel.com) → connect GitHub
2. New Project → set Root Directory to `/frontend`
3. Add all env vars from `frontend/.env.example`
4. Update `CORS_ORIGIN` in Railway to your Vercel URL

### WhatsApp Setup
1. Go to [developers.facebook.com](https://developers.facebook.com)
2. Create App → Business → Add WhatsApp product
3. Get phone number ID and access token
4. Set webhook URL to `https://your-backend.railway.app/webhook`
5. Set Verify Token to match `WA_VERIFY_TOKEN` in your env

## 🔑 Environment Variables

### Backend (`backend/.env`)
| Variable | Description |
|---|---|
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase key |
| `SUPABASE_ANON_KEY` | Public Supabase key |
| `WA_PHONE_NUMBER_ID` | WhatsApp phone number ID |
| `WA_ACCESS_TOKEN` | Meta access token |
| `WA_VERIFY_TOKEN` | Custom token for webhook verification |
| `WA_APP_SECRET` | App secret for HMAC validation |
| `CORS_ORIGIN` | Frontend URL (e.g. https://your-app.vercel.app) |
| `SLA_MINUTES` | SLA threshold in minutes (default: 3) |
| `FAILURE_THRESHOLD` | Bot failures before auto-handoff (default: 3) |

### Frontend (`frontend/.env`)
| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon key |
| `VITE_API_URL` | Backend URL |

## 📡 API Reference

All endpoints require `Authorization: Bearer <token>` except `/webhook`.

| Method | Path | Description |
|---|---|---|
| GET | `/webhook` | WhatsApp verification |
| POST | `/webhook` | Receive messages |
| GET | `/api/v1/conversations` | List conversations |
| PATCH | `/api/v1/conversations/:id/accept` | Agent accepts ticket |
| PATCH | `/api/v1/conversations/:id/resolve` | Close ticket |
| POST | `/api/v1/conversations/:id/messages` | Send message |
| GET | `/api/v1/agents` | List agents (supervisor+) |
| PATCH | `/api/v1/agents/:id/status` | Update agent status |
| GET/POST/PATCH/DELETE | `/api/v1/rules` | Manage handoff rules (admin) |
| GET | `/api/v1/audit` | Audit log (supervisor+) |

## 🤖 Default Handoff Keywords

The following keywords auto-trigger handoff to a human agent:
`human`, `agent`, `speak to someone`, `talk to a person`, `escalate`, `complaint`, `urgent`, `not working`, `refund`, `cancel`, `frustrated`, `help me`

Add/remove keywords in the Admin Panel.

## 🛡 Security
- HMAC-SHA256 webhook signature verification
- Supabase JWT authentication on all API routes
- Role-based access (agent / supervisor / admin)
- Row Level Security on all database tables
- Rate limiting: 100 req/min per IP
- PII masking in logs

## 📄 License
MIT — Free to use, modify, and deploy.
