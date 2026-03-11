import edge_tts
import base64
import tempfile
import os

class TTSService:
    async def generate_audio(self, text: str, voice: str = "en-US-AriaNeural", rate: str = "+0%") -> str:
        """
        Generates audio from text using edge-tts and returns base64 encoded string.
        """
        communicate = edge_tts.Communicate(text, voice, rate=rate)
        
        # Create temp file
        with tempfile.NamedTemporaryFile(delete=False, suffix=".mp3") as temp_file:
            temp_filename = temp_file.name
            
        try:
            await communicate.save(temp_filename)
            
            with open(temp_filename, "rb") as f:
                audio_bytes = f.read()
                
            audio_base64 = base64.b64encode(audio_bytes).decode('utf-8')
            return audio_base64
        finally:
            # Cleanup
            if os.path.exists(temp_filename):
                os.remove(temp_filename)

tts_service = TTSService()
