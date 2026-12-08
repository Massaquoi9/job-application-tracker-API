-- CreateTable
CREATE TABLE `users` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `email` VARCHAR(255) NOT NULL,
    `password_hash` VARCHAR(255) NOT NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),

    UNIQUE INDEX `users_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `job_applications` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id` BIGINT UNSIGNED NOT NULL,
    `company` VARCHAR(100) NOT NULL,
    `job_title` VARCHAR(100) NOT NULL,
    `job_url` VARCHAR(2048) NULL,
    `location` VARCHAR(120) NULL,
    `work_mode` ENUM('remote', 'hybrid', 'onsite') NULL,
    `employment_type` ENUM('full_time', 'part_time', 'contract', 'internship') NOT NULL DEFAULT 'full_time',
    `status` ENUM('saved', 'applied', 'interview', 'offer', 'rejected', 'withdrawn') NOT NULL DEFAULT 'applied',
    `salary_min` DECIMAL(12, 2) NULL,
    `salary_max` DECIMAL(12, 2) NULL,
    `salary_currency` CHAR(3) NOT NULL DEFAULT 'USD',
    `salary_period` ENUM('hourly', 'monthly', 'annual') NOT NULL DEFAULT 'annual',
    `source` VARCHAR(100) NULL,
    `date_applied` DATE NULL,
    `follow_up_date` DATE NULL,
    `notes` TEXT NULL,
    `created_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `updated_at` DATETIME(0) NOT NULL DEFAULT CURRENT_TIMESTAMP(0),
    `deleted_at` DATETIME(0) NULL,

    INDEX `job_applications_user_id_deleted_at_created_at_idx`(`user_id`, `deleted_at`, `created_at`),
    INDEX `job_applications_user_id_deleted_at_status_created_at_idx`(`user_id`, `deleted_at`, `status`, `created_at`),
    INDEX `job_applications_user_id_deleted_at_follow_up_date_idx`(`user_id`, `deleted_at`, `follow_up_date`),
    INDEX `job_applications_user_id_company_idx`(`user_id`, `company`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `job_applications` ADD CONSTRAINT `job_applications_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
