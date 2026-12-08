# Database Setup

This project uses **Prisma** as the primary tool for managing the database schema and migrations.

## Recommended Approach (Prisma)

Apply schema changes using Prisma:

```bash
npx prisma migrate dev --name init
```

Paste the `CHECK` next: 
```bash
ALTER TABLE job_applications
  ADD CONSTRAINT chk_salary_positive
    CHECK (salary_min >= 0 AND salary_max >= 0),
  ADD CONSTRAINT chk_salary_range
    CHECK (salary_max >= salary_min),
  ADD CONSTRAINT chk_date_applied
    CHECK (status IN (‘saved’,’withdrawn’)
           OR date_applied IS NOT NULL),
  ADD CONSTRAINT chk_follow_up_date
    CHECK (follow_up_date >= date_applied);
```

Then apply it and refresh the client:
```bash
npx prisma migrate dev
npx prisma generate
npx prisma studio
```

On the production server:
```bash
git pull
npx prisma migrate deploy
```

Generate the Prisma Client:

```bash
npx prisma generate
```

## Alternative Approach (SQL Scripts)

Raw SQL migration files are available in `src/db/migrations/` for developers who prefer to create tables manually.

Example:

```sql
SOURCE src/db/migrations/users.sql;
```

or

```bash
mysql -u DB_UserName -p DB-Name < src/db/migrations/users.sql
```

Note: Prisma remains the recommended and supported approach for managing the database schema in this project.