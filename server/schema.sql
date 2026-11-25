-- Run once to set up the database:
--   mysql -u root -p < server/schema.sql

CREATE DATABASE IF NOT EXISTS cs35l_project;
USE cs35l_project;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  token CHAR(64) PRIMARY KEY,
  user_id INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INT PRIMARY KEY,
  display_name VARCHAR(80) NOT NULL DEFAULT '',
  username VARCHAR(30) UNIQUE,
  bio VARCHAR(500) NOT NULL DEFAULT '',
  visibility ENUM('public', 'friends') NOT NULL DEFAULT 'public',
  email_notifications BOOLEAN NOT NULL DEFAULT FALSE,
  area VARCHAR(100) NOT NULL DEFAULT '',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
