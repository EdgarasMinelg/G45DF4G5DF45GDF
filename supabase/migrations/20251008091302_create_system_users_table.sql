/*
  # Create system_users table for authentication

  1. New Tables
    - `system_users`
      - `id` (uuid, primary key) - references auth.users
      - `email` (text, unique, not null)
      - `display_name` (text, not null)
      - `role` (text, not null) - 'admin', 'manager', or 'operative'
      - `is_active` (boolean, default true)
      - `default_van_id` (uuid, nullable)
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())

  2. Security
    - Enable RLS on `system_users` table
    - All authenticated users can read all users (needed for app functionality)
    - Users can update only their own profile (limited fields)
    - Role-based access control handled at application layer

  3. Important Notes
    - This table is separate from auth.users
    - Users must exist in both auth.users and system_users to access the app
    - RLS policies avoid recursion by not querying system_users within policies
*/

CREATE TABLE IF NOT EXISTS system_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  display_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'manager', 'operative')),
  is_active boolean DEFAULT true NOT NULL,
  default_van_id uuid,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE system_users ENABLE ROW LEVEL SECURITY;

-- Allow all authenticated users to read system_users
CREATE POLICY "Authenticated users can read all users"
  ON system_users
  FOR SELECT
  TO authenticated
  USING (true);

-- Allow users to update only their own profile
CREATE POLICY "Users can update own profile"
  ON system_users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_system_users_email ON system_users(email);
CREATE INDEX IF NOT EXISTS idx_system_users_role ON system_users(role);
CREATE INDEX IF NOT EXISTS idx_system_users_is_active ON system_users(is_active);
