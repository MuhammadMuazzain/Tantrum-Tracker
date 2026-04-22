# TantrumTracker

TantrumTracker is a HIPAA-aware MVP for parents of children with behavioral challenges. It helps you quickly record a tantrum moment, transcribe it, complete a short reflection, and generate clinician-ready summaries and reports.

## Maintainer

- **Muhammad Muazzain** — `muhammadmuazzain07@gmail.com`

## Features

- **One-tap recording**: A single “TAP TO RECORD” flow designed for high-stress, one-handed use
- **Secure audio storage**: Audio stored in S3-compatible object storage; database stores only the object key
- **Transcription**: OpenAI Whisper (`whisper-1`) transcription with retry handling
- **Reflection flow**: 4 simple questions, one at a time
- **AI insights**: Behavioral pattern analysis with provider-configurable LLM + recent-event context (RAG)
- **PDF reports**: 30-day frequency chart + top triggers + clinician-ready notes
- **Notifications**: FCM push notification 2 hours after an event to prompt reflection (deep link to Reflection)

## 🛠️ Tech Stack

### Frontend (Client)
- **React Native** + **Expo**
- **React Navigation**
- **Expo AV**
- **Axios**

### Backend (Server)
- **Node.js** + **Express**
- **PostgreSQL** + **Prisma**
- **OpenAI Whisper** (transcription)
- **OpenAI / Anthropic** (configurable LLM provider)
- **S3-compatible storage** (AWS S3 or Cloudflare R2)
- **FCM** (push notifications)

## Prerequisites

- **Node.js** (v18+ recommended)
- **npm**
- **PostgreSQL** (local or managed)
- **Expo CLI / EAS** (for device builds)

## Getting Started

### Server

```bash
cd server
npm install
```

Create `server/.env` using the root `.env.example` as a reference.

Start the server:

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

### Client

```bash
cd client
npm install
```

Update the API base URL in `client/src/services/api.js` if needed.

Start the Expo development server:

```bash
# Start Expo
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run on Web
npm run web
```

## Usage

1. Tap **TAP TO RECORD**
2. Stop recording → event saves automatically
3. Complete the **Reflection** (4 questions)
4. View **Insights** and generate a **PDF Report**

## Project Structure

```
TantrumTracker/
├── client/                    # React Native mobile app
│   ├── src/
│   │   ├── navigation/       # App navigation setup
│   │   ├── screens/          # App screens
│   │   │   ├── RecordScreen.js
│   │   │   ├── HomeScreen.js
│   │   │   ├── ReflectionScreen.js
│   │   │   └── InsightsScreen.js
│   │   ├── services/         # API integration
│   │   └── assets/           # Images, fonts, icons
│   ├── App.js                # Root component
│   └── package.json
│
└── server/                    # Express.js backend
    ├── prisma/               # Prisma schema
    ├── config/               # Prisma client / DB init
    ├── controllers/          # Request handlers
    ├── routes/               # API routes
    ├── services/             # Business logic
    ├── jobs/                 # Scheduled tasks (cron)
    ├── middleware/           # Custom middleware
    ├── server.js             # Entry point
    └── package.json
```

## API Endpoints

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`

### Tantrum events
- `POST /api/tantrum-events` (multipart audio)
- `GET /api/tantrum-events`
- `GET /api/tantrum-events/:id/audio-url` (1h pre-signed playback URL)

### Reflections
- `POST /api/reflections`

### Reports
- `POST /api/reports/generate` (PDF)

### Notifications
- `POST /api/notifications/register` (device token)

## 🔒 Security Notes

- Never commit `.env` files to version control
- Use environment variables for all sensitive data
- Validate and sanitize all user inputs

## HIPAA Compliance Notes

- **Encryption at rest (AES-256)**: Audio is stored in S3-compatible object storage with AES-256 at-rest encryption (S3 SSE-S3 `AES256` where supported). PHI text fields are stored encrypted at the database column level via PostgreSQL `pgcrypto`.
- **Encryption in transit (TLS)**: Enforce HTTPS in production; clients should only connect via TLS (and terminate TLS at a trusted load balancer/reverse proxy).
- **Audit logging**: Every access to PHI-backed resources should be recorded in `audit_logs` (who accessed what, when, and via which endpoint).
- **Minimum necessary access**: Limit PHI exposure to only the fields/screens required for the user’s action; avoid exporting raw transcripts unless needed.
- **BAA requirements**: For any vendor that may process/store PHI (e.g., AWS, OpenAI, Anthropic, Firebase), you must ensure an appropriate **Business Associate Agreement (BAA)** is in place before using in a regulated deployment.

## 🐛 Troubleshooting

### Server Issues
- **Database connection failed**: Check `DATABASE_URL` in `server/.env`
- **Encryption errors**: Ensure `ENCRYPTION_KEY` is set and `pgcrypto` is available
- **Transcription errors**: Verify `OPENAI_API_KEY`
- **Port Already in Use**: Change the `PORT` in `.env`

### Client Issues
- **Cannot Connect to Server**: Update API base URL to your machine's IP address
- **Expo Build Errors**: Run `expo doctor` to diagnose issues
- **Font Loading Issues**: Ensure fonts are properly loaded before rendering

### Audio Recording Issues
- **Permission Denied**: Grant microphone permissions in your device settings
- **Recording Failed**: Check audio format compatibility for your platform

## 🚢 Deployment

### Backend Deployment
Consider deploying to:
- **Heroku**
- **Railway**
- **Render**
- **AWS EC2**
- **DigitalOcean**

### Mobile App Deployment
Build and deploy using Expo:

```bash
# Create a production build
eas build --platform ios
eas build --platform android

# Submit to app stores
eas submit --platform ios
eas submit --platform android
```

## 📝 License

This project is private and proprietary.

## 🤝 Contributing

This is a personal project. If you'd like to contribute, please reach out to the project owner.

## 📧 Contact

For questions or support, contact **Muhammad Muazzain** at `muhammadmuazzain07@gmail.com`.

