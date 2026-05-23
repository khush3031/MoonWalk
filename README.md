# 🌙 MoonWalk — Restaurant Order Management System

MoonWalk is a full-stack restaurant order system with a live countdown timer.

The main idea of this project is simple:
when a customer places an order, the app shows how much time the kitchen may take to prepare it.

Instead of using a fake fixed timer, the system checks:

* how many orders are already pending
* kitchen capacity
* selected prep-time logic

This makes the waiting time feel more realistic.

---

# 🚀 Features

## Live Order Timer

Every order gets a real-time countdown.

The timer still works correctly even if:

* the page is refreshed
* the browser is closed and opened again

The remaining time is calculated from data stored in PostgreSQL.

---

## Automatic Order Completion

The system updates completed orders in two ways.

### 1. API Check

Whenever the frontend asks for order status:

* the backend checks if the prep time is over
* if yes, the order becomes completed instantly

This helps the UI stay updated.

---

### 2. Background Checker

A scheduler runs every 30 seconds.

It:

* checks pending orders
* completes expired ones
* updates order logs

This keeps the database clean and accurate.

---

## Graceful Server Shutdown

When the server stops:

* schedulers are stopped safely
* pending order checks run one last time
* database connections close properly

This avoids broken or half-updated orders.

---

# 🧠 Prep Time Strategies

The project supports different ways to calculate prep time.

The active strategy can be changed using `.env` variables.

---

## BatchAverageStrategy

This is the default strategy.

It:

* checks old order data
* calculates kitchen batch size
* estimates prep time based on active orders

Good for busy kitchens with many orders.

---

## FIFOStrategy

This strategy works like a queue.

Orders are handled one by one in order.

More pending orders = more waiting time.

---

## WeightedCategoryStrategy

Different food types use different prep times.

Example:

| Category  | Weight |
| --------- | ------ |
| Beverages | 0.4x   |
| Desserts  | 0.6x   |
| Starters  | 0.8x   |
| Mains     | 1.2x   |

Drinks are faster.
Main meals take longer.

---

# 🏗️ Project Structure

```bash
MoonWalk/
├── server/
├── client/
```

The backend uses:

* routes
* controllers
* services
* models
* strategies

The frontend is built using React and Vite.

---

# ⚙️ Tech Stack

| Layer    | Technology               |
| -------- | ------------------------ |
| Frontend | React, Vite, TailwindCSS |
| Backend  | Node.js, Express.js      |
| Database | PostgreSQL               |

---

# ⚙️ Environment Setup

Create a `.env` file inside `server/`.

```env
PGUSER=your_postgres_user
PGHOST=localhost
PGPASSWORD=your_password
PGPORT=5432
PGDATABASE=moonwalk_db

PORT=5000

TOTAL_CHEFS=3
MAX_PENDING_ORDERS_PER_CHEF=5
DEFAULT_PREP_SECONDS=1800

PREP_STRATEGY=batch_average
```

---

# 🛠️ Install Project

## Backend

```bash
cd server
npm install
```

## Frontend

```bash
cd client
npm install
```

---

# 🌱 Seed Menu Data

```bash
cd server
npm run seed
```

This adds sample space-themed menu items into the database.

---

# 🧪 Run Tests

```bash
cd server
npm test
```

This checks if the prep-time strategies work correctly.

---

# ▶️ Start the Project

## Start Backend

```bash
cd server
npm start
```

## Start Frontend

```bash
cd client
npm run dev
```

---

# 📡 API Endpoints

## Menu

### `GET /api/menu`

Get menu items with:

* sorting
* filtering
* searching

---

## Orders

### `POST /api/orders`

Create a new order.

Example:

```json
{
  "items": [...],
  "menuId": 1,
  "total_price": 499
}
```

---

### `GET /api/orders/active`

Get all active orders.

---

### `GET /api/orders/:id`

Get:

* order details
* remaining prep time
* current order status

---

# 🗄️ Database

The project automatically:

* creates tables
* updates missing columns
* runs simple migrations

This helps the project start quickly without extra setup.

---

# 💡 Main Focus Areas

Some things I focused on while building this project:

* real-time countdown
* correct timer after refresh
* cleaner backend structure
* flexible prep-time logic
* handling pending orders properly
* safe server shutdown

---

# 🔮 Future Improvements

Things I may add later:

* WebSocket live updates
* Admin dashboard
* Redis queue
* Docker support
* User authentication
* Analytics system
 