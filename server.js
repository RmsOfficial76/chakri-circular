const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const jobRoutes = require('./routes/jobs');
const adminRoutes = require('./routes/admin');
const autoScraper = require('./scrapers/auto-scraper');

dotenv.config();

const app = express();

// মিডলওয়্যার
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// ডাটাবেস কানেকশন
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/job_circular')
    .then(() => console.log('✅ মঙ্গোডিবি কানেক্ট হয়েছে'))
    .catch(err => console.log('❌ কানেকশন ত্রুটি:', err));

// রুট্স
app.use('/api/jobs', jobRoutes);
app.use('/api/admin', adminRoutes);

// স্বয়ংক্রিয় স্ক্রেপার শুরু করুন
autoScraper.startAutoScraping();

// সার্ভার শুরু
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 সার্ভার চলছে পোর্ট ${PORT} এ`);
});

module.exports = app;