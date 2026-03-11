# AI Role Player

AI Role Player is a comprehensive voice-based sales training system. It leverages Generative AI (Google Gemini) and Text-to-Speech technologies to create realistic, immersive role-playing scenarios for sales professionals.

## 🌟 Overview

This project consists of two main components:
- **Frontend:** A modern, interactive web dashboard built with Next.js for managing sessions, voice interaction, and viewing feedback.
- **Backend:** A robust FastAPI service handling LLM logic, speech synthesis, and data persistence.

## ✨ Key Features

- **Realistic Voice Interaction:** Real-time Speech-to-Text (Web Speech API) and low-latency Text-to-Speech (Edge TTS).
- **Customizable Scenarios:** Admin console to create and manage training scenarios, personas, and difficulty levels.
- **Intelligent Feedback:** AI-driven analysis of conversation performance, highlighting strengths, improvements, and key moments.
- **Session Persistence:** Save and resume training sessions seamlessly.

## 🚀 Quick Start Guide

### Prerequisites
- Node.js 18+
- Python 3.10+
- AI API Key (I use Gemini)

### 1. Backend Setup

Navigate to the backend directory and set up the Python environment.

```bash
cd AI-Role-Player/backend

# Install dependencies
pip install -r requirements.txt

# Configure Environment Variables
# Create a .env file and add your API key
echo "GOOGLE_API_KEY=your_api_key_here" > .env

# Start the Backend Server
uvicorn app.main:app --reload
```
*The backend API will run at `http://localhost:8000`.*

### 2. Frontend Setup

Open a new terminal, navigate to the frontend directory, and start the web server.

```bash
cd AI-Role-Player/frontend

# Install dependencies
npm install

# Start the Development Server
npm run dev
```
*The application will be accessible at `http://localhost:3000`.*

## 📂 Project Structure

```
AI-Role-Player/
├── frontend/          # Next.js Web Application
│   ├── src/app/       # App Router Pages (Dashboard, Chat, Admin, Feedback)
│   └── ...
├── backend/           # FastAPI Python Service
│   ├── app/           # Application Code (API, Models, Services)
│   ├── data/          # JSON Data Storage (Scenarios, Personas)
│   └── ...
└── docs/              # Documentation & Requirements
```

## 📚 Documentation

- [Frontend Documentation](./frontend/README.md)
- [Backend Documentation](./backend/README.md)
