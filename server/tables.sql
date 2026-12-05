-- [GenAI Use] Documentation -------
-- [GenAI Use] Prompt ID: "RATINGS-BACKEND-001"
-- [GenAI Use] Prompt: "can you guide me to how to do that one pice at a time" (recorded excerpt. Full sequence: Unavailable.)
-- [GenAI Use] Model & effort: "Claude Opus 5.5. Reasoning effort: Unavailable."
-- [GenAI Use] Context: "ThreadMap store ratings. Exact file context: Unavailable."
-- [GenAI Use] Changes made/location: "Initial ratings table. The existing merge annotation also covers later integration edits."
-- [GenAI Use] Reflection: I learned why the user ID and store ID belong in the same primary key. Together they identify one vote, which makes it possible to update a rating without adding a second vote.
-- [GenAI Use] Documentation -------

-- [GenAI Use] Documentation -------
-- [GenAI Use] Prompt ID: "MERGE-13-17-001"
-- [GenAI Use] Prompt: "Review PR #13 and PR #17. Explain what each adds, where the merge conflicts occur,
--                     and why. Should both PRs be merged? If so, in what order?"
-- [GenAI Use] Follow-up prompt: "Prepare the merge, then tell me which commands to run."
-- [GenAI Use] Model & effort: "GPT-6.2 Astra, effort: High"
-- [GenAI Use] Context: "PR 13 and PR 17 schema changes"
-- [GenAI Use] Changes made/location: "Preserved the ratings and reviews tables in the merge."
-- [GenAI Use] Reflection: I used AI to understand how the two PRs fit together. One added star ratings and the other
--                         added written reviews. Both added a table at the same spot in the schema, so resolving the
--                         conflict meant keeping both table definitions. I ran the commit, push, and merge commands
--                         myself so I could practice the steps and understand how to handle a similar merge next time.
-- [GenAI Use] Documentation -------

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

CREATE TABLE IF NOT EXISTS user_avatars (
  user_id INT PRIMARY KEY,
  content_type VARCHAR(20) NOT NULL,
  image MEDIUMBLOB NOT NULL,
  updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS stores (
  id INT AUTO_INCREMENT PRIMARY KEY,
  place_id VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  categories JSON NOT NULL,
  neighborhood VARCHAR(100) NOT NULL,
  address_line1 VARCHAR(255),
  address_line2 VARCHAR(255),
  street VARCHAR(255),
  housenumber VARCHAR(50),
  city VARCHAR(100),
  state VARCHAR(100),
  postcode VARCHAR(20),
  lat DECIMAL(9,6) NOT NULL,
  lon DECIMAL(9,6) NOT NULL,
  opening_hours VARCHAR(255),
  phone VARCHAR(50),
  email VARCHAR(255),
  website VARCHAR(500),
  brand VARCHAR(255),
  description TEXT,
  clothes VARCHAR(255),
  image_url VARCHAR(1000),
  raw_details JSON,
  fetched_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- [GenAI Use] Prompt ID: "MERGE-13-17-001"
-- [GenAI Use] Prompt: "Review both PRs and prepare the ratings and reviews merge."
-- [GenAI Use] LLM Response Start
CREATE TABLE IF NOT EXISTS ratings (
-- [GenAI Use] Prompt ID: "RATINGS-BACKEND-001"
-- [GenAI Use] LLM Response Start
  user_id INT NOT NULL,
  store_id INT NOT NULL,
  stars TINYINT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, store_id),
  CHECK (stars BETWEEN 1 AND 5),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
-- [GenAI Use] LLM Response End
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  store_id INT NOT NULL,
  user_id INT NOT NULL,
  body VARCHAR(2000) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY one_review_per_user (store_id, user_id),
  FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
-- [GenAI Use] LLM Response End
;
