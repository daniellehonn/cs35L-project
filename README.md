# cs35L-project

## Architecture

ThreadMap is a single-page React app backed by an Express JSON API and a MySQL database. The three diagrams below show the system from three angles: what runs and how the pieces connect (component diagram), how the most important flow behaves over time (sequence diagram), and how the data is stored (ER diagram). They all use the same names as the code.

### 1. Component diagram (run-time view)

```mermaid
flowchart LR
    App["«component»<br/>React App"]
    IStatic(("Static frontend"))
    IProxy(("HTTP API"))
    Vite["«component»<br/>Vite Dev Server<br/><i>dev only (in production the frontend<br/>is served as static files)</i>"]
    IHttp(("HTTP API"))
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

Notation: each circle is an interface. A solid line joins it to the component that **provides** it (the "ball"). A dashed `requires` arrow comes from the component that **uses** it (the "socket"). Mermaid has no ball-and-socket shapes, so this is the closest approximation.

| Interface | Operations | Provided by | Required by |
|---|---|---|---|
| Static frontend | `GET /` (index.html, JS/CSS bundle) | Vite Dev Server | React App |
| HTTP API (Vite proxy, port 5173) | `POST /api/signup`, `POST /api/login`, `GET /api/profile`, `PUT /api/profile` (JSON + `access_token` cookie) | Vite Dev Server | React App |
| HTTP API (port 3001) | the same four endpoints, forwarded unchanged by the proxy | Express API Server | Vite Dev Server |
| SQL (over the mysql2 pool) | `SELECT`/`INSERT users`, `INSERT sessions`, `SELECT sessions JOIN users`, `SELECT user_profiles`, `INSERT ... ON DUPLICATE KEY UPDATE user_profiles`, `UPDATE user_profiles`, `BEGIN`/`COMMIT`/`ROLLBACK` | MySQL Database | Express API Server |

This diagram shows the system's run-time structure. From left to right, each component depends on the next through the interface between them.

- **React App:** runs in the browser. Routing is in `src/App.jsx`. Sign-up and login are in `src/pages/SignUp.jsx`. The profile page is `src/pages/UserProfile.jsx`, which uses `src/hooks/useProfileSettings.js` and `src/api/profile.js`.
- **Vite Dev Server:** configured in `vite.config.js`. It is used only during development. It serves the frontend bundle, and its `/api` proxy forwards every API request to port 3001.
- **Express API Server:** `createApp()` in `server/app.js` builds the server and `server/index.js` starts it. The auth routes are in `app.js`. The profile routes are in `server/profileRoutes.js`, `server/profileSettings.js` and `server/profileDb.js`.
- **MySQL Database:** reached only through the `pool` in `server/db.js`. Its schema is `server/tables.sql`.

The React App never talks to MySQL directly. All data goes through the four HTTP endpoints, and only the API server holds database credentials. Signup and login set an `httpOnly` `access_token` cookie, which the browser sends back on later `/api/profile` calls. The store directory pages (`/stores` and `/stores/:storeId`) run entirely in the browser. They use the hard-coded `sampleStores` array and do not call the API.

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
    api->>db: SELECT sessions JOIN users WHERE token = ? (findSession)
    activate db
    db-->>api: row or empty
    deactivate db

    alt no valid session
        api-->>app: 401 "Please sign in to continue."
    else invalid settings
        api->>api: parseSettings(req.body)
        api-->>app: 400 {error}
    else username taken
        api->>api: parseSettings(req.body)
        api->>db: INSERT ... ON DUPLICATE KEY UPDATE user_profiles (saveSettings)
        activate db
        Note over api,db: saveSettings runs in a BEGIN/COMMIT transaction<br/>and rolls back on error
        db-->>api: ER_DUP_ENTRY
        deactivate db
        api-->>app: 409 "That username is unavailable."
    else success
        api->>api: parseSettings(req.body)
        api->>db: INSERT ... ON DUPLICATE KEY UPDATE user_profiles (saveSettings)
        activate db
        db-->>api: ok
        deactivate db
        api-->>app: 200 profileResponse(session, settings)
    end
    deactivate api

    app-->>user: show "Settings saved." or the error message
    deactivate app
```

The Vite dev proxy forwards requests unchanged, so it is left out of this diagram to keep the branching readable.

This diagram shows the save flow for profile settings, which is the main authenticated feature. The participants are the components from the component diagram, and every message uses one of their interfaces: `PUT /api/profile` from the HTTP API and SQL from the SQL interface.

- **Client side:** `useProfileSettings` sends the request through `createProfileClient()`.
- **Server side:** the router from `createProfileRouter()` handles it in this order:
  1. `requireSession` checks the `access_token` cookie with `findSession`, which runs `SELECT sessions JOIN users`.
  2. `parseSettings` validates the submitted fields.
  3. `saveSettings` writes the row.
- **Branches:** each `alt` branch is one outcome in `server/profileRoutes.js`: 401 for no valid session, 400 for invalid settings, 409 for a username that is already taken, and 200 for success.
- **The save step:** it is drawn as one call to keep the diagram readable. In the code, `saveSettings` opens a transaction with `BEGIN`, makes sure the row exists with `INSERT ... ON DUPLICATE KEY UPDATE`, applies an `UPDATE`, and ends with either `COMMIT` or `ROLLBACK`. Because of that, a failed save never leaves a half-written profile behind.
- **Not drawn:** any other error, such as the database being unreachable, returns `500 "Something went wrong. Please try again."`.

The load flow works the same way. On page open, `GET /api/profile` checks the session with `findSession`, reads the row with `findSettings` (`SELECT user_profiles`), and returns `200 profileResponse(session, settings)`, or 401/500 on failure.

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

Notation (Chen):
- **Rectangles** are entities, which are the tables in `server/tables.sql`.
- **Diamonds** are relationships.
- **Stadium shapes** are attributes. Only the key attributes are drawn, to keep the layout readable.

How to read the cardinality labels: each number sits on the line between a relationship and an entity, and gives how many of that entity take part. Read users —1— signs in with —N— sessions as "one user signs in with N sessions, and each session belongs to exactly one user." In lecture terms, that is a 1-to-N relationship. Read users —1— has —1— user_profiles as "each user has at most one profile, and each profile belongs to exactly one user." That is a 1-to-1 relationship in which the profile is optional, because a user has no `user_profiles` row until their first save.

The other attributes are:
- **users:** `email`, `password_hash` (scrypt `salt:hash`), `created_at`
- **sessions:** `created_at`, `expires_at`
- **user_profiles:** `display_name`, `username`, `bio`, `visibility` (`public` or `friends`), `email_notifications`, `area`

This diagram shows the persistent data model behind both earlier diagrams. Each successful signup or login adds a `sessions` row. Its random 64-character `token` is the value of the `access_token` cookie. Because `user_profiles.user_id` is both the primary key and a foreign key, a user can have at most one profile. That row is created the first time `saveSettings` runs, and until then `GET /api/profile` returns default settings.

The constraints that shape the system's behavior:
- **`username` is `UNIQUE`.** Saving a username that another user already has makes MySQL return `ER_DUP_ENTRY`, which the server turns into the 409 "That username is unavailable." shown in the sequence diagram. (`users.email` is also `UNIQUE`, which is why signing up twice returns 409 "User already registered".)
- **`ON DELETE CASCADE` on both `user_id` foreign keys.** Deleting a user also deletes that user's sessions and profile, so no orphaned rows are left behind.
- **`expires_at` = now + 7 days.** `startSession` in `server/app.js` sets it using `SESSION_DAYS = 7`. `requireSession` rejects a session once `expires_at` has passed, which is the "no valid session" 401 branch.
