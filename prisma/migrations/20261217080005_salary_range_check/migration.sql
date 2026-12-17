ALTER TABLE job_applications
  ADD CONSTRAINT chk_salary_range
  CHECK (salary_min IS NULL OR salary_max IS NULL OR salary_min <= salary_max);