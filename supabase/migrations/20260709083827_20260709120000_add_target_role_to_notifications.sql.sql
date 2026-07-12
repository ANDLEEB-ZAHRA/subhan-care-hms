/*
# Add target_role to notifications for role-based filtering

## Problem
All notifications are visible to all users regardless of role.
Need to filter notifications by role.

## Changes
- Add target_role column (text, nullable) to notifications table
  - NULL means broadcast to all roles
  - Specific role value means only that role sees it
- Add index on target_role for efficient filtering
*/

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS target_role text;

CREATE INDEX IF NOT EXISTS idx_notifications_target_role ON notifications(target_role);