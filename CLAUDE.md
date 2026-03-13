# Claude Code — Home Server Node App Standards

## 🧠 Behavior Rules

- **Always ask clarifying questions before scaffolding a new app.** Minimum: app name, purpose, and list of resources/entities.
- When adding a new resource, generate ALL layers in one pass: schema → migration → service → routes → frontend page → modal.
- Never skip the service/repository layer. No direct Prisma calls in route handlers.
- Follow the folder structure below strictly unless the user explicitly overrides it.
- **When designing or analysing any resource that has related tables, always explicitly ask: "What cross-references are needed — for each relation, what should the link point to?"** Never silently skip a foreign key. Every relation gets a cross-reference decision before any code is written.

---

## 🏗️ Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 20 LTS |
| Backend | Express + TypeScript |
| ORM | Prisma |
| Database | SQLite (file: `./data/app.db`) |
| Frontend | Vite + React + TypeScript |
| Styling | Tailwind CSS v3 |
| Auth | express-session + bcryptjs |
| Validation | Zod (shared between backend & frontend) |
| Icons | Feather Icons (via `feather-icons` npm package) |
| Tables | DataTables 2.x + Buttons + Select extensions (CDN) |
| Toasts | Custom toast system (see `/src/client/lib/toast.ts`) |
| Modals | Custom modal system (see `/src/client/lib/modal.ts`) |
| Settings | SQLite `Setting` table via Prisma, cached in memory, admin-only |
| Deployment | Docker + docker-compose |

---

## 📁 Folder Structure

```
/
├── CLAUDE.md
├── docker-compose.yml
├── Dockerfile
├── .env.example
├── .eslintrc.json
├── .prettierrc
├── tsconfig.json
├── tsconfig.server.json
├── vite.config.ts
├── prisma/
│   ├── schema.prisma
│   └── migrations/
├── data/                        # SQLite db file (gitignored)
├── src/
│   ├── server/
│   │   ├── index.ts             # Express app entry point
│   │   ├── config.ts            # Env vars, constants
│   │   ├── middleware/
│   │   │   ├── auth.ts          # requireAuth + requireAdmin middleware
│   │   │   ├── errorHandler.ts  # Global error handler
│   │   │   └── validate.ts      # Zod validation middleware
│   │   ├── routes/
│   │   │   ├── index.ts         # Route aggregator
│   │   │   ├── auth.routes.ts
│   │   │   ├── settings.routes.ts
│   │   │   └── [resource].routes.ts
│   │   ├── services/
│   │   │   ├── settings.service.ts   # Settings CRUD + in-memory cache
│   │   │   └── [resource].service.ts
│   │   └── lib/
│   │       ├── prisma.ts        # Prisma client singleton
│   │       └── errors.ts        # AppError class + ok()/fail() helpers
│   └── client/
│       ├── main.tsx             # Vite entry
│       ├── App.tsx              # Router root
│       ├── lib/
│       │   ├── api.ts           # Typed fetch wrapper
│       │   └── toast.ts         # Toast notification system
│       ├── components/
│       │   ├── Layout.tsx       # Sidebar + main area wrapper
│       │   ├── Sidebar.tsx      # Navigation sidebar
│       │   ├── Modal.tsx        # Modal wrapper component
│       │   └── ConfirmDialog.tsx
│       ├── pages/
│       │   ├── Login.tsx
│       │   ├── Settings/
│       │   │   └── index.tsx    # Tabbed settings page (admin only)
│       │   └── [Resource]/
│       │       ├── index.tsx    # List page (DataTable)
│       │       └── Form.tsx     # Create/Edit modal form
│       └── types/
│           └── index.ts         # Shared TS types
```

---

## 🌐 API Response Envelope

All API responses MUST use this shape:

```typescript
// Success
{ data: T, meta?: { total?: number, page?: number, [key: string]: unknown } }

// Error
{ error: { message: string, code: string, details?: unknown } }
```

Helper in `src/server/lib/errors.ts`:
```typescript
export const ok = <T>(data: T, meta?: Record<string, unknown>) => ({ data, meta });
export const fail = (message: string, code = 'INTERNAL_ERROR', details?: unknown) => ({
  error: { message, code, details }
});
```

---

## 🔐 Authentication & Roles

- Use `express-session` with `connect-sqlite3` store.
- Session secret from `SESSION_SECRET` env var.
- `requireAuth` middleware — apply to all routes except `/api/auth/*` and static assets.
- `requireAdmin` middleware — apply to all `/api/settings/*` routes and the settings UI route.
- Passwords hashed with `bcryptjs` (12 rounds).
- Session stores `{ userId, username, role }`.
- User model has a `role` field: `'admin' | 'user'`. First seeded user is always `admin`.
- Sidebar shows Settings link only when `session.role === 'admin'`.

---

## ❌ Error Handling

**Backend:**
- Every route handler wrapped in `try/catch`, errors forwarded via `next(err)`.
- Global error handler in `src/server/middleware/errorHandler.ts` catches all and returns `{ error: { message, code } }` JSON.
- Use custom `AppError` class for known errors (e.g. `new AppError('Not found', 'NOT_FOUND', 404)`).

**Frontend:**
- All API calls through `src/client/lib/api.ts` wrapper which automatically shows a toast on error.
- Never `console.error` in production — surface errors to the user via toast.

---

## 🎨 UI Standards

### Sidebar
- Fixed left sidebar, always visible on desktop.
- Contains: App logo/name at top, nav links for each resource, user info + logout at bottom.
- Collapsible on mobile (hamburger toggle).
- Active link highlighted.
- Use Feather Icons for nav link icons.

### List Pages (DataTables)

Every resource list page uses **DataTables 2.x** with the **Buttons** and **Select** extensions, all loaded via CDN in `index.html`:

```html
<!-- In index.html <head> -->
<link rel="stylesheet" href="https://cdn.datatables.net/2.0.8/css/dataTables.tailwindcss.min.css"/>
<link rel="stylesheet" href="https://cdn.datatables.net/buttons/3.0.2/css/buttons.tailwindcss.min.css"/>
<link rel="stylesheet" href="https://cdn.datatables.net/select/2.0.3/css/select.tailwindcss.min.css"/>

<!-- Before </body> -->
<script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
<script src="https://cdn.datatables.net/2.0.8/js/dataTables.min.js"></script>
<script src="https://cdn.datatables.net/2.0.8/js/dataTables.tailwindcss.min.js"></script>
<script src="https://cdn.datatables.net/buttons/3.0.2/js/dataTables.buttons.min.js"></script>
<script src="https://cdn.datatables.net/buttons/3.0.2/js/buttons.tailwindcss.min.js"></script>
<script src="https://cdn.datatables.net/buttons/3.0.2/js/buttons.html5.min.js"></script>
<script src="https://cdn.datatables.net/select/2.0.3/js/dataTables.select.min.js"></script>
<script src="https://cdn.datatables.net/select/2.0.3/js/select.tailwindcss.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>
```

**Standard DataTable config for every list page:**

```typescript
$(tableRef.current).DataTable({
  // Server-side pagination
  serverSide: true,
  processing: true,
  ajax: {
    url: '/api/[resource]',
    type: 'GET',
    data: (d: any) => d,            // passes draw, start, length, search, order
    dataSrc: (json: any) => {
      // API returns { data: [], meta: { total } }
      json.recordsTotal = json.meta.total;
      json.recordsFiltered = json.meta.total;
      return json.data;
    },
  },

  // Row selection
  select: {
    style: 'multi',
    selector: 'td:first-child',
  },

  // Export buttons
  dom: 'Bfrtip',
  buttons: [
    { extend: 'csvHtml5',   text: '<i data-feather="download"></i> CSV',   className: 'btn-dt-export' },
    { extend: 'excelHtml5', text: '<i data-feather="file-text"></i> Excel', className: 'btn-dt-export' },
  ],

  // Sticky header
  fixedHeader: true,

  // Pagination
  pageLength: 25,
  lengthMenu: [10, 25, 50, 100],

  // Actions column: never sort
  columnDefs: [
    { orderable: false, targets: [0, -1] }, // checkbox col + actions col
  ],
});
```

**Layout above the table — always render this exact toolbar:**

```tsx
<div className="flex items-center justify-between mb-3">
  {/* Left: bulk action bar — shown only when rows are selected */}
  <div id="bulk-actions" className="hidden items-center gap-2">
    <span id="selected-count" className="text-sm text-gray-500" />
    <button onClick={handleBulkDelete}   className="btn-danger-sm">
      <i data-feather="trash-2" className="w-3.5 h-3.5" /> Delete selected
    </button>
    <button onClick={handleBulkStatus}   className="btn-secondary-sm">
      <i data-feather="toggle-left" className="w-3.5 h-3.5" /> Change status
    </button>
  </div>
  <div />  {/* spacer when bulk bar hidden */}

  {/* Right: global search + create button */}
  <div className="flex items-center gap-3">
    <input
      id="dt-global-search"
      type="search"
      placeholder="Search…"
      className="input-base w-56"
      onChange={(e) => dtRef.current?.search(e.target.value).draw()}
    />
    <button onClick={openCreate} className="btn-primary">
      <i data-feather="plus" className="w-4 h-4" /> Add [Resource]
    </button>
  </div>
</div>
```

- **Global search** is wired to `dt.search().draw()` — NOT DataTables' built-in search box (hide that with `dom: 'Brtip'`).
- **Bulk action bar** toggles visible/hidden based on DataTables `select` events.
- **Action column** (last column, per row): edit icon (`feather:edit-2`) + delete icon (`feather:trash-2`). Custom per-app actions added here as additional icon buttons with tooltips.
- **Server-side API contract** — every list endpoint MUST accept these query params and return the envelope below:

```
GET /api/[resource]?draw=1&start=0&length=25&search=foo&order[0][column]=1&order[0][dir]=asc

Response: { data: T[], meta: { total: number } }
```

### Modals
- Create and Edit use the same `<Modal>` component with the `<ResourceForm>` inside.
- Modal opens on "Add New" button (top right of list page) or Edit icon click.
- On success: close modal, show success toast, reload DataTable data.
- On error: show error toast, keep modal open.

### Toasts
- Bottom-right position.
- Types: `success` (green), `error` (red), `info` (blue), `warning` (amber).
- Auto-dismiss after 4 seconds.
- Usage: `toast.success('Saved!')`, `toast.error('Something went wrong')`.

### Confirm Delete Dialog
- Always use `<ConfirmDialog>` before any DELETE action.
- Message: `"Are you sure you want to delete [item name]? This cannot be undone."`
- Confirm button: red/destructive styling.

### Feather Icons
- Import and replace on mount: `feather.replace()` after any dynamic render.
- Usage in JSX: `<i data-feather="edit-2" />` then call `feather.replace()` in `useEffect`.

---

## ⚙️ Settings System

### Prisma model

```prisma
model Setting {
  id        Int      @id @default(autoincrement())
  key       String   @unique
  value     String   // always stored as JSON string
  group     String   // 'branding' | 'smtp' | 'users' | 'apiKeys' | 'preferences' | 'features'
  label     String
  type      String   // 'text' | 'password' | 'boolean' | 'number' | 'select'
  options   String?  // JSON array of options for 'select' type
  updatedAt DateTime @updatedAt
}
```

### settings.service.ts

- On app startup, load ALL settings into an in-memory `Map<string, string>`.
- Export `getSetting(key)` and `getAllSettings()` for use anywhere in the server.
- On save, update the DB row AND the in-memory cache immediately.
- Sensitive values (passwords, API keys): store encrypted using `crypto.createCipheriv` with key derived from `SESSION_SECRET`.

```typescript
// Usage anywhere in server
import { getSetting } from '../services/settings.service';
const appName = getSetting('branding.appName') ?? 'MyApp';
```

### Settings API routes (`/api/settings/*`) — admin only

```
GET  /api/settings          → all settings grouped by group
GET  /api/settings/:key     → single setting value
PUT  /api/settings/:key     → update single setting (auto-save)
POST /api/settings/test-smtp → send a test email using current SMTP settings
```

### Settings Page UI (`/settings`) — admin only

Tabbed layout with these tabs in order:

| Tab | Icon | Settings managed |
|---|---|---|
| **Branding** | `feather:image` | App name, logo URL, accent colour |
| **SMTP** | `feather:mail` | Host, port, user, password (masked), from address, Test button |
| **Users** | `feather:users` | User list with inline add/edit/delete, role toggle |
| **API Keys** | `feather:key` | Key name, value (masked, reveal toggle), created date |
| **Preferences** | `feather:sliders` | Timezone, default page size, date format |
| **Feature Flags** | `feather:toggle-right` | Toggle switches, one per feature |

**Auto-save behaviour:**
- Each field fires `PUT /api/settings/:key` on `onBlur` (text inputs) or `onChange` (toggles, selects).
- Show an inline micro-toast ("Saved ✓") next to the field for 2s on success — NOT a full toast.
- On error: show a full error toast and revert the field value to its previous state.
- No Save button anywhere on the page.

**Sidebar:** Settings link appears at the bottom of the nav, above user info, with `feather:settings` icon. Visible only to admin users.

---

## 🐳 Docker

### `docker-compose.yml` template:
```yaml
version: '3.9'
services:
  app:
    build: .
    container_name: ${APP_NAME:-myapp}
    restart: unless-stopped
    ports:
      - "${PORT:-3000}:3000"
    volumes:
      - ./data:/app/data
    environment:
      - NODE_ENV=production
      - DATABASE_URL=file:/app/data/app.db
      - SESSION_SECRET=${SESSION_SECRET}
      - PORT=3000
```

### `Dockerfile` template:
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
COPY package*.json ./
RUN npx prisma generate
EXPOSE 3000
CMD ["node", "dist/server/index.js"]
```

- SQLite db file stored in `./data/` — always mount as a volume so data persists across container restarts.
- App always listens on port 3000 internally; host port configured via `PORT` env var.
- Nginx/Caddy sits in front as reverse proxy.

---

## ⚙️ Environment Variables

Always generate `.env.example` with:
```
APP_NAME=myapp
PORT=3000
NODE_ENV=development
DATABASE_URL=file:./data/app.db
SESSION_SECRET=change-me-to-a-long-random-string
```

---

## 🔧 TypeScript Config

- `tsconfig.json` — shared base, used by Vite for client.
- `tsconfig.server.json` — extends base, targets `src/server`, outputs to `dist/server`.
- Strict mode ON: `"strict": true, "noUncheckedIndexedAccess": true`.

---

## 📦 Standard Dependencies

```json
{
  "dependencies": {
    "express": "^4.18",
    "@prisma/client": "^5",
    "express-session": "^1.17",
    "connect-sqlite3": "^0.9",
    "bcryptjs": "^2.4",
    "zod": "^3",
    "feather-icons": "^4.29"
  },
  "devDependencies": {
    "prisma": "^5",
    "typescript": "^5",
    "vite": "^5",
    "@vitejs/plugin-react": "^4",
    "@types/express": "^4",
    "@types/express-session": "^1",
    "@types/bcryptjs": "^2",
    "@types/node": "^20",
    "eslint": "^8",
    "@typescript-eslint/eslint-plugin": "^7",
    "@typescript-eslint/parser": "^7",
    "prettier": "^3",
    "tailwindcss": "^3",
    "autoprefixer": "^10",
    "postcss": "^8",
    "concurrently": "^8",
    "tsx": "^4"
  }
}
```

---

## 🚀 New Resource Checklist

When asked to create a new resource (e.g. "add a Products resource"), generate ALL of these in order:

1. **`prisma/schema.prisma`** — add model with `id`, `createdAt`, `updatedAt` + resource fields
2. **Run `npx prisma migrate dev --name add_[resource]`** — or generate migration file
3. **`src/server/services/[resource].service.ts`** — all DB logic here, typed return values. List method MUST accept `{ draw, start, length, search, orderCol, orderDir }` and return `{ data, meta: { total } }`.
4. **`src/server/routes/[resource].routes.ts`** — CRUD routes + server-side list route. Use Zod validation, `ok()`/`fail()` envelope.
5. **Register route** in `src/server/routes/index.ts`
6. **`src/client/pages/[Resource]/index.tsx`** — list page with full DataTable config (server-side, checkboxes, export, sticky header, bulk actions bar, search + create toolbar)
7. **`src/client/pages/[Resource]/Form.tsx`** — create/edit form used inside Modal
8. **Add nav link** in `src/client/components/Sidebar.tsx`
9. **Add route** in `src/client/App.tsx`

---

## 🆕 New App Checklist

When asked to create a new app, first ask:
1. What is the app name and purpose?
2. What are the main resources/entities (e.g. Products, Customers, Orders)?
3. For each resource: what fields does it need?
4. Any relationships between resources?
5. What port should it run on?

Then scaffold in this order:
1. Project structure + config files (`package.json`, `tsconfig`, `.eslintrc`, `.prettierrc`, `vite.config.ts`, `tailwind.config.js`)
2. `.env.example` + `docker-compose.yml` + `Dockerfile`
3. `prisma/schema.prisma` with all models including `User` (with `role`), `Setting`
4. Express server scaffold (`index.ts`, `config.ts`, middleware including `requireAdmin`)
5. Auth routes + login page
6. Prisma client singleton + shared lib utilities
7. **Settings service** (DB seed with default settings + in-memory cache)
8. **Settings routes** (`/api/settings/*`, admin-only)
9. **Settings page** (`/settings`, tabbed UI, auto-save)
10. All resources (full stack per resource using New Resource Checklist)
11. React app shell (`main.tsx`, `App.tsx`, `Layout.tsx`, `Sidebar.tsx` with admin-only Settings link)

---

## 🔗 Cross-Reference Standards

Cross-references are **mandatory** in every app that has related tables. They must appear in four places simultaneously: DataTable cells, detail/view modals, a "Related" section at the bottom of detail views, and as badge counts.

### When designing any resource with relations

**Always ask the user explicitly:**
> "This resource has the following relations: [list each FK]. For each one, what should the cross-reference link to? (e.g. filtered list of related records, a profile/detail page, an external URL?)"

Never silently skip a foreign key. Every relation gets a cross-reference decision.

---

### 1. DataTable cells — linked relation columns

Foreign key columns (e.g. `authorId`) are **never** shown as a raw ID. Always render them as:

```tsx
// Cross-reference cell: name + badge count + hover popover trigger
<CrossRefLink
  label="Jane Smith"           // display name of the related record
  count={12}                   // count of records in THIS table related to it
  countLabel="books"           // label for the count badge
  href="/books?authorId=5"     // filtered list URL
  popover={{
    fetchUrl: '/api/authors/5/preview',  // endpoint returning key fields
    editHref: '/authors/5/edit',
    viewHref: '/authors?id=5',
  }}
/>
```

The `<CrossRefLink>` component renders:
- **Clickable name** → navigates to the filtered list page
- **Badge** showing count (e.g. `12 books`) — greyed out, non-clickable
- **Hover popover** (appears after 300ms hover delay) showing key fields of the related record + Edit and View icon buttons

---

### 2. Hover popover behaviour

- Triggered by `mouseenter` on the link, cancelled by `mouseleave`
- 300ms delay before showing (prevents flicker on casual mouse movement)
- Fetches `GET /api/[related-resource]/:id/preview` — returns key fields only (no sensitive data)
- Shows a loading skeleton while fetching; result is cached in component state for the session
- Content: key fields of the related record (defined per-app), then Edit (`feather:edit-2`) and View (`feather:external-link`) icon buttons
- Positioned above or below the trigger depending on viewport space
- Z-index above table but below modals

**Backend preview endpoint convention:**
```
GET /api/authors/:id/preview
→ { data: { id, name, bio, bornYear, bookCount } }
```
Every resource that can be cross-referenced MUST have a `/preview` endpoint returning its key display fields + relevant counts.

---

### 3. Detail/view modals

Inside a resource's view modal (read-only detail view), every relation is shown as a cross-reference row:

```
Author:     Jane Smith (12 books)  [↗ View all books]  [✏ Edit author]
Publisher:  Penguin (47 books)     [↗ View all books]  [✏ Edit publisher]
Created by: john@example.com       [↗ View profile]
```

Each row uses the same `<CrossRefLink>` component.

---

### 4. Related section at bottom of detail views

Below the main fields in a detail modal or detail page, render a **"Related"** collapsible section for each `hasMany` relation:

```
▼ Related Books (12)
  ┌─────────────────────────────────────────────┐
  │  Book Title          Year    Status          │
  │  The Great Novel     2021    Published  [↗]  │
  │  Another Book        2019    Draft      [↗]  │
  │  ... 10 more                                  │
  │  [View all 12 books by this author →]        │
  └─────────────────────────────────────────────┘
```

- Shows up to 5 records, then a "View all N →" link to the filtered list page
- Fetched lazily (only when the section is expanded)
- "View all" link navigates to the full filtered DataTable page

---

### 5. Filtered list page — active filter banner

When a list page is loaded with a filter param (e.g. `/books?authorId=5`):

1. The DataTable `ajax.url` is constructed with the filter param appended
2. A **dismissible filter banner** is shown above the toolbar:

```tsx
{activeFilter && (
  <div className="flex items-center gap-3 mb-4 px-4 py-2.5 bg-indigo-50 border border-indigo-200 rounded-lg text-sm">
    <i data-feather="filter" className="w-4 h-4 text-indigo-500" />
    <span className="text-indigo-700">
      Filtered by: <strong>{activeFilter.label}</strong> = <strong>{activeFilter.value}</strong>
    </span>
    <button
      onClick={clearFilter}
      className="ml-auto text-indigo-400 hover:text-indigo-700"
      title="Clear filter"
    >
      <i data-feather="x" className="w-4 h-4" />
    </button>
  </div>
)}
```

3. Filter param is read from `useSearchParams()` on mount and passed to the DataTable ajax URL
4. Clearing the filter removes the URL param and reloads the full unfiltered table
5. The page title updates to reflect the filter: e.g. **"Books — Jane Smith"** instead of just **"Books"**

---

### 6. API contract for filtered list endpoints

Every list endpoint must accept optional filter params alongside the standard DataTables params:

```
GET /api/books?draw=1&start=0&length=25&authorId=5&publisherId=2
```

The service layer applies `where` clauses for any provided filter params. Unrecognised params are ignored.

---

### 7. New Resource Checklist addition

When creating a resource with relations, after completing the standard checklist also:

- [ ] Add `/preview` endpoint for each resource that will be cross-referenced
- [ ] Identify all FK columns → replace with `<CrossRefLink>` in the DataTable
- [ ] Add Related section to the detail modal for each `hasMany` relation
- [ ] Ensure list endpoints accept filter params for each FK
- [ ] Add cross-reference rows to the detail/view modal
