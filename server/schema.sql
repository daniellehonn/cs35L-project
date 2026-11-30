-- Run from the repository root to set up the database:
--   mysql -u root -p < server/schema.sql

CREATE DATABASE IF NOT EXISTS cs35l_project;
USE cs35l_project;

SOURCE server/tables.sql;
