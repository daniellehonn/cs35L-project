# cs35L-project

## Database setup

As a MySQL admin (root), create the schema and the app user:

```bash
mysql -u root -p < server/schema.sql
mysql -u root -p < server/db-user.sql
```

Edit the `change-me` password in `server/db-user.sql` before running it. Then copy `.env.example` to `.env.local` and set `MYSQL_PASSWORD` to that password.

## Security

- The app connects as `cs35l_app`, which can only `SELECT`, `INSERT`, `UPDATE` and `DELETE` in `cs35l_project`. It cannot drop or alter tables, and there is no fallback to root.
- `POST /api/logout` deletes the session row and clears the `access_token` cookie.
- The session cookie is `httpOnly` and `sameSite: 'lax'`. It is also marked `secure` when `NODE_ENV=production`, so once deployed it is only sent over HTTPS, while local development over plain HTTP still works.
- The `X-Powered-By: Express` header is disabled.
