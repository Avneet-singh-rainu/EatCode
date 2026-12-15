# EatCode

EatCode is a programming learning and practice platform focused on Data Structures and Algorithms (DSA). It brings structured learning topics, written explanations, coding problems, and progress tracking into one place.

## What you can do

- **Explore learning paths** — browse tracks and their topics in a structured curriculum.
- **Learn from articles** — read programming guides and explanations with a focused reading experience.
- **Practise coding** — work through problem statements, examples, difficulty levels, and an in-browser code editor.
- **Track your learning** — create an account, mark problems as completed, save bookmarks, and review your activity.
- **Personalise reading** — adjust reading preferences and use reader-focused features such as Zen mode.
- **Manage the curriculum** — administrators can create and edit learning content and organise tracks, topics, and resources in learning order.

## Tech stack

| Area | Technologies |
|---|---|
| Frontend | React 18, Vite, React Router, Redux Toolkit, Tailwind CSS |
| UI and content | TipTap, React Markdown, Framer Motion, Chart.js, Monaco Editor |
| Backend | Node.js, Express |
| Database | PostgreSQL (Neon) |
| ORM | Prisma |
| Authentication | JSON Web Tokens and bcrypt |
| Uploads and content safety | Multer, DOMPurify / isomorphic-dompurify |

## Repository structure

```text
EatCode/
├── client/                 # React + Vite frontend
│   ├── public/             # Static assets and diagrams
│   └── src/
│       ├── components/     # Shared UI, editor, reader and navigation
│       ├── pages/          # Application pages
│       └── ...
├── server/                 # Express API
│   ├── prisma/             # Prisma schema and migrations
│   ├── routes/             # API route handlers
│   └── utils/              # Database and shared utilities
├── CONTRIBUTING.md
├── CODE_SUMMARY.md
└── SUMMARY.md
```

## Getting started

### Requirements

- Node.js and npm
- A PostgreSQL database (a Neon database works)
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Avneet-singh-rainu/EatCode.git
cd EatCode
```

### 2. Configure the backend

Create `server/.env` using `server/.env.example` as a starting point:

```env
PORT=5000
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
FRONTEND_URL="http://localhost:5173"
NODE_ENV=development
```

Install dependencies, generate the Prisma client, and apply database migrations:

```bash
cd server
npm install
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

The API runs on port `5000` by default. Its database health endpoint is `/health`.

### 3. Configure the frontend

Create `client/.env` using `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000
```

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Vite serves the frontend at its displayed local development URL (normally `http://localhost:5173`).

## Useful scripts

### Frontend (run inside `client/`)

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the frontend and generate the sitemap |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |

### Backend (run inside `server/`)

| Command | Purpose |
|---|---|
| `npm run dev` | Start the API with Nodemon |
| `npm start` | Start the API |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Create/apply development migrations |
| `npm run prisma:deploy` | Apply existing migrations in deployment |
| `npm run prisma:studio` | Open Prisma Studio |

## Environment variables

Do not commit real credentials or private environment files.

- `server/DATABASE_URL` — PostgreSQL connection string.
- `server/FRONTEND_URL` — frontend origin allowed by the API's CORS configuration.
- `server/PORT` — API port (defaults to `5000`).
- `client/VITE_API_URL` — backend API base URL used by the frontend.
- `client/VITE_SITE_URL` — optional public frontend URL for canonical metadata and local sitemap builds.

See the checked-in `.env.example` files for the current templates.

## Contributing

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request. The repository workflow uses feature branches and pull requests targeting `master`; avoid pushing feature work directly to `master`.

## Links

- **Repository:** https://github.com/Avneet-singh-rainu/EatCode
- **Issues and feature requests:** https://github.com/Avneet-singh-rainu/EatCode/issues

---

Built to make consistent learning and coding practice easier.
