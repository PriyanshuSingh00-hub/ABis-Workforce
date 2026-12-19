# ABIS Workforce

**A modern people-operations workspace for managing your workforce.**

ABIS Workforce brings employee records, departments, attendance, leave requests, and workforce reporting together in one web application. It pairs a responsive React dashboard with a REST API and MongoDB-backed data.

## What’s inside

- **Workforce dashboard** — get a high-level view of workforce activity.
- **Employee management** — create, update, browse, and manage employee profiles.
- **Departments** — organize people and maintain department records.
- **Attendance** — record and review attendance, with summary views.
- **Leave management** — submit and review leave requests.
- **Reports** — explore workforce reporting.
- **Role-based access** — support Super Admin, HR Manager, HR Staff, Department Manager, and Employee roles.
- **Admin settings** — manage application settings with Super Admin access.

## Tech stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 8, Axios, Lucide |
| Backend | Node.js, Express 5 |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens and bcrypt |

## Get started

### Prerequisites

- Node.js **20.19+** or **22.12+**
- npm
- MongoDB, running locally or available through a connection URI

### 1. Configure the API

In a terminal at the project root:

```powershell
cd server
Copy-Item .env.example .env
```

Edit `server/.env` and set `MONGO_URI`, `JWT_SECRET`, and the `SUPER_ADMIN_*` values. The example uses a local MongoDB database at `mongodb://127.0.0.1:27017/abis_workforce`.

Create the initial Super Admin account:

```powershell
npm install
npm run seed:super-admin
```

Start the API in development mode:

```powershell
npm run dev
```

The API listens on `http://localhost:5000` by default. Check that it is running at [`http://localhost:5000/api/health`](http://localhost:5000/api/health).

### 2. Start the dashboard

Open a second terminal at the project root:

```powershell
cd client
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`) and sign in with the Super Admin account configured above.

The dashboard uses `http://localhost:5000/api` as its default API URL. To use a different API, create `client/.env.local` and set:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

## Demo accounts

To load the built-in demo roles into a **development** database:

```powershell
cd server
npm run seed:demo-users
```

The login screen provides shortcuts for the seeded roles. Demo users are for local development only; the seed command refuses to run when `NODE_ENV=production`.

## Useful commands

| Location | Command | Description |
| --- | --- | --- |
| `client` | `npm run dev` | Start the Vite development server |
| `client` | `npm run build` | Create a production frontend build in `client/dist` |
| `client` | `npm run preview` | Preview the production frontend build |
| `client` | `npm run lint` | Run Oxlint |
| `server` | `npm run dev` | Start the API with Nodemon |
| `server` | `npm start` | Start the API with Node.js |
| `server` | `npm run seed:super-admin` | Create or update the configured Super Admin |
| `server` | `npm run seed:demo-users` | Create or update local demo users |

## Project structure

```text
.
├── client/
│   └── src/
│       ├── components/   # Dashboard layout, shared UI, and charts
│       ├── context/      # Authentication, settings, and toast state
│       ├── pages/        # Dashboard and workforce pages
│       └── services/     # API client and application services
└── server/
    ├── config/           # Database connection
    ├── controllers/      # Request handlers
    ├── middleware/       # Authentication, authorization, and errors
    ├── models/           # Mongoose models
    ├── routes/           # REST API routes
    └── scripts/          # Admin and demo-user seed scripts
```

## API overview

The API is served under `/api`:

| Resource | Base path |
| --- | --- |
| Authentication and users | `/api/auth` |
| Departments | `/api/departments` |
| Employees | `/api/employees` |
| Attendance | `/api/attendance` |
| Leave requests | `/api/leaves` |
| Dashboard overview | `/api/dashboard/overview` |
| Workforce reports | `/api/reports` |
| Application settings | `/api/settings` |
| Health check | `/api/health` |

Most application endpoints require authentication. Settings are restricted to Super Admins.

## Security notes

- Keep `server/.env` and `client/.env.local` private; never commit secrets.
- Use a unique, strong `JWT_SECRET` and strong Super Admin credentials.
- Do not use demo accounts or sample credentials in production.

---

Built for better people operations.
