const activityService = require('../services/activityService');

const PAGE_SIZE = 50;

exports.getHome = (req, res) => {
    const user = req.session.strava ? req.session.strava.athlete : null;
    let activities = [];
    let dbStats = null;
    let pagination = null;

    if (user) {
        const athleteId = user.id;
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const total = activityService.countActivities({}, athleteId);
        const totalPages = Math.ceil(total / PAGE_SIZE);
        const currentPage = Math.min(page, totalPages || 1);
        const offset = (currentPage - 1) * PAGE_SIZE;

        activities = activityService.getActivities({ limit: PAGE_SIZE, offset }, athleteId);
        dbStats = activityService.getSyncStats(athleteId);

        pagination = {
            page: currentPage,
            totalPages,
            total,
            hasPrev: currentPage > 1,
            hasNext: currentPage < totalPages,
            from: total === 0 ? 0 : offset + 1,
            to: Math.min(offset + PAGE_SIZE, total),
        };
    }

    res.render('index', {
        title: 'Strava Stats Dashboard',
        message: user ? `Welcome back, ${user.firstname}!` : 'Welcome to your Strava Stats Dashboard',
        user,
        activities,
        dbStats,
        pagination,
    });
};


