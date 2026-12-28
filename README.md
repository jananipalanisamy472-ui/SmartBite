# SmartBite — Smart Canteen & Hostel Food Management System

A full-stack, role-based campus dining platform built with a pastel lavender, soft pink, and cream white SaaS aesthetic. SmartBite connects **Students**, **Canteen Administrators**, **Kitchen Staff**, and **Delivery Teams** in one real-time application.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide React, Recharts, `qrcode.react`, Socket.IO Client
- **Backend:** Node.js, Express.js, Socket.IO, JWT Authentication, `bcryptjs`, Morgan
- **Database:** MongoDB + Mongoose (12 normalized collections with relationships, validation & timestamps)
- **Future ML Ready:** `ml-service/` Python + scikit-learn starter script (`demand_model.py`)

> **Transparency Note:** The Demand Prediction module currently runs a **Statistical Estimate (Historical Data)** using a recency-weighted moving average blended with confirmed hostel mess bookings and a 4% safety buffer. It is explicitly labeled as statistical — not AI-generated — and is structured to swap in the Python scikit-learn service later.

---

## Project Structure

```text
SmartBite/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/        # MongoDB connection & Socket.IO hub
│       ├── middleware/    # JWT auth, RBAC authorize, error handling
│       ├── models/        # 12 Mongoose schemas (Users, Hostels, FoodCounters, MenuItems, ...)
│       ├── routes/        # Auth, Hostels, FoodCourt, Mess, Orders, Deliveries, Inventory, Analytics, Feedback
│       ├── seed/          # seedData.js — realistic demo data for all 12 collections
│       ├── utils/         # Meal schedule/deadlines & real-time notification helper
│       └── server.js
├── frontend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── components/    # Reusable UI kit & ProtectedRoute
│       ├── context/       # AuthContext, SocketContext, CartContext
│       ├── layouts/       # Responsive role-aware Sidebar DashboardLayout
│       ├── pages/         # Auth, Student, Food Court, Mess & QR, Delivery, Kitchen, Inventory, Warden, Admin, Analytics, Feedback/Notifications
│       └── services/      # Axios client with JWT interceptor
└── ml-service/
    ├── requirements.txt
    └── demand_model.py
```

---

## 12 MongoDB Collections

1. `Users` — role-based accounts (`student`, `admin`, `kitchen`, `delivery`) & Campus Wallet
2. `Hostels` — blocks, capacity, student count, distance, warden assignment
3. `FoodCounters` — live queue count, active token number, crowd level, wait time
4. `MenuItems` — prices, images, meal types, categories, `Available` / `Limited` / `Sold Out`
5. `MealBookings` — daily mess booking, deadlines, cancellation, emergency requests, QR tokens
6. `Orders` — multi-item orders, server-validated totals, queue token numbers, payment status
7. `FoodInventory` — stock levels, thresholds, expiry dates, usage history, purchase requests
8. `Suppliers` — contact info, categories, ratings, lead times
9. `Deliveries` — hostel mess batches & food court deliveries, ETA, checkpoints, delay alerts
10. `Notifications` — role/user-targeted real-time notifications with read tracking
11. `Feedback` — star ratings, anonymous complaints, admin/warden resolution workflow
12. `FoodWasteRecords` — planned vs prepared vs booked vs collected meals, kg wasted, cost loss

---

## Installation & Setup

### Prerequisites
- Node.js 20+
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI

### 1. Backend Setup
```bash
cd backend
npm install
cp .env.example .env      # Update MONGODB_URI and JWT_SECRET as needed
npm run seed              # Seeds all 12 collections with sample data
npm run dev               # Starts Express + Socket.IO API on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev               # Starts Vite app on http://localhost:5173
```

Open `http://localhost:5173` — API requests and Socket.IO traffic are proxied automatically to `http://localhost:5000`.

---

## Demo Login Accounts

All seeded demo accounts use the password: **`Password@123`**

| Role | Email | Default Route |
| --- | --- | --- |
| **Student** | `ananya@campus.edu` | `/student` |
| **Admin** | `admin@smartbite.edu` | `/admin` |
| **Kitchen Staff** | `kitchen@smartbite.edu` | `/kitchen` |
| **Delivery Staff** | `delivery@smartbite.edu` | `/delivery` |

*(You can also click the quick demo account chips right on the Login page to autofill credentials!)*

Sample QR Token to test the Mess Counter QR Verifier (as Kitchen/Admin): **`SB-LU-DEMO-102`**

---

## Key API Endpoints

| Module | Base Path | Highlights |
| --- | --- | --- |
| Auth & Users | `/api/auth` | `POST /register`, `POST /login`, `GET /me`, `GET/PATCH /users` |
| Hostels | `/api/hostels` | Full CRUD for hostels |
| Food Court | `/api/foodcourt` | Counters & Menu CRUD, search/filter, live availability updates |
| Hostel Mess | `/api/mess` | Schedule & deadlines, booking, cancel, emergency request, `POST /verify-qr`, hostel summary |
| Orders | `/api/orders` | Order placement with token generation, wallet debit, kitchen status updates |
| Deliveries | `/api/deliveries` | Assign batch/order, live ETA, delay alerts, delivery confirmation |
| Inventory & Suppliers | `/api/inventory` | Ingredient CRUD, stock adjust + usage history, purchase requests, Suppliers CRUD |
| Analytics | `/api/analytics` | `/overview`, `/waste`, `/demand-prediction` (statistical), `/orders-trend` |
| Feedback & Alerts | `/api/feedback`, `/api/notifications` | Ratings, anonymous complaints, resolution, mark read |
| Health | `/api/health` | Service & MongoDB connection check |
