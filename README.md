# IPR Management System — Frontend

A modern web application for the **Immovable Property Return (IPR) Management System**, enabling government employees to file, track, and manage property declarations through a multi-level approval workflow.

**Live App:** `https://ipr-frontend-l3tj.onrender.com`  
**Backend API:** [IPR-Backend](https://github.com/anikskr13/IPR-Backend)

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Language | TypeScript 6 |
| Framework | React 19 |
| Routing | React Router v7 |
| Styling | Tailwind CSS v4 |
| HTTP Client | Axios |
| Build Tool | Vite 8 |
| Linting | OxLint |

---

## Features

### Three Role-Based Dashboards

**Authority Dashboard**
- Manage departments, offices, and employees
- Create and manage user login credentials
- Review and approve/return IPR submissions from HODs
- Full visibility across all departments and returns

**HOD Dashboard**
- View all employees in their department
- Review employee IPR submissions — approve or return with remarks
- Send and manage IPR deadline notifications to offices
- Track submission status across the department

**Employee Dashboard**
- File and manage IPR returns with a multi-step form
- Declare immovable properties (add, edit, delete)
- Submit formal declaration along with the return
- Track submission history with full workflow audit timeline
- View active notifications from HOD

### Key UI Features
- JWT-based authentication with protected routes per role
- Workflow audit log displayed as an interactive timeline
- Status badges reflecting real-time return status
- Skeleton loaders for async data
- Confirm dialogs for destructive actions
- Fully responsive layout

---

## Project Structure

```
src/
├── api/              # Axios client, all API call functions
├── components/       # Reusable UI components
│   ├── AppLayout.tsx           # Main sidebar + header shell
│   ├── AuthLayout.tsx          # Login page wrapper
│   ├── PropertyFormModal.tsx   # Property add/edit modal
│   ├── WorkflowLogTimeline.tsx # Audit trail timeline
│   ├── StatusBadge.tsx         # Return status indicator
│   ├── FormFields.tsx          # Shared form input components
│   └── ...
├── pages/            # Role-specific page components
│   ├── LoginPage.tsx
│   ├── AuthorityDashboardPage.tsx
│   ├── AuthorityDepartmentsPage.tsx
│   ├── AuthorityOfficesPage.tsx
│   ├── AuthorityEmployeesPage.tsx
│   ├── AuthorityUsersPage.tsx
│   ├── AuthorityIprReturnsPage.tsx
│   ├── AuthorityReturnDetailPage.tsx
│   ├── AdminDashboardPage.tsx
│   ├── AdminEmployeesPage.tsx
│   ├── AdminNotificationsPage.tsx
│   ├── AdminReturnsPage.tsx
│   ├── AdminReturnDetailPage.tsx
│   ├── EmployeeDashboardPage.tsx
│   ├── IprReturnFormPage.tsx
│   ├── MyReturnsPage.tsx
│   ├── HistoryPage.tsx
│   ├── HistoryDetailPage.tsx
│   └── ProfilePage.tsx
├── context/          # Auth context and JWT parsing
├── types/            # TypeScript interfaces and types
└── main.tsx          # App entry point
```

---

## Running Locally

### Prerequisites
- Node.js 18+
- Backend running locally or accessible via URL

### Setup

```bash
# Clone the repository
git clone https://github.com/anikskr13/IPR-Frontend.git
cd IPR-Frontend

# Install dependencies
npm install
```

Create a `.env` file in the root of the project. Choose one of the following:

**Option A — Use the live deployed backend (no backend setup needed)**
```env
VITE_API_BASE_URL=https://ipr-backend-lk3l.onrender.com
```

**Option B — Use a locally running backend**
```env
VITE_API_BASE_URL=http://localhost:8080
```

Then start the dev server:
```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

### Build for Production

```bash
npm run build
# Output goes to dist/
```

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `VITE_API_BASE_URL` | Base URL of the backend API (no trailing slash) |

---

## Deployment

This project is deployed as a **Static Site on Render**.  
Render runs `npm install && npm run build` and serves the `dist/` folder.  
Auto-deploys on every push to the `main` branch.

---

## Author

**Anik Sarkar**  
[GitHub](https://github.com/anikskr13)
