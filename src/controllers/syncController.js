const stravaService = require('../services/stravaService');
const activityService = require('../services/activityService');

/**
 * GET /sync
 * Render the sync page with current DB stats.
 */
exports.getSyncPage = (req, res) => {
    const athleteId = req.session.strava.athlete.id;
    const stats = activityService.getSyncStats(athleteId);
    const result = req.query.result ? JSON.parse(req.query.result) : null;
    const syncError = req.query.error || null;

    res.render('sync', {
        title: 'Sync Activities',
        user: req.session.strava.athlete,
        stats,
        result,
        syncError,
    });
};

/**
 * POST /sync
 * Perform an incremental sync (or full sync if ?full=1) and redirect back.
 */
exports.postSync = async (req, res) => {
    try {
        const token = await stravaService.getValidToken(req.session);
        const fullSync = req.body.fullSync === '1';
        const athleteId = req.session.strava.athlete ? req.session.strava.athlete.id : null;

        const result = await activityService.syncActivities(token, { fullSync, athleteId });

        const encoded = encodeURIComponent(JSON.stringify(result));
        return res.redirect(`/sync?result=${encoded}`);
    } catch (err) {
        console.error('Sync error:', err);
        const msg = encodeURIComponent(err.message || 'Sync failed');
        return res.redirect(`/sync?error=${msg}`);
    }
};
