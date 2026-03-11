# AI Role Player - Frontend

The frontend application for the AI Role Player system, providing the user interface for training sessions, administration, and feedback.

## ✨ Features

### 1. Learner Dashboard
- **Smart Configuration:** Select **Scenarios** and **Personas** via searchable drop-down menus.
- **Mission Briefing:** Real-time display of scenario goals, skill focus, and persona traits.
- **Session History:** Automatically saves session progress, allowing users to quickly **Continue Session** from the homepage.
- **Admin Access:** Quick access to the administration console for configuration.

### 2. Immersive Role Play Session
- **Voice-First:** Integrated **Web Speech API** for real-time Speech-to-Text (STT) and **Edge TTS** for AI voice responses.
- **Real-time Interaction:**
  - **Status Indicators:** Prominent display of current state (Listening/Thinking/Speaking) with recording timer.
  - **Playback Controls:** Supports auto-play, volume adjustment, and manual stop.
  - **Visual Feedback:** Dynamic waveform animation during recording.
- **Transcript:** Real-time conversation log with timestamps.
- **Robustness:** Comprehensive microphone permission handling and error alerts.

### 3. Intelligent Feedback System
- **One-Click Evaluation:** AI analyzes the full conversation context upon session completion.
- **Multi-dimensional Scoring:** Provides an overall score (0-100) with color-coded grading.
- **Key Moments:** Highlights specific quotes as "Good Practices" or "Areas for Improvement".
- **Detailed Insights:** Categorized display of strengths and actionable advice.
- **Export:** Copy or download the full session transcript.

### 4. Admin Console
- **Data Management:** Visual CRUD interface for creating, editing, and deleting Scenarios and Personas.
- **Advanced Configuration:**
  - **Scoring Weights:** Define custom weighting for different evaluation criteria (e.g., Discovery 40%, Closing 60%).
  - **Voice Behavior:** Configure AI speaking pace, tone style (e.g., "Aggressive", "Calm"), and interruption frequency.
  - **Compatibility:** Restrict scenarios to specific personas.
- **Validation:** Built-in form validation and length limits for optimal performance.
- **Preview:** Real-time preview of the generated system prompt and configuration.

## 🛠 Tech Stack

- **Framework:** Next.js 14 (App Router)
- **UI Library:** React, Tailwind CSS
- **Icons:** Lucide React
- **Audio:**
  - **STT:** Web Speech API (Browser Native)
  - **TTS:** HTML5 Audio Element (Backend generated base64 MP3)
- **State Management:** React Hooks (useState, useEffect, useRef)
- **Persistence:** LocalStorage (Session history)

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Visit `http://localhost:3000` to start the application.
