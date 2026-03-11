from fastapi import APIRouter, HTTPException
from typing import List
from app.models.schemas import Scenario, Persona, ChatRequest, ChatResponse, FeedbackRequest, FeedbackResponse
from app.data.mock_data import (
    get_scenarios, get_personas, get_scenario_by_id, get_persona_by_id, 
    db # Import the DataManager instance
)
from app.services.llm import llm_service
from app.services.tts import tts_service
import json
import uuid

router = APIRouter()

# --- Admin Endpoints ---

@router.post("/scenarios", response_model=Scenario)
async def create_scenario(scenario: Scenario):
    db.save_scenario(scenario)
    return scenario

@router.delete("/scenarios/{scenario_id}")
async def delete_scenario(scenario_id: str):
    db.delete_scenario(scenario_id)
    return {"status": "success"}

@router.post("/personas", response_model=Persona)
async def create_persona(persona: Persona):
    db.save_persona(persona)
    return persona

@router.delete("/personas/{persona_id}")
async def delete_persona(persona_id: str):
    db.delete_persona(persona_id)
    return {"status": "success"}

@router.get("/scenarios", response_model=List[Scenario])
async def list_scenarios():
    return get_scenarios()

@router.get("/personas", response_model=List[Persona])
async def list_personas():
    return get_personas()

@router.get("/scenarios/{scenario_id}", response_model=Scenario)
async def get_scenario(scenario_id: str):
    scenario = get_scenario_by_id(scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")
    return scenario

@router.get("/personas/{persona_id}", response_model=Persona)
async def get_persona(persona_id: str):
    persona = get_persona_by_id(persona_id)
    if not persona:
        raise HTTPException(status_code=404, detail="Persona not found")
    return persona

@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    # Core chat interface
    # 1. Fetch scenario/persona
    # 2. Build Prompt with voice behavior
    # 3. Call LLM
    # 4. Generate Audio (TTS)
    scenario = get_scenario_by_id(request.scenario_id)
    persona = get_persona_by_id(request.persona_id)
    
    if not scenario or not persona:
        raise HTTPException(status_code=404, detail="Scenario or Persona not found")

    # Build System Prompt with RAG context (placeholder) and behavior instructions
    voice_instructions = ""
    rate = "+0%"
    
    if scenario.voice_behavior:
        vb = scenario.voice_behavior
        if vb.tone_style:
            voice_instructions += f"Tone Style: {vb.tone_style}.\n"
        if vb.interrupt_frequency > 0:
            voice_instructions += f"Interrupt Frequency: {vb.interrupt_frequency} (0=never, 1=always). If high, be more aggressive/impatient.\n"
        
        # Map speaking_pace to TTS rate
        if vb.speaking_pace == "fast":
            rate = "+20%"
        elif vb.speaking_pace == "slow":
            rate = "-20%"

    full_system_prompt = f"""
    {persona.system_prompt}
    
    Current Scenario: {scenario.title}
    Scenario Description: {scenario.description}
    Your Goal: Roleplay the customer realistically based on the user's input.
    
    Behavior Instructions:
    {voice_instructions}
    
    IMPORTANT: Respond in English only.
    """

    print(f"Received chat request: scenario={request.scenario_id}, persona={request.persona_id}, input={request.user_input}")
    print("Sending prompt to Gemini...")
    
    try:
        ai_text = await llm_service.get_response(
            system_prompt=full_system_prompt,
            history=request.history,
            user_input=request.user_input
        )
        
        # Generate Audio
        print("Generating audio...")
        # Default voice, can be customized per persona
        voice = persona.voice_id if persona.voice_id else "en-US-AriaNeural"
        # Map some common voice IDs to edge-tts voices if needed, or just use defaults
        # For now, let's use a simple mapping or default
        if "male" in persona.traits or "Male" in persona.traits:
             voice = "en-US-GuyNeural"
        
        # Override if specific voice ID is provided and valid (simple check)
        if persona.voice_id and "Neural" in persona.voice_id:
            voice = persona.voice_id

        audio_base64 = await tts_service.generate_audio(ai_text, voice, rate=rate)
        return ChatResponse(text=ai_text, audio_base64=audio_base64)
        
    except Exception as e:
        print(f"Chat processing error: {e}")
        # Return error message as text, but NO audio
        error_msg = f"Sorry, please try again later.({str(e)})"
        return ChatResponse(text=error_msg, audio_base64=None)

@router.post("/feedback", response_model=FeedbackResponse)
async def generate_feedback(request: FeedbackRequest):
    scenario = get_scenario_by_id(request.scenario_id)
    if not scenario:
        raise HTTPException(status_code=404, detail="Scenario not found")

    feedback_json_str = await llm_service.generate_feedback(
        scenario_title=scenario.title,
        goals=scenario.goals,
        history=request.history,
        scoring_weights=scenario.scoring_weights
    )
    
    try:
        feedback_data = json.loads(feedback_json_str)
        return FeedbackResponse(**feedback_data)
    except json.JSONDecodeError:
        # Fallback if LLM returns invalid JSON
        return FeedbackResponse(
            score=0,
            summary="Failed to parse AI feedback.",
            strengths=[],
            improvements=[],
            highlights=[]
        )
