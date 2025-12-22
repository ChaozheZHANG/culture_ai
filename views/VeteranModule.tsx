import React, { useState, useRef, useEffect } from 'react';
import { generateChatResponse, generateSpeech } from '../services/aiService';
import { VETERAN_SYSTEM_PROMPT, TRANSLATIONS } from '../constants';
import { Language, MessageRole, ChatMessage } from '../types';
import { storage } from '../utils/storage';
import ChatMessageItem from '../components/ChatMessage';
import { Mic, Send, Volume2, History, User, Heart, Loader2, Sparkles, MoveLeft, X } from 'lucide-react';

interface Props {
  lang: Language;
}

const VeteranModule: React.FC<Props> = ({ lang }) => {
  const t = TRANSLATIONS[lang];
  const STORAGE_KEY = 'veteran';
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = storage.getConversation(STORAGE_KEY);
    return saved || [];
  });
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 0) {
      storage.saveConversation(STORAGE_KEY, messages);
    }
  }, [messages]);

  useEffect(() => {
    if (chatScrollRef.current) {
        chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  // Decode and play PCM data helper
  const playPCM = async (base64: string) => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    const ctx = audioContextRef.current;
    
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);

    const dataInt16 = new Int16Array(bytes.buffer);
    const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) {
      channelData[i] = dataInt16[i] / 32768.0;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    
    setIsSpeaking(true);
    source.onended = () => setIsSpeaking(false);
    source.start();
  };

  const handleSend = async () => {
    if (!input.trim() || isThinking) return;

    const userMsg: ChatMessage = { id: Date.now().toString(), role: MessageRole.USER, text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);

    try {
      const history = messages
        .filter(m => m.text)
        .map(m => ({
          role: m.role === MessageRole.USER ? 'user' : 'assistant',
        parts: [{ text: m.text || '' }]
      }));

      const text = await generateChatResponse('mimo-v2-flash', history, userMsg.text || '', VETERAN_SYSTEM_PROMPT);
      
      const responseMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: MessageRole.MODEL, text };
      setMessages(prev => {
        const updated = [...prev, responseMsg];
        storage.saveConversation(STORAGE_KEY, updated);
        return updated;
      });
      setIsThinking(false);

      // Trigger TTS
      const audioData = await generateSpeech(text);
      if (audioData) {
        playPCM(audioData);
      }
    } catch (e) {
      console.error(e);
      setIsThinking(false);
    }
  };

  return (
    <div className="h-full bg-obsidian flex flex-col overflow-hidden relative">
      <div className="absolute inset-0 bg-mesh opacity-20 pointer-events-none"></div>

      {/* Header */}
      <div className="px-12 py-8 border-b border-white/5 flex items-center justify-between z-10">
        <div className="flex items-center gap-6">
            <div className="w-12 h-12 bg-cinnabar/10 rounded-xl border border-cinnabar/20 flex items-center justify-center text-cinnabar">
                <History size={24} />
            </div>
            <div>
                <h2 className="text-2xl font-serif font-bold text-white tracking-tight uppercase">{t.veteran.title}</h2>
                <p className="text-[10px] text-white/30 font-bold uppercase tracking-[0.3em]">{t.veteran.subtitle}</p>
            </div>
        </div>
        <div className="flex items-center gap-4">
            <div className={`px-4 py-2 rounded-full border border-white/5 flex items-center gap-3 transition-all ${isSpeaking ? 'bg-cinnabar/10 border-cinnabar/30' : 'bg-white/[0.03]'}`}>
                <div className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-cinnabar animate-pulse' : 'bg-emerald-500'}`}></div>
                <span className="text-[10px] font-bold text-white/50 uppercase tracking-widest">{isSpeaking ? t.veteran.statusSpeaking : t.veteran.statusActive}</span>
            </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Virtual Human Display */}
        <div className="w-1/2 h-full p-12 flex flex-col items-center justify-center relative">
            <div className="relative group">
                {/* Aura effect during speaking */}
                <div className={`absolute inset-0 bg-cinnabar/20 blur-[120px] rounded-full transition-all duration-1000 ${isSpeaking ? 'opacity-100 scale-125' : 'opacity-0 scale-100'}`}></div>
                
                <div className="w-[450px] aspect-[3/4] rounded-[3rem] overflow-hidden border border-white/10 shadow-2xl relative z-10 bg-ink">
                    <img 
                        src="/pic/kangzhan/微信图片_20251218030033_701_42.jpg" 
                        alt="Veteran" 
                        className={`w-full h-full object-cover grayscale transition-all duration-1000 ${isSpeaking ? 'scale-105 contrast-125' : 'contrast-100'}`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent"></div>
                    
                    <div className="absolute bottom-10 left-10 right-10">
                        <div className="flex items-center gap-4 mb-2">
                            <div className="h-px flex-1 bg-white/10"></div>
                            <span className="text-[10px] font-bold text-white/30 uppercase tracking-[0.4em]">Personal Memoir</span>
                            <div className="h-px flex-1 bg-white/10"></div>
                        </div>
                        <h3 className="text-white text-3xl font-serif text-center italic">"Memory is the last bastion of our resilience."</h3>
                    </div>
                </div>
            </div>
            
            <div className="mt-12 max-w-md text-center">
                <p className="text-white/40 font-light leading-relaxed italic">
                    {t.veteran.desc}
                </p>
            </div>
        </div>

        {/* Right: Conversational Interface */}
        <div className="w-1/2 h-full flex flex-col border-l border-white/5 bg-white/[0.01]">
            <div className="px-6 py-4 border-b border-white/5 flex justify-between items-center bg-white/[0.02]">
                <div className="flex items-center gap-3">
                    <Heart size={18} className="text-cinnabar/60" />
                    <span className="text-sm font-bold text-white/80 uppercase tracking-widest">Veteran Dialogue</span>
                </div>
                {messages.length > 0 && (
                    <button 
                        onClick={() => {
                            setMessages([]);
                            storage.clearConversation(STORAGE_KEY);
                        }}
                        className="text-white/30 hover:text-cinnabar transition-colors p-2"
                        title={lang === 'zh' ? '清除对话' : 'Clear Chat'}
                    >
                        <X size={18} />
                    </button>
                )}
            </div>
            <div className="flex-1 overflow-y-auto p-12 space-y-12 custom-scrollbar" ref={chatScrollRef}>
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center opacity-20">
                        <Sparkles size={48} className="mb-6 text-bronze" />
                        <p className="text-sm tracking-widest uppercase font-bold text-center">Awaiting Command from the Present</p>
                    </div>
                ) : (
                    messages.map((m) => (
                        <div key={m.id} className="animate-fade-in">
                            <ChatMessageItem message={m} lang={lang} />
                                {m.role === MessageRole.MODEL && (
                                <div className="flex items-center gap-3 mt-2 ml-12 text-cinnabar/40">
                                        <Volume2 size={14} className={isSpeaking ? 'animate-pulse' : ''} />
                                        <span className="text-[9px] font-bold uppercase tracking-widest">Audio Synchronized</span>
                                    </div>
                                )}
                        </div>
                    ))
                )}
                {isThinking && (
                    <div className="flex items-center gap-4 text-cinnabar bg-white/[0.03] px-8 py-5 rounded-full w-fit animate-pulse">
                        <Loader2 className="animate-spin" size={18} /> 
                        <span className="text-[10px] font-bold tracking-[0.4em] uppercase">Recalling Memories...</span>
                    </div>
                )}
            </div>

            <div className="p-10 border-t border-white/5 bg-obsidian">
                <div className="relative max-w-2xl mx-auto group">
                    <input 
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={t.veteran.inputPlaceholder}
                        disabled={isThinking}
                        className="w-full bg-white/[0.03] border border-white/10 text-white rounded-[2rem] pl-10 pr-20 py-6 focus:outline-none focus:border-cinnabar/50 transition-all text-lg font-light"
                    />
                    <button 
                        onClick={handleSend}
                        disabled={!input.trim() || isThinking}
                        className={`absolute right-3 top-3 bottom-3 px-8 rounded-2xl transition-all ${!input.trim() || isThinking ? 'text-white/10' : 'bg-cinnabar text-white hover:scale-105 shadow-2xl'}`}
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default VeteranModule;