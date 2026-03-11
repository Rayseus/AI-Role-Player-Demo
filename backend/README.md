# AI Role Player - Backend

The backend service for the AI Role Player application, built with FastAPI. It handles conversation logic, LLM integration (Google Gemini), Text-to-Speech (Edge TTS), and data persistence.

## ✨ Features

- **API Server:** FastAPI-based RESTful API.
- **LLM Integration:** Wraps Google Gemini API for conversation generation and feedback analysis.
- **Text-to-Speech:** Uses `edge-tts` to generate realistic voice responses (Base64 encoded).
- **Data Persistence:** JSON-based storage for Scenarios and Personas.
- **CORS Support:** Configured for seamless frontend integration.

## 🛠 Tech Stack

- **Framework:** FastAPI
- **Language:** Python 3.10+
- **AI Model:** Google Gemini (`gemini-flash-latest`)
- **TTS Engine:** `edge-tts`
- **Utilities:** `pydantic` (Validation), `python-dotenv` (Env vars)

## 🚀 Quick Start

### 1. Prerequisites

- Python 3.10 or higher
- A Google Gemini API Key

### 2. Installation

```bash
# Navigate to backend directory
cd backend

# Install dependencies
pip install -r requirements.txt
```

### 3. Configuration

Create a `.env` file in the `backend` directory:

```env
GOOGLE_API_KEY=your_gemini_api_key_here
# Optional: Proxy settings if needed
# HTTP_PROXY=http://127.0.0.1:7890
# HTTPS_PROXY=http://127.0.0.1:7890
```

### 4. Run Server

```bash
# Start the server with hot reload
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`.
API Documentation (Swagger UI) is available at `http://localhost:8000/docs`.

## 📂 Project Structure

- `app/main.py`: Application entry point.
- `app/api/endpoints.py`: API route definitions.
- `app/models/schemas.py`: Pydantic data models.
- `app/services/`: Business logic (LLM, TTS).
- `app/data/`: JSON data storage.
