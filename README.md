# HR Website - Vercel Deployment

This is the HR Website optimized for deployment on Vercel with serverless functions, featuring persistent data storage with Vercel KV, Cloudinary integration, and all original features.

## Features
- ✅ Job postings management with admin panel
- ✅ Cloudinary image uploads for banners
- ✅ Multi-language support (English/Khmer)
- ✅ Customizable themes
- ✅ Responsive design
- ✅ Serverless deployment on Vercel
- ✅ Persistent data storage with Vercel KV
- ✅ Global CDN for fast loading

## Quick Deploy to Vercel

### 1. Prerequisites
- Create a Vercel account at [vercel.com](https://vercel.com)
- Install Vercel CLI: `npm i -g vercel`

### 2. Deploy
```bash
# Install dependencies
npm install

# Deploy to Vercel
vercel

# Or deploy directly from GitHub
# Push this code to GitHub and connect the repository to Vercel
```

### 3. Configure Environment Variables in Vercel Dashboard
Go to your Vercel project settings and add these environment variables:

```
ADMIN_USERNAME=adminsmey
ADMIN_PASSWORD=@@@@wrongpassword168
CLOUDINARY_CLOUD_NAME=dvwilkvh8
CLOUDINARY_API_KEY=399381274174287
CLOUDINARY_API_SECRET=G65Po8zTQp67u3fzEY555esFONg
```

### 4. Enable Vercel KV Storage
In your Vercel project dashboard:
1. Go to the "Storage" tab
2. Create a new KV database
3. The `KV_URL` environment variable will be set automatically

### 5. Access Your Site
Your site will be available at: `https://your-project-name.vercel.app`

## Admin Access
- Go to: `https://your-project-name.vercel.app/admin.html`
- Login with your configured credentials:
  - Username: `adminsmey`
  - Password: `@@@@wrongpassword168`

## File Structure
```
hr-website-vercel/
├── public/           # Static files (HTML, CSS, JS)
├── index.js          # Vercel serverless function
├── vercel.json       # Vercel configuration
├── package.json      # Dependencies
├── .env.local        # Local environment variables
└── README.md         # This file
```

## Environment Variables
- `ADMIN_USERNAME`: Admin login username
- `ADMIN_PASSWORD`: Admin login password
- `CLOUDINARY_CLOUD_NAME`: Your Cloudinary cloud name
- `CLOUDINARY_API_KEY`: Your Cloudinary API key
- `CLOUDINARY_API_SECRET`: Your Cloudinary API secret
- `KV_URL`: Vercel KV database URL (set automatically)

## Customization
- Edit themes in `public/themes.css`
- Modify admin panel in `public/admin.html`
- Update settings via admin interface

## Development
```bash
# Install dependencies
npm install

# Run locally (note: KV storage won't work locally)
npm start

# The app will run on http://localhost:8080
```

## API Endpoints
- `GET /api/posters` - Get all job postings
- `POST /api/posters` - Add new job posting
- `PUT /api/posters/:id` - Update job posting
- `DELETE /api/posters/:id` - Delete job posting
- `GET /api/settings` - Get website settings
- `PUT /api/settings` - Update website settings
- `POST /api/login` - Admin login
- `POST /api/upload` - Upload banner image
- `GET /api/health` - Health check

## Support
Vercel provides excellent support for serverless applications with global distribution and automatic scaling.