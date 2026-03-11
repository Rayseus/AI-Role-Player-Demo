'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowLeft, Star, ThumbsUp, AlertCircle, Quote, Copy, Download, Clock, Hash, User, BookOpen } from 'lucide-react';

interface Highlight {
  quote: string;
  type: 'good' | 'improvement';
  comment: string;
}

interface FeedbackData {
  score: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  highlights: Highlight[];
}

interface SessionMetadata {
    scenarioTitle: string;
    personaName: string;
    duration: string;
    turnCount: number;
    transcript: any[];
}

interface FullFeedbackContext {
    analysis: FeedbackData;
    session: SessionMetadata;
}

export default function FeedbackPage() {
  const router = useRouter();
  const [data, setData] = useState<FullFeedbackContext | null>(null);
  
  useEffect(() => {
    const stored = localStorage.getItem('latest_feedback_session');
    if (stored) {
      try {
        setData(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse feedback data", e);
      }
    }
  }, []);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Loading feedback...</p>
      </div>
    );
  }

  const { analysis, session } = data;

  // Determine color based on score
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 60) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const handleCopyTranscript = () => {
      const text = session.transcript.map(m => `${m.role.toUpperCase()} (${m.timestamp}): ${m.content}`).join('\n\n');
      navigator.clipboard.writeText(text);
      alert("Transcript copied to clipboard!");
  };

  const handleDownloadTranscript = () => {
      const text = session.transcript.map(m => `${m.role.toUpperCase()} (${m.timestamp}): ${m.content}`).join('\n\n');
      const blob = new Blob([text], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `transcript-${new Date().toISOString()}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-900 p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex items-center gap-4">
          <button 
            onClick={() => router.push('/')}
            className="p-2 hover:bg-gray-200 dark:hover:bg-zinc-800 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
          <h1 className="text-2xl font-bold">Session Feedback</h1>
        </div>

        {/* Metadata Card */}
        <div className="bg-white dark:bg-zinc-800 rounded-xl p-6 shadow-sm border border-gray-100 dark:border-zinc-700 grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex flex-col items-center p-3 bg-gray-50 dark:bg-zinc-900 rounded-lg">
                <BookOpen className="w-5 h-5 text-blue-500 mb-1" />
                <span className="text-xs text-gray-500">Scenario</span>
                <span className="font-semibold text-center text-sm">{session.scenarioTitle}</span>
            </div>
            <div className="flex flex-col items-center p-3 bg-gray-50 dark:bg-zinc-900 rounded-lg">
                <User className="w-5 h-5 text-purple-500 mb-1" />
                <span className="text-xs text-gray-500">Persona</span>
                <span className="font-semibold text-center text-sm">{session.personaName}</span>
            </div>
            <div className="flex flex-col items-center p-3 bg-gray-50 dark:bg-zinc-900 rounded-lg">
                <Clock className="w-5 h-5 text-orange-500 mb-1" />
                <span className="text-xs text-gray-500">Duration</span>
                <span className="font-semibold text-center text-sm">{session.duration}</span>
            </div>
            <div className="flex flex-col items-center p-3 bg-gray-50 dark:bg-zinc-900 rounded-lg">
                <Hash className="w-5 h-5 text-green-500 mb-1" />
                <span className="text-xs text-gray-500">Turns</span>
                <span className="font-semibold text-center text-sm">{session.turnCount}</span>
            </div>
        </div>

        {/* Score Card */}
        <div className="bg-white dark:bg-zinc-800 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-zinc-700 text-center">
          <div className="mb-2 text-gray-500 uppercase tracking-wider text-sm font-semibold">Overall Score</div>
          <div className={`inline-flex items-center justify-center w-32 h-32 rounded-full border-4 text-5xl font-bold ${getScoreColor(analysis.score)}`}>
            {analysis.score}
          </div>
          <p className="mt-6 text-lg text-gray-700 dark:text-gray-300 max-w-2xl mx-auto">
            "{analysis.summary}"
          </p>
        </div>

        {/* Highlights */}
        {analysis.highlights && analysis.highlights.length > 0 && (
            <div className="space-y-4">
                <h2 className="text-xl font-bold">Key Moments</h2>
                <div className="grid grid-cols-1 gap-4">
                    {analysis.highlights.map((highlight, idx) => (
                        <div key={idx} className={`p-4 rounded-xl border-l-4 ${highlight.type === 'good' ? 'bg-green-50 border-green-500' : 'bg-red-50 border-red-500'} dark:bg-zinc-800`}>
                            <div className="flex items-start gap-3">
                                <Quote className={`w-5 h-5 flex-shrink-0 ${highlight.type === 'good' ? 'text-green-600' : 'text-red-600'}`} />
                                <div>
                                    <p className="italic text-gray-700 dark:text-gray-300 mb-2">"{highlight.quote}"</p>
                                    <p className={`text-sm font-medium ${highlight.type === 'good' ? 'text-green-700' : 'text-red-700'}`}>
                                        {highlight.comment}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Strengths */}
          <div className="bg-white dark:bg-zinc-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-zinc-700">
            <div className="flex items-center gap-2 mb-4 text-green-600">
              <ThumbsUp className="w-5 h-5" />
              <h2 className="font-semibold text-lg">Strengths</h2>
            </div>
            <ul className="space-y-3">
              {analysis.strengths.map((item, idx) => (
                <li key={idx} className="flex gap-3 text-gray-700 dark:text-gray-300">
                  <span className="text-green-500 mt-1">•</span>
                  <span>{item}</span>
                </li>
              ))}
              {analysis.strengths.length === 0 && <li className="text-gray-400 italic">No specific strengths identified.</li>}
            </ul>
          </div>

          {/* Improvements */}
          <div className="bg-white dark:bg-zinc-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-zinc-700">
            <div className="flex items-center gap-2 mb-4 text-orange-600">
              <AlertCircle className="w-5 h-5" />
              <h2 className="font-semibold text-lg">Areas for Improvement</h2>
            </div>
            <ul className="space-y-3">
              {analysis.improvements.map((item, idx) => (
                <li key={idx} className="flex gap-3 text-gray-700 dark:text-gray-300">
                  <span className="text-orange-500 mt-1">•</span>
                  <span>{item}</span>
                </li>
              ))}
              {analysis.improvements.length === 0 && <li className="text-gray-400 italic">Great job! No major improvements needed.</li>}
            </ul>
          </div>
        </div>

        {/* Transcript */}
        <div className="bg-white dark:bg-zinc-800 rounded-2xl p-6 shadow-sm border border-gray-100 dark:border-zinc-700">
            <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-lg">Session Transcript</h2>
                <div className="flex gap-2">
                    <button onClick={handleCopyTranscript} className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-lg text-gray-500" title="Copy to Clipboard">
                        <Copy className="w-5 h-5" />
                    </button>
                    <button onClick={handleDownloadTranscript} className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-lg text-gray-500" title="Download .txt">
                        <Download className="w-5 h-5" />
                    </button>
                </div>
            </div>
            <div className="bg-gray-50 dark:bg-zinc-900 p-4 rounded-xl max-h-96 overflow-y-auto space-y-4 font-mono text-sm">
                {session.transcript.map((msg, idx) => (
                    <div key={idx} className="flex flex-col">
                        <span className={`font-bold ${msg.role === 'user' ? 'text-blue-600' : 'text-purple-600'}`}>
                            {msg.role === 'user' ? 'YOU' : 'AI'} <span className="text-gray-400 font-normal text-xs">({msg.timestamp})</span>
                        </span>
                        <p className="text-gray-700 dark:text-gray-300">{msg.content}</p>
                    </div>
                ))}
            </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-4 mt-8 pb-12">
          <button 
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-gray-200 dark:bg-zinc-700 hover:bg-gray-300 dark:hover:bg-zinc-600 rounded-full font-medium transition-colors"
          >
            Back to Home
          </button>
        </div>

      </div>
    </div>
  );
}
