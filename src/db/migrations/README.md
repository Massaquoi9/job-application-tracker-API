# Database Setup

This project uses **Prisma** as the primary tool for managing the database schema and migrations.

## Recommended Approach (Prisma)

Apply schema changes using Prisma:

```bash
npx prisma migrate dev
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