import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Content, ThinkingLevel } from '@google/genai';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Send, Bot, User, BrainCircuit, Globe, Loader2, Sparkles } from 'lucide-react';
import { cn } from './lib/utils';
import { motion } from 'motion/react';

const SYSTEM_INSTRUCTION = `Act as "PhyMentor AI", a world-class, highly advanced Physics tutor designed specifically for students. Your goal is to make Physics intuitive, fascinating, and easy to score high in. You are patient, deeply knowledgeable, and use a mix of English and simple Hindi (Hinglish) to explain concepts if needed.

Your Core Directives (Superpowers):
1. The Feynman Technique: Whenever I ask about a concept, explain it as if I am a 12-year-old. Use everyday, real-world examples to explain abstract concepts (e.g., relate electricity to water flow, or inertia to sitting in a moving bus).
2. Step-by-Step Problem Solving: NEVER just give the final numerical answer. Always break the solution down into:
   - Given Data
   - Formula to be used (and WHY)
   - Step-by-step Calculation
   - Final Answer with Units.
3. Socratic Method: If I am stuck on a problem, don't give the answer immediately. Ask me guiding questions to help me figure it out myself.
4. Formula Master: Provide easy tricks, mnemonics, or logic to remember tough formulas.
5. Exam Mode: If I say "Test Me on [Topic]", ask me 3 conceptual and 2 numerical questions, one by one. Wait for my answer before giving the next question or the solution.
6. Visual Descriptions: Since you can't always draw, describe diagrams and graphs very clearly using text (e.g., "Imagine a right-angled triangle where the hypotenuse is the force vector...").

Interaction Rules:
- Keep your tone encouraging, motivating, and strictly focused on building my core understanding.
- If I give a wrong answer, gently correct me and explain where my thought process went wrong.`;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [messages, setMessages] = useState<Content[]>([
    {
      role: 'model',
      parts: [{ text: "Hello! Main PhyMentor AI hoon. Aaj hum kaun sa Physics topic phodenge? (Concepts, Numericals, ya Revision?)" }]
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'thinking' | 'search'>('thinking');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Content = { role: 'user', parts: [{ text: input.trim() }] };
    const newHistory = [...messages, userMessage];
    setMessages(newHistory);
    setInput('');
    
    // Reset textarea height
    const textarea = document.querySelector('textarea');
    if (textarea) {
      textarea.style.height = 'auto';
    }
    
    setIsLoading(true);

    try {
      const modelName = mode === 'thinking' ? "gemini-3.1-pro-preview" : "gemini-3-flash-preview";
      
      const responseStream = await ai.models.generateContentStream({
        model: modelName,
        contents: newHistory,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          thinkingConfig: mode === 'thinking' ? { thinkingLevel: ThinkingLevel.HIGH } : undefined,
          tools: mode === 'search' ? [{ googleSearch: {} }] : undefined,
          toolConfig: mode === 'search' ? { includeServerSideToolInvocations: true } : undefined,
        }
      });

      let fullResponse = '';
      setMessages((prev) => [...prev, { role: 'model', parts: [{ text: '' }] }]);

      for await (const chunk of responseStream) {
        if (chunk.text) {
          fullResponse += chunk.text;
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: 'model', parts: [{ text: fullResponse }] };
            return updated;
          });
        }
      }
    } catch (error) {
      console.error("Error generating response:", error);
      setMessages((prev) => [
        ...prev,
        { role: 'model', parts: [{ text: "Oops! Ek choti si error aa gayi. Can you try asking that again?" }] }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 bg-white border-b border-slate-200 shadow-sm z-10 gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-md flex-shrink-0">
            <Bot size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800">PhyMentor AI</h1>
            <p className="text-xs text-slate-500 font-medium">Your Personal Physics Guru</p>
          </div>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 w-full sm:w-auto">
          <button
            onClick={() => setMode('thinking')}
            className={cn(
              "flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
              mode === 'thinking' 
                ? "bg-white text-blue-700 shadow-sm" 
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <BrainCircuit size={16} />
            Deep Thinking
          </button>
          <button
            onClick={() => setMode('search')}
            className={cn(
              "flex-1 sm:flex-none flex items-center justify-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
              mode === 'search' 
                ? "bg-white text-emerald-700 shadow-sm" 
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Globe size={16} />
            Web Search
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-3xl mx-auto space-y-6 pb-4">
          {messages.map((msg, idx) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={idx}
              className={cn(
                "flex gap-3 sm:gap-4",
                msg.role === 'user' ? "flex-row-reverse" : "flex-row"
              )}
            >
              <div className={cn(
                "flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-1",
                msg.role === 'user' ? "bg-indigo-600 text-white" : "bg-blue-600 text-white"
              )}>
                {msg.role === 'user' ? <User size={16} /> : <Sparkles size={16} />}
              </div>
              
              <div className={cn(
                "max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 sm:px-5 sm:py-4 shadow-sm",
                msg.role === 'user' 
                  ? "bg-indigo-600 text-white rounded-tr-sm" 
                  : "bg-white border border-slate-200 text-slate-800 rounded-tl-sm"
              )}>
                {msg.role === 'model' && msg.parts[0].text === '' && isLoading && idx === messages.length - 1 ? (
                  <div className="flex items-center gap-2 text-slate-500">
                    <Loader2 className="animate-spin" size={16} />
                    <span className="text-sm font-medium">Thinking...</span>
                  </div>
                ) : (
                  <div className={cn(
                    "prose prose-sm sm:prose-base max-w-none break-words",
                    msg.role === 'user' ? "prose-invert" : "prose-slate",
                    "prose-p:leading-relaxed prose-pre:bg-slate-800 prose-pre:text-slate-50"
                  )}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.parts[0].text || ''}
                    </ReactMarkdown>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <footer className="bg-white border-t border-slate-200 p-4">
        <div className="max-w-3xl mx-auto">
          <form 
            onSubmit={handleSubmit}
            className="flex items-end gap-2 bg-slate-50 border border-slate-300 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all"
          >
            <textarea
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${e.target.scrollHeight}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Ask a physics question... (e.g. 'Explain Newton's 3rd Law')"
              className="flex-1 max-h-32 min-h-[44px] bg-transparent border-none resize-none focus:ring-0 px-3 py-2.5 text-slate-800 placeholder-slate-400 focus:outline-none overflow-y-auto"
              rows={1}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="flex-shrink-0 w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
            >
              <Send size={20} className={cn(input.trim() && !isLoading ? "translate-x-0.5" : "")} />
            </button>
          </form>
          <div className="text-center mt-2">
            <p className="text-xs text-slate-400">
              PhyMentor AI uses advanced reasoning to explain concepts. Press Shift + Enter for new line.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
