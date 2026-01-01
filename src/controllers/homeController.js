exports.getHome = (req, res) => {
    res.render('index', { 
        title: 'Strava Stats Dashboard',
        message: 'Welcome to your Strava Stats Dashboard'
    });
};
