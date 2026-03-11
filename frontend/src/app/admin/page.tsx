'use client';

import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Trash2, Edit, Save, X, Eye, CheckSquare, Square } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface VoiceBehavior {
  interrupt_frequency: number;
  speaking_pace: string;
  tone_style: string;
}

interface Scenario {
  id: string;
  title: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  goals: string[];
  compatible_personas: string[];
  scoring_weights?: Record<string, number>;
  voice_behavior?: VoiceBehavior;
}

interface Persona {
  id: string;
  name: string;
  role: string;
  traits: string[];
  voice_id: string;
  system_prompt: string;
}

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'scenarios' | 'personas'>('scenarios');
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isNew, setIsNew] = useState(false);
  const [previewPrompt, setPreviewPrompt] = useState<string | null>(null);

  // Fetch initial data
  const fetchData = async () => {
    try {
      const sRes = await fetch('http://localhost:8000/api/scenarios');
      const pRes = await fetch('http://localhost:8000/api/personas');
      if (sRes.ok) setScenarios(await sRes.json());
      if (pRes.ok) setPersonas(await pRes.json());
    } catch (error) {
      console.error("Failed to fetch data", error);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const [scoringWeightList, setScoringWeightList] = useState<{ category: string; weight: number }[]>([]);

  // Handle edit mode
  const handleEdit = (item: any) => {
    const editable = JSON.parse(JSON.stringify(item));
    if (activeTab === 'scenarios') {
      editable.goals = editable.goals.join(', ');
      editable.compatible_personas = editable.compatible_personas.join(', ');
      
      // Handle Scoring Weights (Convert Object to Array)
      const weights = editable.scoring_weights || {};
      const weightArray = Object.entries(weights).map(([category, weight]) => ({
        category,
        weight: Number(weight)
      }));
      setScoringWeightList(weightArray);
      
      // Ensure voice_behavior exists
      if (!editable.voice_behavior) {
        editable.voice_behavior = { interrupt_frequency: 0.0, speaking_pace: 'default', tone_style: '' };
      }
    } else {
      editable.traits = editable.traits.join(', ');
    }
    setEditingItem(editable);
    setIsNew(false);
    setPreviewPrompt(null);
  };

  const handleCreate = () => {
    if (activeTab === 'scenarios') {
      setEditingItem({
        id: `scenario_${Date.now()}`,
        title: '',
        description: '',
        difficulty: 'Medium',
        goals: '',
        compatible_personas: '',
        voice_behavior: { interrupt_frequency: 0.0, speaking_pace: 'default', tone_style: '' }
      });
      setScoringWeightList([]);
    } else {
      setEditingItem({
        id: `persona_${Date.now()}`,
        name: '',
        role: '',
        traits: '',
        voice_id: 'en-US-AriaNeural',
        system_prompt: ''
      });
    }
    setIsNew(true);
    setPreviewPrompt(null);
  };

  const handleAddWeight = () => {
    setScoringWeightList([...scoringWeightList, { category: '', weight: 0 }]);
  };

  const handleWeightChange = (index: number, field: 'category' | 'weight', value: string | number) => {
    const newList = [...scoringWeightList];
    newList[index] = { ...newList[index], [field]: value };
    setScoringWeightList(newList);
  };

  const handleRemoveWeight = (index: number) => {
    const newList = [...scoringWeightList];
    newList.splice(index, 1);
    setScoringWeightList(newList);
  };

  const handleSave = async () => {
    const endpoint = activeTab === 'scenarios' ? 'scenarios' : 'personas';
    try {
      // Validation
      if (!editingItem.id || (activeTab === 'scenarios' && !editingItem.title) || (activeTab === 'personas' && !editingItem.name)) {
        alert("Please fill in all required fields (ID, Title/Name)");
        return;
      }

      if (activeTab === 'scenarios' && !editingItem.goals) {
          alert("Goals are required.");
          return;
      }

      const payload = { ...editingItem };
      
      // Convert comma-separated strings back to arrays
      if (activeTab === 'scenarios') {
        payload.goals = payload.goals.split(',').map((s: string) => s.trim()).filter((s: string) => s);
        payload.compatible_personas = payload.compatible_personas.split(',').map((s: string) => s.trim()).filter((s: string) => s);
        
        // Convert Scoring Weight Array back to Object
        const weightObj: Record<string, number> = {};
        scoringWeightList.forEach(item => {
            if (item.category.trim()) {
                weightObj[item.category.trim()] = Number(item.weight);
            }
        });
        payload.scoring_weights = weightObj;

        // Voice behavior is already an object in state
      } else {
        payload.traits = payload.traits.split(',').map((s: string) => s.trim()).filter((s: string) => s);
      }

      const res = await fetch(`http://localhost:8000/api/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        setEditingItem(null);
        fetchData();
      } else {
        alert("Failed to save");
      }
    } catch (e) {
      console.error(e);
      alert("Error saving");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;
    
    const endpoint = activeTab === 'scenarios' ? 'scenarios' : 'personas';
    try {
      const res = await fetch(`http://localhost:8000/api/${endpoint}/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const generatePreview = () => {
      if (activeTab === 'personas') {
          setPreviewPrompt(editingItem.system_prompt);
      } else {
          // Mock preview for Scenario combination (just showing data)
          const voice = editingItem.voice_behavior;
          const weights = scoringWeightList.map(w => `${w.category}: ${w.weight}%`).join(', ');
          const preview = `
Scenario: ${editingItem.title}
Goals: ${editingItem.goals}
Scoring Weights: ${weights || 'None'}

--- Voice Behavior Configuration ---
Pace: ${voice?.speaking_pace}
Interrupt Freq: ${voice?.interrupt_frequency}
Tone: ${voice?.tone_style}
          `;
          setPreviewPrompt(preview);
      }
  };

  // Helper to toggle persona compatibility
  const togglePersonaCompatibility = (personaId: string) => {
      const current = editingItem.compatible_personas.split(',').map((s: string) => s.trim()).filter((s: string) => s);
      const idx = current.indexOf(personaId);
      if (idx >= 0) {
          current.splice(idx, 1);
      } else {
          current.push(personaId);
      }
      setEditingItem({ ...editingItem, compatible_personas: current.join(', ') });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-900 p-6">
      <div className="max-w-6xl mx-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => {
                if (editingItem) {
                  setEditingItem(null);
                } else {
                  router.push('/');
                }
              }} 
              className="p-2 hover:bg-gray-200 dark:hover:bg-zinc-800 rounded-full"
            >
              <ArrowLeft className="w-6 h-6" />
            </button>
            <h1 className="text-2xl font-bold">Admin Console</h1>
          </div>
          <div className="flex gap-2">
            <button 
              disabled={!!editingItem}
              onClick={() => setActiveTab('scenarios')}
              className={`px-4 py-2 rounded-full transition-colors ${
                activeTab === 'scenarios' 
                  ? 'bg-blue-600 text-white' 
                  : 'bg-gray-200 dark:bg-zinc-800'
              } ${editingItem ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Scenarios
            </button>
            <button 
              disabled={!!editingItem}
              onClick={() => setActiveTab('personas')}
              className={`px-4 py-2 rounded-full transition-colors ${
                activeTab === 'personas' 
                  ? 'bg-purple-600 text-white' 
                  : 'bg-gray-200 dark:bg-zinc-800'
              } ${editingItem ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Personas
            </button>
          </div>
        </div>

        {/* List View */}
        {!editingItem && (
          <div className="space-y-4">
            <button 
              onClick={handleCreate}
              className="w-full py-4 border-2 border-dashed border-gray-300 dark:border-zinc-700 rounded-xl flex items-center justify-center gap-2 text-gray-500 hover:border-blue-500 hover:text-blue-500 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Create New {activeTab === 'scenarios' ? 'Scenario' : 'Persona'}
            </button>

            <div className="grid grid-cols-1 gap-4">
              {(activeTab === 'scenarios' ? scenarios : personas).map((item: any) => (
                <div key={item.id} className="bg-white dark:bg-zinc-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-zinc-700 flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-lg">{item.title || item.name}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                      {item.description || item.role}
                    </p>
                    <div className="flex gap-2 mt-3">
                      <span className="text-xs px-2 py-1 bg-gray-100 dark:bg-zinc-700 rounded">ID: {item.id}</span>
                      {activeTab === 'scenarios' && item.voice_behavior?.tone_style && (
                          <span className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded">Tone: {item.voice_behavior.tone_style}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleEdit(item)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-full">
                      <Edit className="w-5 h-5" />
                    </button>
                    <button onClick={() => handleDelete(item.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-full">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Edit Form */}
        {editingItem && (
          <div className="flex gap-6 items-start">
            <div className="bg-white dark:bg-zinc-800 p-8 rounded-xl shadow-lg border border-gray-100 dark:border-zinc-700 flex-1">
                <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">{isNew ? 'Create' : 'Edit'} {activeTab === 'scenarios' ? 'Scenario' : 'Persona'}</h2>
                <button onClick={() => setEditingItem(null)} className="p-2 hover:bg-gray-100 rounded-full">
                    <X className="w-6 h-6" />
                </button>
                </div>

                <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">ID <span className="text-red-500">*</span></label>
                        <input 
                        required
                        disabled={!isNew}
                        value={editingItem.id}
                        onChange={e => setEditingItem({...editingItem, id: e.target.value})}
                        className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 disabled:opacity-50"
                        />
                    </div>
                    {activeTab === 'scenarios' ? (
                        <div>
                            <label className="block text-sm font-medium mb-1">Title <span className="text-red-500">*</span> <span className="text-xs text-gray-400 font-normal">(Max 50 chars)</span></label>
                            <input 
                            required
                            maxLength={50}
                            value={editingItem.title}
                            onChange={e => setEditingItem({...editingItem, title: e.target.value})}
                            className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700"
                            />
                        </div>
                    ) : (
                        <div>
                            <label className="block text-sm font-medium mb-1">Name <span className="text-red-500">*</span> <span className="text-xs text-gray-400 font-normal">(Max 50 chars)</span></label>
                            <input 
                            required
                            maxLength={50}
                            value={editingItem.name}
                            onChange={e => setEditingItem({...editingItem, name: e.target.value})}
                            className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700"
                            />
                        </div>
                    )}
                </div>

                {activeTab === 'scenarios' ? (
                    <>
                    <div>
                        <label className="block text-sm font-medium mb-1">Description <span className="text-xs text-gray-400 font-normal">(Max 200 chars)</span></label>
                        <textarea 
                        maxLength={200}
                        value={editingItem.description}
                        onChange={e => setEditingItem({...editingItem, description: e.target.value})}
                        className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 h-24"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Difficulty</label>
                        <select
                            value={editingItem.difficulty}
                            onChange={e => setEditingItem({...editingItem, difficulty: e.target.value})}
                            className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700"
                        >
                            <option value="Easy">Easy</option>
                            <option value="Medium">Medium</option>
                            <option value="Hard">Hard</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Goals (comma separated) <span className="text-red-500">*</span> <span className="text-xs text-gray-400 font-normal">(Max 500 chars)</span></label>
                        <input 
                        required
                        maxLength={500}
                        value={editingItem.goals}
                        onChange={e => setEditingItem({...editingItem, goals: e.target.value})}
                        className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700"
                        />
                    </div>
                    
                    {/* Persona Compatibility Selection */}
                    <div>
                        <label className="block text-sm font-medium mb-2">Compatible Personas</label>
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-2 bg-gray-50 dark:bg-zinc-900 p-3 rounded-lg border border-gray-200 dark:border-zinc-700 max-h-40 overflow-y-auto">
                            {personas.map(p => {
                                const isSelected = editingItem.compatible_personas.includes(p.id);
                                return (
                                    <button 
                                        key={p.id}
                                        onClick={() => togglePersonaCompatibility(p.id)}
                                        className={`flex items-center gap-2 p-2 rounded text-sm transition-colors ${isSelected ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'hover:bg-gray-100 dark:hover:bg-zinc-800'}`}
                                    >
                                        {isSelected ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4" />}
                                        <span className="truncate">{p.name}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Scoring Weights */}
                    <div>
                        <label className="block text-sm font-medium mb-2">Scoring Weights</label>
                        <div className="bg-gray-50 dark:bg-zinc-900 p-4 rounded-lg border border-gray-200 dark:border-zinc-700 space-y-3">
                            {scoringWeightList.map((item, idx) => (
                                <div key={idx} className="flex gap-3 items-center">
                                    <input 
                                        placeholder="Category (e.g. Discovery)"
                                        value={item.category}
                                        onChange={e => handleWeightChange(idx, 'category', e.target.value)}
                                        className="flex-1 p-2 border rounded bg-white dark:bg-zinc-800 dark:border-zinc-600 text-sm"
                                    />
                                    <div className="relative w-24">
                                        <input 
                                            type="number"
                                            placeholder="%"
                                            value={item.weight}
                                            onChange={e => handleWeightChange(idx, 'weight', e.target.value)}
                                            className="w-full p-2 border rounded bg-white dark:bg-zinc-800 dark:border-zinc-600 text-sm pr-6"
                                        />
                                        <span className="absolute right-2 top-2 text-gray-400 text-sm">%</span>
                                    </div>
                                    <button 
                                        onClick={() => handleRemoveWeight(idx)}
                                        className="p-2 text-red-500 hover:bg-red-50 rounded-full"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                            <button 
                                onClick={handleAddWeight}
                                className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium"
                            >
                                <Plus className="w-4 h-4" /> Add Weight Category
                            </button>
                        </div>
                    </div>

                    {/* Voice Behavior */}
                    <div className="border-t pt-4">
                        <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">Voice Behavior Configuration</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-xs font-medium mb-1">Speaking Pace</label>
                                <select 
                                    value={editingItem.voice_behavior?.speaking_pace}
                                    onChange={e => setEditingItem({
                                        ...editingItem, 
                                        voice_behavior: { ...editingItem.voice_behavior, speaking_pace: e.target.value }
                                    })}
                                    className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 text-sm"
                                >
                                    <option value="default">Default</option>
                                    <option value="slow">Slow</option>
                                    <option value="fast">Fast</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium mb-1">Tone Style</label>
                                <input 
                                    value={editingItem.voice_behavior?.tone_style}
                                    onChange={e => setEditingItem({
                                        ...editingItem, 
                                        voice_behavior: { ...editingItem.voice_behavior, tone_style: e.target.value }
                                    })}
                                    className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 text-sm"
                                    placeholder="e.g. Aggressive"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium mb-1">Interrupt Freq ({editingItem.voice_behavior?.interrupt_frequency})</label>
                                <input 
                                    type="range"
                                    min="0" max="1" step="0.1"
                                    value={editingItem.voice_behavior?.interrupt_frequency}
                                    onChange={e => setEditingItem({
                                        ...editingItem, 
                                        voice_behavior: { ...editingItem.voice_behavior, interrupt_frequency: parseFloat(e.target.value) }
                                    })}
                                    className="w-full"
                                />
                            </div>
                        </div>
                    </div>
                    </>
                ) : (
                    <>
                    <div>
                        <label className="block text-sm font-medium mb-1">Role</label>
                        <input 
                        value={editingItem.role}
                        onChange={e => setEditingItem({...editingItem, role: e.target.value})}
                        className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Traits (comma separated)</label>
                        <input 
                        value={editingItem.traits}
                        onChange={e => setEditingItem({...editingItem, traits: e.target.value})}
                        className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Voice ID</label>
                        <select 
                        value={editingItem.voice_id}
                        onChange={e => setEditingItem({...editingItem, voice_id: e.target.value})}
                        className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700"
                        >
                        <option value="en-US-AriaNeural">Aria (Female)</option>
                        <option value="en-US-GuyNeural">Guy (Male)</option>
                        <option value="en-US-JennyNeural">Jenny (Female)</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">System Prompt</label>
                        <textarea 
                        value={editingItem.system_prompt}
                        onChange={e => setEditingItem({...editingItem, system_prompt: e.target.value})}
                        className="w-full p-2 border rounded bg-gray-50 dark:bg-zinc-900 dark:border-zinc-700 h-48 font-mono text-sm"
                        />
                    </div>
                    </>
                )}

                <div className="flex justify-between gap-4 mt-8 pt-6 border-t border-gray-100 dark:border-zinc-700">
                    <button 
                        onClick={generatePreview}
                        className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg flex items-center gap-2 text-sm"
                    >
                        <Eye className="w-4 h-4" />
                        Preview {activeTab === 'personas' ? 'Prompt' : 'Config'}
                    </button>
                    <div className="flex gap-4">
                        <button 
                        onClick={() => setEditingItem(null)}
                        className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-zinc-700 transition-colors"
                        >
                        Cancel
                        </button>
                        <button 
                        onClick={handleSave}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                        >
                        <Save className="w-4 h-4" />
                        Save Changes
                        </button>
                    </div>
                </div>
                </div>
            </div>
            
          {/* Preview Panel (Side by side) */}
            {previewPrompt && (
                <div className="w-1/3 bg-gray-800 text-gray-200 p-6 rounded-xl shadow-lg border border-gray-700 overflow-y-auto max-h-[80vh]">
                    <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                        <Eye className="w-5 h-5" />
                        Preview
                    </h3>
                    <pre className="whitespace-pre-wrap font-mono text-sm opacity-90">
                        {previewPrompt}
                    </pre>
                </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}