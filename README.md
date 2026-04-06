# Railway Reservation System

This is a modern Railway Reservation System completely refactored using Object-Oriented Software Engineering (OOSE) architecture. It separates concerns over distinct layers by employing standard design patterns.

## Architectures & Patterns Used
- **Domain Models (Entities)**
- **Repository Pattern (Data Access Abstraction)** 
- **Factory & Singleton Pattern (Configuration Injection)**
- **Observer/PubSub Pattern (Event-Driven Notifications & Logs)**
- **Strategy Pattern (Notification Services)**

## Getting Started

### 1. Prerequisites
- **Node.js**: v18.17.0 or newer.
- **Supabase**: You must have a configured Supabase database with the right schema and RPC functions (`increment_seats`, `decrement_seats`).
- **Razorpay**: API credentials for handling mock payments.
- **Resend & Twilio**: Credentials for email and SMS notifications (optional, the system handles missing keys gracefully).

### 2. Environment Variables
To run this project, make a copy of the provided `.env.example` or create a `.env.local` file at the root of the project (`railway-reservation/.env.local`). Add the following keys:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# Optional
RESEND_API_KEY=your_resend_api_key
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_phone_number
```

### 3. Execution Commands

From the `railway-reservation` directory, install the required dependencies:

```bash
npm install
```

When you are ready to test the application, execute the development command:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to experience the application.

### 4. Build for Production

To create an optimized production build:

```bash
npm run build
```

Then start the production server:

```bash
npm run start
```
