// API বেস URL
const API_BASE = 'http://localhost:5000/api';

// ডেটা ম্যানেজমেন্ট
let allJobs = [];
let currentFilter = {
    jobType: '',
    qualification: '',
    keyword: '',
    sortBy: 'deadline'
};

// DOM উপাদান
const tabs = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');
const jobTypeFilter = document.getElementById('jobType');
const qualificationFilter = document.getElementById('qualification');
const searchKeyword = document.getElementById('searchKeyword');
const sortBy = document.getElementById('sortBy');

// ট্যাব স্যুইচিং
tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        
        // সক্রিয় ট্যাব আপডেট
        tabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        // কন্টেন্ট স্যুইচ
        tabContents.forEach(content => {
            content.style.display = 'none';
        });
        document.getElementById(tabName).style.display = 'block';

        // ডেটা লোড করুন
        loadJobsByTab(tabName);
    });
});

// ফিল্টার ইভেন্ট লিসেনার
jobTypeFilter.addEventListener('change', () => {
    currentFilter.jobType = jobTypeFilter.value;
    applyFilters();
});

qualificationFilter.addEventListener('change', () => {
    currentFilter.qualification = qualificationFilter.value;
    applyFilters();
});

searchKeyword.addEventListener('input', () => {
    currentFilter.keyword = searchKeyword.value;
    applyFilters();
});

sortBy.addEventListener('change', () => {
    currentFilter.sortBy = sortBy.value;
    applyFilters();
});

// ট্যাব অনুযায়ী ডেটা লোড করুন
async function loadJobsByTab(tab) {
    try {
        let endpoint = '';
        switch(tab) {
            case 'live':
                endpoint = '/jobs/live';
                break;
            case 'govt':
                endpoint = '/jobs/govt';
                break;
            case 'private':
                endpoint = '/jobs/private';
                break;
            case 'diploma':
                endpoint = '/jobs/diploma';
                break;
            case 'all':
                endpoint = '/jobs/search';
                break;
        }

        const response = await fetch(`${API_BASE}${endpoint}`);
        const result = await response.json();

        allJobs = result.data || [];
        applyFilters();
    } catch (error) {
        console.error('ডেটা লোড ত্রুটি:', error);
        showError('ডেটা লোড করতে ব্যর্থ হয়েছে');
    }
}

// ফিল্টার প্রয়োগ করুন
async function applyFilters() {
    try {
        const params = new URLSearchParams();
        
        if (currentFilter.jobType) params.append('jobType', currentFilter.jobType);
        if (currentFilter.qualification) params.append('qualification', currentFilter.qualification);
        if (currentFilter.keyword) params.append('keyword', currentFilter.keyword);
        if (currentFilter.sortBy) params.append('sortBy', currentFilter.sortBy);

        const response = await fetch(`${API_BASE}/jobs/search?${params}`);
        const result = await response.json();

        allJobs = result.data || [];
        renderJobs();
    } catch (error) {
        console.error('ফিল্টার ত্রুটি:', error);
    }
}

// চাকরি কার্ড রেন্ডার করুন
function renderJobs() {
    const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
    const containerSelector = `#${activeTab}Jobs`;
    const container = document.querySelector(containerSelector);

    if (!container) return;

    if (allJobs.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1;">
                <div class="empty-state-icon">📭</div>
                <h3>কোনো সার্কুলার পাওয়া যায়নি</h3>
                <p>অন্য ফিল্টার চেষ্টা করুন</p>
            </div>
        `;
        return;
    }

    container.innerHTML = allJobs.map(job => {
        const daysRemaining = calculateDaysRemaining(job.applicationDeadline);
        const urgentClass = daysRemaining <= 3 ? 'urgent' : '';
        
        return `
            <div class="job-card">
                <div class="job-header">
                    <div class="job-title">${job.title}</div>
                    <span class="job-badge ${job.jobType}">${getBadgeText(job.jobType)}</span>
                </div>

                <div class="job-info">
                    <div class="info-row">
                        <span class="info-icon">🏢</span>
                        <span>${job.organization}</span>
                    </div>
                    ${job.totalPositions ? `
                        <div class="info-row">
                            <span class="info-icon">👥</span>
                            <span>${job.totalPositions} পদ</span>
                        </div>
                    ` : ''}
                    ${job.salary ? `
                        <div class="info-row">
                            <span class="info-icon">💰</span>
                            <span>${job.salary}</span>
                        </div>
                    ` : ''}
                    ${job.ageLimit ? `
                        <div class="info-row">
                            <span class="info-icon">📅</span>
                            <span>বয়স সীমা: ${job.ageLimit}</span>
                        </div>
                    ` : ''}
                </div>

                <div class="deadline ${urgentClass}">
                    📌 মেয়াদ শেষ: ${formatDate(job.applicationDeadline)}
                    <br>
                    <small>${daysRemaining} দিন বাকি</small>
                </div>

                <div class="job-actions">
                    <a href="${job.applicationLink}" target="_blank" class="btn btn-primary">
                        আবেদন করুন
                    </a>
                    <button class="btn btn-secondary" onclick="shareJob('${job.title}', '${job.applicationLink}')">
                        শেয়ার করুন
                    </button>
                </div>
            </div>
        `;
    }).join('');

    // লাস্ট আপডেট সময় আপডেট করুন
    updateLastUpdateTime();
}

// সহায়ক ফাংশন
function getBadgeText(jobType) {
    const types = {
        'govt': '🏛️ সরকারি',
        'private': '🏢 বেসরকারি',
        'diploma': '📚 ডিপ্লোমা'
    };
    return types[jobType] || jobType;
}

function calculateDaysRemaining(deadline) {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diff = Math.ceil((deadlineDate - today) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
}

function formatDate(dateString) {
    const options = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric', 
        language: 'bn-BD' 
    };
    return new Date(dateString).toLocaleDateString('bn-BD', options);
}

function updateLastUpdateTime() {
    const now = new Date();
    document.getElementById('lastUpdateTime').textContent = 
        now.toLocaleString('bn-BD', { 
            dateStyle: 'medium', 
            timeStyle: 'short' 
        });
}

function shareJob(title, link) {
    if (navigator.share) {
        navigator.share({
            title: 'চাকরির সার্কুলার',
            text: `${title} - আবেদন করুন!`,
            url: link
        }).catch(err => console.log('শেয়ার ত্রুটি:', err));
    } else {
        // ফলব্যাক: লিংক কপি করুন
        navigator.clipboard.writeText(link);
        alert('লিংক কপি হয়েছে!');
    }
}

function showError(message) {
    // এরর মেসেজ দেখান
    console.error(message);
}

// প্রাথমিক ডেটা লোড করুন
window.addEventListener('load', () => {
    loadJobsByTab('live');
    
    // প্রতি ৩০ মিনিটে রিফ্রেশ করুন
    setInterval(() => {
        loadJobsByTab('live');
    }, 30 * 60 * 1000);
});