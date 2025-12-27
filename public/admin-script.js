// Admin panel script
document.addEventListener('DOMContentLoaded', function() {
    // Check if user is logged in
    const isLoggedIn = sessionStorage.getItem('adminLoggedIn');

    if (isLoggedIn) {
        showAdminPanel();
    } else {
        showLoginForm();
    }

    // Setup login form
    setupLoginForm();

    // Setup admin panel if shown
    if (isLoggedIn) {
        setupAdminPanel();
    }
});

function showLoginForm() {
    document.getElementById('login-container').classList.remove('hidden');
    document.getElementById('admin-container').classList.add('hidden');
}

function showAdminPanel() {
    document.getElementById('login-container').classList.add('hidden');
    document.getElementById('admin-container').classList.remove('hidden');

    // Load admin data
    loadPosters();
    loadSettings();
}

function setupLoginForm() {
    const loginForm = document.getElementById('login-form');

    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();

        const formData = new FormData(loginForm);
        const loginData = {
            username: formData.get('username'),
            password: formData.get('password')
        };

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(loginData)
            });

            const result = await response.json();

            if (result.success) {
                sessionStorage.setItem('adminLoggedIn', 'true');
                showMessage('login-message', 'Login successful!', 'success');
                setTimeout(() => {
                    showAdminPanel();
                    setupAdminPanel();
                }, 1000);
            } else {
                showMessage('login-message', result.message || 'Login failed', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            showMessage('login-message', 'Login failed. Please try again.', 'error');
        }
    });
}

function setupAdminPanel() {
    // Setup navigation
    setupNavigation();

    // Setup posters management
    setupPostersManagement();

    // Setup settings management
    setupSettingsManagement();

    // Setup logout
    document.getElementById('logout-btn').addEventListener('click', function() {
        sessionStorage.removeItem('adminLoggedIn');
        showLoginForm();
    });
}

function setupNavigation() {
    const navBtns = document.querySelectorAll('.nav-btn');

    navBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            // Remove active class from all buttons
            navBtns.forEach(b => b.classList.remove('active'));

            // Add active class to clicked button
            this.classList.add('active');

            // Show corresponding section
            const sectionId = this.dataset.section + '-section';
            showSection(sectionId);
        });
    });
}

function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.add('hidden');
    });

    // Show selected section
    document.getElementById(sectionId).classList.remove('hidden');
}

function setupPostersManagement() {
    // Load posters
    loadPosters();

    // Setup add poster button
    document.getElementById('add-poster-btn').addEventListener('click', function() {
        openPosterModal();
    });

    // Setup modal
    setupPosterModal();
}

async function loadPosters() {
    try {
        const response = await fetch('/api/posters');
        const posters = await response.json();

        displayPostersList(posters);
    } catch (error) {
        console.error('Failed to load posters:', error);
        showMessage('posters-list', 'Failed to load posters', 'error');
    }
}

function displayPostersList(posters) {
    const container = document.getElementById('posters-list');

    if (!posters || posters.length === 0) {
        container.innerHTML = '<p>No job postings found. Add your first job posting!</p>';
        return;
    }

    container.innerHTML = posters.map(poster => `
        <div class="poster-item" data-id="${poster.id}">
            ${poster.banner ? `<img src="${poster.banner}" alt="${poster.title}">` : '<div class="no-image">No Image</div>'}
            <div class="poster-info">
                <h3>${escapeHtml(poster.title)}</h3>
                <p>${escapeHtml(poster.description.substring(0, 100))}...</p>
            </div>
            <div class="poster-actions">
                <button class="btn-edit" onclick="editPoster(${poster.id})">Edit</button>
                <button class="btn-delete" onclick="deletePoster(${poster.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

function setupPosterModal() {
    const modal = document.getElementById('poster-modal');
    const closeBtn = document.getElementById('close-modal');
    const cancelBtn = document.getElementById('cancel-btn');
    const form = document.getElementById('poster-form');

    // Close modal events
    closeBtn.addEventListener('click', closePosterModal);
    cancelBtn.addEventListener('click', closePosterModal);

    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            closePosterModal();
        }
    });

    // Form submission
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        await savePoster();
    });

    // File input preview
    document.getElementById('poster-banner').addEventListener('change', function(e) {
        previewImage(e.target);
    });
}

function openPosterModal(poster = null) {
    const modal = document.getElementById('poster-modal');
    const form = document.getElementById('poster-form');
    const title = document.getElementById('modal-title');

    if (poster) {
        // Edit mode
        title.textContent = 'Edit Job';
        form.dataset.mode = 'edit';
        form.dataset.posterId = poster.id;

        document.getElementById('poster-title').value = poster.title;
        document.getElementById('poster-description').value = poster.description;

        // Clear file input and preview
        document.getElementById('poster-banner').value = '';
        document.getElementById('banner-preview').innerHTML = poster.banner ?
            `<img src="${poster.banner}" alt="Current banner">` : '';
    } else {
        // Add mode
        title.textContent = 'Add New Job';
        form.dataset.mode = 'add';
        delete form.dataset.posterId;

        form.reset();
        document.getElementById('banner-preview').innerHTML = '';
    }

    modal.classList.remove('hidden');
}

function closePosterModal() {
    document.getElementById('poster-modal').classList.add('hidden');
}

async function savePoster() {
    const form = document.getElementById('poster-form');
    const formData = new FormData(form);
    const mode = form.dataset.mode;
    const posterId = form.dataset.posterId;

    try {
        let posterData = {
            title: formData.get('title'),
            description: formData.get('description')
        };

        // Handle file upload first if there's a file
        const fileInput = document.getElementById('poster-banner');
        if (fileInput.files[0]) {
            const uploadFormData = new FormData();
            uploadFormData.append('banner', fileInput.files[0]);

            const uploadResponse = await fetch('/api/upload', {
                method: 'POST',
                body: uploadFormData
            });

            if (uploadResponse.ok) {
                const uploadResult = await uploadResponse.json();
                posterData.banner = uploadResult.filename;
            } else {
                throw new Error('Failed to upload image');
            }
        }

        let response;
        if (mode === 'edit') {
            response = await fetch(`/api/posters/${posterId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(posterData)
            });
        } else {
            response = await fetch('/api/posters', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(posterData)
            });
        }

        if (response.ok) {
            closePosterModal();
            loadPosters();
            showMessage('posters-list', `Job ${mode === 'edit' ? 'updated' : 'added'} successfully!`, 'success');
        } else {
            throw new Error('Failed to save job');
        }
    } catch (error) {
        console.error('Save poster error:', error);
        showMessage('posters-list', error.message || 'Failed to save job', 'error');
    }
}

function previewImage(input) {
    const preview = document.getElementById('banner-preview');

    if (input.files && input.files[0]) {
        const reader = new FileReader();

        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };

        reader.readAsDataURL(input.files[0]);
    } else {
        preview.innerHTML = '';
    }
}

async function editPoster(id) {
    try {
        const response = await fetch('/api/posters');
        const posters = await response.json();
        const poster = posters.find(p => p.id == id);

        if (poster) {
            openPosterModal(poster);
        }
    } catch (error) {
        console.error('Failed to load poster for editing:', error);
    }
}

async function deletePoster(id) {
    if (!confirm('Are you sure you want to delete this job posting?')) {
        return;
    }

    try {
        const response = await fetch(`/api/posters/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadPosters();
            showMessage('posters-list', 'Job deleted successfully!', 'success');
        } else {
            throw new Error('Failed to delete job');
        }
    } catch (error) {
        console.error('Delete poster error:', error);
        showMessage('posters-list', 'Failed to delete job', 'error');
    }
}

function setupSettingsManagement() {
    // Load settings
    loadSettings();

    // Setup settings form
    document.getElementById('settings-form').addEventListener('submit', async function(e) {
        e.preventDefault();
        await saveSettings();
    });
}

async function loadSettings() {
    try {
        const response = await fetch('/api/settings');
        const settings = await response.json();

        // Populate form
        document.getElementById('language-select').value = settings.language || 'en';
        document.getElementById('theme-select').value = settings.theme || 'golden';
        document.getElementById('title-font').value = settings.titleFont || 'Inter';
        document.getElementById('description-font').value = settings.descriptionFont || 'Inter';
        document.getElementById('header-text').value = settings.headerText || 'Job Opportunities';
        document.getElementById('header-text-kh').value = settings.headerTextKh || 'ឱកាសការងារ';
    } catch (error) {
        console.error('Failed to load settings:', error);
    }
}

async function saveSettings() {
    const formData = new FormData(document.getElementById('settings-form'));
    const settings = {
        language: formData.get('language'),
        theme: formData.get('theme'),
        titleFont: formData.get('titleFont'),
        descriptionFont: formData.get('descriptionFont'),
        headerText: formData.get('headerText'),
        headerTextKh: formData.get('headerTextKh')
    };

    try {
        const response = await fetch('/api/settings', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(settings)
        });

        if (response.ok) {
            showMessage('settings-section', 'Settings saved successfully!', 'success');
        } else {
            throw new Error('Failed to save settings');
        }
    } catch (error) {
        console.error('Save settings error:', error);
        showMessage('settings-section', 'Failed to save settings', 'error');
    }
}

function showMessage(containerId, message, type) {
    const container = document.getElementById(containerId);
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.textContent = message;

    // Remove existing messages
    container.querySelectorAll('.message').forEach(msg => msg.remove());

    // Add new message
    container.insertBefore(messageDiv, container.firstChild);

    // Auto remove after 5 seconds
    setTimeout(() => {
        if (messageDiv.parentNode) {
            messageDiv.remove();
        }
    }, 5000);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}