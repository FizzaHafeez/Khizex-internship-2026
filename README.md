# Verdura – Full Stack E-Commerce Platform

A modern full-stack e-commerce application built with **Next.js 14**, **TypeScript**, **Prisma**, **PostgreSQL**, **Supabase**, **Stripe**, and **Tailwind CSS**. The application provides secure authentication, product management, shopping cart functionality, concurrency-safe checkout, payment processing, and a real-time admin dashboard.

---

## Live Demo

**Deployment:**  
https://khizex-internship-2026.vercel.app/

## GitHub Repository

https://github.com/FizzaHafeez/Khizex-internship-2026

---

# Tech Stack

### Frontend
- Next.js 14 (App Router)
- React
- TypeScript
- Tailwind CSS

### Backend
- Next.js API Routes
- Prisma ORM
- PostgreSQL (Supabase)

### Authentication
- Session-based authentication

### Payments
- Stripe Checkout
- Stripe Webhooks

### Realtime
- Supabase Realtime

### Testing
- Vitest

---

# Project Structure

```
src/
 ├── app/
 │    ├── api/
 │    ├── admin/
 │    └── store/
 │
 ├── components/
 │
 ├── services/
 │
 ├── lib/
 │
 └── middleware.ts

prisma/
tests/
```

---

# Features

- User Registration
- Login & Logout
- Password Reset
- Product Catalog
- Shopping Cart
- Secure Checkout
- Stripe Payment Integration
- Inventory Management
- Admin Dashboard
- Realtime Inventory Updates
- Order Processing

---

# Installation

## Clone Repository

```bash
git clone https://github.com/FizzaHafeez/Khizex-internship-2026.git
```

Move into the project folder:

```bash
cd Khizex-internship-2026
```

Install dependencies:

```bash
npm install
```

Create a `.env` file using `.env.example`.

Run Prisma migrations:

```bash
npx prisma migrate deploy
```

Generate Prisma Client:

```bash
npx prisma generate
```

Seed the database (if applicable):

```bash
npx prisma db seed
```

Start the development server:

```bash
npm run dev
```

---

# Environment Variables

Configure the following variables:

- DATABASE_URL
- DIRECT_URL
- NEXT_PUBLIC_SUPABASE_URL
- NEXT_PUBLIC_SUPABASE_ANON_KEY
- STRIPE_SECRET_KEY
- STRIPE_WEBHOOK_SECRET
- SESSION_SECRET
- EMAIL_FROM

---

# Architecture

The application follows a layered architecture that separates presentation, business logic, and database access.

```
Client
   │
   ▼
Next.js UI
   │
   ▼
API Routes
   │
   ▼
Service Layer
   │
   ▼
Prisma ORM
   │
   ▼
PostgreSQL Database
```

This separation improves maintainability, scalability, and testing.

---

# Concurrency Handling

The checkout process is designed to safely handle multiple users purchasing products simultaneously.

Key strategies include:

- Database transactions using Prisma
- Inventory validation before order confirmation
- Atomic stock updates
- Preventing overselling
- Consistent order processing

This ensures that multiple checkout requests cannot incorrectly purchase the same inventory.

---

# Realtime Implementation

Realtime functionality is implemented using **Supabase Realtime**.

Whenever inventory or order data changes:

- Admin dashboard updates automatically
- Stock levels refresh instantly
- Users receive the latest inventory information
- Manual page refresh is not required

This provides an improved monitoring experience for administrators.

---

# Payment Flow

1. User adds items to cart.
2. Checkout request is created.
3. Stripe Checkout Session is generated.
4. User completes payment.
5. Stripe Webhook confirms payment.
6. Order status updates.
7. Inventory is reduced.

---

# Testing

Run tests using:

```bash
npm test
```

or

```bash
npm run test
```

---

# Future Improvements

- Docker support
- CI/CD pipeline
- Redis caching
- Search functionality
- Product recommendations
- Better analytics dashboard
- Image optimization
- Role-based permissions

---

# Tradeoffs

During development, the primary focus was on building a clean, modular, and maintainable architecture while implementing the required functionality. Prisma was selected to simplify database interactions and improve development speed, although raw SQL could offer more control in specific scenarios. Supabase was chosen for realtime functionality because it integrates well with PostgreSQL and reduces implementation complexity. Time was prioritized toward core business logic, secure checkout, and reliable API design instead of advanced UI customization. With more development time, I would expand automated testing, optimize database queries, implement caching for improved performance, strengthen security, and enhance the admin dashboard with richer analytics and monitoring capabilities.

---

# Author

**Fizza Hafeez**

Full Stack Developer

Khizex Internship Assignment – 2026
