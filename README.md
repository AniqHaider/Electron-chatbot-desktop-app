# Electron React MongoDB Chat Application with Gemini AI

A modern chat application built with Electron, React, MongoDB, and Google's Gemini AI with real-time streaming responses.

## Features

- 🤖 **AI-Powered Chat**: Integration with Google Gemini AI for intelligent responses
- ⚡ **Real-time Streaming**: Messages appear character by character as AI generates them
- 💾 **Persistent Storage**: All conversations saved to MongoDB
- 🎨 **Modern UI**: Clean, dark-themed interface with animated typing indicators
- 📱 **Cross-Platform**: Runs on Windows, macOS, and Linux via Electron

## Prerequisites

- Node.js (v16 or higher)
- MongoDB (running locally on default port 27017)
- Google Gemini API key

## Setup

1. **Clone and install dependencies**:
   ```bash
   npm install
   cd renderer && npm install && cd ..
   ```

2. **Get your Gemini API key**:
   - Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Sign in with your Google account
   - Click "Create API Key"
   - Copy the generated API key

3. **Configure environment**:
   - The `.env` file is already created with your API key
   - Verify it contains: `GEMINI_API_KEY=your_actual_api_key_here`

4. **Start MongoDB**:
   ```bash
   # On Ubuntu/Debian
   sudo systemctl start mongod
   
   # On macOS with Homebrew
   brew services start mongodb-community
   
   # Or run directly
   mongod
   ```

## Running the Application

**Start everything with one command**:
```bash
npm run start
```

This will start:
- Frontend development server (http://localhost:5173)
- Backend API server (http://localhost:3001)
- Electron desktop application

**Or start components individually**:
```bash
# Frontend only
npm run dev

# Backend only
npm run server

# Electron only (requires frontend and backend running)
npm run electron
```

## Usage

1. The application will open in a desktop window
2. Click "New" to create a new chat session
3. Type your message and press Enter or click Send
4. Watch as the AI responds with streaming text in real-time
5. All conversations are automatically saved

## Architecture

- **Frontend**: React with Vite, TailwindCSS for styling
- **Backend**: Express.js server with MongoDB integration
- **Desktop**: Electron for cross-platform desktop app
- **AI**: Google Gemini 1.5 Flash model for fast responses
- **Database**: MongoDB for persistent chat storage

## API Endpoints

- `GET /api/sessions` - List all chat sessions
- `POST /api/sessions` - Create new session
- `GET /api/sessions/:id` - Get session with messages
- `POST /api/sessions/:id/messages` - Add message to session
- `POST /api/sessions/:id/stream` - Stream AI response
- `DELETE /api/sessions/:id` - Delete session

## Troubleshooting

**"Gemini AI is not configured" error**:
- Verify your API key is set correctly in `.env`
- Make sure the backend server is running on port 3001
- Check the console for initialization messages

**MongoDB connection issues**:
- Ensure MongoDB is running locally
- Check connection string in `.env`: `MONGODB_URI=mongodb://127.0.0.1:27017/electron_app`

**Port conflicts**:
- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- Make sure these ports are available

## Development

The application uses hot reloading for development:
- Frontend changes reload automatically
- Backend changes require server restart
- Electron window refreshes with frontend changes

## Building for Production

```bash
npm run build
```

This creates a production build in `renderer/dist/`.