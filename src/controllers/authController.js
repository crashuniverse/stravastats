const axios = require('axios');
const activityService = require('../services/activityService');

exports.login = (req, res) => {
    const params = new URLSearchParams({
        client_id: process.env.STRAVA_CLIENT_ID,
        redirect_uri: process.env.STRAVA_REDIRECT_URI,
        response_type: 'code',
        scope: 'read,activity:read_all'
    });
    
    res.redirect(`https://www.strava.com/oauth/authorize?${params.toString()}`);
};

exports.callback = async (req, res) => {
    const { code } = req.query;

    if (!code) {
        return res.redirect('/?error=access_denied');
    }

    try {
        const response = await axios.post('https://www.strava.com/oauth/token', {
            client_id: process.env.STRAVA_CLIENT_ID,
            client_secret: process.env.STRAVA_CLIENT_SECRET,
            code: code,
            grant_type: 'authorization_code'
        });

        const { access_token, refresh_token, expires_at, athlete } = response.data;

        // Persist athlete profile to the database
        activityService.upsertAthlete(athlete);

        // Save to session
        req.session.strava = {
            accessToken: access_token,
            refreshToken: refresh_token,
            expiresAt: expires_at,
            athlete: athlete
        };

        res.redirect('/');
    } catch (error) {
        console.error('Error exchanging token:', error.response ? error.response.data : error.message);
        res.redirect('/?error=token_exchange_failed');
    }
};

exports.logout = (req, res) => {
    req.session.destroy(() => {
        res.redirect('/');
    });
};
