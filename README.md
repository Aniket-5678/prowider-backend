# Prowider – Lead Generation & Automatic Distribution System

Prowider is a full-stack web application designed to manage customer service enquiries and automatically distribute leads among service providers based on predefined allocation rules, provider availability, and monthly quotas.

## Live Demo

**Frontend:** https://prowider-dashboard.netlify.app

**Backend API:** https://prowider-backend-ntuu.onrender.com

## GitHub Repositories

- **Frontend:** https://github.com/Aniket-5678/prowider-frontend
- **Backend:** https://github.com/Aniket-5678/prowider-backend

## Features

- Customer service request submission.
- Automatic lead distribution among three eligible providers.
- Service-specific provider allocation rules.
- Fair rotation-based provider selection.
- Monthly provider quota management.
- Provider and service management.
- Interactive admin dashboard.
- Real-time dashboard updates using Socket.IO.
- Notification management.
- Razorpay payment integration.
- Monthly subscription management.
- Payment history and tracking.
- Duplicate enquiry prevention.
- Pending allocation handling.

## Technology Stack

### Frontend
- React.js
- React Router DOM
- Tailwind CSS
- Axios
- Socket.IO Client
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Socket.IO
- Razorpay
- JWT
- bcryptjs

## Project Structure

```text
BookmyPackers/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.js
│   │   └── index.css
│   └── package.json
│
└── backend/
    ├── config/
    ├── controllers/
    ├── middleware/
    ├── models/
    ├── routes/
    ├── services/
    ├── index.js
    ├── seed.js
    └── package.json
```

## Frontend Pages

- Dashboard – Overview of leads, providers, and statistics.
- Leads – View and manage customer enquiries.
- Providers – Manage service providers and quotas.
- Services – Manage available services.
- Subscriptions – Manage provider subscriptions and payments.
- Payments – View payment history.
- Request a Service – Submit new customer enquiries.

## Lead Allocation Logic

Each allocated enquiry is assigned to exactly three eligible providers.

| Service | Mandatory Providers | Additional Providers |
|---|---|---|
| S1 – Packers and Movers | P1 | 2 from P2, P3, P4 |
| S2 – Cleaning Services | P5 | 2 from P6, P7, P8 |
| S3 – Painting Services | P1 and P4 | 1 from P2, P3, P5, P6, P7, P8 |

### Allocation Conditions

- Monthly provider quota: 10 leads.
- Inactive providers are excluded.
- Providers who reach their quota cannot receive additional leads.
- Mandatory providers must be eligible.
- Leads remain pending if mandatory allocation requirements cannot be fulfilled.
- Optional assignments use a rotation mechanism.
- MongoDB transactions are used for allocation operations.

## Installation & Setup

### Prerequisites

- Node.js and npm
- MongoDB Atlas account
- Razorpay Test Mode credentials

### 1. Clone the Project

```bash
git clone https://github.com/Aniket-5678/prowider-frontend.git
git clone https://github.com/Aniket-5678/prowider-backend.git
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm start
```

Frontend runs at:

`http://localhost:3000`

### 3. Backend Setup

Open another terminal:

```bash
cd -backend
npm install
```

Create a `.env` file inside the backend folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
```

### 4. Seed Initial Data

```bash
npm run seed
```

This creates the initial services and providers required by the application.

### 5. Start Backend Server

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

## API Base URL

Local:

`http://localhost:5000/api`

Production:

`https://prowider-backend-ntuu.onrender.com/api`

## Payment Integration

Prowider integrates Razorpay for payment order creation and payment signature verification.

The application maintains custom subscription records with a 30-day validity period.

**Note:** Razorpay webhook processing is not implemented in the current version.

## Deployment

| Component | Platform |
|---|---|
| Frontend | Netlify |
| Backend | Render |
| Database | MongoDB Atlas |
| Payment Gateway | Razorpay |

## Security

- Environment variables are used for sensitive configuration.
- Never upload `.env` files or secret credentials to GitHub.
- Razorpay secret keys must remain on the backend.
- Use secure credentials in production.

## Developer

**Aniket Singh**

- Portfolio: https://aniket-singhportfolio.netlify.app
- GitHub: https://github.com/Aniket-5678
- LinkedIn: https://linkedin.com/in/aniket-singh-b209792b8

---

**Prowider – Smart Lead Generation & Automatic Distribution System.**
