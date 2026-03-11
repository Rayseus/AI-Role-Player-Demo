from pydantic import BaseModel
from typing import List, Optional, Literal

# --- Core Models ---

class Persona(BaseModel):
    id: str
    name: str
    role: str  # e.g., "CTO", "Purchasing Manager"
    traits: List[str]  # e.g., ["Skeptical", "Busy", "Price-sensitive"]
    voice_id: Optional[str] = None # TTS voice ID
    system_prompt: str # The core instruction for this persona

class VoiceBehavior(BaseModel):
    interrupt_frequency: float = 0.0 # 0.0 to 1.0
    speaking_pace: str = "default" # "slow", "default", "fast"
    tone_style: Optional[str] = None # e.g. "aggressive", "calm"

class Scenario(BaseModel):
    id: str
    title: str
    description: str
    difficulty: Literal["Easy", "Medium", "Hard"]
    goals: List[str]
    compatible_personas: List[str] # List of persona IDs
    scoring_weights: Optional[dict] = None # e.g. {"Discovery": 40, "Closing": 60}
    voice_behavior: Optional[VoiceBehavior] = None

# --- API Models ---

class ChatRequest(BaseModel):
    scenario_id: str
    persona_id: str
    user_input: str # User input (STT text)
    history: List[dict] # Conversation history

class ChatResponse(BaseModel):
    text: str # AI response text
    audio_base64: Optional[str] = None # Base64 audio
    audio_url: Optional[str] = None # Audio URL (optional)
    sentiment: Optional[str] = None # Sentiment analysis (optional)

class FeedbackRequest(BaseModel):
    scenario_id: str
    history: List[dict] # Full conversation history

class Highlight(BaseModel):
    quote: str
    type: Literal["good", "improvement"]
    comment: str

class FeedbackResponse(BaseModel):
    score: int # 0-100
    summary: str
    strengths: List[str]
    improvements: List[str]
    highlights: List[Highlight] = []
