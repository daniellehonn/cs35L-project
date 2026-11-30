# cs35L-project

## Architecture

ThreadMap is a single-page React app backed by an Express JSON API and a MySQL database. The three diagrams below show its run-time components, the profile-save flow, and the stored data.

### 1. Component diagram (run-time view)

```mermaid
flowchart LR
    App["«component»<br/>React App"]
    IStatic(("Static frontend"))
    IProxy(("HTTP API (proxy)"))
    Vite["«component»<br/>Vite Dev Server<br/><i>dev only</i>"]
    IHttp(("HTTP API (Express)"))
    API["«component»<br/>Express API Server"]
    ISql(("SQL"))
    DB["«component»<br/>MySQL Database"]

    App -. requires .-> IStatic
    App -. requires .-> IProxy
    IStatic --- Vite
    IProxy --- Vite
    Vite -. requires .-> IHttp
    IHttp --- API
    API -. requires .-> ISql
    ISql --- DB
```

| Interface | Operations | Provided by | Required by |
|---|---|---|---|
| Static frontend | `GET /` (HTML, JS, CSS) | Vite Dev Server | React App |
| HTTP API (proxy) | `POST /api/signup`, `POST /api/login`, `POST /api/logout`, `GET /api/profile`, `PUT /api/profile` | Vite Dev Server | React App |
| HTTP API (Express) | the same five endpoints, forwarded unchanged | Express API Server | Vite Dev Server |
| SQL (mysql2 pool) | `SELECT`/`INSERT` on `users`, `sessions`, `user_profiles`; `UPDATE user_profiles`; `DELETE sessions`; `START TRANSACTION`/`COMMIT`/`ROLLBACK` | MySQL Database | Express API Server |

How to read it: each circle is an interface, a solid line joins it to the component that provides it, and a dashed `requires` arrow comes from the component that uses it (Mermaid has no ball-and-socket shapes).

- The React App reaches the server only through the five HTTP endpoints.
- `/signup` calls `POST /api/signup`, `POST /api/login` and `POST /api/logout`; `/profile` calls `GET /api/profile` and `PUT /api/profile`.
- Only the Express API Server talks to MySQL.
- The Vite Dev Server runs only in development.
- Vite serves the frontend and forwards `/api` requests to Express on port 3001.
- `/`, `/stores` and `/stores/:storeId` call `GET /api/stores` and `GET /api/stores/:id`, which read the `stores` table. See [Store data](#store-data).

### 2. Sequence diagram (behavioral view): save profile settings

```mermaid
%%{init: {"sequence": {"mirrorActors": false}}}%%
sequenceDiagram
    actor user as user: User
    participant app as app: React App
    participant api as api: Express API Server
    participant db as db: MySQL Database

    user->>app: click "Save changes"
    activate app
    app->>api: PUT /api/profile {settings} + cookie access_token
    activate api
    opt access_token cookie present
        api->>db: SELECT sessions JOIN users WHERE token = ? (findSession)
        activate db
        db-->>api: row or empty
        deactivate db
    end

    alt no valid session
        api-->>app: 401 "Please sign in to continue."
    else valid session
        api->>api: parseSettings(req.body)
        alt invalid settings
            api-->>app: 400 {error}
        else valid settings
            Note over api,db: saveSettings runs these statements in a START TRANSACTION/COMMIT<br/>transaction and rolls back on error
            api->>db: START TRANSACTION
            activate db
            api->>db: INSERT ... ON DUPLICATE KEY UPDATE user_profiles
            db-->>api: ok
            api->>db: UPDATE user_profiles SET ... username = ?
            alt username taken
                db-->>api: ER_DUP_ENTRY
                api->>db: ROLLBACK
                api-->>app: 409 "That username is unavailable."
            else username available
                db-->>api: ok
                api->>db: COMMIT
                api-->>app: 200 profileResponse(session, settings)
            end
            deactivate db
        end
    end
    deactivate api

    app-->>user: show "Settings saved." or the error message
    deactivate app
```

The diagram follows one profile save, from clicking "Save changes" to the server's response.

- Vite is left out because its proxy forwards requests unchanged.
- `findSession` runs only when the `access_token` cookie is present and well-formed (64 lowercase hex characters); otherwise the request goes straight to 401.
- A taken username makes the `UPDATE` that sets `username` fail on its `UNIQUE` constraint (`ER_DUP_ENTRY`).
- The whole transaction then rolls back, and the server returns 409.
- Any other error returns 500 "Something went wrong. Please try again."
- Loading the page works the same way: `GET /api/profile` checks the session, reads the profile with `findSettings`, and returns 200, or 401/500 on failure.

### 3. ER diagram (data view, Chen notation)

```mermaid
flowchart LR
    users_id(["id (PK)"])
    users["users"]
    signsIn{"signs in with"}
    hasProfile{"has"}
    sessions["sessions"]
    profiles["user_profiles"]
    sessions_token(["token (PK)"])
    sessions_userId(["user_id (FK)"])
    profiles_userId(["user_id (PK, FK)"])

    users_id --- users
    users ---|1| signsIn
    signsIn ---|N| sessions
    users ---|1| hasProfile
    hasProfile ---|1| profiles
    sessions --- sessions_token
    sessions --- sessions_userId
    profiles --- profiles_userId
```

The database has three tables, linked by two relationships.

- Rectangles are tables, diamonds are relationships, and rounded shapes are attributes (only keys are shown).
- The numbers on the lines are cardinalities.
- A user has many sessions (1–N).
- A user has at most one profile (1–1, optional), because the profile row is only created on the first save.
- The other columns are:
  - `users`: `email`, `password_hash`, `created_at`
  - `sessions`: `created_at`, `expires_at`
  - `user_profiles`: `display_name`, `username`, `bio`, `visibility`, `email_notifications`, `area`
- `username` is `UNIQUE` (the source of the 409).
- `users.email` is also `UNIQUE`.
- Sessions expire 7 days after they're created, or are deleted on logout.
- Deleting a user deletes its sessions and profile.

## Database setup

As a MySQL admin (root), create the schema and the app user:

```bash
mysql -u root -p < server/schema.sql
mysql -u root -p < server/db-user.sql
```

Edit the `change-me` password in `server/db-user.sql` before running it. Then copy `.env.example` to `.env.local` and set `MYSQL_PASSWORD` to that password.

## Store data

Stores come from the [Geoapify](https://www.geoapify.com/) Places and Place Details APIs (OpenStreetMap data) and are saved in the `stores` table. The app only reads from MySQL. It never calls Geoapify at run time.

Set `GEOAPIFY_API_KEY` in `.env.local`, then download the stores:

```bash
npm run import:stores
```

- The region and categories are `LA_REGION` (the LA basin, Santa Monica to Pasadena, the Valley to Long Beach) and `STORE_CATEGORIES` in `server/importStores.js`.
- Geoapify returns at most 500 places per search, so any search that hits 500 is split into four smaller areas and run again.
- Every store gets a Place Details call (4 at a time, retrying when rate-limited). A full import is about 1,600 stores, uses about 1,700 Geoapify credits (the free plan allows 3,000 a day) and takes several minutes.
- Each run updates existing stores in place (keeping their ids), adds new ones and removes ones Geoapify no longer returns, all in one transaction.
- If Geoapify returns no stores, the import stops and the existing stores are kept.
- `GET /api/stores` and `GET /api/stores/:id` serve the saved stores.

## Security

- The app connects as `cs35l_app`, which can only `SELECT`, `INSERT`, `UPDATE` and `DELETE` in `cs35l_project`. It cannot drop or alter tables, and there is no fallback to root.
- `POST /api/logout` deletes the session row and clears the `access_token` cookie.
- The session cookie is `httpOnly` and `sameSite: 'lax'`. It is also marked `secure` when `NODE_ENV=production`, so once deployed it is only sent over HTTPS, while local development over plain HTTP still works.
- The `X-Powered-By: Express` header is disabled.
