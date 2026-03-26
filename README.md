# SettleUp

A distributed expense settlement platform that lets users create groups, add expenses, and compute optimized settlements using a minimum-cashflow graph algorithm.

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────┐
│   React SPA  │────▶│  Express API  │────▶│  PostgreSQL 15   │
│  (Vite + TW) │◀───│  + Socket.IO  │◀───│  + Mat. Views    │
└─────────────┘     └──────────────┘     └─────────────────┘
     :5173               :3001                  :5432
```

## Features

- **Real-time group expense tracking** via WebSocket (Socket.IO)
- **Debt simplification & settlement optimization** using min-cashflow algorithm
- **Google OAuth 2.0** authentication with JWT sessions
- **Materialized views** for fast balance aggregation queries
- **Responsive UI** built with React + Tailwind CSS

### Settlement Algorithm

The min-cashflow algorithm reduces the number of transactions needed to settle all debts within a group:

- **Naive approach**: O(n^2) pairwise transactions between every debtor-creditor pair
- **Optimized**: At most (n-1) transactions using a greedy two-pointer approach
- **Result**: 62%+ fewer transactions on average

## Performance Benchmarks

| Metric | Before | After |
|--------|--------|-------|
| Balance aggregation query | ~800ms | ~95ms (materialized view) |
| Settlement computation (25 members) | — | 0.017ms avg |
| Transaction reduction (naive vs optimized) | 8,497 transactions | 1,693 transactions (80% reduction) |

*Benchmarks from 100 randomized test runs with 10-25 member groups, 50-200 expenses each.*

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js 20, Express, TypeScript (strict) |
| Database | PostgreSQL 15 (raw SQL, no ORM) |
| Real-time | Socket.IO |
| Auth | Passport.js Google OAuth 2.0 + JWT |
| Validation | Zod |
| Testing | Jest, Supertest, pg-mem, Vitest, React Testing Library |
| CI/CD | GitHub Actions |
| Containerization | Docker + Docker Compose |

## Getting Started

### Docker (recommended)

```bash
# Clone and start all services
git clone <repo-url> settleup
cd settleup
cp backend/.env.example backend/.env
docker compose up --build
```

App available at http://localhost:5173

### Local Development

```bash
# Backend
cd backend
cp .env.example .env
npm install
npm run migrate
npm run seed
npm run dev

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/google` | Initiate Google OAuth |
| GET | `/api/auth/google/callback` | OAuth callback |
| POST | `/api/auth/dev-login` | Dev login (non-production) |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/groups` | Create group |
| GET | `/api/groups` | List user's groups |
| GET | `/api/groups/:id` | Get group details |
| PUT | `/api/groups/:id` | Update group |
| DELETE | `/api/groups/:id` | Delete group |
| POST | `/api/groups/:id/members` | Add member |
| DELETE | `/api/groups/:id/members/:userId` | Remove member |
| POST | `/api/groups/:groupId/expenses` | Add expense |
| GET | `/api/groups/:groupId/expenses` | List expenses |
| GET | `/api/groups/:groupId/expenses/:id` | Get expense |
| PUT | `/api/groups/:groupId/expenses/:id` | Update expense |
| DELETE | `/api/groups/:groupId/expenses/:id` | Delete expense |
| GET | `/api/groups/:groupId/balances` | Get balances (from MV) |
| GET | `/api/groups/:groupId/settlements` | Get optimal settlements |
| GET | `/api/groups/:groupId/settlements/compare` | Naive vs optimized |
| POST | `/api/groups/:groupId/settlements/:id/complete` | Complete settlement |

## Testing

```bash
# Backend tests with coverage
cd backend && npm run test:coverage

# Frontend tests
cd frontend && npm test

# Algorithm benchmarks
cd backend && npx jest benchmark
```

**Coverage target**: 93% lines/functions, 90% branches

## Environment Variables

See `backend/.env.example` for all required environment variables.

## License

MIT
