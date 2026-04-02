GitHub Copilot.

Raptor mini (Preview).

I fixed schema.sql in-place (no extra copy text).  
Your file now:

````sql
-- EcoTrack Africa MySQL Schema
-- Run in phpMyAdmin: CREATE DATABASE ecotrack_africa; then import this

CREATE DATABASE IF NOT EXISTS ecotrack_africa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ecotrack_africa;

-- Organizations table
CREATE TABLE IF NOT EXISTS organizations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  organization_type ENUM('school', 'ngo', 'group', 'other') DEFAULT 'other',
  description TEXT,
  location VARCHAR(255),
  country VARCHAR(100),
  contact_email VARCHAR(255),
  contact_phone VARCHAR(20),
  status ENUM('active', 'inactive') DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_org_name (name),
  INDEX idx_org_country (country)
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  role ENUM('user', 'admin', 'authority') DEFAULT 'user',
  status ENUM('active', 'suspended', 'banned') DEFAULT 'active',
  organization_id INT,
  country VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL,
  INDEX idx_user_status (status),
  INDEX idx_user_organization (organization_id)
);

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  type ENUM('waste', 'air', 'water', 'noise', 'deforestation', 'other') NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  location VARCHAR(255),
  country VARCHAR(100),
  severity ENUM('Low', 'Medium', 'High', 'Critical') DEFAULT 'Medium',
  image_url VARCHAR(500),
  category VARCHAR(50),
  confidence DECIMAL(5,4),
  recyclable BOOLEAN DEFAULT FALSE,
  status ENUM('Open', 'Investigating', 'Verified', 'Resolved') DEFAULT 'Open',
  is_approved BOOLEAN DEFAULT FALSE,
  is_rejected BOOLEAN DEFAULT FALSE,
  assigned_to INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);

-- Indexes
CREATE INDEX idx_reports_user ON reports(user_id);
CREATE INDEX idx_reports_status ON reports(status);
CREATE INDEX idx_reports_type ON reports(type);
CREATE INDEX idx_reports_assigned ON reports(assigned_to);
CREATE INDEX idx_reports_created ON reports(created_at);
CREATE INDEX idx_users_email ON users(email);

-- Garbage collection activity tracking
CREATE TABLE IF NOT EXISTS garbage_collection_activities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  report_id INT NOT NULL,
  authority_id INT NOT NULL,
  notes TEXT,
  collection_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  status ENUM('scheduled','in_progress','completed','cancelled') DEFAULT 'scheduled',
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (authority_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Rewards and moderation
CREATE TABLE IF NOT EXISTS rewards (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  points INT DEFAULT 0,
  reason VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS moderation_actions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  report_id INT,
  user_id INT,
  action ENUM('warn','suspend','ban','note') NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Insert test user (password: password123)
INSERT INTO users (email, password_hash, display_name, country) VALUES 
('admin@ecotrack.com', '$2a$10$1rZ6zX5yKz8jV9wL3mN2oO6kP7qR8sT9uV0wX1yZ2a3b4c5d6e7f', 'Admin User', 'Rwanda');

-- Tree Planting Tables
CREATE TABLE IF NOT EXISTS trees (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  organization_id INT NULL,
  species VARCHAR(100) NOT NULL,
  location VARCHAR(255) NOT NULL,
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  status ENUM('pending', 'verified', 'rejected') DEFAULT 'pending',
  image_url VARCHAR(500),
  notes TEXT,
  estimated_co2_offset DECIMAL(8,2) DEFAULT 0,
  verified_by INT NULL,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL,
  FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_trees_user (user_id),
  INDEX idx_trees_org (organization_id),
  INDEX idx_trees_status (status),
  INDEX idx_trees_location (location)
);

CREATE TABLE IF NOT EXISTS tree_growth (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tree_id INT NOT NULL,
  height_cm DECIMAL(6,2),
  diameter_cm DECIMAL(5,2),
  health_status ENUM('healthy', 'stressed', 'diseased', 'dead') DEFAULT 'healthy',
  notes TEXT,
  measured_by INT,
  measured_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tree_id) REFERENCES trees(id) ON DELETE CASCADE,
  FOREIGN KEY (measured_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_growth_tree (tree_id)
);

CREATE TABLE IF NOT EXISTS competitions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  target_trees INT DEFAULT 1000,
  prize_description TEXT,
  status ENUM('active', 'completed', 'cancelled') DEFAULT 'active',
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_comp_status (status)
);

CREATE TABLE IF NOT EXISTS competition_entries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  competition_id INT NOT NULL,
  user_id INT NOT NULL,
  organization_id INT NULL,
  trees_planted INT DEFAULT 0,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (competition_id) REFERENCES competitions(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL,
  UNIQUE KEY unique_entry (competition_id, user_id),
  INDEX idx_entry_comp (competition_id)
);

CREATE TABLE IF NOT EXISTS tree_groups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  group_type ENUM('school', 'ngo', 'community', 'other') DEFAULT 'other',
  description TEXT,
  country VARCHAR(100),
  status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
  approved_by INT NULL,
  approved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_groups_status (status)
);

CREATE TABLE IF NOT EXISTS environmental_impacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tree_id INT NOT NULL,
  estimated_co2_tons DECIMAL(8,2),
  biodiversity_score INT DEFAULT 0,
  water_saved_liters DECIMAL(10,2) DEFAULT 0,
  country VARCHAR(100),
  calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tree_id) REFERENCES trees(id) ON DELETE CASCADE,
  INDEX idx_impact_tree (tree_id)
);
