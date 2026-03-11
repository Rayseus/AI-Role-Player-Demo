'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Mic, Square, Send, ArrowLeft, Volume2, VolumeX, XCircle } from 'lucide-react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  audioUrl?: string; // For playback
  timestamp: string;
}

  // Web Speech API definitions
interface IWindow extends Window {
  webkitSpeechRecognition: any;
  SpeechRecognition: any;
}

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const { scenarioId, personaId } = params;

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [scenario, setScenario] = useState<any>(null);
  const [persona, setPersona] = useState<any>(null);
  const [autoPlay, setAutoPlay] = useState(true);
  
  // Session State & Timer
  const [sessionState, setSessionState] = useState<'Idle' | 'Listening' | 'Processing' | 'Speaking' | 'Summarizing'>('Idle');
  const [recordingTime, setRecordingTime] = useState(0);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  const [volume, setVolume] = useState(1.0);

  const [startTime] = useState<number>(Date.now());

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const isRecordingRef = useRef(false); // Ref to track recording state inside event handlers
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Storage Key
  const storageKey = `chat_session_${scenarioId}_${personaId}`;

  // Load from Local Storage on Mount
  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setMessages(parsed);
      } catch (e) {
        console.error("Failed to load session", e);
      }
    }
  }, [storageKey]);

  // Save to Local Storage on Update
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(storageKey, JSON.stringify(messages));
    }
  }, [messages, storageKey]);

  // Auto-scroll textarea when input changes during recording
  useEffect(() => {
    if (isRecording && textareaRef.current) {
      textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
    }
  }, [inputText, isRecording]);

  // Sync ref with state
  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  // Timer Logic
  useEffect(() => {
    if (isRecording) {
      setSessionState('Listening');
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingTime(0);
      if (sessionState === 'Listening') setSessionState('Idle');
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRecording]);

  // Format Time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Initialize Speech Recognition on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const { webkitSpeechRecognition, SpeechRecognition } = window as unknown as IWindow;
      const SpeechRecognitionConstructor = SpeechRecognition || webkitSpeechRecognition;

      if (SpeechRecognitionConstructor) {
        const recognition = new SpeechRecognitionConstructor();
        recognition.continuous = true; // Keep listening until stopped manually
        recognition.interimResults = true;
        recognition.lang = 'en-US'; // Default to English

        recognition.onresult = (event: any) => {
          const currentTranscript = Array.from(event.results)
            .map((result: any) => result[0].transcript)
            .join('');
          setInputText(currentTranscript);
        };

        recognition.onend = () => {
          // If we are still "recording" in state (manual stop not clicked), restart recognition
          if (isRecordingRef.current) {
            try {
              recognition.start();
            } catch (e) {
              console.error("Failed to restart recognition", e);
              setIsRecording(false);
            }
          } else {
            setIsRecording(false);
          }
        };

        recognition.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          if (event.error === 'not-allowed') {
            setIsRecording(false);
            setPermissionError("Microphone permission denied. Please allow access in your browser settings.");
          } else if (event.error === 'aborted') {
             // Ignore aborted error which happens on stop
          } else {
             // For other errors, we might want to stop or just log
             // If it's a network error, maybe stop
             if (event.error === 'network') {
                 setIsRecording(false);
                 setPermissionError("Network error with speech recognition.");
             }
          }
        };

        recognitionRef.current = recognition;
      } else {
        setPermissionError("Speech recognition not supported in this browser.");
      }
    }
  }, []);

  // Toggle Recording
  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false); // Update state first to prevent restart in onend
      recognitionRef.current?.stop();
    } else {
      setPermissionError(null);
      setInputText(''); // Clear previous input
      try {
        recognitionRef.current?.start();
        setIsRecording(true);
      } catch (e) {
        console.error("Failed to start recording:", e);
      }
    }
  };

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load Scenario & Persona
  useEffect(() => {
    const fetchData = async () => {
      try {
        const sRes = await fetch(`http://localhost:8000/api/scenarios/${scenarioId}`);
        const pRes = await fetch(`http://localhost:8000/api/personas/${personaId}`);
        
        if (sRes.ok && pRes.ok) {
          setScenario(await sRes.json());
          setPersona(await pRes.json());
        }
      } catch (error) {
        console.error("Failed to fetch details:", error);
      }
    };
    if (scenarioId && personaId) {
      fetchData();
    }
  }, [scenarioId, personaId]);

  // Handle Audio Playback
  const playAudio = (base64Audio: string) => {
    if (!base64Audio) return;
    
    setSessionState('Speaking');

    // Stop current audio if playing
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const audio = new Audio(`data:audio/mp3;base64,${base64Audio}`);
    audio.volume = volume; // Set initial volume
    audioRef.current = audio;
    
    audio.onended = () => {
      setSessionState('Idle');
    };

    audio.play().catch(e => {
      console.error("Audio play failed:", e);
      setSessionState('Idle');
    });
  };

  // Stop Audio
  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setSessionState('Idle');
    }
  };

  // Handle Volume Change
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  };

  // Send user message to backend
  const handleSendMessage = async () => {
    if (!inputText.trim()) return;

    // Stop recording if it's on
    if (isRecording) {
        toggleRecording();
    }

    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: Message = { role: 'user', content: inputText, timestamp };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);
    setSessionState('Processing');

    try {
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario_id: scenarioId,
          persona_id: personaId,
          user_input: userMsg.content,
          history: messages.map(m => ({ role: m.role, content: m.content }))
        })
      });

      if (response.ok) {
        const data = await response.json();
        const aiMsg: Message = { 
          role: 'assistant', 
          content: data.text, 
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
        };
        setMessages(prev => [...prev, aiMsg]);
        
        if (data.audio_base64 && autoPlay) {
          playAudio(data.audio_base64);
        } else {
          setSessionState('Idle');
        }
      } else {
        setSessionState('Idle');
      }
    } catch (error) {
      console.error("Chat error:", error);
      setSessionState('Idle');
    } finally {
      setIsLoading(false);
    }
  };

  // End session and redirect to feedback
  const handleEndSession = async () => {
    if (messages.length === 0) {
      router.push('/');
      return;
    }

    setIsLoading(true);
    setSessionState('Summarizing');
    try {
      const response = await fetch('http://localhost:8000/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario_id: scenarioId,
          history: messages.map(m => ({ role: m.role, content: m.content }))
        })
      });

      if (response.ok) {
        const feedbackData = await response.json();
        
        // Calculate duration
        const durationMs = Date.now() - startTime;
        const minutes = Math.floor(durationMs / 60000);
        const seconds = Math.floor((durationMs % 60000) / 1000);
        const durationStr = `${minutes}m ${seconds}s`;

        // Create full session context object
        const fullSessionData = {
            analysis: feedbackData,
            session: {
                scenarioTitle: scenario?.title || 'Unknown Scenario',
                personaName: persona?.name || 'Unknown Persona',
                duration: durationStr,
                turnCount: messages.length,
                transcript: messages
            }
        };

        // Save to localStorage for the feedback page to read
        localStorage.setItem('latest_feedback_session', JSON.stringify(fullSessionData));
        
        // Clear active session storage
        localStorage.removeItem(storageKey);

        router.push(`/feedback`);
      } else {
        alert("Failed to generate feedback. Please try again.");
      }
    } catch (error) {
      console.error("Feedback error:", error);
      alert("Error generating feedback.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 dark:bg-zinc-900">
      {/* Header */}
      <header className="bg-white dark:bg-zinc-800 border-b border-gray-200 dark:border-zinc-700 p-4 shadow-sm z-10 relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-full">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="font-semibold text-lg">{scenario?.title || 'Loading...'}</h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">Talking to: {persona?.name || '...'}</p>
            </div>
          </div>
        <div className="flex items-center gap-3">
           {/* Volume Control */}
           <div className="flex items-center gap-2 bg-gray-100 dark:bg-zinc-700 rounded-full px-3 py-1.5">
             <Volume2 className="w-4 h-4 text-gray-500" />
             <input 
               type="range" 
               min="0" 
               max="1" 
               step="0.1" 
               value={volume} 
               onChange={handleVolumeChange}
               className="w-16 h-1 bg-gray-300 rounded-lg appearance-none cursor-pointer"
             />
           </div>

           <button 
            onClick={() => setAutoPlay(!autoPlay)}
            className={`p-2 rounded-full ${autoPlay ? 'text-blue-600 bg-blue-50' : 'text-gray-400'}`}
            title="Auto-play audio"
          >
            {autoPlay ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          
          <button
            onClick={handleEndSession}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-full text-sm font-medium transition-colors border border-red-200"
            >
              <XCircle className="w-4 h-4" />
              End Session
            </button>
          </div>
        </div>

        {/* Status Indicator Bar (Overlay or Attached to Header) */}
        <div className={`absolute top-full left-0 w-full flex justify-center pointer-events-none transition-all duration-300 ${
           sessionState === 'Idle' ? 'opacity-0 -translate-y-2' : 'opacity-100 translate-y-2'
        }`}>
          <div className={`px-6 py-2 rounded-full shadow-lg font-bold text-sm flex items-center gap-2 pointer-events-auto ${
            sessionState === 'Listening' ? 'bg-red-500 text-white animate-pulse' :
            sessionState === 'Processing' ? 'bg-blue-600 text-white' :
            sessionState === 'Speaking' ? 'bg-green-500 text-white' :
            sessionState === 'Summarizing' ? 'bg-purple-600 text-white' :
            'bg-gray-800 text-white'
          }`}>
            {sessionState === 'Listening' && <Mic className="w-4 h-4" />}
            {sessionState === 'Processing' && <span className="animate-spin text-xl">⟳</span>}
            {sessionState === 'Summarizing' && <span className="animate-spin text-xl">⟳</span>}
            {sessionState === 'Speaking' && (
              <button 
                onClick={stopAudio}
                className="ml-2 p-1 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
                title="Stop Speaking"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            )}
            
            <span>
              {sessionState === 'Listening' ? `Listening... ${formatTime(recordingTime)}` : 
               sessionState === 'Processing' ? 'Thinking...' :
               sessionState === 'Speaking' ? 'Speaking...' : 
               sessionState === 'Summarizing' ? 'Generating Feedback...' : ''}
            </span>
          </div>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-10">
            <p>Start the conversation by saying hello!</p>
            <p className="text-sm mt-2">Goal: {scenario?.goals?.[0]}</p>
          </div>
        )}
        
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl ${
              msg.role === 'user' 
                ? 'bg-blue-600 text-white rounded-br-none' 
                : 'bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-bl-none'
            }`}>
              <p className="whitespace-pre-wrap">{msg.content}</p>
            </div>
            <span className="text-xs text-gray-400 mt-1 px-1">
              {msg.role === 'user' ? 'You' : 'AI'} • {msg.timestamp}
            </span>
          </div>
        ))}
        
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white dark:bg-zinc-800 p-4 rounded-2xl rounded-bl-none border border-gray-200 dark:border-zinc-700">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="bg-white dark:bg-zinc-800 border-t border-gray-200 dark:border-zinc-700 p-4 pb-8">
        
        {/* Permission Error Alert */}
        {permissionError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm flex justify-between items-center max-w-4xl mx-auto">
            <span>{permissionError}</span>
            <button onClick={() => setPermissionError(null)} className="text-red-500 hover:text-red-700">
              <XCircle className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="max-w-4xl mx-auto flex items-end gap-3">
          <button 
            className={`p-4 rounded-full transition-all flex-shrink-0 ${
              isRecording 
                ? 'bg-red-500 text-white shadow-lg' 
                : 'bg-gray-100 dark:bg-zinc-700 hover:bg-gray-200 dark:hover:bg-zinc-600'
            }`}
            onClick={toggleRecording}
          >
            {isRecording ? <Square className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>
          
          <textarea
            ref={textareaRef}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={isRecording ? "Listening..." : "Type a message..."}
            className="flex-1 bg-gray-100 dark:bg-zinc-900 border-none rounded-2xl px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none resize-none min-h-[56px] max-h-32"
            rows={1}
          />
          
          <button 
            onClick={handleSendMessage}
            disabled={!inputText.trim() || isLoading}
            className="p-4 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
          >
            <Send className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
