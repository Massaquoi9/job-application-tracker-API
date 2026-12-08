CREATE TABLE job_applications (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,

  company VARCHAR(100) NOT NULL,
  job_title VARCHAR(100) NOT NULL,
  job_url VARCHAR(2048) NULL,
  location VARCHAR(120) NULL,
  work_mode ENUM('remote', 'hybrid', 'onsite') NULL,

  employment_type ENUM('full_time', 'part_time', 'contract', 'internship')
    NOT NULL DEFAULT 'full_time',
  status ENUM('saved', 'applied', 'interview', 'offer', 'rejected', 'withdrawn')
    NOT NULL DEFAULT 'applied',

  salary_min DECIMAL(12,2) NULL,
  salary_max DECIMAL(12,2) NULL,
  salary_currency CHAR(3) NOT NULL DEFAULT 'USD',
  salary_period ENUM('hourly', 'monthly', 'annual')
    NOT NULL DEFAULT 'annual',

  source VARCHAR(100) NULL,
  date_applied DATE NULL,
  follow_up_date DATE NULL,
  notes TEXT NULL,

  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME NULL,

  PRIMARY KEY (id),

  CONSTRAINT fk_job_applications_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE,

  CONSTRAINT chk_salary_positive
    CHECK (salary_min >= 0 AND salary_max >= 0),
  CONSTRAINT chk_salary_range
    CHECK (salary_max >= salary_min),
  CONSTRAINT chk_date_applied
    CHECK (status IN ('saved', 'withdrawn')
           OR date_applied IS NOT NULL),
  CONSTRAINT chk_follow_up_date
    CHECK (follow_up_date >= date_applied),

  INDEX idx_user_created (user_id, deleted_at, created_at),
  INDEX idx_user_status_created (user_id, deleted_at, status, created_at),
  INDEX idx_user_follow_up (user_id, deleted_at, follow_up_date),
  INDEX idx_user_company (user_id, company)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;