# cs35L-project

## Architecture

ThreadMap is a single-page React app backed by an Express JSON API and a MySQL database. The three diagrams below show its run-time components, the stored data, and the profile-save flow.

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
    ITiles(("Map tiles"))
    OSM["«external»<br/>OpenStreetMap"]
    Importer["«component»<br/>Store Importer<br/><i>run by hand</i>"]
    IPlaces(("Places API"))
    Geo["«external»<br/>Geoapify"]

    App -. requires .-> IStatic
    App -. requires .-> IProxy
    App -. requires .-> ITiles
    IStatic --- Vite
    IProxy --- Vite
    ITiles --- OSM
    Vite -. requires .-> IHttp
    IHttp --- API
    API -. requires .-> ISql
    Importer -. requires .-> ISql
    Importer -. requires .-> IPlaces
    IPlaces --- Geo
    ISql --- DB
```

| Interface | Operations | Provided by | Required by |
|---|---|---|---|
| Static frontend | `GET /` (HTML, JS, CSS) | Vite Dev Server | React App |
| HTTP API (proxy) | Auth: `POST /api/signup`, `POST /api/login`, `POST /api/logout`<br/>Profile: `GET`/`PUT /api/profile`, `GET`/`PUT`/`DELETE /api/profile/avatar`<br/>Stores: `GET /api/stores`, `GET /api/stores/:id`<br/>Ratings and reviews: `GET`/`PUT /api/stores/:id/rating`, `GET`/`POST /api/stores/:id/reviews` | Vite Dev Server | React App |
| HTTP API (Express) | the same fourteen endpoints, forwarded unchanged | Express API Server | Vite Dev Server |
| SQL (mysql2 pool) | `SELECT`/`INSERT`/`UPDATE`/`DELETE`; `START TRANSACTION`/`COMMIT`/`ROLLBACK` | MySQL Database | Express API Server (reads every table, writes all but `stores`), Store Importer (writes `stores`) |
| Map tiles | `GET https://tile.openstreetmap.org/{z}/{x}/{y}.png` | OpenStreetMap | React App |
| Places API | Geoapify Places and Place Details | Geoapify | Store Importer |

How to read it: each circle is an interface, a solid line joins it to the component that provides it, and a dashed `requires` arrow comes from the component that uses it (Mermaid has no ball-and-socket shapes). `«external»` marks services outside the project.

- The React App reaches our server only through the fourteen HTTP endpoints.
- Which page calls which endpoint:
  - on startup, to show the signed-in user in the header: `GET /api/profile`, plus `GET /api/profile/avatar` for the picture
  - `/` and `/stores`: `GET /api/stores`
  - `/stores/:storeId`: `GET /api/stores/:id`, `GET`/`PUT /api/stores/:id/rating`, `GET`/`POST /api/stores/:id/reviews`
  - `/signup`: `POST /api/signup` or `POST /api/login`
  - `/profile`: `GET`/`PUT /api/profile`, `PUT`/`DELETE /api/profile/avatar`, `POST /api/logout`
- The map on `/` loads its tiles straight from OpenStreetMap.
- Within the app, only the Express API Server talks to MySQL.
- The Store Importer is a separate script (`npm run import:stores`). It downloads stores from Geoapify and saves them in the `stores` table. See [Store data](#store-data).
- The Vite Dev Server runs only in development, where it serves the frontend and forwards `/api` requests to Express on port 3001.

### 2. ER diagram (data view, Chen notation)

```mermaid
flowchart LR
    users_id(["id (PK)"])
    users["users"]
    signsIn{"signs in with"}
    hasProfile{"has"}
    hasAvatar{"has"}
    sessions["sessions"]
    profiles["user_profiles"]
    avatars["user_avatars"]
    sessions_token(["token (PK)"])
    sessions_userId(["user_id (FK)"])
    profiles_userId(["user_id (PK, FK)"])
    avatars_userId(["user_id (PK, FK)"])
    stores["stores"]
    stores_id(["id (PK)"])
    gives{"gives"}
    writes{"writes"}
    ratings["ratings"]
    reviews["reviews"]
    ratingFor{"for"}
    reviewAbout{"about"}
    ratings_userId(["user_id (PK, FK)"])
    ratings_storeId(["store_id (PK, FK)"])
    reviews_id(["id (PK)"])
    reviews_userId(["user_id (FK)"])
    reviews_storeId(["store_id (FK)"])

    users_id --- users
    users ---|1| signsIn
    signsIn ---|N| sessions
    users ---|1| hasProfile
    hasProfile ---|1| profiles
    users ---|1| hasAvatar
    hasAvatar ---|1| avatars
    users ---|1| gives
    gives ---|N| ratings
    ratings ---|N| ratingFor
    ratingFor ---|1| stores
    users ---|1| writes
    writes ---|N| reviews
    reviews ---|N| reviewAbout
    reviewAbout ---|1| stores
    sessions --- sessions_token
    sessions --- sessions_userId
    profiles --- profiles_userId
    avatars --- avatars_userId
    ratings --- ratings_userId
    ratings --- ratings_storeId
    reviews --- reviews_id
    reviews --- reviews_userId
    reviews --- reviews_storeId
    stores --- stores_id
```

The database has seven tables. `users` is linked to its sessions, profile and profile picture, and `ratings` and `reviews` link users to stores.

- Rectangles are tables, diamonds are relationships, and rounded shapes are attributes (only keys are shown).
- The numbers on the lines are cardinalities.
- A user has many sessions (1–N).
- A user has one profile (1–1), created in the same transaction as the account at signup.
- A user has at most one profile picture (1–1, optional), stored as an image in `user_avatars`.
- A user can rate and review many stores, and a store can have many ratings and reviews (1–N). Each user gets one rating and one review per store.
- The Store Importer fills `stores`, and the app only reads it.
- The other columns are:
  - `users`: `email`, `password_hash`, `created_at`
  - `sessions`: `created_at`, `expires_at`
  - `user_profiles`: `display_name`, `username`, `bio`, `visibility`, `email_notifications`, `area`
  - `user_avatars`: `content_type`, `image`, `updated_at`
  - `stores`: `place_id`, `name`, `categories`, `neighborhood`, `lat`, `lon`, plus address, hours, contact and other Geoapify fields
  - `ratings`: `stars` (1–5), `updated_at`
  - `reviews`: `body`, `created_at`
- `username` is `UNIQUE` (the source of the 409 when saving a profile).
- `users.email` and `stores.place_id` are also `UNIQUE`.
- A second review of the same store returns 409. A second rating replaces the first.
- Sessions expire 7 days after they're created, or are deleted on logout.
- Deleting a user deletes all of their data. Deleting a store deletes its ratings and reviews.

### 3. Sequence diagram (behavioral view): save profile settings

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
                api->>db: SELECT user_avatars WHERE user_id = ? (findAvatarVersion)
                db-->>api: version or empty
                api-->>app: 200 profileResponse(session, settings, avatarVersion)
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
- A taken username makes the `UPDATE` that sets `username` fail on its `UNIQUE` constraint (`ER_DUP_ENTRY`), so the whole transaction rolls back and the server returns 409.
- After the commit, the server looks up the profile picture so the response includes `avatarUrl`.
- Any other error returns 500 "Something went wrong. Please try again."
- Loading the page works the same way: `GET /api/profile` checks the session, reads the profile with `findSettings` and the picture with `findAvatarVersion`, and returns 200, or 401/500 on failure.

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
