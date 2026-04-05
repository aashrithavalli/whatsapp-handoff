-- Seed data for local development / testing
-- Run AFTER schema.sql
-- NOTE: You must first create the admin user in Supabase Auth dashboard,
-- then replace the UUID below with the actual user UUID from auth.users

-- Insert default admin agent (replace UUID after creating auth user)
-- Step 1: Create user at supabase.com > Authentication > Users > Add User
-- Step 2: Copy the UUID and paste below

-- Example (replace with real UUID):
-- INSERT INTO agents (id, full_name, email, role, status) VALUES
--   ('your-auth-user-uuid-here', 'Admin User', 'admin@example.com', 'admin', 'online');

-- Default handoff rules
INSERT INTO handoff_rules (rule_type, rule_value, priority, is_active) VALUES
  ('keyword', 'human', 10, true),
  ('keyword', 'agent', 10, true),
  ('keyword', 'speak to someone', 10, true),
  ('keyword', 'talk to a person', 10, true),
  ('keyword', 'escalate', 10, true),
  ('keyword', 'complaint', 9, true),
  ('keyword', 'urgent', 9, true),
  ('keyword', 'not working', 8, true),
  ('keyword', 'refund', 8, true),
  ('keyword', 'cancel', 7, true),
  ('keyword', 'frustrated', 7, true),
  ('keyword', 'help me', 5, true)
ON CONFLICT DO NOTHING;

-- Mock conversations for testing (uses placeholder phone numbers)
INSERT INTO conversations (customer_phone, customer_name, status, trigger_type, trigger_detail, handoff_at) VALUES
  ('+919876540001', 'Ravi Kumar', 'queued', 'keyword', 'agent', now() - INTERVAL '3 minutes'),
  ('+919876540002', 'Priya Sharma', 'queued', 'repeated_failure', '3 failures', now() - INTERVAL '1 minute'),
  ('+919876540003', 'Mohammed Ali', 'bot_active', NULL, NULL, NULL)
ON CONFLICT DO NOTHING;

-- Mock messages for conversation 1 (will be linked by phone lookup in app)
-- These are just illustrative — in production messages come through webhook
