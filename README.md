# IPR Management System — Frontend

A modern web application for the **Immovable Property Return (IPR) Management System**, enabling government employees to file, track, and manage property declarations through a simplified workflow.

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

### Role-Based Portals

**HOD Portal**
- View all employees in their department.
- Review employee IPR submissions — approve or return with remarks.
- See detailed workflow actions history in a centered modal with background blur.
- Send and manage active IPR filing window notifications to offices under their department.

**Employee Portal**
- File and manage IPR returns using a step-by-step form process.
- Declare immovable properties (add, edit, delete details) linked to their IPR returns.
- Submit a formal declaration along with the return.
- Track return status history through their personal dashboard.
- View active deadline notifications from HOD.

### Key UI/UX features
- **JWT Authentication** — Secure login and routing protecting access dynamically based on HOD or Employee roles.
- **Workflow History Timeline Modal** — Beautiful centered overlay displaying return audit actions with a blurred background.
- **Dynamic Status Badges** — Real-time indicators of return states (DRAFT, SUBMITTED, APPROVED, RETURNED, FORWARDED).
- **Responsive Layout** — Responsive design constructed cleanly for desktop, tablet, and mobile browsers.

---

## Project Structure

```
src/
├── api/              # Axios configuration and backend endpoint handlers (auth, employee, hod)
├── components/       # Reusable components (AppLayout, FormFields, StatusBadge, Spinner, ConfirmDialog)
├── context/          # Auth context and JWT token processing logic
├── pages/            # View pages (LoginPage, EmployeeDashboardPage, AdminDashboardPage, AdminReturnDetailPage)
├── types/            # TypeScript interface definitions (auth, employee, property, declaration, iprReturn)
├── utils/            # Helper formatters and workflow action configurations
└── main.tsx          # React application entry point
```

---

## Running Locally

### Prerequisites
- Node.js 18+
- Backend running locally or accessible via URL (default: `http://localhost:8081`)

### Setup

```bash
# Clone the repository
git clone https://github.com/knkkskr13/ipr-frontend.git
cd ipr-frontend

# Install dependencies
npm install
```

Create a `.env` file in the root of the project:

**Option A — Use a locally running backend (default)**
```env
VITE_API_BASE_URL=http://localhost:8081
```

**Option B — Use a deployed backend**
```env
VITE_API_BASE_URL=https://ipr-backend-lk3l.onrender.com
```

Then start the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

### Build for Production

```bash
npm run build
# Output assets are compiled into the dist/ directory
```

---

## Author

**Anik Sarkar**  
[GitHub](https://github.com/anikskr13)
