
CREATE TABLE IF NOT EXISTS web_applications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  title VARCHAR(255) NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT (''),
  live_url VARCHAR(2048) NOT NULL DEFAULT '',
  github_url VARCHAR(2048) NOT NULL DEFAULT '',
  tag VARCHAR(255) NOT NULL DEFAULT ''
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS weekly_activities (
  id INT UNSIGNED PRIMARY KEY,
  title VARCHAR(255) NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT (''),
  tag VARCHAR(255) NOT NULL DEFAULT '',
  activity_date VARCHAR(20) NOT NULL DEFAULT ''
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS additional_activities (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  category VARCHAR(255) NOT NULL DEFAULT '',
  activity_date VARCHAR(20) NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT ('')
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS web_application_attachments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parent_id INT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  INDEX (parent_id),
  FOREIGN KEY (parent_id) REFERENCES web_applications(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS weekly_activity_attachments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parent_id INT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  INDEX (parent_id),
  FOREIGN KEY (parent_id) REFERENCES weekly_activities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS additional_activity_attachments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  parent_id INT UNSIGNED NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  INDEX (parent_id),
  FOREIGN KEY (parent_id) REFERENCES additional_activities(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS home_portrait (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  original_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

INSERT IGNORE INTO web_applications (id, is_default) VALUES (1,1),(2,1),(3,1),(4,1),(5,1);
INSERT IGNORE INTO weekly_activities (id) VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),(11),(12),(13),(14),(15),(16),(17),(18);
