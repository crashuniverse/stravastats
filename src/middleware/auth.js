/**
 * Require an authenticated Strava session.
 * Redirects to the Strava OAuth flow if the session is missing.
 */
module.exports = function requireAuth(req, res, next) {
    if (!req.session.strava) {
        return res.redirect('/auth/strava');
    }
    next();
};
