// Main script for the HR Website frontend
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the application
    initializeApp();
});

async function initializeApp() {
    try {
        // Load settings and apply theme
        await loadSettings();

        // Load and display posters
        await loadPosters();

        // Setup language toggle
        setupLanguageToggle();

        console.log('✅ HR Website initialized successfully');
    } catch (error) {
        console.error('❌ Failed to initialize app:', error);
        showError('Failed to load the website. Please try again later.');
    }
}

async function loadSettings() {
    try {
        const response = await fetch('/api/settings');
        const settings = await response.json();

        // Apply theme
        document.body.className = `theme-${settings.theme || 'golden'}`;

        // Apply fonts
        applyFonts(settings);

        // Set header text
        updateHeaderText(settings);

        console.log('⚙️ Settings loaded:', settings);
    } catch (error) {
        console.error('❌ Failed to load settings:', error);
        // Apply default theme
        document.body.className = 'theme-golden';
    }
}

function applyFonts(settings) {
    const titleFont = settings.titleFont || 'Inter';
    const descFont = settings.descriptionFont || 'Inter';

    // Apply to poster titles and descriptions
    document.documentElement.style.setProperty('--title-font', getFontClass(titleFont));
    document.documentElement.style.setProperty('--desc-font', getFontClass(descFont));
}

function getFontClass(fontName) {
    const fontMap = {
        'Inter': 'font-inter',
        'Segoe UI': 'font-segoe',
        'Arial': 'font-arial',
        'Times New Roman': 'font-times'
    };
    return fontMap[fontName] || 'font-inter';
}

function updateHeaderText(settings) {
    const headerElement = document.getElementById('header-text');
    const language = settings.language || 'en';

    if (language === 'kh' && settings.headerTextKh) {
        headerElement.textContent = settings.headerTextKh;
    } else {
        headerElement.textContent = settings.headerText || 'Job Opportunities';
    }
}

async function loadPosters() {
    try {
        const response = await fetch('/api/posters');
        const posters = await response.json();

        displayPosters(posters);
        console.log(`📋 Loaded ${posters.length} posters`);
    } catch (error) {
        console.error('❌ Failed to load posters:', error);
        showError('Failed to load job postings.');
    }
}

function displayPosters(posters) {
    const container = document.getElementById('posters-container');

    if (!posters || posters.length === 0) {
        container.innerHTML = `
            <div class="no-posters">
                <h3>No job opportunities available at the moment.</h3>
                <p>Please check back later.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = posters.map((poster, index) => `
        <div class="poster-card" style="animation-delay: ${index * 0.1}s">
            ${poster.banner ? `<img src="${poster.banner}" alt="${poster.title}" class="poster-banner" loading="lazy">` : ''}
            <div class="poster-content">
                <h3 class="poster-title">${escapeHtml(poster.title)}</h3>
                <p class="poster-description">${escapeHtml(poster.description)}</p>
                <div class="poster-date">Posted: ${formatDate(poster.createdAt)}</div>
            </div>
        </div>
    `).join('');
}

function setupLanguageToggle() {
    const toggleBtn = document.getElementById('language-toggle');

    toggleBtn.addEventListener('click', async function() {
        try {
            const response = await fetch('/api/settings');
            const settings = await response.json();

            const newLanguage = settings.language === 'kh' ? 'en' : 'kh';

            // Update settings
            const updateResponse = await fetch('/api/settings', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ ...settings, language: newLanguage })
            });

            if (updateResponse.ok) {
                // Reload settings and update UI
                await loadSettings();
                toggleBtn.textContent = newLanguage === 'kh' ? 'English' : 'ភាសាខ្មែរ';
            }
        } catch (error) {
            console.error('❌ Failed to toggle language:', error);
        }
    });
}

function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    } catch (error) {
        return dateString;
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showError(message) {
    const container = document.getElementById('posters-container');
    container.innerHTML = `
        <div class="error-message" style="
            grid-column: 1 / -1;
            text-align: center;
            padding: 40px;
            background: white;
            border-radius: 15px;
            box-shadow: 0 8px 25px rgba(0,0,0,0.1);
        ">
            <h3 style="color: #ef4444; margin-bottom: 10px;">Error</h3>
            <p style="color: #6b7280;">${escapeHtml(message)}</p>
        </div>
    `;
}

// Health check function (for debugging)
async function checkHealth() {
    try {
        const response = await fetch('/api/health');
        const health = await response.json();
        console.log('🔍 Health check:', health);
        return health;
    } catch (error) {
        console.error('❌ Health check failed:', error);
        return null;
    }
}

// Make health check available globally for debugging
window.checkHealth = checkHealth;