-- ============================================
-- Supabase Schema for Course Contract Platform
-- ============================================

-- users table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT,
  email VARCHAR(320),
  phone VARCHAR(32),
  role VARCHAR(10) DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- course_plans table
CREATE TABLE IF NOT EXISTS course_plans (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  original_price DECIMAL(10,2),
  features JSONB,
  duration_months INT,
  is_active BOOLEAN DEFAULT TRUE,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- contracts table
CREATE TABLE IF NOT EXISTS contracts (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  version VARCHAR(32) DEFAULT '1.0',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- orders table
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_no VARCHAR(64) NOT NULL UNIQUE,
  user_id INT,
  course_plan_id INT NOT NULL,
  contract_id INT NOT NULL,
  student_name VARCHAR(255) NOT NULL,
  student_email VARCHAR(320) NOT NULL,
  student_phone VARCHAR(32),
  student_id_number VARCHAR(32),
  plan_name VARCHAR(255) NOT NULL,
  plan_type VARCHAR(32),
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(32) DEFAULT 'pending_signature',
  ecpay_trade_no VARCHAR(64),
  ecpay_payment_type VARCHAR(64),
  paid_at TIMESTAMPTZ,
  signature_image_url TEXT,
  signature_image_key TEXT,
  contract_pdf_url TEXT,
  contract_pdf_key TEXT,
  contract_read_at TIMESTAMPTZ,
  signed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- order_audit_logs table
CREATE TABLE IF NOT EXISTS order_audit_logs (
  id SERIAL PRIMARY KEY,
  order_id INT NOT NULL,
  action VARCHAR(128) NOT NULL,
  detail TEXT,
  ip_address VARCHAR(64),
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_orders_order_no ON orders(order_no);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_audit_logs_order_id ON order_audit_logs(order_id);
CREATE INDEX IF NOT EXISTS idx_course_plans_active ON course_plans(is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_contracts_active ON contracts(is_active);

-- Create storage bucket for signatures (run in Supabase Dashboard > Storage)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('signatures', 'signatures', true);
