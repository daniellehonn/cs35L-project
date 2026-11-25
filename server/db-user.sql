CREATE USER IF NOT EXISTS 'cs35l_app'@'%' IDENTIFIED BY 'change-me';
GRANT SELECT, INSERT, UPDATE, DELETE ON cs35l_project.* TO 'cs35l_app'@'%';
