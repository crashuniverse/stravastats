const axios = require('axios');

const STRAVA_API_URL = 'https://www.strava.com/api/v3';

/**
 * Refreshes the access token if it has expired
 * @param {Object} session - The express session object
 * @returns {Promise<string>} - The valid access token
 */
exports.getValidToken = async (session) => {
    if (!session.strava) {
        throw new Error('No Strava session found');
    }

    const now = Math.floor(Date.now() / 1000);
    
    // Buffer of 5 minutes
    if (session.strava.expiresAt && session.strava.expiresAt > now + 300) {
        return session.strava.accessToken;
    }

    console.log('Token expired or expiring soon, refreshing...');

    try {
        const response = await axios.post('https://www.strava.com/oauth/token', {
            client_id: process.env.STRAVA_CLIENT_ID,
            client_secret: process.env.STRAVA_CLIENT_SECRET,
            grant_type: 'refresh_token',
            refresh_token: session.strava.refreshToken
        });

        const { access_token, refresh_token, expires_at } = response.data;

        // Update session
        session.strava.accessToken = access_token;
        session.strava.refreshToken = refresh_token;
        session.strava.expiresAt = expires_at;

        // We need to save the session explicitly if we're modifying it in a helper
        // But since we are passing the session object reference, the caller (controller) 
        // should handle the save or it will be saved automatically by express-session 
        // at the end of the request if using default store.
        
        return access_token;
    } catch (error) {
        console.error('Error refreshing token:', error.response ? error.response.data : error.message);
        throw new Error('Failed to refresh token');
    }
};

/**
 * Fetches athlete activities
 * @param {string} accessToken 
 * @param {number} page 
 * @param {number} perPage 
 * @returns {Promise<Array>}
 */
exports.getActivities = async (accessToken, page = 1, perPage = 30) => {
    try {
        const response = await axios.get(`${STRAVA_API_URL}/athlete/activities`, {
            headers: {
                'Authorization': `Bearer ${accessToken}`
            },
            params: {
                page: page,
                per_page: perPage
            }
        });
        return response.data;
    } catch (error) {
        console.error('Error fetching activities:', error.response ? error.response.data : error.message);
        throw error;
    }
};

/**
 * Fetches all runs (iterates through pages)
 * Note: Be careful with rate limits. For now we limit to first 200.
 */
exports.getRecentRuns = async (accessToken) => {
    // Fetching up to 200 activities. 
    // If user has more, we might need pagination in UI or a background job.
    const activities = await exports.getActivities(accessToken, 1, 200);
    
    // Filter for runs
    return activities.filter(activity => activity.type === 'Run');
};
