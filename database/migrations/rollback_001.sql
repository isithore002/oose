-- Rollback: rollback_001.sql
-- Description: Rollback initial schema migration
-- WARNING: This will delete ALL data and tables!
-- Created: 2026-04-08

-- ⚠️ DANGER ZONE ⚠️
-- This script will DROP all tables and functions created by 001_initial_schema.sql
-- All data will be PERMANENTLY DELETED
-- Use this only in development or when you need to completely reset the database

-- Disable foreign key checks temporarily (not needed in PostgreSQL, but good practice)
-- In PostgreSQL, we use CASCADE which handles dependencies automatically

-- Drop policies first (must drop before disabling RLS)
DROP POLICY IF EXISTS users_select_own ON users;
DROP POLICY IF EXISTS users_update_own ON users;

DROP POLICY IF EXISTS trains_select_all ON trains;
DROP POLICY IF EXISTS trains_admin_all ON trains;

DROP POLICY IF EXISTS bookings_select_own ON bookings;
DROP POLICY IF EXISTS bookings_insert_own ON bookings;
DROP POLICY IF EXISTS bookings_update_own ON bookings;

DROP POLICY IF EXISTS payments_select_own ON payments;
DROP POLICY IF EXISTS tours_select_active ON tours;
DROP POLICY IF EXISTS notifications_select_own ON notifications;

-- Drop triggers
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
DROP TRIGGER IF EXISTS update_trains_updated_at ON trains;
DROP TRIGGER IF EXISTS update_bookings_updated_at ON bookings;
DROP TRIGGER IF EXISTS update_payments_updated_at ON payments;
DROP TRIGGER IF EXISTS update_tours_updated_at ON tours;

DROP TRIGGER IF EXISTS check_booking_availability ON bookings;
DROP TRIGGER IF EXISTS manage_train_seats ON bookings;

-- Drop functions
DROP FUNCTION IF EXISTS update_updated_at_column();
DROP FUNCTION IF EXISTS check_seat_availability();
DROP FUNCTION IF EXISTS update_train_seats_on_booking();

-- Drop tables in correct order (respecting foreign key dependencies)
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS bookings CASCADE;
DROP TABLE IF EXISTS tours CASCADE;
DROP TABLE IF EXISTS trains CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Remove extension if no longer needed
-- DROP EXTENSION IF EXISTS "uuid-ossp";

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Rollback completed successfully. All tables, functions, triggers, and policies have been removed.';
  RAISE NOTICE 'To restore the schema, run 001_initial_schema.sql';
END $$;
