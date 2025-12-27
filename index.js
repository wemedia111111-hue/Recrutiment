// Vercel serverless function entry point
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const multer = require('multer');

// Initialize KV storage
let kv;
try {
  const { kv: vercelKv } = require('@vercel/kv');
  kv = vercelKv;
  console.log('✅ Vercel KV initialized successfully');
} catch (error) {
  console.error('❌ Failed to initialize Vercel KV:', error.message);
  // Fallback to in-memory storage for development
  const memoryStore = new Map();
  kv = {
    get: async (key) => {
      const value = memoryStore.get(key);
      return value ? JSON.parse(value) : null;
    },
    set: async (key, value) => {
      memoryStore.set(key, JSON.stringify(value));
      return 'OK';
    },
    del: async (key) => {
      return memoryStore.delete(key) ? 1 : 0;
    }
  };
  console.log('⚠️  Using fallback memory storage');
}

const app = express();

// Cloudinary configuration with provided credentials
const useCloudinary = true; // Always use Cloudinary for Vercel

let upload;

try {
  const cloudinary = require('cloudinary').v2;
  const { CloudinaryStorage } = require('multer-storage-cloudinary');

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });

  const storage = new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: 'hr-website',
      allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'webp'],
      transformation: [{ width: 1000, height: 1000, crop: 'limit' }]
    }
  });

  upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 }
  });

  console.log('✅ Cloudinary configured successfully');
} catch (error) {
  console.error('❌ Cloudinary setup error:', error);
  // Fallback to memory storage
  upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });
  console.log('⚠️  Using memory storage fallback');
}

app.use(cors({
  origin: true,
  credentials: true
}));
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static('public'));

// Helper functions for KV storage with error handling
const getPosters = async () => {
  try {
    const data = await kv.get('posters');
    console.log('Retrieved posters from KV:', data ? 'found' : 'not found');
    return data || { posters: [] };
  } catch (error) {
    console.error('Error getting posters from KV:', error);
    return { posters: [] };
  }
};

const savePosters = async (data) => {
  try {
    await kv.set('posters', data);
    console.log('Saved posters to KV successfully');
    return true;
  } catch (error) {
    console.error('Error saving posters to KV:', error);
    return false;
  }
};

const getSettings = async () => {
  try {
    const data = await kv.get('settings');
    console.log('Retrieved settings from KV:', data ? 'found' : 'not found');
    return data || {
      language: 'en',
      titleFont: 'Segoe UI',
      descriptionFont: 'Segoe UI',
      theme: 'golden',
      headerText: 'Job Opportunities',
      headerTextKh: 'ឱកាសការងារ'
    };
  } catch (error) {
    console.error('Error getting settings from KV:', error);
    return {
      language: 'en',
      titleFont: 'Segoe UI',
      descriptionFont: 'Segoe UI',
      theme: 'golden',
      headerText: 'Job Opportunities',
      headerTextKh: 'ឱកាសការងារ'
    };
  }
};

const saveSettings = async (data) => {
  try {
    await kv.set('settings', data);
    console.log('Saved settings to KV successfully');
    return true;
  } catch (error) {
    console.error('Error saving settings to KV:', error);
    return false;
  }
};

// Health check endpoint
app.get('/api/health', async (req, res) => {
  console.log('🔍 Health check called');
  try {
    // Test KV connection
    const testKey = 'health_check_' + Date.now();
    await kv.set(testKey, 'OK');
    const testValue = await kv.get(testKey);
    await kv.del(testKey);
    const kvStatus = testValue === 'OK' ? 'connected' : 'failed';

    console.log('📊 Health check results:', {
      kv: kvStatus,
      cloudinary: useCloudinary ? 'enabled' : 'disabled',
      timestamp: new Date().toISOString()
    });

    res.json({
      status: 'OK',
      timestamp: new Date().toISOString(),
      cloudinary: useCloudinary ? 'enabled' : 'disabled',
      kv: kvStatus,
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    console.error('❌ Health check failed:', error);
    res.status(500).json({
      status: 'ERROR',
      timestamp: new Date().toISOString(),
      cloudinary: useCloudinary ? 'enabled' : 'disabled',
      kv: 'failed',
      error: error.message,
      environment: process.env.NODE_ENV || 'development'
    });
  }
});

// Get all posters
app.get('/api/posters', async (req, res) => {
  try {
    console.log('📋 Getting posters...');
    const data = await getPosters();
    console.log('📋 Retrieved posters:', data.posters ? data.posters.length : 0, 'items');
    res.json(data.posters || []);
  } catch (error) {
    console.error('❌ Error getting posters:', error);
    res.status(500).json({ error: 'Failed to get posters', details: error.message });
  }
});

// Upload banner
app.post('/api/upload', (req, res) => {
  console.log('📤 Upload request received');
  console.log('📤 Cloudinary enabled:', useCloudinary);

  upload.single('banner')(req, res, (err) => {
    if (err) {
      console.error('❌ Upload error:', err.message);
      return res.status(400).json({ error: err.message });
    }

    console.log('📤 File in request:', !!req.file);
    console.log('📤 File details:', req.file ? {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size
    } : 'No file');

    if (req.file) {
      const fileUrl = useCloudinary ? req.file.path : req.file.filename;
      console.log('✅ File uploaded successfully:', fileUrl);
      res.json({ filename: fileUrl });
    } else {
      console.log('❌ No file in request');
      res.status(400).json({ error: 'No file uploaded' });
    }
  });
});

// Add poster
app.post('/api/posters', async (req, res) => {
  try {
    console.log('➕ Adding poster...');
    console.log('➕ Received data:', {
      title: req.body.title,
      hasDescription: !!req.body.description,
      hasBanner: !!req.body.banner
    });

    const data = await getPosters();
    console.log('➕ Current posters count:', data.posters ? data.posters.length : 0);

    const newPoster = {
      id: Date.now(),
      ...req.body,
      createdAt: new Date().toISOString()
    };

    console.log('➕ New poster created:', {
      id: newPoster.id,
      title: newPoster.title
    });

    if (!data.posters) {
      data.posters = [];
    }

    data.posters.push(newPoster);
    const saved = await savePosters(data);

    if (saved) {
      console.log('✅ Poster saved successfully. Total posters:', data.posters.length);
      res.json(newPoster);
    } else {
      throw new Error('Failed to save to storage');
    }
  } catch (error) {
    console.error('❌ Error adding poster:', error);
    res.status(500).json({ error: 'Failed to add poster', details: error.message });
  }
});

// Update poster
app.put('/api/posters/:id', async (req, res) => {
  try {
    console.log('✏️ Updating poster:', req.params.id);
    const data = await getPosters();
    const index = data.posters ? data.posters.findIndex(p => p.id == req.params.id) : -1;

    if (index !== -1) {
      data.posters[index] = { ...data.posters[index], ...req.body };
      const saved = await savePosters(data);

      if (saved) {
        console.log('✅ Poster updated successfully');
        res.json(data.posters[index]);
      } else {
        throw new Error('Failed to save to storage');
      }
    } else {
      console.log('❌ Poster not found:', req.params.id);
      res.status(404).json({ error: 'Poster not found' });
    }
  } catch (error) {
    console.error('❌ Error updating poster:', error);
    res.status(500).json({ error: 'Failed to update poster', details: error.message });
  }
});

// Delete poster
app.delete('/api/posters/:id', async (req, res) => {
  try {
    console.log('🗑️ Deleting poster:', req.params.id);
    const data = await getPosters();

    if (data.posters) {
      const originalLength = data.posters.length;
      data.posters = data.posters.filter(p => p.id != req.params.id);

      if (data.posters.length < originalLength) {
        const saved = await savePosters(data);

        if (saved) {
          console.log('✅ Poster deleted successfully');
          res.json({ success: true });
        } else {
          throw new Error('Failed to save to storage');
        }
      } else {
        console.log('❌ Poster not found for deletion:', req.params.id);
        res.status(404).json({ error: 'Poster not found' });
      }
    } else {
      res.status(404).json({ error: 'No posters found' });
    }
  } catch (error) {
    console.error('❌ Error deleting poster:', error);
    res.status(500).json({ error: 'Failed to delete poster', details: error.message });
  }
});

// Get settings
app.get('/api/settings', async (req, res) => {
  try {
    console.log('⚙️ Getting settings...');
    const settings = await getSettings();
    console.log('⚙️ Retrieved settings:', {
      language: settings.language,
      theme: settings.theme,
      hasCustomTheme: !!settings.customTheme
    });
    res.json(settings);
  } catch (error) {
    console.error('❌ Error getting settings:', error);
    res.status(500).json({ error: 'Failed to get settings', details: error.message });
  }
});

// Update settings
app.put('/api/settings', async (req, res) => {
  try {
    console.log('⚙️ Updating settings...');
    console.log('⚙️ Received settings:', {
      language: req.body.language,
      theme: req.body.theme,
      hasCustomTheme: !!req.body.customTheme
    });

    const currentSettings = await getSettings();
    const newSettings = { ...currentSettings, ...req.body };

    console.log('⚙️ Merged settings:', {
      language: newSettings.language,
      theme: newSettings.theme,
      hasCustomTheme: !!newSettings.customTheme
    });

    const saved = await saveSettings(newSettings);

    if (saved) {
      console.log('✅ Settings saved successfully');
      res.json({ success: true });
    } else {
      throw new Error('Failed to save to storage');
    }
  } catch (error) {
    console.error('❌ Error updating settings:', error);
    res.status(500).json({ error: 'Failed to update settings', details: error.message });
  }
});

// Login endpoint with provided credentials
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;

  const ADMIN_USERNAME = 'adminsmey';
  const ADMIN_PASSWORD = '@@@@wrongpassword168';

  console.log('🔐 Login attempt for username:', username);
  console.log('🔐 Expected username:', ADMIN_USERNAME);
  console.log('🔐 Username match:', username === ADMIN_USERNAME);
  console.log('🔐 Password provided:', !!password);
  console.log('🔐 Password match:', password === ADMIN_PASSWORD);

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    console.log('✅ Login successful');
    res.json({ success: true, message: 'Login successful' });
  } else {
    console.log('❌ Login failed - invalid credentials');
    res.status(401).json({ success: false, message: 'Invalid username or password' });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('🚨 Unhandled error:', error);
  res.status(500).json({
    error: 'Internal server error',
    details: error.message,
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use((req, res) => {
  console.log('❓ 404 - Route not found:', req.method, req.path);
  res.status(404).json({
    error: 'Route not found',
    method: req.method,
    path: req.path,
    timestamp: new Date().toISOString()
  });
});

module.exports = app;