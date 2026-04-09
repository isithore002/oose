# Database Migrations

This directory contains SQL migration scripts for the Railway Reservation System database.

## Overview

The database schema follows OOSE principles and includes:
- **Entity Relationship Modeling** - Properly normalized tables with foreign key relationships
- **Business Rule Enforcement** - CHECK constraints and triggers
- **Row Level Security (RLS)** - Supabase RLS policies for multi-tenant security
- **Audit Trail** - Complete logging of data changes
- **Performance Optimization** - Strategic indexes for common query patterns

## Migration Files

### 001_initial_schema.sql
Creates the complete initial database schema including:
- `users` - User accounts with roles (admin, manager, agent, passenger)
- `trains` - Train master data
- `bookings` - Booking records with state management
- `payments` - Payment transaction records
- `tours` - Tour packages
- `notifications` - Notification delivery log
- `audit_logs` - Complete audit trail

## Running Migrations

### Option 1: Supabase Dashboard (Recommended)
1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the contents of `001_initial_schema.sql`
4. Click **Run** to execute

### Option 2: Supabase CLI
```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Link to your project
supabase link --project-ref your-project-ref

# Run migration
supabase db push

# Or use psql directly
psql -h db.your-project.supabase.co -U postgres -d postgres -f database/migrations/001_initial_schema.sql
```

### Option 3: Node.js Script
```javascript
const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY // Use service role key for admin operations
)

const sql = fs.readFileSync('./database/migrations/001_initial_schema.sql', 'utf8')

// Execute SQL
// Note: This requires direct database access
```

## Key Features

### 1. Row Level Security (RLS)
The schema includes comprehensive RLS policies:
- Users can only read/update their own profile
- Users can only see their own bookings (unless admin/agent/manager)
- Public read access to trains and active tours
- Admin-only write access to trains

### 2. Business Rules Enforcement
- Seat availability validation before booking
- Journey date must be in future
- Fare must be positive
- Valid status transitions enforced

### 3. Audit Trail
Every change is logged with:
- Table and record ID
- Action (INSERT/UPDATE/DELETE)
- Old and new data (JSONB)
- User who made the change
- Timestamp
- IP address and user agent

### 4. Automatic Timestamps
All tables have `created_at` and `updated_at` columns that are automatically managed by triggers.

### 5. Performance Indexes
Strategic indexes on:
- Foreign keys for JOIN operations
- Commonly filtered columns (status, dates)
- Composite indexes for complex queries

## Database Design Patterns

### State Pattern (Bookings)
```
pending → waiting → confirmed
         ↓          ↓
      cancelled ← ←
```

Valid transitions are enforced in the application layer (see `Booking.ts`).

### Observer Pattern (Notifications)
When events occur (booking created, payment success), notifications are triggered through the EventBus and logged in the `notifications` table.

### Repository Pattern
The application layer uses Repository interfaces to abstract database operations, making the system testable and database-agnostic.

## Schema Diagram

```
┌─────────┐
│  users  │──┐
└─────────┘  │
             │                  ┌──────────────┐
             ├──────────────────│   bookings   │
             │                  └──────────────┘
┌─────────┐  │                         │
│ trains  │──┘                         │
└─────────┘                            │
                                       ↓
                             ┌──────────────┐
                             │   payments   │
                             └──────────────┘

┌─────────┐        ┌─────────────────┐
│  tours  │        │ notifications   │
└─────────┘        └─────────────────┘

                   ┌─────────────────┐
                   │  audit_logs     │
                   └─────────────────┘
```

## Security Considerations

1. **Never expose service role key** - Use it only for admin operations
2. **RLS is enabled** - All queries go through security policies
3. **Audit trail is immutable** - No DELETE or UPDATE on audit_logs
4. **Passwords are managed by Supabase Auth** - Not stored in users table
5. **Payment data is sensitive** - Ensure HTTPS and encryption

## Rollback

To rollback this migration, use `rollback_001.sql` which drops all tables and functions.

**⚠️ WARNING: Rollback will delete all data!**

## Future Migrations

When creating new migrations, follow this naming convention:
- `00X_description.sql` - Forward migration
- `rollback_00X.sql` - Rollback script

Example:
- `002_add_booking_refunds.sql`
- `rollback_002.sql`

## Testing

After running migrations, verify:
1. All tables exist: `\dt` in psql
2. RLS is enabled: `SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';`
3. Indexes are created: `\di`
4. Sample data is inserted: `SELECT COUNT(*) FROM trains;`

## Troubleshooting

### Migration fails with "relation already exists"
The migration uses `IF NOT EXISTS` clauses, so it's safe to re-run. If you need to reset:
```sql
-- Use with caution!
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
```

### RLS blocking queries
If you're using the service role key, RLS is bypassed. For regular users, ensure proper RLS policies exist.

### Triggers not firing
Check trigger status:
```sql
SELECT * FROM information_schema.triggers WHERE trigger_schema = 'public';
```

## Support

For issues or questions:
1. Check Supabase logs in the dashboard
2. Review the `audit_logs` table for data changes
3. Check application logs for repository errors
