const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, '../../data');
const DB_PATH = path.join(DB_DIR, 'strava.db');

if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
    -- Strava athlete profiles (upserted on every OAuth login)
    CREATE TABLE IF NOT EXISTS athletes (
        id          INTEGER PRIMARY KEY,
        username    TEXT,
        firstname   TEXT,
        lastname    TEXT,
        city        TEXT,
        state       TEXT,
        country     TEXT,
        sex         TEXT,
        profile_url TEXT,
        created_at  TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- One row per Strava activity; upserted on every sync
    CREATE TABLE IF NOT EXISTS activities (
        -- identity
        id                      INTEGER PRIMARY KEY,
        athlete_id              INTEGER NOT NULL,
        external_id             TEXT,
        upload_id               INTEGER,
        resource_state          INTEGER,

        -- basic info
        name                    TEXT NOT NULL,
        type                    TEXT,
        sport_type              TEXT,
        workout_type            INTEGER,

        -- timing
        start_date              TEXT NOT NULL,
        start_date_local        TEXT,
        timezone                TEXT,
        utc_offset              REAL,

        -- location
        start_latlng            TEXT,
        end_latlng              TEXT,
        location_city           TEXT,
        location_state          TEXT,
        location_country        TEXT,

        -- distance / duration
        distance                REAL,
        moving_time             INTEGER,
        elapsed_time            INTEGER,
        total_elevation_gain    REAL,

        -- speed
        average_speed           REAL,
        max_speed               REAL,

        -- cadence
        average_cadence         REAL,

        -- power
        average_watts           REAL,
        weighted_average_watts  INTEGER,
        max_watts               INTEGER,
        kilojoules              REAL,
        device_watts            INTEGER,

        -- heart rate
        has_heartrate           INTEGER,
        average_heartrate       REAL,
        max_heartrate           REAL,

        -- social
        achievement_count       INTEGER,
        pr_count                INTEGER,
        kudos_count             INTEGER,
        comment_count           INTEGER,
        athlete_count           INTEGER,
        photo_count             INTEGER,
        total_photo_count       INTEGER,
        has_kudoed              INTEGER,
        suffer_score            REAL,

        -- gear / device
        gear_id                 TEXT,
        device_name             TEXT,

        -- flags
        trainer                 INTEGER,
        commute                 INTEGER,
        manual                  INTEGER,
        private                 INTEGER,
        flagged                 INTEGER,
        from_accepted_tag       INTEGER,

        -- map
        map_id                  TEXT,
        map_summary_polyline    TEXT,

        -- sync metadata
        raw_json                TEXT,
        synced_at               TEXT NOT NULL DEFAULT (datetime('now')),

        FOREIGN KEY (athlete_id) REFERENCES athletes(id)
    );

    -- One row per sync operation for audit / display
    CREATE TABLE IF NOT EXISTS sync_log (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        athlete_id       INTEGER NOT NULL,
        sync_type        TEXT NOT NULL CHECK (sync_type IN ('incremental', 'full')),
        activities_count INTEGER NOT NULL DEFAULT 0,
        pages            INTEGER NOT NULL DEFAULT 0,
        started_at       TEXT NOT NULL DEFAULT (datetime('now')),
        completed_at     TEXT,
        error            TEXT,

        FOREIGN KEY (athlete_id) REFERENCES athletes(id)
    );

    CREATE INDEX IF NOT EXISTS idx_activities_athlete_start_date ON activities(athlete_id, start_date);
    CREATE INDEX IF NOT EXISTS idx_activities_sport_type ON activities(sport_type);
    CREATE INDEX IF NOT EXISTS idx_sync_log_athlete_id   ON sync_log(athlete_id);
`);

module.exports = db;
