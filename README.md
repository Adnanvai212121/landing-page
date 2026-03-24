# Landing Page Admin Dashboard

A full-stack web application with a Node.js/Express backend and an Admin Dashboard for managing a mobile-optimized landing page designed for Facebook Ads.

## Features

### Landing Page
- Mobile-optimized (9:16 ratio, ~400px × 700px)
- Dynamic media display (image or video)
- WhatsApp CTA button with tracking
- Dark theme with neon accents
- Animated background effects
- Urgency countdown timer

### Admin Dashboard
- JWT-based authentication
- File upload (images & videos, max 10MB)
- WhatsApp number configuration
- Analytics tracking (visits & clicks)
- Click-through rate calculation
- Project links management

## Tech Stack

- **Backend**: Node.js + Express
- **Authentication**: JWT (jsonwebtoken)
- **File Upload**: Multer
- **CORS**: Enabled for cross-origin requests
- **Storage**: JSON files (no database required)

## Installation

```bash
# Install dependencies
npm install

# Start the server
npm start

# Or use nodemon for development
npm run dev
```

## Default Credentials

- **Email**: `admin@site.com`
- **Password**: `admin123`

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/login` | Login with email & password |

### Content Management (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/content` | Get current media content |
| POST | `/api/content/upload` | Upload image/video (max 10MB) |
| DELETE | `/api/content` | Delete current content |

### Settings (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/settings` | Get WhatsApp number |
| PUT | `/api/settings` | Update WhatsApp number |

### Analytics
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analytics/visit` | Track page visit |
| POST | `/api/analytics/click` | Track WhatsApp click |
| GET | `/api/analytics` | Get analytics data (protected) |

## Project Structure

```
.
├── server.js              # Main Express server
├── package.json           # Dependencies
├── README.md             # This file
├── data/                 # JSON data storage
│   ├── content.json      # Media content info
│   ├── settings.json     # App settings
│   └── analytics.json    # Analytics logs
├── uploads/              # Uploaded files
└── public/               # Static files
    ├── index.html        # Landing page
    └── admin.html        # Admin dashboard
```

## Routes

| Route | Description |
|-------|-------------|
| `/` | Landing Page |
| `/admin` | Admin Dashboard |
| `/uploads/*` | Static file serving |

## File Upload Specifications

- **Max Size**: 10MB
- **Image Formats**: JPG, PNG, GIF
- **Video Format**: MP4
- **Recommended Size**: 1080×1920px (9:16)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `JWT_SECRET` | JWT signing key | `your-secret-key-change-in-production` |

## License

MIT
