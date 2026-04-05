-- WhatsApp Agent Handoff — Database Schema
-- Run this in Supabase SQL Editor once

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── agents ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS agents (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(200) NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'agent' CHECK (role IN ('agent', 'supervisor', 'admin')),
  status TEXT NOT NULL DEFAULT 'offline' CHECK (status IN ('online', 'busy', 'away', 'offline')),
  max_concurrent INTEGER DEFAULT 5,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ─── conversations ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  customer_phone VARCHAR(20) NOT NULL,
  customer_name VARCHAR(100),
  status TEXT NOT NULL DEFAULT 'bot_active' CHECK (status IN ('bot_active','queued','agent_active','resolved','abandoned')),
  assigned_agent_id UUID REFERENCES agents(id),
  trigger_type TEXT,
  trigger_detail TEXT,
  bot_message_count INTEGER DEFAULT 0,
  handoff_at TIMESTAMPTZ,
  resolved_at TIMESTAMPTZ,
  sla_breached BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ─── messages ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id) ON DELETE CASCADE NOT NULL,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('customer','bot','agent')),
  sender_id UUID REFERENCES agents(id),
  content TEXT,
  media_url TEXT,
  media_type TEXT,
  message_type TEXT DEFAULT 'text',
  wa_message_id VARCHAR(100),
  delivery_status TEXT DEFAULT 'sent',
  is_internal_note BOOLEAN DEFAULT false,
  sent_at TIMESTAMPTZ DEFAULT now()
);

-- ─── handoff_rules ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS handoff_rules (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_type TEXT NOT NULL CHECK (rule_type IN ('keyword','confidence_threshold','failure_count')),
  rule_value TEXT NOT NULL,
  is_active BOOLEAN DEFAULT true,
  priority INTEGER DEFAULT 0,
  created_by UUID REFERENCES agents(id),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ─── audit_log ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  actor_id UUID,
  conversation_id UUID REFERENCES conversations(id),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ─── Auto-update updated_at ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at ON conversations;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON conversations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── Row Level Security ──────────────────────────────────────────────────────
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE handoff_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Agents can see their own assigned conversations; supervisors/admins see all
CREATE POLICY "conversations_select" ON conversations FOR SELECT
  USING (
    assigned_agent_id = auth.uid()
    OR status = 'queued'
    OR EXISTS (SELECT 1 FROM agents WHERE id = auth.uid() AND role IN ('supervisor','admin'))
  );

CREATE POLICY "conversations_update" ON conversations FOR UPDATE
  USING (
    assigned_agent_id = auth.uid()
    OR EXISTS (SELECT 1 FROM agents WHERE id = auth.uid() AND role IN ('supervisor','admin'))
  );

CREATE POLICY "conversations_insert" ON conversations FOR INSERT WITH CHECK (true);

-- Messages
CREATE POLICY "messages_select" ON messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM conversations c WHERE c.id = conversation_id
      AND (c.assigned_agent_id = auth.uid()
        OR c.status = 'queued'
        OR EXISTS (SELECT 1 FROM agents WHERE id = auth.uid() AND role IN ('supervisor','admin')))
    )
  );

CREATE POLICY "messages_insert" ON messages FOR INSERT WITH CHECK (true);

-- Agents
CREATE POLICY "agents_select" ON agents FOR SELECT USING (true);
CREATE POLICY "agents_self_update" ON agents FOR UPDATE USING (id = auth.uid());
CREATE POLICY "agents_admin_all" ON agents FOR ALL
  USING (EXISTS (SELECT 1 FROM agents WHERE id = auth.uid() AND role = 'admin'));

-- Handoff rules — admin only
CREATE POLICY "rules_admin" ON handoff_rules FOR ALL
  USING (EXISTS (SELECT 1 FROM agents WHERE id = auth.uid() AND role = 'admin'));

-- Audit log — supervisor+ read only
CREATE POLICY "audit_select" ON audit_log FOR SELECT
  USING (EXISTS (SELECT 1 FROM agents WHERE id = auth.uid() AND role IN ('supervisor','admin')));

-- Enable Realtime for live updates
ALTER PUBLICATION supabase_realtime ADD TABLE conversations;
ALTER PUBLICATION supabase_realtime ADD TABLE messages;
