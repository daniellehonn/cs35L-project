# ThreadMap - A CS35L Project
## About

ThreadMap helps you find clothing and thrift stores around LA, explore them on a map, and leave ratings & reviews. Built by students, powered by deadlines, caffeine, SEbook tutorials, random YouTube videos, and remembering how to do something from that one project you did a year ago but never finished, launching Never!

Created by Angelique Masequesmay ([@angeliquemasequesmay](https://github.com/angeliquemasequesmay)), Cherry Ni ([@cherrynii](https://github.com/cherrynii)), Danielle Hon ([@daniellehonn](https://github.com/daniellehonn)), Juan Ventura-Romero ([@Juan-V-Tech](https://github.com/Juan-V-Tech)), & Sophia Wang ([@sophiawang705](https://github.com/sophiawang705)).

### Features

- **Explore map** — Browse stores from different categories across LA on an interactive map. Pins group stores into clusters, and picking a store from the list jumps to its pin.
- **Store directory & search** — Search stores by name, neighborhood, category, or style, filter by category, scroll our catalog, & click **Show more stores** to see more.
- **Store details** — Store have their own pages with the address, hours, & additional information.
- **Ratings** — Signed-in users can rate stores 1 to 5 stars, see the average rating, & the number of ratings. Ratings can be updated if you ever change your mind.
- **Reviews** — Signed-in users can write one review per store (up to 2,000 characters), and everyone can read them.
- **Accounts** — Sign up, log in, & log out.
- **Profiles** — Set a display name, username, bio, upload your profile picture, and choose whether your profile is Public or Friends only.
- **People search** — Signed-in users can find other users by username or display name. Friends-only profiles show only their username, and their display name can't be searched.
- **Real store data** — Stores come from Geoapify (OpenStreetMap data), imported into our own MySQL database.

## Table of Contents

- [About](#about)
- [Run Locally](#run-locally)
  - [Windows](#windows)
  - [macOS](#macos)
  - [Linux](#linux)
- [Running Tests](#running-tests)
- [Architecture](#architecture)
- [Alternative Database Setup](#alternative-database-setup)
- [Store Data](#store-data)
- [Security](#security)

## Run Locally

<a id="windows"></a>

### Windows (Docker using WSL) — Tested & Verified by Juan Ventura-Romero :3 (@Juan-V-Tech)

Tested with Windows PowerShell 5.1 (running in VS Code's terminal), Node.js 22.15.1, & MySQL 8.4!

**Requirements — What you need!**

- Node.js 22.15.1 or newer, npm, Docker Desktop, & of course a local copy of the repository!
- **Optionally (but for the full experience)**: a Geoapify API key if you want to load stores and try reviews, ratings, & store details.

#### 1. Get everything ready

Open Docker Desktop to start the engine. Then open PowerShell in your repo folder & run the commands below from there.

```powershell
node --version
npm.cmd ci
docker version --format '{{.Server.Version}}'
docker pull mysql:8.4
```

The Docker version command should print a server version. If you get an engine connection error, check that your Docker Desktop engine is running.

#### 2. Start MySQL

Run the following **once** to create your local database container.

```powershell
docker run --detach --name threadmap-mysql `
  --publish 127.0.0.1:3307:3306 `
  --env MYSQL_DATABASE=cs35l_project `
  --env MYSQL_RANDOM_ROOT_PASSWORD=yes `
  --env MYSQL_ROOT_HOST=localhost `
  --volume threadmap-mysql-data:/var/lib/mysql `
  --mount "type=bind,source=$($PWD.Path)\server\tables.sql,target=/docker-entrypoint-initdb.d/01-tables.sql,readonly" `
  mysql:8.4

docker logs threadmap-mysql
```

This loads the tables from `server/tables.sql` on the first startup. MySQL uses port `3306` inside Docker, and your app will connect through port `3307` on Windows. The volume keeps your data for next time.

Wait until the logs say MySQL is ready for connections on port `3306`. You can run the logs command again if it's still starting.

Find the line that starts with `GENERATED ROOT PASSWORD:` and keep that password somewhere safe as you will need it for the next step.

#### 3. Make the app's database account

```powershell
docker exec -it threadmap-mysql mysql -u root -p
```

Paste the generated root password when prompted. Nothing will show up when you paste it for security reasons, so just hit Enter!

At the `mysql>` prompt, run the following SQL below. Replace `CHOOSE_A_LOCAL_PASSWORD` with your own password. Save/Remember it somewhere so you can use it in the next step.

```sql
CREATE USER 'cs35l_app'@'%' IDENTIFIED BY 'CHOOSE_A_LOCAL_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE ON cs35l_project.* TO 'cs35l_app'@'%';
SHOW TABLES FROM cs35l_project;
EXIT;
```

You should see the seven tables below:

```text
ratings
reviews
sessions
stores
user_avatars
user_profiles
users
```

The app will use `cs35l_app` to read and save data.

#### 4. Set up your local settings

If you already have `.env.local` skip these commands, otherwise run:

```powershell
Copy-Item .env.example .env.local
notepad.exe .env.local
```

This will copy the `.env.example` and open the new `.env.local` in Notepad for you to edit.

Edit the `.env.local` like this, using that password you just chose.

```dotenv
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=cs35l_app
MYSQL_PASSWORD=CHOOSE_A_LOCAL_PASSWORD
MYSQL_DATABASE=cs35l_project

GEOAPIFY_API_KEY=
```

**Save the file!** You can leave the Geoapify key blank for now. `.env.local` is ignored by Git, thanks to our `.gitignore`.

#### 5. Run the app!

In one PowerShell window, start the API.

```powershell
npm run dev:server
```

Open a second PowerShell window in the same repo folder and start the frontend.

```powershell
npm run dev
```

Keep both windows open, then **Ctrl+click** the link Vite provides. Assuming port 5173 is available, this will be [http://localhost:5173](http://localhost:5173).

Try signing up, adding a bio, & uploading a profile picture! Feel free to log out, refresh page, all your changes will be safe! Make a couple accounts even.

**Note** You can use a fake email, a test password (yes, "password" is fine, I don't judge), & make multiple accounts with different emails! Your account and profile data are stored in your local MySQL database, and the app won't send you any account emails.

The store list starts empty. Opening `/api/stores` on your Vite URL should show `[]` until you import some stores in the next optional **but extremely cool and recommended** step.

#### 6. Load stores (optional)

If you don't already have one, make an account at [Geoapify](https://myprojects.geoapify.com/). Then create a project & copy its API key into `GEOAPIFY_API_KEY` in `.env.local`. Save the file, then open a third PowerShell window in the repo folder.

```powershell
npm run import:stores
```

**This may take a while!** You'll see progress as it loads the store details, followed by `Imported ... stores`. My local run imported 278 stores, but your mileage may vary.

Refresh the app and check out the store cards, map pins, & detail pages. You can also try leaving a rating and review while signed in. This is a fun way to test multiple accounts. See if you can find one account's review while signed into another! Review bomb that one thrift store you think is overpriced!

For more on the import, see [Store data](#store-data).

#### 7. Stop & come back later

Press **Ctrl+C** in both app windows, then stop the database.

```powershell
docker stop threadmap-mysql
```

Next time, open Docker Desktop and start the existing container.

```powershell
docker start threadmap-mysql
```

Then run the two commands from step 5 again. Your account, profile, & imported stores will still be there!

Thank you for trying out ThreadMap, launching Never!

<a id="macos"></a>

### macOS (Docker Desktop)

Written for Terminal (zsh, the macOS default), Node.js 22.15.1, & MySQL 8.4!

**Requirements — What you need!**

- Node.js 22.15.1 or newer, npm, Docker Desktop for Mac, & of course a local copy of the repository!
- **Optionally (but for the full experience)**: a Geoapify API key if you want to load stores and try reviews, ratings, & store details.

#### 1. Get everything ready

Open Docker Desktop to start the engine. Then open Terminal in your repo folder & run the commands below from there.

```bash
node --version
npm ci
docker version --format '{{.Server.Version}}'
docker pull mysql:8.4
```

The Docker version command should print a server version. If you get `Cannot connect to the Docker daemon`, check that your Docker Desktop engine is running.

#### 2. Start MySQL

Run the following **once** to create your local database container.

```bash
docker run --detach --name threadmap-mysql \
  --publish 127.0.0.1:3307:3306 \
  --env MYSQL_DATABASE=cs35l_project \
  --env MYSQL_RANDOM_ROOT_PASSWORD=yes \
  --env MYSQL_ROOT_HOST=localhost \
  --volume threadmap-mysql-data:/var/lib/mysql \
  --mount "type=bind,source=$PWD/server/tables.sql,target=/docker-entrypoint-initdb.d/01-tables.sql,readonly" \
  mysql:8.4

docker logs threadmap-mysql
```

This loads the tables from `server/tables.sql` on the first startup. MySQL uses port `3306` inside Docker, and your app will connect through port `3307` on your Mac. The volume keeps your data for next time.

Wait until the logs say MySQL is ready for connections on port `3306`. You can run the logs command again if it's still starting.

Find the line that starts with `GENERATED ROOT PASSWORD:` and keep that password somewhere safe as you will need it for the next step.

#### 3. Make the app's database account

```bash
docker exec -it threadmap-mysql mysql -u root -p
```

Paste the generated root password when prompted. Nothing will show up when you paste it for security reasons, so just hit Enter!

At the `mysql>` prompt, run the following SQL below. Replace `CHOOSE_A_LOCAL_PASSWORD` with your own password. Save/Remember it somewhere so you can use it in the next step.

```sql
CREATE USER 'cs35l_app'@'%' IDENTIFIED BY 'CHOOSE_A_LOCAL_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE ON cs35l_project.* TO 'cs35l_app'@'%';
SHOW TABLES FROM cs35l_project;
EXIT;
```

You should see the seven tables below:

```text
ratings
reviews
sessions
stores
user_avatars
user_profiles
users
```

The app will use `cs35l_app` to read and save data.

#### 4. Set up your local settings

If you already have `.env.local` skip these commands, otherwise run:

```bash
cp .env.example .env.local
open -e .env.local
```

This will copy the `.env.example` and open the new `.env.local` in TextEdit for you to edit.

Edit the `.env.local` like this, using that password you just chose.

```dotenv
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3307
MYSQL_USER=cs35l_app
MYSQL_PASSWORD=CHOOSE_A_LOCAL_PASSWORD
MYSQL_DATABASE=cs35l_project

GEOAPIFY_API_KEY=
```

**Save the file!** You can leave the Geoapify key blank for now. `.env.local` is ignored by Git, thanks to our `.gitignore`.

#### 5. Run the app!

In one Terminal window, start the API.

```bash
npm run dev:server
```

Open a second Terminal window (**Cmd+T** opens a new tab) in the same repo folder and start the frontend.

```bash
npm run dev
```

Keep both windows open, then **Cmd+click** the link Vite provides. Assuming port 5173 is available, this will be [http://localhost:5173](http://localhost:5173).

Try signing up, adding a bio, & uploading a profile picture! Feel free to log out, refresh page, all your changes will be safe! Make a couple accounts even.

**Note** You can use a fake email, a test password (yes, "password" is fine, I don't judge), & make multiple accounts with different emails! Your account and profile data are stored in your local MySQL database, and the app won't send you any account emails.

The store list starts empty. Opening `/api/stores` on your Vite URL should show `[]` until you import some stores in the next optional **but extremely cool and recommended** step.

#### 6. Load stores (optional)

If you don't already have one, make an account at [Geoapify](https://myprojects.geoapify.com/). Then create a project & copy its API key into `GEOAPIFY_API_KEY` in `.env.local`. Save the file, then open a third Terminal window in the repo folder.

```bash
npm run import:stores
```

**This may take a while!** You'll see progress as it loads the store details, followed by `Imported ... stores`. My local run imported 278 stores, but your mileage may vary.

Refresh the app and check out the store cards, map pins, & detail pages. You can also try leaving a rating and review while signed in. This is a fun way to test multiple accounts. See if you can find one account's review while signed into another! Review bomb that one thrift store you think is overpriced!

For more on the import, see [Store data](#store-data).

#### 7. Stop & come back later

Press **Ctrl+C** in both app windows, then stop the database.

```bash
docker stop threadmap-mysql
```

Next time, open Docker Desktop and start the existing container.

```bash
docker start threadmap-mysql
```

Then run the two commands from step 5 again. Your account, profile, & imported stores will still be there!

Thank you for trying out ThreadMap, launching Never!

<a id="linux"></a>

### Linux — Not Tested!

The Linux setup is roughly the same as the [macOS steps](#macos), using any terminal (bash or zsh). The differences:

- **Docker:** Install Docker Engine (or Docker Desktop for Linux) and start it with:

  ```bash
  sudo systemctl start docker
  ```

  If `docker` commands give a permission error, put `sudo` in front of them, or add yourself to the `docker` group with `sudo usermod -aG docker $USER` and then log out & back in.
- **Node.js:** Your distro's package may be too old. Install Node.js 22.15.1 or newer from [nodejs.org](https://nodejs.org/) or with [nvm](https://github.com/nvm-sh/nvm), then check with `node --version`.
- **Step 4:** Open the settings file with `nano .env.local` (or any editor) instead of `open -e .env.local`. In nano, press **Ctrl+O** then **Enter** to save, and **Ctrl+X** to exit.
- **Step 5:** Open a new terminal tab with **Ctrl+Shift+T**, and **Ctrl+click** the link Vite prints.
- **Fedora/RHEL (SELinux):** If MySQL starts with no tables, replace the `--mount` line in step 2 with:

  ```bash
  --volume "$PWD/server/tables.sql:/docker-entrypoint-initdb.d/01-tables.sql:ro,z" \
  ```

  Then remove the container & volume with `docker rm -f threadmap-mysql && docker volume rm threadmap-mysql-data`, and run step 2 again.
- **Running tests:** Use `npx playwright install --with-deps chromium` so Playwright also installs the system libraries Chromium needs. It might ask you for your `sudo` password.

## Running Tests

Install the test browser once:

```bash
npx playwright install chromium
```

**Browser & unit tests** (no database needed, the API is mocked):

```bash
npm test
```

**MySQL & full-stack e2e tests** need a separate test database. The tests refuse to run against anything other than `cs35l_profile_test`, and they create the tables themselves, so the test user needs full rights on that database. With the `threadmap-mysql` container running, open `docker exec -it threadmap-mysql mysql -u root -p` and run:

```sql
CREATE DATABASE IF NOT EXISTS cs35l_profile_test;
CREATE USER IF NOT EXISTS 'profile_test'@'%' IDENTIFIED BY 'profile_test_password';
GRANT ALL ON cs35l_profile_test.* TO 'profile_test'@'%';
EXIT;
```

Using MySQL installed directly (no Docker)? Run the same SQL from `mysql -u root -p`, and use `MYSQL_HOST=localhost` & `MYSQL_PORT=3306` in the commands below.

Then set the test settings in your terminal & run the tests:

```powershell
# Windows PowerShell
$env:MYSQL_HOST="127.0.0.1"; $env:MYSQL_PORT="3307"; $env:MYSQL_DATABASE="cs35l_profile_test"
$env:MYSQL_USER="profile_test"; $env:MYSQL_PASSWORD="profile_test_password"
npm run test:mysql
```

```bash
# macOS / Linux
MYSQL_HOST=127.0.0.1 MYSQL_PORT=3307 MYSQL_DATABASE=cs35l_profile_test \
MYSQL_USER=profile_test MYSQL_PASSWORD=profile_test_password npm run test:mysql
```

GitHub Actions runs both suites on every push (`.github/workflows/tests.yml`).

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
| HTTP API (proxy) | Auth: `POST /api/signup`, `POST /api/login`, `POST /api/logout`<br/>Profile: `GET`/`PUT /api/profile`, `GET`/`PUT`/`DELETE /api/profile/avatar`<br/>Stores: `GET /api/stores`, `GET /api/stores/:id`<br/>Ratings and reviews: `GET`/`PUT /api/stores/:id/rating`, `GET`/`POST /api/stores/:id/reviews`<br/>People: `GET /api/people/search`, `GET /api/people/avatar` | Vite Dev Server | React App |
| HTTP API (Express) | the same sixteen endpoints, forwarded unchanged | Express API Server | Vite Dev Server |
| SQL (mysql2 pool) | `SELECT`/`INSERT`/`UPDATE`/`DELETE`; `START TRANSACTION`/`COMMIT`/`ROLLBACK` | MySQL Database | Express API Server (reads every table, writes all but `stores`), Store Importer (writes `stores`) |
| Map tiles | `GET https://tile.openstreetmap.org/{z}/{x}/{y}.png` | OpenStreetMap | React App |
| Places API | Geoapify Places and Place Details | Geoapify | Store Importer |

How to read it: each circle is an interface, a solid line joins it to the component that provides it, and a dashed `requires` arrow comes from the component that uses it (Mermaid has no ball-and-socket shapes). `«external»` marks services outside the project.

- The React App reaches our server only through the sixteen HTTP endpoints.
- Which page calls which endpoint:
  - on startup, to show the signed-in user in the header: `GET /api/profile`, plus `GET /api/profile/avatar` for the picture
  - `/` and `/stores`: `GET /api/stores`
  - `/stores/:storeId`: `GET /api/stores/:id`, `GET`/`PUT /api/stores/:id/rating`, `GET`/`POST /api/stores/:id/reviews`
  - `/people` (when signed in): `GET /api/people/search`, plus `GET /api/people/avatar` for each result's picture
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
- If a profile's `visibility` is `friends`, People search hides its display name and won't match on it.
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

## Alternative Database Setup

This is for MySQL installations if you don't want to use Docker. Skip this if you followed the Docker steps above. Run these commands from the repo folder, and keep `MYSQL_HOST=localhost` & `MYSQL_PORT=3306` from `.env.example` in your `.env.local`.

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
- Every store gets a Place Details call (4 at a time, retrying when rate-limited). The number of stores and credits used depends on what Geoapify returns, and the import can take several minutes.
- Each run updates existing stores in place (keeping their ids), adds new ones and removes ones Geoapify no longer returns, all in one transaction.
- If Geoapify returns no stores, the import stops and the existing stores are kept.
- `GET /api/stores` and `GET /api/stores/:id` serve the saved stores.

## Security

- Passwords aren't stored as plain text in a database. Every password is hashed with scrypt and a random salt. Logins compare hashes in constant time (`timingSafeEqual`).
- SQL injection is protected against. All values from a users reach MySQL through `?` placeholders. This stops building SQL strings
- Signing in creates a random 64-character session token, stored in the `sessions` table and checked on every request that needs an account.
- The app connects as `cs35l_app`, which can only `SELECT`, `INSERT`, `UPDATE` and `DELETE` in `cs35l_project`. It cannot drop or alter tables, and there is no fallback to root.
- `POST /api/logout` deletes the session row and clears the `access_token` cookie.
- The session cookie is `httpOnly` and `sameSite: 'lax'`. It is also marked `secure` when `NODE_ENV=production`, so once deployed it is only sent over HTTPS, while local development over plain HTTP still works.
- The `X-Powered-By: Express` header is disabled.
