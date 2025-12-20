import React, { useState, useRef, useEffect } from 'react';
import { generateChatResponse, generateImage } from '../services/aiService';
import { EDU_SYSTEM_PROMPT, STUDENT_SIMULATOR_PROMPT, TRANSLATIONS } from '../constants';
import { TokenContextType, Language, ChatMessage, MessageRole } from '../types';
import { storage } from '../utils/storage';
import { 
  BookOpen, Sparkles, Loader2, PenTool, FileText, CheckCircle, 
  Image as ImageIcon, MessageCircle, UserCircle2, Download, Eraser, Bot, MoveRight, GraduationCap, Book, Bookmark, X
} from 'lucide-react';
import ChatMessageItem from '../components/ChatMessage';

interface Props {
    tokenContext: TokenContextType;
    lang: Language;
    onSave?: (url: string, type: 'image' | 'video', prompt: string) => void;
    onJournal?: (content: string, imageUrl?: string) => void;
}

type EduTool = 'planner' | 'visual' | 'sim' | 'simplify';

const EduTools: React.FC<Props> = ({ tokenContext, lang, onSave, onJournal }) => {
  const t = TRANSLATIONS[lang];
  const [activeTool, setActiveTool] = useState<EduTool>('planner');
  
  const [topic, setTopic] = useState('');
  const [grade, setGrade] = useState('High School');
  const [isLoading, setIsLoading] = useState(false);
  const [textResult, setTextResult] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const STORAGE_KEY_SIM = 'edu_sim';
  const [simMessages, setSimMessages] = useState<ChatMessage[]>(() => {
    const saved = storage.getConversation(STORAGE_KEY_SIM);
    return saved || [];
  });
  const [simInput, setSimInput] = useState('');
  const simScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (simMessages.length > 0) {
      storage.saveConversation(STORAGE_KEY_SIM, simMessages);
    }
  }, [simMessages]);

  useEffect(() => {
      if (simScrollRef.current) {
          simScrollRef.current.scrollTop = simScrollRef.current.scrollHeight;
      }
  }, [simMessages]);

  const resetState = () => {
      setTextResult('');
      setGeneratedImage(null);
      setSimMessages([]);
      setSimInput('');
      setTopic('');
  };

  const handleToolChange = (tool: EduTool) => {
      setActiveTool(tool);
      resetState();
  };

  const handleGenerateText = async () => {
    if (!topic) return;
    if (!tokenContext.consumeTokens(activeTool === 'planner' ? 50 : 30)) return;
    
    setIsLoading(true);
    let prompt = '';
    
    if (activeTool === 'planner') {
        prompt = `Design a comprehensive lesson plan for ${grade} students about "${topic}". Structure: 1. Learning Objectives, 2. Materials, 3. Outline, 4. Assessment. Format: Markdown. Language: ${lang === 'zh' ? 'Chinese' : 'English'}.`;
    } else {
        prompt = `Explain "${topic}" to a ${grade} student. Use simple language and analogies. Format: Markdown. Language: ${lang === 'zh' ? 'Chinese' : 'English'}.`;
    }
    
    try {
      const text = await generateChatResponse('mimo-v2-flash', [], prompt, EDU_SYSTEM_PROMPT);
      setTextResult(text);
    } catch (e) {
      setTextResult("Interface interruption. Please retry.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateImage = async () => {
      if (!topic) return;
      if (!tokenContext.consumeTokens(100)) return;
      
      setIsLoading(true);
      try {
          const prompt = `Premium educational illustration, clear diagram, high-fidelity archival style, detailed: ${topic}`;
          const img = await generateImage(prompt, false);
          setGeneratedImage(img);
      } catch(e) {
          console.error(e);
      } finally {
          setIsLoading(false);
      }
  };

  const handleSimSend = async () => {
      if (!simInput && simMessages.length > 0) return;
      
      if (simMessages.length === 0 && topic) {
          if (!tokenContext.consumeTokens(20)) return;
          const initialMsg: ChatMessage = { id: 'sys', role: MessageRole.MODEL, text: lang === 'zh' ? `(学生准备就绪) 老师，今天我们要探索什么？` : `(Student Ready) Teacher, what shall we explore today?` };
          setSimMessages([initialMsg]);
          return;
      }

      if (!tokenContext.consumeTokens(10)) return;
      const userMsg: ChatMessage = { id: Date.now().toString(), role: MessageRole.USER, text: simInput };
      setSimMessages(prev => [...prev, userMsg]);
      setSimInput('');
      setIsLoading(true);

      try {
        const historyForApi: any = simMessages
          .filter(m => m.text)
          .map(m => ({
            role: m.role === MessageRole.USER ? 'user' : 'assistant',
            parts: [{ text: m.text || '' }]
          }));
        const systemPrompt = `${STUDENT_SIMULATOR_PROMPT}. Grade: ${grade}. Topic: ${topic}. Language: ${lang === 'zh' ? 'Chinese' : 'English'}`;
        const text = await generateChatResponse('mimo-v2-flash', historyForApi, userMsg.text || '', systemPrompt);
        setSimMessages(prev => [...prev, { id: Date.now().toString(), role: MessageRole.MODEL, text }]);
      } catch (e) {
          console.error(e);
      } finally {
          setIsLoading(false);
      }
  };

  const handleJournalOutput = () => {
      if (onJournal && textResult) {
          onJournal(textResult, generatedImage || undefined);
      }
  };

  const renderToolContent = () => {
      switch (activeTool) {
          case 'planner':
          case 'simplify':
              return (
                <div className="h-full flex flex-col animate-fade-in">
                    <div className="glass-card rounded-[2rem] p-8 border border-white/5 mb-8">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
                            <div className="col-span-2">
                                <label className="block text-[10px] font-bold text-bronze uppercase tracking-[0.4em] mb-3">Core Subject / Topic</label>
                                <input 
                                    type="text" 
                                    value={topic}
                                    onChange={e => setTopic(e.target.value)}
                                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:border-bronze/50 transition-all font-light tracking-wide"
                                    placeholder={lang === 'zh' ? "探讨历史文化、科技或社会主题..." : "Culture, History, or Science topic..."}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-bronze uppercase tracking-[0.4em] mb-3">Grade Level</label>
                                <select 
                                    value={grade}
                                    onChange={e => setGrade(e.target.value)}
                                    className="w-full bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:border-bronze/50 transition-all appearance-none cursor-pointer"
                                >
                                    <option className="bg-ink" value="Primary School">Primary School</option>
                                    <option className="bg-ink" value="Middle School">Middle School</option>
                                    <option className="bg-ink" value="High School">High School</option>
                                    <option className="bg-ink" value="University">University</option>
                                </select>
                            </div>
                        </div>
                        <button 
                            onClick={handleGenerateText}
                            disabled={isLoading || !topic}
                            className="w-full group relative h-14 bg-white text-black font-bold rounded-2xl overflow-hidden hover:scale-[1.01] transition-all shadow-2xl"
                        >
                            <div className="absolute inset-0 bg-bronze translate-y-full group-hover:translate-y-0 transition-transform duration-500"></div>
                            <div className="flex items-center justify-center gap-3 relative z-10 transition-colors duration-500">
                                {isLoading ? <Loader2 className="animate-spin" /> : <Sparkles size={18} />}
                                <span className="font-serif tracking-widest uppercase text-xs">{activeTool === 'planner' ? t.edu.planBtn : 'Simplify Synthesis'}</span>
                            </div>
                        </button>
                    </div>

                    {textResult && (
                        <div className="flex-1 glass-card p-10 rounded-[2rem] overflow-y-auto animate-fade-in relative">
                             <div className="prose prose-invert max-w-none">
                                <div className="flex justify-between items-start mb-10 border-b border-white/5 pb-6">
                                    <div>
                                        <span className="text-bronze text-[10px] font-bold tracking-[0.4em] uppercase mb-2 block">Pedagogical Output</span>
                                        <h3 className="text-4xl font-serif font-bold text-white tracking-tight">{topic}</h3>
                                    </div>
                                    <div className="flex gap-3">
                                        <button onClick={handleJournalOutput} className="p-3 rounded-full bg-white/5 text-bronze hover:bg-bronze hover:text-black transition-all" title={t.actions.journal}>
                                            <Book size={20} />
                                        </button>
                                        <button className="p-3 rounded-full bg-white/5 text-bronze hover:bg-bronze hover:text-black transition-all" title={t.edu.export}>
                                            <Download size={20} />
                                        </button>
                                    </div>
                                </div>
                                <div className="text-white/70 leading-relaxed font-light text-lg whitespace-pre-wrap">{textResult}</div>
                             </div>
                        </div>
                    )}
                </div>
              );

          case 'visual':
              return (
                  <div className="h-full flex flex-col animate-fade-in">
                       <div className="glass-card p-8 rounded-[2rem] border border-white/5 mb-8">
                            <label className="block text-[10px] font-bold text-bronze uppercase tracking-[0.4em] mb-3">Visual Descriptor</label>
                            <div className="flex gap-4">
                                <input 
                                    type="text" 
                                    value={topic}
                                    onChange={e => setTopic(e.target.value)}
                                    className="flex-1 bg-white/[0.03] border border-white/10 rounded-2xl p-4 text-white focus:outline-none focus:border-bronze/50 font-light"
                                    placeholder={lang === 'zh' ? "描述课堂视觉图示..." : "Describe educational illustration..."}
                                />
                                <button 
                                    onClick={handleGenerateImage}
                                    disabled={isLoading || !topic}
                                    className="h-14 bg-bronze text-black px-8 rounded-2xl font-bold hover:scale-[1.02] transition-all flex items-center gap-3 tracking-widest uppercase text-xs shadow-2xl disabled:opacity-30"
                                >
                                    {isLoading ? <Loader2 className="animate-spin" /> : <ImageIcon size={18} />}
                                    {t.edu.visualBtn}
                                </button>
                            </div>
                       </div>
                       
                       <div className="flex-1 glass-card rounded-[2rem] border border-white/5 flex items-center justify-center overflow-hidden relative group">
                            {isLoading ? (
                                <div className="text-center">
                                    <Sparkles size={48} className="text-bronze animate-pulse mx-auto mb-4" />
                                    <p className="text-[10px] font-bold text-bronze uppercase tracking-[0.5em]">Synthesizing Visuals...</p>
                                </div>
                            ) : generatedImage ? (
                                <div className="relative w-full h-full p-10 flex items-center justify-center">
                                    <img src={generatedImage} alt="Gen" className="max-h-full max-w-full rounded-2xl shadow-2xl border border-white/10" />
                                    <div className="absolute bottom-10 right-10 flex gap-3 opacity-0 group-hover:opacity-100 transition-all">
                                        <button 
                                            onClick={() => onSave && onSave(generatedImage, 'image', topic)}
                                            className="bg-white/10 backdrop-blur-md text-white p-4 rounded-full shadow-2xl hover:bg-bronze hover:text-black transition-all border border-white/10"
                                        >
                                            <Bookmark size={20} />
                                        </button>
                                        <button 
                                            onClick={() => window.open(generatedImage, '_blank')}
                                            className="bg-bronze text-black p-4 rounded-full shadow-2xl hover:scale-110 transition-all"
                                        >
                                            <Download size={20} />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center opacity-20">
                                    <ImageIcon size={64} className="text-white mx-auto mb-4" />
                                    <p className="text-sm font-light uppercase tracking-widest">{lang === 'zh' ? "等待生成指令" : "Awaiting Synthesis Command"}</p>
                                </div>
                            )}
                       </div>
                  </div>
              );

          case 'sim':
              return (
                  <div className="h-full flex flex-col glass-card rounded-[2.5rem] overflow-hidden border border-white/5 animate-fade-in">
                      <div className="px-10 py-6 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                          <div className="flex items-center gap-4 flex-1">
                              <div className="w-12 h-12 rounded-xl bg-bronze/10 border border-bronze/20 flex items-center justify-center text-bronze">
                                  <UserCircle2 size={24} />
                              </div>
                              <div className="flex-1">
                                  <h3 className="text-xl font-serif font-bold text-white tracking-wide uppercase">{t.edu.tools.sim}</h3>
                                  <p className="text-[9px] text-white/30 font-bold uppercase tracking-widest">{grade} Persona Active</p>
                              </div>
                          </div>
                          {simMessages.length > 0 && (
                            <button 
                              onClick={() => {
                                setSimMessages([]);
                                setSimInput('');
                                storage.clearConversation(STORAGE_KEY_SIM);
                              }}
                              className="text-white/30 hover:text-cinnabar transition-colors p-2"
                              title={lang === 'zh' ? '清除对话' : 'Clear Chat'}
                            >
                              <X size={18} />
                            </button>
                          )}
                          <button onClick={resetState} className="text-white/20 hover:text-cinnabar transition-colors"><Eraser size={18} /></button>
                      </div>

                      <div className="flex-1 overflow-y-auto p-10 space-y-8 custom-scrollbar" ref={simScrollRef}>
                          {simMessages.length === 0 ? (
                              <div className="h-full flex flex-col items-center justify-center text-center">
                                  <Bot size={64} className="text-bronze/20 mb-6" />
                                  <h4 className="text-3xl font-serif text-white mb-4 italic">Interactive Pedagogical Mirror</h4>
                                  <p className="text-white/40 text-sm max-w-sm mb-10 font-light leading-relaxed">
                                      Define a topic. The Intelligence will adopt the persona of a student to evaluate your explanation efficacy.
                                  </p>
                                  <div className="flex flex-col gap-4 w-72">
                                    <input 
                                        type="text" 
                                        value={topic}
                                        onChange={e => setTopic(e.target.value)}
                                        className="bg-white/[0.03] border border-white/10 rounded-xl p-4 text-center text-white focus:outline-none focus:border-bronze/50"
                                        placeholder={t.edu.topic}
                                    />
                                    <button 
                                        onClick={handleSimSend}
                                        disabled={!topic}
                                        className="h-12 bg-white text-black rounded-xl font-bold tracking-widest uppercase text-[10px] hover:bg-bronze transition-colors disabled:opacity-20"
                                    >
                                        {t.edu.simStart}
                                    </button>
                                  </div>
                              </div>
                          ) : (
                              simMessages.map(m => (
                                  <ChatMessageItem key={m.id} message={m} lang={lang} onJournal={onJournal} onSave={onSave} />
                              ))
                          )}
                          {isLoading && (
                              <div className="flex items-center gap-3 text-bronze bg-white/[0.03] border border-bronze/10 px-6 py-3 rounded-full w-fit animate-pulse">
                                  <Loader2 className="animate-spin" size={14} /> <span className="text-[10px] uppercase tracking-widest font-bold">Simulating Cognition...</span>
                              </div>
                          )}
                      </div>

                      {simMessages.length > 0 && (
                          <div className="p-8 px-10 border-t border-white/5 bg-white/[0.01]">
                              <div className="flex gap-4 max-w-4xl mx-auto">
                                  <input 
                                      type="text" 
                                      value={simInput}
                                      onChange={e => setSimInput(e.target.value)}
                                      onKeyDown={e => e.key === 'Enter' && handleSimSend()}
                                      className="flex-1 bg-white/[0.03] border border-white/10 rounded-2xl px-6 py-4 text-white focus:outline-none focus:border-bronze/50"
                                      placeholder={lang === 'zh' ? "回复并引导学生..." : "Respond and guide student..."}
                                  />
                                  <button 
                                      onClick={handleSimSend}
                                      disabled={!simInput || isLoading}
                                      className="w-14 h-14 bg-bronze text-black rounded-2xl flex items-center justify-center hover:scale-105 transition-all disabled:opacity-30 shadow-2xl"
                                  >
                                      <MessageCircle size={24} />
                                  </button>
                              </div>
                          </div>
                      )}
                  </div>
              );
      }
  };

  return (
    <div className="h-full flex overflow-hidden p-6 bg-transparent gap-6">
        <div className="w-80 h-full glass-card rounded-[2.5rem] flex flex-col p-8 overflow-hidden border border-white/5">
            <div className="flex items-center gap-4 mb-12">
                <div className="w-12 h-12 bg-bronze/10 rounded-xl flex items-center justify-center text-bronze">
                    <GraduationCap size={28} />
                </div>
                <div>
                    <h2 className="text-xl font-serif font-bold text-white tracking-tight">{t.edu.title}</h2>
                    <p className="text-[9px] text-bronze uppercase tracking-[0.2em] font-bold">Copilot Active</p>
                </div>
            </div>
            
            <div className="space-y-3 flex-1">
                <div className="text-[10px] font-bold text-white/20 uppercase tracking-[0.4em] mb-4 pl-2">Instruments</div>
                <NavButton active={activeTool === 'planner'} onClick={() => handleToolChange('planner')} icon={<FileText size={18} />} label={t.edu.tools.planner} />
                <NavButton active={activeTool === 'simplify'} onClick={() => handleToolChange('simplify')} icon={<PenTool size={18} />} label={t.edu.tools.simplify} />
                <NavButton active={activeTool === 'visual'} onClick={() => handleToolChange('visual')} icon={<ImageIcon size={18} />} label={t.edu.tools.visual} />
                <NavButton active={activeTool === 'sim'} onClick={() => handleToolChange('sim')} icon={<UserCircle2 size={18} />} label={t.edu.tools.sim} />
            </div>

            <div className="mt-auto p-6 bg-white/[0.02] rounded-2xl border border-white/5">
                <span className="text-[9px] text-white/30 uppercase tracking-[0.2em] block mb-2 font-bold">Interface Info</span>
                <p className="text-[10px] text-white/50 leading-relaxed font-light italic">Pedagogical synthesis powered by Gemini 3 Core for deep instructional logic.</p>
            </div>
        </div>

        <div className="flex-1 overflow-hidden">
            {renderToolContent()}
        </div>
    </div>
  );
};

const NavButton = ({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) => (
    <button 
        onClick={onClick}
        className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all duration-300 group ${
            active 
            ? 'bg-white/[0.05] text-white border border-bronze/20 shadow-inner' 
            : 'text-white/40 hover:text-white hover:bg-white/[0.02]'
        }`}
    >
        <span className={`${active ? 'text-bronze' : 'text-white/20 group-hover:text-white/40'} transition-colors`}>{icon}</span>
        <span className={`text-sm tracking-wide ${active ? 'font-bold' : 'font-light'}`}>{label}</span>
    </button>
);

export default EduTools;