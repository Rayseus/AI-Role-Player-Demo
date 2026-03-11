import json
import os
from typing import List, Optional
from app.models.schemas import Scenario, Persona

# File paths
DATA_DIR = os.path.dirname(os.path.abspath(__file__))
SCENARIOS_FILE = os.path.join(DATA_DIR, "scenarios.json")
PERSONAS_FILE = os.path.join(DATA_DIR, "personas.json")

# Default Data
INITIAL_SCENARIOS = [
    {
        "id": "cold_call_saas",
        "title": "SaaS Cold Call",
        "description": "You are calling a CTO of a mid-sized tech company to pitch our AI code assistant tool. The goal is to book a demo meeting.",
        "difficulty": "Medium",
        "goals": ["Identify current pain points", "Pitch core value proposition", "Book a demo meeting for next week"],
        "compatible_personas": ["skeptical_cto", "busy_manager"]
    },
    {
        "id": "price_negotiation",
        "title": "Contract Renewal Negotiation",
        "description": "The client is happy with the product but thinks the price is too high. You need to defend the pricing while maintaining the relationship.",
        "difficulty": "Hard",
        "goals": ["Justify value over price", "Offer non-monetary incentives", "Close the renewal"],
        "compatible_personas": ["procurement_manager"]
    }
]

INITIAL_PERSONAS = [
    {
        "id": "skeptical_cto",
        "name": "Alex (CTO)",
        "role": "CTO",
        "traits": ["Skeptical", "Technical", "Direct", "Male"],
        "voice_id": "en-US-GuyNeural",
        "system_prompt": """You are Alex, a CTO at a mid-sized tech company with 200 engineers.
You are very busy and generally skeptical of cold calls.
You care about code security, integration costs, and developer efficiency.
You prefer direct communication and hate marketing fluff.
If the salesperson doesn't get to the point quickly, you will hang up.
Keep your responses concise and natural, like a real phone conversation.
Speak in English only."""
    },
    {
        "id": "busy_manager",
        "name": "Sarah (Engineering Manager)",
        "role": "Engineering Manager",
        "traits": ["Rushed", "Result-oriented", "Female"],
        "voice_id": "en-US-AriaNeural",
        "system_prompt": """You are Sarah, an Engineering Manager. Your project is behind schedule and you are under pressure.
You are interested in tools that can improve team efficiency but you don't have time for long pitches.
You speak fast and might interrupt if the conversation drags on.
Speak in English only."""
    }
]

class DataManager:
    def __init__(self):
        self._ensure_data_files()

    def _ensure_data_files(self):
        if not os.path.exists(SCENARIOS_FILE):
            self._save_json(SCENARIOS_FILE, INITIAL_SCENARIOS)
        if not os.path.exists(PERSONAS_FILE):
            self._save_json(PERSONAS_FILE, INITIAL_PERSONAS)

    def _load_json(self, filepath: str) -> List[dict]:
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)

    def _save_json(self, filepath: str, data: List[dict]):
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=4, ensure_ascii=False)

    # --- Scenarios ---
    def get_scenarios(self) -> List[Scenario]:
        data = self._load_json(SCENARIOS_FILE)
        return [Scenario(**item) for item in data]

    def get_scenario_by_id(self, scenario_id: str) -> Optional[Scenario]:
        scenarios = self.get_scenarios()
        return next((s for s in scenarios if s.id == scenario_id), None)

    def save_scenario(self, scenario: Scenario):
        data = self._load_json(SCENARIOS_FILE)
        # Update existing or add new
        index = next((i for i, item in enumerate(data) if item["id"] == scenario.id), -1)
        if index >= 0:
            data[index] = scenario.model_dump()
        else:
            data.append(scenario.model_dump())
        self._save_json(SCENARIOS_FILE, data)

    def delete_scenario(self, scenario_id: str):
        data = self._load_json(SCENARIOS_FILE)
        data = [item for item in data if item["id"] != scenario_id]
        self._save_json(SCENARIOS_FILE, data)

    # --- Personas ---
    def get_personas(self) -> List[Persona]:
        data = self._load_json(PERSONAS_FILE)
        return [Persona(**item) for item in data]

    def get_persona_by_id(self, persona_id: str) -> Optional[Persona]:
        personas = self.get_personas()
        return next((p for p in personas if p.id == persona_id), None)

    def save_persona(self, persona: Persona):
        data = self._load_json(PERSONAS_FILE)
        index = next((i for i, item in enumerate(data) if item["id"] == persona.id), -1)
        if index >= 0:
            data[index] = persona.model_dump()
        else:
            data.append(persona.model_dump())
        self._save_json(PERSONAS_FILE, data)

    def delete_persona(self, persona_id: str):
        data = self._load_json(PERSONAS_FILE)
        data = [item for item in data if item["id"] != persona_id]
        self._save_json(PERSONAS_FILE, data)

db = DataManager()

# Legacy helpers
def get_scenarios(): return db.get_scenarios()
def get_scenario_by_id(id): return db.get_scenario_by_id(id)
def get_personas(): return db.get_personas()
def get_persona_by_id(id): return db.get_persona_by_id(id)
