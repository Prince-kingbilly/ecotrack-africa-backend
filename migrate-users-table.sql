-- Migration: Add missing columns to users table
-- Run this to update the existing database schema

-- Add status column with default 'active'
ALTER TABLE users ADD COLUMN status TEXT DEFAULT 'active';

-- Add organization_id column
ALTER TABLE users ADD COLUMN organization_id INTEGER;

-- Update existing users to have 'active' status
UPDATE users SET status = 'active' WHERE status IS NULL;

-- Verify the changes
SELECT id, email, display_name, role, status, organization_id FROM users LIMIT 5;
