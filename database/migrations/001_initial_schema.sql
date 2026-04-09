-- Migration: 001_initial_schema.sql
-- Description: Create initial database schema for Railway Reservation System
-- Created: 2026-04-08
-- OOSE Concepts: Relational Database Design, Entity Relationship Modeling

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- USERS TABLE (extends Supabase auth.users)
-- ============================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255),
  phone VARCHAR(20),
  role VARCHAR(20) NOT NULL DEFAULT 'passenger' CHECK (role IN ('admin', 'manager', 'agent', 'passenger')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for role-based queries
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_email ON users(email);

-- ============================================
-- TRAINS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS trains (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  train_number VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  source VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  total_seats INTEGER NOT NULL CHECK (total_seats > 0),
  available_seats INTEGER NOT NULL CHECK (available_seats >= 0),
  fare_per_seat DECIMAL(10, 2) NOT NULL CHECK (fare_per_seat > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Business rule: available_seats cannot exceed total_seats
  CONSTRAINT chk_seats_valid CHECK (available_seats <= total_seats)
);

-- Indexes for common query patterns
CREATE INDEX idx_trains_route ON trains(source, destination);
CREATE INDEX idx_trains_number ON trains(train_number);
CREATE INDEX idx_trains_availability ON trains(available_seats) WHERE available_seats > 0;

-- ============================================
-- BOOKINGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  train_id UUID NOT NULL REFERENCES trains(id) ON DELETE RESTRICT,
  pnr VARCHAR(20) UNIQUE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'waiting', 'confirmed', 'cancelled')),
  journey_date DATE NOT NULL,
  passenger_name VARCHAR(255) NOT NULL,
  passenger_age INTEGER CHECK (passenger_age >= 0 AND passenger_age <= 150),
  passenger_gender VARCHAR(20) CHECK (passenger_gender IN ('Male', 'Female', 'Other')),
  seat_number VARCHAR(10),
  total_fare DECIMAL(10, 2) NOT NULL CHECK (total_fare > 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  -- Business rule: journey_date must be in the future at creation time
  CONSTRAINT chk_journey_future CHECK (journey_date >= CURRENT_DATE)
);

-- Indexes for booking queries
CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_train ON bookings(train_id);
CREATE INDEX idx_bookings_pnr ON bookings(pnr);
CREATE INDEX idx_bookings_status ON bookings(status);
CREATE INDEX idx_bookings_journey_date ON bookings(journey_date);
CREATE INDEX idx_bookings_created_at ON bookings(created_at DESC);

-- Composite index for train availability queries
CREATE INDEX idx_bookings_train_date_status ON bookings(train_id, journey_date, status);

-- ============================================
-- PAYMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT,
  razorpay_order_id VARCHAR(100) UNIQUE NOT NULL,
  razorpay_payment_id VARCHAR(100) UNIQUE,
  razorpay_signature VARCHAR(255),
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  currency VARCHAR(3) DEFAULT 'INR',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'refunded')),
  payment_method VARCHAR(50),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for payment queries
CREATE INDEX idx_payments_booking ON payments(booking_id);
CREATE INDEX idx_payments_razorpay_order ON payments(razorpay_order_id);
CREATE INDEX idx_payments_status ON payments(status);
CREATE INDEX idx_payments_created_at ON payments(created_at DESC);

-- ============================================
-- TOURS TABLE (for tour packages)
-- ============================================
CREATE TABLE IF NOT EXISTS tours (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  duration VARCHAR(50),
  price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
  image_url TEXT,
  destinations TEXT[], -- Array of destination names
  inclusions TEXT[],
  exclusions TEXT[],
  max_participants INTEGER CHECK (max_participants > 0),
  available_slots INTEGER CHECK (available_slots >= 0),
  start_date DATE,
  end_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

  CONSTRAINT chk_tour_dates CHECK (end_date >= start_date)
);

-- Indexes for tour queries
CREATE INDEX idx_tours_active ON tours(is_active) WHERE is_active = TRUE;
CREATE INDEX idx_tours_dates ON tours(start_date, end_date);
CREATE INDEX idx_tours_price ON tours(price);

-- ============================================
-- NOTIFICATIONS TABLE (audit trail for sent notifications)
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('email', 'sms', 'push')),
  channel VARCHAR(50), -- e.g., 'Resend', 'Twilio'
  recipient VARCHAR(255) NOT NULL,
  subject VARCHAR(255),
  message TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'delivered')),
  error_message TEXT,
  sent_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for notification queries
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_booking ON notifications(booking_id);
CREATE INDEX idx_notifications_status ON notifications(status);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

-- ============================================
-- AUDIT LOG TABLE (for tracking changes)
-- ============================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_name VARCHAR(50) NOT NULL,
  record_id UUID NOT NULL,
  action VARCHAR(20) NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_data JSONB,
  new_data JSONB,
  changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
  changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT
);

-- Indexes for audit log queries
CREATE INDEX idx_audit_logs_table_record ON audit_logs(table_name, record_id);
CREATE INDEX idx_audit_logs_changed_by ON audit_logs(changed_by);
CREATE INDEX idx_audit_logs_changed_at ON audit_logs(changed_at DESC);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);

-- ============================================
-- FUNCTIONS AND TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to all tables
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trains_updated_at BEFORE UPDATE ON trains
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tours_updated_at BEFORE UPDATE ON tours
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to validate seat availability before booking
CREATE OR REPLACE FUNCTION check_seat_availability()
RETURNS TRIGGER AS $$
DECLARE
  available_seats_count INTEGER;
BEGIN
  SELECT available_seats INTO available_seats_count
  FROM trains
  WHERE id = NEW.train_id;

  IF available_seats_count <= 0 THEN
    RAISE EXCEPTION 'No seats available for this train';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_booking_availability BEFORE INSERT ON bookings
  FOR EACH ROW EXECUTE FUNCTION check_seat_availability();

-- Function to auto-update train seats on booking
CREATE OR REPLACE FUNCTION update_train_seats_on_booking()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.status IN ('confirmed', 'waiting') THEN
    -- Decrement available seats
    UPDATE trains
    SET available_seats = available_seats - 1
    WHERE id = NEW.train_id AND available_seats > 0;

  ELSIF TG_OP = 'UPDATE' AND OLD.status != 'cancelled' AND NEW.status = 'cancelled' THEN
    -- Increment available seats when cancelled
    UPDATE trains
    SET available_seats = available_seats + 1
    WHERE id = NEW.train_id;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Note: This trigger is optional - you can manage seats in application layer
-- CREATE TRIGGER manage_train_seats AFTER INSERT OR UPDATE ON bookings
--   FOR EACH ROW EXECUTE FUNCTION update_train_seats_on_booking();

-- ============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE trains ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tours ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Users can read their own data
CREATE POLICY users_select_own ON users
  FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY users_update_own ON users
  FOR UPDATE
  USING (auth.uid() = id);

-- Everyone can read trains
CREATE POLICY trains_select_all ON trains
  FOR SELECT
  TO authenticated
  USING (TRUE);

-- Only admin can insert/update/delete trains
CREATE POLICY trains_admin_all ON trains
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role = 'admin'
    )
  );

-- Users can read their own bookings
CREATE POLICY bookings_select_own ON bookings
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role IN ('admin', 'agent', 'manager')
    )
  );

-- Users can insert their own bookings
CREATE POLICY bookings_insert_own ON bookings
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Users can update only their own bookings (for cancellation)
CREATE POLICY bookings_update_own ON bookings
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Users can read their own payments
CREATE POLICY payments_select_own ON payments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bookings
      WHERE bookings.id = payments.booking_id
        AND bookings.user_id = auth.uid()
    ) OR
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = auth.uid() AND users.role IN ('admin', 'manager')
    )
  );

-- Everyone can read active tours
CREATE POLICY tours_select_active ON tours
  FOR SELECT
  TO authenticated
  USING (is_active = TRUE);

-- Users can read their own notifications
CREATE POLICY notifications_select_own ON notifications
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- ============================================
-- INITIAL SEED DATA (OPTIONAL)
-- ============================================

-- Insert sample admin user (update with actual user ID from Supabase Auth)
-- INSERT INTO users (id, email, full_name, role) VALUES
--   ('your-admin-user-id-here', 'admin@vanlangtour.com', 'Admin User', 'admin')
-- ON CONFLICT (id) DO NOTHING;

-- Insert sample trains
INSERT INTO trains (train_number, name, source, destination, departure_time, arrival_time, total_seats, available_seats, fare_per_seat) VALUES
  ('TR001', 'Express Train', 'Mumbai', 'Delhi', '10:00', '22:00', 100, 100, 1000),
  ('TR002', 'Superfast Express', 'Delhi', 'Mumbai', '08:30', '20:30', 120, 120, 1200),
  ('TR003', 'Rajdhani Express', 'Mumbai', 'Delhi', '16:00', '08:00', 150, 150, 1500),
  ('TR004', 'Shatabdi Express', 'Delhi', 'Chandigarh', '07:00', '10:30', 80, 80, 500),
  ('TR005', 'Duronto Express', 'Mumbai', 'Kolkata', '22:00', '06:00', 100, 100, 1800)
ON CONFLICT (train_number) DO NOTHING;

-- Insert sample tour packages
INSERT INTO tours (name, description, duration, price, destinations, is_active) VALUES
  ('Golden Triangle Tour', 'Experience the best of Delhi, Agra, and Jaipur', '5 Days / 4 Nights', 25000, ARRAY['Delhi', 'Agra', 'Jaipur'], TRUE),
  ('Kerala Backwaters', 'Explore the serene backwaters of Kerala', '7 Days / 6 Nights', 35000, ARRAY['Kochi', 'Alleppey', 'Munnar'], TRUE),
  ('Rajasthan Heritage', 'Discover the royal heritage of Rajasthan', '10 Days / 9 Nights', 45000, ARRAY['Jaipur', 'Udaipur', 'Jodhpur', 'Jaisalmer'], TRUE)
ON CONFLICT DO NOTHING;

-- ============================================
-- COMMENTS FOR DOCUMENTATION
-- ============================================

COMMENT ON TABLE users IS 'User accounts with role-based access control';
COMMENT ON TABLE trains IS 'Train master data with schedule and availability';
COMMENT ON TABLE bookings IS 'Booking records with state management (State Pattern)';
COMMENT ON TABLE payments IS 'Payment transaction records (Razorpay integration)';
COMMENT ON TABLE tours IS 'Tour packages offered by Van Lang Tour';
COMMENT ON TABLE notifications IS 'Notification delivery audit trail';
COMMENT ON TABLE audit_logs IS 'Complete audit trail for compliance and debugging';

COMMENT ON COLUMN bookings.status IS 'Booking status: pending → waiting → confirmed OR cancelled (State Pattern)';
COMMENT ON COLUMN bookings.pnr IS 'Passenger Name Record - unique booking identifier';
COMMENT ON COLUMN trains.available_seats IS 'Real-time seat availability (managed by application or trigger)';
