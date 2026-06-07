const axios = require('axios');
const db = require('../db/database');

const STRAVA_API_URL = 'https://www.strava.com/api/v3';
const PAGE_SIZE = 200;

// ---------------------------------------------------------------------------
// Prepared statements
// ---------------------------------------------------------------------------

const upsertAthleteStmt = db.prepare(`
    INSERT INTO athletes (id, username, firstname, lastname, city, state, country, sex, profile_url, updated_at)
    VALUES (@id, @username, @firstname, @lastname, @city, @state, @country, @sex, @profile_url, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET
        username    = excluded.username,
        firstname   = excluded.firstname,
        lastname    = excluded.lastname,
        city        = excluded.city,
        state       = excluded.state,
        country     = excluded.country,
        sex         = excluded.sex,
        profile_url = excluded.profile_url,
        updated_at  = datetime('now')
`);

const upsertActivity = db.prepare(`
    INSERT INTO activities (
        id, athlete_id, external_id, upload_id, resource_state,
        name, type, sport_type, workout_type,
        start_date, start_date_local, timezone, utc_offset,
        start_latlng, end_latlng, location_city, location_state, location_country,
        distance, moving_time, elapsed_time, total_elevation_gain,
        average_speed, max_speed, average_cadence,
        average_watts, weighted_average_watts, max_watts, kilojoules, device_watts,
        has_heartrate, average_heartrate, max_heartrate,
        achievement_count, pr_count, kudos_count, comment_count,
        athlete_count, photo_count, total_photo_count, has_kudoed, suffer_score,
        gear_id, device_name,
        trainer, commute, manual, private, flagged, from_accepted_tag,
        map_id, map_summary_polyline,
        raw_json, synced_at
    ) VALUES (
        @id, @athlete_id, @external_id, @upload_id, @resource_state,
        @name, @type, @sport_type, @workout_type,
        @start_date, @start_date_local, @timezone, @utc_offset,
        @start_latlng, @end_latlng, @location_city, @location_state, @location_country,
        @distance, @moving_time, @elapsed_time, @total_elevation_gain,
        @average_speed, @max_speed, @average_cadence,
        @average_watts, @weighted_average_watts, @max_watts, @kilojoules, @device_watts,
        @has_heartrate, @average_heartrate, @max_heartrate,
        @achievement_count, @pr_count, @kudos_count, @comment_count,
        @athlete_count, @photo_count, @total_photo_count, @has_kudoed, @suffer_score,
        @gear_id, @device_name,
        @trainer, @commute, @manual, @private, @flagged, @from_accepted_tag,
        @map_id, @map_summary_polyline,
        @raw_json, datetime('now')
    )
    ON CONFLICT(id) DO UPDATE SET
        name                  = excluded.name,
        type                  = excluded.type,
        sport_type            = excluded.sport_type,
        workout_type          = excluded.workout_type,
        start_date            = excluded.start_date,
        start_date_local      = excluded.start_date_local,
        timezone              = excluded.timezone,
        utc_offset            = excluded.utc_offset,
        start_latlng          = excluded.start_latlng,
        end_latlng            = excluded.end_latlng,
        location_city         = excluded.location_city,
        location_state        = excluded.location_state,
        location_country      = excluded.location_country,
        distance              = excluded.distance,
        moving_time           = excluded.moving_time,
        elapsed_time          = excluded.elapsed_time,
        total_elevation_gain  = excluded.total_elevation_gain,
        average_speed         = excluded.average_speed,
        max_speed             = excluded.max_speed,
        average_cadence       = excluded.average_cadence,
        average_watts         = excluded.average_watts,
        weighted_average_watts= excluded.weighted_average_watts,
        max_watts             = excluded.max_watts,
        kilojoules            = excluded.kilojoules,
        device_watts          = excluded.device_watts,
        has_heartrate         = excluded.has_heartrate,
        average_heartrate     = excluded.average_heartrate,
        max_heartrate         = excluded.max_heartrate,
        achievement_count     = excluded.achievement_count,
        pr_count              = excluded.pr_count,
        kudos_count           = excluded.kudos_count,
        comment_count         = excluded.comment_count,
        athlete_count         = excluded.athlete_count,
        photo_count           = excluded.photo_count,
        total_photo_count     = excluded.total_photo_count,
        has_kudoed            = excluded.has_kudoed,
        suffer_score          = excluded.suffer_score,
        gear_id               = excluded.gear_id,
        device_name           = excluded.device_name,
        trainer               = excluded.trainer,
        commute               = excluded.commute,
        manual                = excluded.manual,
        private               = excluded.private,
        flagged               = excluded.flagged,
        from_accepted_tag     = excluded.from_accepted_tag,
        map_id                = excluded.map_id,
        map_summary_polyline  = excluded.map_summary_polyline,
        raw_json              = excluded.raw_json,
        synced_at             = datetime('now')
`);

const upsertMany = db.transaction((activities) => {
    for (const activity of activities) {
        upsertActivity.run(activity);
    }
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function bool(v) {
    if (v === null || v === undefined) return null;
    return v ? 1 : 0;
}

function latlng(arr) {
    if (!arr || !arr.length) return null;
    return JSON.stringify(arr);
}

/**
 * Maps a raw Strava API activity object to a flat DB row.
 */
function mapActivity(a) {
    return {
        id:                    a.id,
        athlete_id:            a.athlete ? a.athlete.id : null,
        external_id:           a.external_id ?? null,
        upload_id:             a.upload_id ?? null,
        resource_state:        a.resource_state ?? null,

        name:                  a.name ?? null,
        type:                  a.type ?? null,
        sport_type:            a.sport_type ?? null,
        workout_type:          a.workout_type ?? null,

        start_date:            a.start_date ?? null,
        start_date_local:      a.start_date_local ?? null,
        timezone:              a.timezone ?? null,
        utc_offset:            a.utc_offset ?? null,

        start_latlng:          latlng(a.start_latlng),
        end_latlng:            latlng(a.end_latlng),
        location_city:         a.location_city ?? null,
        location_state:        a.location_state ?? null,
        location_country:      a.location_country ?? null,

        distance:              a.distance ?? null,
        moving_time:           a.moving_time ?? null,
        elapsed_time:          a.elapsed_time ?? null,
        total_elevation_gain:  a.total_elevation_gain ?? null,

        average_speed:         a.average_speed ?? null,
        max_speed:             a.max_speed ?? null,
        average_cadence:       a.average_cadence ?? null,
        average_watts:         a.average_watts ?? null,
        weighted_average_watts:a.weighted_average_watts ?? null,
        max_watts:             a.max_watts ?? null,
        kilojoules:            a.kilojoules ?? null,
        device_watts:          bool(a.device_watts),

        has_heartrate:         bool(a.has_heartrate),
        average_heartrate:     a.average_heartrate ?? null,
        max_heartrate:         a.max_heartrate ?? null,

        achievement_count:     a.achievement_count ?? null,
        pr_count:              a.pr_count ?? null,
        kudos_count:           a.kudos_count ?? null,
        comment_count:         a.comment_count ?? null,
        athlete_count:         a.athlete_count ?? null,
        photo_count:           a.photo_count ?? null,
        total_photo_count:     a.total_photo_count ?? null,
        has_kudoed:            bool(a.has_kudoed),
        suffer_score:          a.suffer_score ?? null,

        gear_id:               a.gear_id ?? null,
        device_name:           a.device_name ?? null,

        trainer:               bool(a.trainer),
        commute:               bool(a.commute),
        manual:                bool(a.manual),
        private:               bool(a.private),
        flagged:               bool(a.flagged),
        from_accepted_tag:     bool(a.from_accepted_tag),

        map_id:                a.map ? a.map.id : null,
        map_summary_polyline:  a.map ? a.map.summary_polyline : null,

        raw_json:              JSON.stringify(a),
    };
}

// ---------------------------------------------------------------------------
// Athlete
// ---------------------------------------------------------------------------

/**
 * Persist a Strava athlete object to the athletes table.
 * @param {Object} athlete  Raw athlete object from Strava OAuth response
 */
exports.upsertAthlete = (athlete) => {
    upsertAthleteStmt.run({
        id:          athlete.id,
        username:    athlete.username ?? null,
        firstname:   athlete.firstname ?? null,
        lastname:    athlete.lastname ?? null,
        city:        athlete.city ?? null,
        state:       athlete.state ?? null,
        country:     athlete.country ?? null,
        sex:         athlete.sex ?? null,
        profile_url: athlete.profile ?? null,
    });
};

// ---------------------------------------------------------------------------
// Sync
// ---------------------------------------------------------------------------

/**
 * Sync activities from Strava into the local SQLite database.
 *
 * Incremental by default: finds the latest start_date already stored and only
 * fetches newer activities. Pass `options.fullSync = true` to re-fetch all.
 *
 * @param {string} accessToken
 * @param {Object} [options]
 * @param {number}  [options.athleteId]   Strava athlete id (used in sync_log)
 * @param {boolean} [options.fullSync=false]
 * @param {number}  [options.before]      epoch upper bound
 * @param {number}  [options.after]       epoch lower bound
 * @returns {Promise<{ inserted: number, pages: number }>}
 */
exports.syncActivities = async (accessToken, options = {}) => {
    const { fullSync = false, athleteId = null } = options;

    const syncType = fullSync ? 'full' : 'incremental';
    let logId = null;
    if (athleteId) {
        const info = db.prepare(`
            INSERT INTO sync_log (athlete_id, sync_type) VALUES (?, ?)
        `).run(athleteId, syncType);
        logId = info.lastInsertRowid;
    }

    let afterTs = options.after ?? null;
    const beforeTs = options.before ?? null;

    try {
        if (!fullSync && afterTs === null) {
            const latest = db
                .prepare(`SELECT MAX(start_date) AS max_date FROM activities WHERE athlete_id = ?`)
                .get(athleteId);
            if (latest && latest.max_date) {
                afterTs = Math.floor(new Date(latest.max_date).getTime() / 1000);
                console.log(`Incremental sync: fetching after ${new Date(afterTs * 1000).toISOString()}`);
            } else {
                console.log('No existing activities – performing full sync');
            }
        }

        let page = 1;
        let totalInserted = 0;
        let totalPages = 0;

        while (true) {
            const params = { page, per_page: PAGE_SIZE };
            if (afterTs !== null)  params.after  = afterTs;
            if (beforeTs !== null) params.before = beforeTs;

            console.log(`Fetching activities page ${page}…`);
            let batch;
            try {
                const response = await axios.get(`${STRAVA_API_URL}/athlete/activities`, {
                    headers: { Authorization: `Bearer ${accessToken}` },
                    params,
                });
                batch = response.data;
            } catch (err) {
                console.error(`Error fetching page ${page}:`, err.response ? err.response.data : err.message);
                throw err;
            }

            if (!batch || batch.length === 0) break;

            const rows = batch.map(mapActivity);
            upsertMany(rows);
            totalInserted += rows.length;
            totalPages += 1;

            console.log(`Page ${page}: stored ${rows.length} activities (total: ${totalInserted})`);

            if (batch.length < PAGE_SIZE) break;
            page += 1;
        }

        if (logId) {
            db.prepare(`
                UPDATE sync_log
                SET activities_count = ?, pages = ?, completed_at = datetime('now')
                WHERE id = ?
            `).run(totalInserted, totalPages, logId);
        }

        console.log(`Sync complete – pages: ${totalPages}, upserted: ${totalInserted}`);
        return { inserted: totalInserted, pages: totalPages };
    } catch (err) {
        if (logId) {
            db.prepare(`
                UPDATE sync_log SET error = ?, completed_at = datetime('now') WHERE id = ?
            `).run(err.message, logId);
        }
        throw err;
    }
};

// ---------------------------------------------------------------------------
// DB queries
// ---------------------------------------------------------------------------

/**
 * Retrieve activities from the local database.
 *
 * @param {Object} [filters]
 * @param {string}  [filters.type]        e.g. 'Run'
 * @param {string}  [filters.sport_type]  e.g. 'TrailRun'
 * @param {number}  [filters.after]       epoch seconds
 * @param {number}  [filters.before]      epoch seconds
 * @param {number}  [filters.limit]
 * @returns {Array}
 */
exports.getActivities = (filters = {}, athleteId) => {
    const conditions = ['athlete_id = @athleteId'];
    const params = { athleteId };

    if (filters.type) {
        conditions.push('type = @type');
        params.type = filters.type;
    }
    if (filters.sport_type) {
        conditions.push('sport_type = @sport_type');
        params.sport_type = filters.sport_type;
    }
    if (filters.after) {
        conditions.push("start_date >= datetime(@after, 'unixepoch')");
        params.after = filters.after;
    }
    if (filters.before) {
        conditions.push("start_date <= datetime(@before, 'unixepoch')");
        params.before = filters.before;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit  = parseInt(filters.limit, 10) || 50;
    const offset = parseInt(filters.offset, 10) || 0;

    return db.prepare(
        `SELECT * FROM activities ${where} ORDER BY start_date DESC LIMIT ${limit} OFFSET ${offset}`
    ).all(params);
};

exports.countActivities = (filters = {}, athleteId) => {
    const conditions = ['athlete_id = @athleteId'];
    const params = { athleteId };

    if (filters.type) {
        conditions.push('type = @type');
        params.type = filters.type;
    }
    if (filters.sport_type) {
        conditions.push('sport_type = @sport_type');
        params.sport_type = filters.sport_type;
    }
    if (filters.after) {
        conditions.push("start_date >= datetime(@after, 'unixepoch')");
        params.after = filters.after;
    }
    if (filters.before) {
        conditions.push("start_date <= datetime(@before, 'unixepoch')");
        params.before = filters.before;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return db.prepare(`SELECT COUNT(*) AS count FROM activities ${where}`).get(params).count;
};

exports.getActivityById = (id, athleteId) => {
    return db.prepare('SELECT * FROM activities WHERE id = ? AND athlete_id = ?').get(id, athleteId);
};

/**
 * Summary stats for the sync page.
 */
exports.getSyncStats = (athleteId) => {
    const total = db.prepare('SELECT COUNT(*) AS count FROM activities WHERE athlete_id = ?').get(athleteId).count;
    const newest = db.prepare('SELECT MAX(start_date) AS d FROM activities WHERE athlete_id = ?').get(athleteId).d;
    const oldest = db.prepare('SELECT MIN(start_date) AS d FROM activities WHERE athlete_id = ?').get(athleteId).d;
    const lastSync = db.prepare('SELECT MAX(synced_at) AS d FROM activities WHERE athlete_id = ?').get(athleteId).d;
    const byType = db.prepare(
        `SELECT COALESCE(sport_type, type, 'Unknown') AS label, COUNT(*) AS count
         FROM activities WHERE athlete_id = ? GROUP BY label ORDER BY count DESC`
    ).all(athleteId);
    return { total, newest, oldest, lastSync, byType };
};
