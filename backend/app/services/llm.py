import os
import asyncio
import functools
import google.generativeai as genai
from app.models.schemas import ChatRequest

# Gemini LLM Service Wrapper
class LLMService:
    def __init__(self):
        # GOOGLE_API_KEY is set in .env
        self.api_key = os.getenv("GOOGLE_API_KEY")
        if self.api_key:
            import google.api_core.client_options
            genai.configure(api_key=self.api_key, transport='rest')
            self.model = genai.GenerativeModel('gemini-flash-latest')
        else:
            self.model = None

    async def get_response(self, system_prompt: str, history: list, user_input: str) -> str:
        print(f"LLM Service called. Has API Key: {bool(self.api_key)}")
        if not self.model:
            return f"[Mock AI Response]: {user_input}。According to there is no API-KEY, this is the automatic reply."

        try:
            full_prompt = f"System Instruction: {system_prompt}\n\n"
            
            for msg in history:
                role = "User" if msg.get("role") == "user" else "Model"
                full_prompt += f"{role}: {msg.get('content')}\n"
            
            full_prompt += f"User: {user_input}\nModel:"

            print("Sending prompt to Gemini (Sync in Executor)...")
            
            # Run blocking sync call in thread pool to avoid blocking FastAPI event loop
            loop = asyncio.get_running_loop()
            response = await loop.run_in_executor(
                None, 
                functools.partial(self.model.generate_content, full_prompt)
            )
            
            print("Received response from Gemini.")
            return response.text
        except Exception as e:
            print(f"LLM Error: {e}")
            import traceback
            traceback.print_exc()
            raise e # Re-raise exception to be handled by the caller

    async def generate_feedback(self, scenario_title: str, goals: list, history: list, scoring_weights: dict = None) -> str:
        """
        Generates feedback based on the conversation history and scenario goals.
        Returns a JSON string.
        """
        if not self.model:
            return '{"score": 0, "summary": "No API Key", "strengths": [], "improvements": []}'
        
        weights_str = ""
        if scoring_weights:
            weights_str = f"Scoring Weights: {scoring_weights}\nPlease weight the final score according to these categories."

        prompt = f"""
        Analyze the following sales conversation based on the scenario goals.
        
        Scenario: {scenario_title}
        Goals: {", ".join(goals)}
        {weights_str}
        
        Conversation History:
        {history}
        
        Provide feedback in the following JSON format ONLY:
        {{
            "score": <integer 0-100>,
            "summary": "<brief summary of performance>",
            "strengths": ["<point 1>", "<point 2>", ...],
            "improvements": ["<point 1>", "<point 2>", ...],
            "highlights": [
                {{
                    "quote": "<exact quote from user or description of moment>",
                    "type": "good" or "improvement",
                    "comment": "<why this was good or needs improvement>"
                }},
                ... (at least 3 highlights)
            ]
        }}
        """
        
        try:
            loop = asyncio.get_running_loop()
            response = await loop.run_in_executor(
                None, 
                functools.partial(self.model.generate_content, prompt)
            )
            # Clean up potential markdown code blocks
            text = response.text.replace("```json", "").replace("```", "").strip()
            return text
        except Exception as e:
            print(f"Feedback Generation Error: {e}")
            return '{"score": 0, "summary": "Error generating feedback", "strengths": [], "improvements": []}'

llm_service = LLMService()
