'use client'

import { useState, useEffect, useRef } from 'react';
import { Settings, Search, Info, ChevronDown, ChevronUp, MessageSquare, Trash2 } from 'lucide-react';
import Link from 'next/link';

// Define types (matching backend)
interface Scenario {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  goals: string[];
  skill_focus?: string[]; // Optional, if added to backend
}

interface Persona {
  id: string;
  name: string;
  role: string;
  traits: string[];
}

interface SavedSession {
  key: string;
  scenarioId: string;
  personaId: string;
  lastMessage: string;
  timestamp: string;
  scenarioTitle?: string;
  personaName?: string;
}

export default function Home() {
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [savedSessions, setSavedSessions] = useState<SavedSession[]>([]);

  // Selection State
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('');
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('Medium');

  // Dropdown State
  const [isScenarioOpen, setIsScenarioOpen] = useState(false);
  const [isPersonaOpen, setIsPersonaOpen] = useState(false);
  const scenarioRef = useRef<HTMLDivElement>(null);
  const personaRef = useRef<HTMLDivElement>(null);

  // Search State
  const [scenarioSearch, setScenarioSearch] = useState('');
  const [personaSearch, setPersonaSearch] = useState('');

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (scenarioRef.current && !scenarioRef.current.contains(event.target as Node)) {
        setIsScenarioOpen(false);
      }
      if (personaRef.current && !personaRef.current.contains(event.target as Node)) {
        setIsPersonaOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Fetch Data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const sRes = await fetch('http://localhost:8000/api/scenarios');
        const pRes = await fetch('http://localhost:8000/api/personas');
        
        if (sRes.ok && pRes.ok) {
          const scenariosData = await sRes.json();
          const personasData = await pRes.json();
          setScenarios(scenariosData);
          setPersonas(personasData);
          loadSavedSessions(scenariosData, personasData);
        }
      } catch (error) {
        console.error("Failed to fetch data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Load Saved Sessions from LocalStorage
  const loadSavedSessions = (scenariosList: Scenario[], personasList: Persona[]) => {
    const sessions: SavedSession[] = [];
    if (typeof window !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('chat_session_')) {
          try {
            let scenarioId = '';
            let personaId = '';
            
            for (const s of scenariosList) {
              if (key.includes(s.id)) {
                for (const p of personasList) {
                  if (key.includes(p.id) && key === `chat_session_${s.id}_${p.id}`) {
                    scenarioId = s.id;
                    personaId = p.id;
                    break;
                  }
                }
              }
              if (scenarioId) break;
            }

            if (scenarioId && personaId) {
              const messages = JSON.parse(localStorage.getItem(key) || '[]');
              if (messages.length > 0) {
                const lastMsg = messages[messages.length - 1];
                const scenario = scenariosList.find(s => s.id === scenarioId);
                const persona = personasList.find(p => p.id === personaId);
                
                sessions.push({
                  key,
                  scenarioId,
                  personaId,
                  lastMessage: lastMsg.content,
                  timestamp: lastMsg.timestamp || '',
                  scenarioTitle: scenario?.title || 'Unknown Scenario',
                  personaName: persona?.name || 'Unknown Persona'
                });
              }
            }
          } catch (e) {
            console.error("Error parsing session", key, e);
          }
        }
      }
    }
    setSavedSessions(sessions);
  };

  const deleteSession = (e: React.MouseEvent, key: string) => {
    e.stopPropagation();
    if (confirm("Delete this session history?")) {
      localStorage.removeItem(key);
      // Reload sessions
      loadSavedSessions(scenarios, personas);
    }
  };

  // Filtered Lists
  const filteredScenarios = scenarios.filter(s => 
    s.title.toLowerCase().includes(scenarioSearch.toLowerCase())
  );
  
  const filteredPersonas = personas.filter(p => 
    p.name.toLowerCase().includes(personaSearch.toLowerCase()) || 
    p.role.toLowerCase().includes(personaSearch.toLowerCase())
  );

  // Get Selected Objects for Summary
  const selectedScenario = scenarios.find(s => s.id === selectedScenarioId);
  const selectedPersona = personas.find(p => p.id === selectedPersonaId);

  const handleStart = () => {
    if (selectedScenarioId && selectedPersonaId) {
      window.location.href = `/chat/${selectedScenarioId}/${selectedPersonaId}?difficulty=${selectedDifficulty}`;
    }
  };

  const handleContinueSession = (scenarioId: string, personaId: string) => {
     window.location.href = `/chat/${scenarioId}/${personaId}`;
  };

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-zinc-900 p-6 md:p-12 relative">
      {/* Admin Link */}
      <Link href="/admin" className="absolute top-6 right-6 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
        <Settings className="w-6 h-6" />
      </Link>
      
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold mb-2 text-zinc-800 dark:text-zinc-100">AI Role Player</h1>
        <p className="text-gray-500 dark:text-gray-400 mb-12">Configure your training session</p>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Column: Configuration */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* Saved Sessions Section */}
              {savedSessions.length > 0 && (
                <div className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 mb-8">
                  <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                    <MessageSquare className="w-5 h-5 text-green-600" />
                    Continue Session
                  </h2>
                  <div className="space-y-3">
                    {savedSessions.map((session) => (
                      <div 
                        key={session.key}
                        onClick={() => handleContinueSession(session.scenarioId, session.personaId)}
                        className="p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-700 cursor-pointer transition-colors group relative"
                      >
                        <div className="flex justify-between items-start mb-1">
                          <h3 className="font-medium text-blue-600 dark:text-blue-400">
                            {session.scenarioTitle} <span className="text-gray-400 text-sm">with</span> {session.personaName}
                          </h3>
                          <span className="text-xs text-gray-400">{session.timestamp}</span>
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-1 italic">
                          "{session.lastMessage}"
                        </p>
                        
                        <button 
                          onClick={(e) => deleteSession(e, session.key)}
                          className="absolute right-3 bottom-3 p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Delete Session"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 1. Select Scenario (Dropdown) */}
              <div className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 relative z-20">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <span className="bg-blue-100 text-blue-600 w-6 h-6 rounded-full flex items-center justify-center text-sm">1</span>
                  Select Scenario
                </h2>
                
                <div className="relative" ref={scenarioRef}>
                  <button 
                    onClick={() => setIsScenarioOpen(!isScenarioOpen)}
                    className="w-full flex items-center justify-between p-3 border rounded-lg bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 hover:border-blue-400 transition-colors"
                  >
                    <span className={selectedScenario ? 'text-zinc-900 dark:text-zinc-100' : 'text-gray-400'}>
                      {selectedScenario ? selectedScenario.title : "Choose a scenario..."}
                    </span>
                    {isScenarioOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {isScenarioOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-800 border dark:border-zinc-700 rounded-lg shadow-xl max-h-80 overflow-hidden flex flex-col">
                      <div className="p-2 border-b dark:border-zinc-700">
                        <div className="relative">
                          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                          <input 
                            type="text" 
                            placeholder="Search..." 
                            className="w-full pl-9 pr-4 py-2 text-sm border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-600 focus:ring-1 focus:ring-blue-500 outline-none"
                            value={scenarioSearch}
                            onChange={(e) => setScenarioSearch(e.target.value)}
                            autoFocus
                          />
                        </div>
                      </div>
                      <div className="overflow-y-auto flex-1 p-1">
                        {filteredScenarios.map((s) => (
                          <div 
                            key={s.id}
                            onClick={() => {
                              setSelectedScenarioId(s.id);
                              setIsScenarioOpen(false);
                            }}
                            className={`p-3 rounded cursor-pointer transition-colors ${
                              selectedScenarioId === s.id 
                                ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' 
                                : 'hover:bg-gray-100 dark:hover:bg-zinc-700'
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-medium">{s.title}</span>
                              {/* Difficulty badge removed as per request */}
                            </div>
                            <p className="text-xs text-gray-500 mt-1 line-clamp-1">{s.description}</p>
                          </div>
                        ))}
                        {filteredScenarios.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No results found.</p>}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Select Persona (Dropdown) */}
              <div className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 relative z-10">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <span className="bg-purple-100 text-purple-600 w-6 h-6 rounded-full flex items-center justify-center text-sm">2</span>
                  Select Persona
                </h2>

                <div className="relative" ref={personaRef}>
                  <button 
                    onClick={() => setIsPersonaOpen(!isPersonaOpen)}
                    className="w-full flex items-center justify-between p-3 border rounded-lg bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 hover:border-purple-400 transition-colors"
                  >
                    <span className={selectedPersona ? 'text-zinc-900 dark:text-zinc-100' : 'text-gray-400'}>
                      {selectedPersona ? selectedPersona.name : "Choose a persona..."}
                    </span>
                    {isPersonaOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {isPersonaOpen && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-800 border dark:border-zinc-700 rounded-lg shadow-xl max-h-80 overflow-hidden flex flex-col">
                      <div className="p-2 border-b dark:border-zinc-700">
                        <div className="relative">
                          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                          <input 
                            type="text" 
                            placeholder="Search..." 
                            className="w-full pl-9 pr-4 py-2 text-sm border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-600 focus:ring-1 focus:ring-purple-500 outline-none"
                            value={personaSearch}
                            onChange={(e) => setPersonaSearch(e.target.value)}
                            autoFocus
                          />
                        </div>
                      </div>
                      <div className="overflow-y-auto flex-1 p-1">
                        {filteredPersonas.map((p) => (
                          <div 
                            key={p.id}
                            onClick={() => {
                              setSelectedPersonaId(p.id);
                              setIsPersonaOpen(false);
                            }}
                            className={`p-3 rounded cursor-pointer transition-colors ${
                              selectedPersonaId === p.id 
                                ? 'bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300' 
                                : 'hover:bg-gray-100 dark:hover:bg-zinc-700'
                            }`}
                          >
                            <div className="font-medium">{p.name}</div>
                            <div className="text-xs text-gray-500">{p.role}</div>
                          </div>
                        ))}
                        {filteredPersonas.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No results found.</p>}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 3. Select Difficulty */}
              <div className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <span className="bg-orange-100 text-orange-600 w-6 h-6 rounded-full flex items-center justify-center text-sm">3</span>
                  Difficulty Level
                </h2>
                <div className="flex gap-4">
                  {['Easy', 'Medium', 'Hard'].map((level) => (
                    <button
                      key={level}
                      onClick={() => setSelectedDifficulty(level)}
                      className={`flex-1 py-3 rounded-lg border font-medium transition-all ${
                        selectedDifficulty === level
                          ? 'border-orange-500 bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300'
                          : 'border-gray-200 dark:border-zinc-700 hover:border-orange-300'
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* Right Column: Summary & Start */}
            <div className="lg:col-span-1">
              <div className="sticky top-6 space-y-6">
                
                {/* Mission Briefing Card */}
                <div className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-lg border border-gray-200 dark:border-zinc-700">
                  <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-zinc-800 dark:text-zinc-100">
                    <Info className="w-5 h-5 text-blue-500" />
                    Mission Briefing
                  </h3>

                  {!selectedScenario && !selectedPersona && (
                    <p className="text-gray-400 text-sm italic">Select a scenario and persona to view details.</p>
                  )}

                  {selectedScenario && (
                    <div className="mb-6">
                      <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Scenario Goal</h4>
                      <ul className="list-disc list-inside text-sm space-y-1 text-gray-700 dark:text-gray-300">
                        {selectedScenario.goals.map((g, i) => (
                          <li key={i}>{g}</li>
                        ))}
                      </ul>
                      {/* Suggested Skill Focus (Mocked for now if not in DB) */}
                      <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mt-4 mb-2">Skill Focus</h4>
                      <div className="flex flex-wrap gap-2">
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">Active Listening</span>
                        <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">Objection Handling</span>
                      </div>
                    </div>
                  )}

                  {selectedPersona && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Persona Traits</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedPersona.traits.map((t, i) => (
                          <span key={i} className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded-full">{t}</span>
                        ))}
                      </div>
                      <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mt-4 mb-2">Behavior Notes</h4>
                      <p className="text-sm text-gray-700 dark:text-gray-300 italic">
                        "{selectedPersona.role} who tends to be {selectedPersona.traits.join(', ').toLowerCase()}."
                      </p>
                    </div>
                  )}
                </div>

                {/* Start Button */}
                <button
                  disabled={!selectedScenarioId || !selectedPersonaId}
                  onClick={handleStart}
                  className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold text-lg hover:bg-blue-700 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all transform active:scale-95"
                >
                  Start Role Play
                </button>

              </div>
            </div>

          </div>
        )}
      </div>
    </main>
  );
}
