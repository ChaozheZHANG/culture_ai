import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, MessageRole, TokenContextType, Language } from '../types';
import ChatMessageItem from '../components/ChatMessage';
import { generateChatResponse, generateImage } from '../services/aiService';
import { HISTORY_KNOWLEDGE_BASE, TRANSLATIONS, HISTORY_PROMPTS, STYLE_PRESETS } from '../constants';
import { storage } from '../utils/storage';
import { MessageSquare, Image as ImageIcon, Send, Loader2, ScrollText, X, ChevronRight, Upload, XCircle, FolderOpen, ChevronDown, ChevronUp, Settings } from 'lucide-react';

interface Props {
  tokenContext: TokenContextType;
  lang: Language;
  onSave: (url: string, type: 'image' | 'video', prompt: string) => void;
  onJournal: (content: string, imageUrl?: string) => void;
}

const HistoryModule: React.FC<Props> = ({ tokenContext, lang, onSave, onJournal }) => {
  const t = TRANSLATIONS[lang];
  const prompts = HISTORY_PROMPTS[lang];
  const styles = STYLE_PRESETS.history;

  const STORAGE_KEY = 'history';
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = storage.getConversation(STORAGE_KEY);
    return saved.length > 0 ? saved : [];
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mode, setMode] = useState<'CHAT' | 'IMAGE'>('CHAT');
  const [selectedStyle, setSelectedStyle] = useState(styles[0]);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  // Nano API 图片生成参数（默认启用并使用最强模型）
  const [useNano, setUseNano] = useState(true); // 默认启用Nano API
  const [nanoModel, setNanoModel] = useState<'nano-banana' | 'nano-banana-pro'>('nano-banana-pro'); // 默认使用最强模型
  const [nanoResolution, setNanoResolution] = useState<'1K' | '2K' | '4K'>('2K'); // 默认使用2K分辨率
  const [nanoNumImages, setNanoNumImages] = useState(1);
  const [nanoAspectRatio, setNanoAspectRatio] = useState<'21:9' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3' | '5:4' | '4:5' | '1:1'>('1:1');
  
  // 图生图功能：上传的图片和预设图片
  const [uploadedImages, setUploadedImages] = useState<(File | string)[]>([]);
  const [showPresetImages, setShowPresetImages] = useState(false);
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false); // 高级选项折叠状态
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // 预设的抗战历史图片列表（LoRA训练参考图片）
  // 这些图片作为图生图的参考，可以模拟LoRA模型的效果
  const presetImages = [
    '/pic/kangzhan/微信图片_20251218035234_725_42.png',
    '/pic/kangzhan/微信图片_20251218030028_697_42.jpg',
    '/pic/kangzhan/微信图片_20251218030029_698_42.jpg',
    '/pic/kangzhan/微信图片_20251218030031_699_42.jpg',
    '/pic/kangzhan/微信图片_20251218030032_700_42.jpg',
    '/pic/kangzhan/微信图片_20251218030033_701_42.jpg',
    '/pic/kangzhan/微信图片_20251218030035_702_42.jpg',
    '/pic/kangzhan/微信图片_20251218030036_703_42.jpg',
    '/pic/kangzhan/微信图片_20251218030038_704_42.jpg',
    '/pic/kangzhan/微信图片_20251218030039_705_42.jpg',
    '/pic/kangzhan/微信图片_20251218030040_706_42.jpg',
    '/pic/kangzhan/微信图片_20251218030042_707_42.jpg',
    '/pic/kangzhan/微信图片_20251218030043_708_42.jpg',
    '/pic/kangzhan/微信图片_20251218030044_709_42.jpg',
    '/pic/kangzhan/微信图片_20251218030046_710_42.jpg',
    '/pic/kangzhan/微信图片_20251218030047_711_42.jpg',
    '/pic/kangzhan/微信图片_20251218030049_712_42.jpg',
    '/pic/kangzhan/微信图片_20251218030050_713_42.jpg',
    '/pic/kangzhan/微信图片_20251218030051_714_42.jpg',
    '/pic/kangzhan/微信图片_20251218030053_715_42.jpg',
    '/pic/kangzhan/微信图片_20251218030054_716_42.jpg',
    '/pic/kangzhan/微信图片_20251218030055_717_42.jpg',
    '/pic/kangzhan/微信图片_20251218030057_718_42.jpg',
    '/pic/kangzhan/微信图片_20251218030058_719_42.jpg',
    '/pic/kangzhan/微信图片_20251218030100_720_42.jpg',
    '/pic/kangzhan/微信图片_20251218030101_721_42.jpg',
    '/pic/kangzhan/微信图片_20251218030103_722_42.jpg',
  ];
  
  // 默认选择一张参考图片作为LoRA风格参考（图生图）
  useEffect(() => {
    // 如果是图片生成模式且还没有选择参考图片，默认选择第一张
    if (mode === 'IMAGE' && uploadedImages.length === 0 && presetImages.length > 0) {
      // 可以选择默认使用参考图片，或者让用户手动选择
      // 这里我们默认不自动选择，让用户主动选择以获得更好的控制
    }
  }, [mode]);

  useEffect(() => {
    if (messages.length > 0) {
      storage.saveConversation(STORAGE_KEY, messages);
    }
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isLoading]);

  const handleSend = async (overrideInput?: string) => {
    let textToSend = overrideInput || input;
    if (!textToSend.trim() || isLoading) return;
    const cost = mode === 'IMAGE' ? 120 : 15;
    if (!tokenContext.consumeTokens(cost)) return;
    if (mode === 'IMAGE' && selectedStyle && !textToSend.includes(selectedStyle.prompt)) {
        textToSend = `${textToSend}, ${selectedStyle.prompt}`;
    }
    const userMsg: ChatMessage = { id: Date.now().toString(), role: MessageRole.USER, text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);
    try {
      let responseMsg: ChatMessage = { id: (Date.now() + 1).toString(), role: MessageRole.MODEL };
      if (mode === 'CHAT') {
        const historyForApi: any = messages
          .filter(m => m.text)
          .map(m => ({ 
            role: m.role === MessageRole.USER ? 'user' : 'assistant', 
            parts: [{ text: m.text || '' }] 
          }));
        responseMsg.text = await generateChatResponse('mimo-v2-flash', historyForApi, userMsg.text || '', HISTORY_KNOWLEDGE_BASE);
      } else if (mode === 'IMAGE') {
        let imageResult: string | string[] | null = null;
        try {
          if (useNano) {
            imageResult = await generateImage(userMsg.text || '', true, true, {
              model: nanoModel,
              resolution: nanoResolution,
              numImages: nanoNumImages,
              aspectRatio: nanoAspectRatio,
              filesUrl: uploadedImages.length > 0 ? uploadedImages : undefined
            });
          } else {
            imageResult = await generateImage(userMsg.text || '', true, false);
          }
          
          if (imageResult) {
            responseMsg.image = imageResult;
            if (Array.isArray(imageResult)) {
              responseMsg.text = lang === 'zh' ? `✅ 已生成 ${imageResult.length} 张历史影像` : `✅ Generated ${imageResult.length} historical images`;
            } else {
              responseMsg.text = lang === 'zh' ? `✅ 历史影像复原完毕` : `✅ Historical Image Restored`;
            }
          } else {
            responseMsg.text = lang === 'zh' ? `⚠️ 图像生成失败，请重试` : `⚠️ Image generation failed, please try again`;
          }
        } catch (imageError: any) {
          console.error('Image generation error:', imageError);
          responseMsg.text = lang === 'zh' 
            ? `⚠️ 图像生成失败：${imageError.message || '未知错误'}。请检查网络连接和API配置。` 
            : `⚠️ Image generation failed: ${imageError.message || 'Unknown error'}. Please check network and API configuration.`;
        }
      }
      setMessages(prev => {
        const updated = [...prev, responseMsg];
        storage.saveConversation(STORAGE_KEY, updated);
        return updated;
      });
    } catch (err) {
      setMessages(prev => {
        const updated = [...prev, { id: Date.now().toString(), role: MessageRole.MODEL, text: "Error processing request." }];
        storage.saveConversation(STORAGE_KEY, updated);
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex h-full bg-obsidian relative text-gray-200">
      <div className="flex-1 flex flex-col h-full relative z-10 px-6 py-6">
        <div className="flex-1 glass-card rounded-[2.5rem] flex flex-col overflow-hidden border border-white/5 relative">
            <div className="px-6 md:px-10 py-6 border-b border-white/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/[0.02]">
                <div className="flex items-center gap-4 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-cinnabar/10 flex items-center justify-center text-cinnabar border border-cinnabar/20">
                        <ScrollText size={20} />
                    </div>
                    <div className="flex-1">
                        <h2 className="text-xl font-serif font-bold text-white tracking-wide uppercase">{t.menu.history}</h2>
                        <p className="text-[9px] text-white/30 font-bold uppercase tracking-widest">Historical Echo Chamber</p>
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
                <div className="flex bg-black/40 p-1.5 rounded-2xl border border-white/5 w-full md:w-auto">
                    <button onClick={() => setMode('CHAT')} className={`flex-1 md:flex-initial px-4 md:px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${mode === 'CHAT' ? 'bg-white/10 text-white' : 'text-white/30 hover:text-white'}`}>
                        {t.modes.chat}
                    </button>
                    <button onClick={() => setMode('IMAGE')} className={`flex-1 md:flex-initial px-4 md:px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all ${mode === 'IMAGE' ? 'bg-white/10 text-white' : 'text-white/30 hover:text-white'}`}>
                        {t.modes.image}
                    </button>
                </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6 md:p-10 custom-scrollbar" ref={scrollRef}>
                {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center max-w-4xl mx-auto animate-fade-in">
                        <div className="w-24 h-24 rounded-[2rem] bg-gradient-to-br from-cinnabar to-ink border border-cinnabar/20 flex items-center justify-center mb-10 shadow-2xl">
                            <ScrollText size={40} className="text-white" />
                        </div>
                        <h3 className="text-6xl font-serif font-bold text-white mb-6 tracking-tighter">{t.welcomeHistory}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
                            {prompts.map((p, idx) => (
                                <button key={idx} onClick={() => { if(p.label.includes('肖像') || p.label.includes('Portrait')) setMode('IMAGE'); handleSend(p.prompt); }} className="text-left bg-white/[0.02] border border-white/5 p-8 rounded-[2rem] hover:bg-white/[0.05] hover:border-cinnabar/30 transition-all group">
                                    <div className="flex justify-between items-center mb-4"><span className="text-[10px] font-bold text-cinnabar uppercase tracking-[0.3em]">{p.label}</span><ChevronRight size={14}/></div>
                                    <span className="text-sm text-white/60 italic font-light line-clamp-2">"{p.prompt}"</span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="max-w-4xl mx-auto space-y-12">
                        {messages.map(m => <ChatMessageItem key={m.id} message={m} lang={lang} onSave={onSave} onJournal={onJournal} imageScale={1.35} />)}
                        {isLoading && <div className="flex items-center gap-4 text-cinnabar bg-white/[0.03] px-8 py-5 rounded-full w-fit animate-pulse mx-auto">
                            <Loader2 className="animate-spin" size={18} /> <span className="text-[10px] font-bold tracking-[0.4em] uppercase">{t.loading}</span>
                        </div>}
                    </div>
                )}
            </div>
            <div className="p-8 px-10 bg-white/[0.01] border-t border-white/5">
                <div className="max-w-4xl mx-auto">
                  {(mode === 'IMAGE') && (
                      <div className="flex gap-3 mb-6 overflow-x-auto scrollbar-hide py-1">
                          {styles.map(s => <button key={s.id} onClick={() => setSelectedStyle(s)} className={`px-5 py-2 rounded-full text-[9px] font-bold uppercase tracking-widest border transition-all ${selectedStyle.id === s.id ? 'bg-cinnabar text-white border-cinnabar' : 'bg-white/5 text-white/40 border-white/10'}`}>{s.label}</button>)}
                      </div>
                  )}
                  {mode === 'IMAGE' && (
                      <div className="bg-white/[0.03] rounded-2xl border border-white/5 mb-6 overflow-hidden">
                          {/* 基础设置 - 始终可见 */}
                          <div className="p-4 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                  <input 
                                      type="checkbox" 
                                      id="use-nano-history" 
                                      checked={useNano} 
                                      onChange={(e) => setUseNano(e.target.checked)}
                                      className="w-4 h-4 rounded border-white/20 bg-white/5 text-cinnabar focus:ring-cinnabar"
                                  />
                                  <label htmlFor="use-nano-history" className="text-sm font-bold text-white uppercase tracking-wider cursor-pointer">
                                      {lang === 'zh' ? 'Nano API (高质量)' : 'Nano API (High Quality)'}
                                  </label>
                              </div>
                              {useNano && (
                                  <button
                                      onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                                      className="flex items-center gap-2 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white/60 hover:text-white transition-colors"
                                  >
                                      <Settings size={14} />
                                      {showAdvancedOptions ? (lang === 'zh' ? '收起' : 'Hide') : (lang === 'zh' ? '高级设置' : 'Advanced')}
                                      {showAdvancedOptions ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                  </button>
                              )}
                          </div>

                          {/* 高级选项 - 可折叠 */}
                          {useNano && showAdvancedOptions && (
                              <div className="border-t border-white/5 p-4 space-y-4">
                                  {/* LoRA风格参考 - 紧凑版 */}
                                  <div>
                                      <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-2">
                                          {lang === 'zh' ? 'LoRA风格参考图片' : 'LoRA Style Reference'}
                                      </label>
                                      <div className="flex items-center gap-2 flex-wrap">
                                          <input
                                              ref={fileInputRef}
                                              type="file"
                                              accept="image/*"
                                              multiple
                                              onChange={(e) => {
                                                const files = Array.from(e.target.files || []);
                                                setUploadedImages(prev => [...prev, ...files]);
                                              }}
                                              className="hidden"
                                          />
                                          <button
                                              onClick={() => fileInputRef.current?.click()}
                                              className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-white text-xs hover:bg-white/10 transition-all flex items-center gap-1.5"
                                          >
                                              <Upload size={14} />
                                              <span>{lang === 'zh' ? '上传' : 'Upload'}</span>
                                          </button>
                                          <button
                                              onClick={() => setShowPresetImages(!showPresetImages)}
                                              className={`px-3 py-1.5 border rounded-lg text-xs transition-all flex items-center gap-1.5 ${
                                                  showPresetImages 
                                                    ? 'bg-cinnabar/20 border-cinnabar/30 text-cinnabar' 
                                                    : 'bg-white/5 border-white/10 text-white hover:bg-white/10'
                                              }`}
                                          >
                                              <FolderOpen size={14} />
                                              <span>{lang === 'zh' ? '预设' : 'Presets'}</span>
                                          </button>
                                          {uploadedImages.length > 0 && (
                                              <button
                                                  onClick={() => setUploadedImages([])}
                                                  className="px-3 py-1.5 bg-cinnabar/20 border border-cinnabar/30 rounded-lg text-cinnabar text-xs hover:bg-cinnabar/30 transition-all"
                                              >
                                                  {lang === 'zh' ? '清除' : 'Clear'} ({uploadedImages.length})
                                              </button>
                                          )}
                                      </div>
                                      
                                      {/* 预设图片选择器 - 紧凑版 */}
                                      {showPresetImages && (
                                          <div className="grid grid-cols-6 gap-1.5 p-2 bg-black/20 rounded-lg mt-2 max-h-40 overflow-y-auto">
                                              {presetImages.map((imgPath, idx) => {
                                                  const isSelected = uploadedImages.includes(imgPath);
                                                  return (
                                                      <div
                                                          key={idx}
                                                          onClick={() => {
                                                              if (isSelected) {
                                                                  setUploadedImages(prev => prev.filter(img => img !== imgPath));
                                                              } else {
                                                                  setUploadedImages(prev => [...prev, imgPath]);
                                                              }
                                                          }}
                                                          className={`relative cursor-pointer rounded overflow-hidden border transition-all ${
                                                              isSelected ? 'border-cinnabar shadow-md shadow-cinnabar/30' : 'border-white/10 hover:border-white/30'
                                                          }`}
                                                      >
                                                          <img
                                                              src={imgPath}
                                                              alt={`Preset ${idx + 1}`}
                                                              className="w-full h-12 object-cover"
                                                          />
                                                          {isSelected && (
                                                              <div className="absolute inset-0 bg-cinnabar/30 flex items-center justify-center">
                                                                  <div className="w-4 h-4 bg-cinnabar rounded-full flex items-center justify-center">
                                                                      <X size={10} className="text-white" />
                                                                  </div>
                                                              </div>
                                                          )}
                                                      </div>
                                                  );
                                              })}
                                          </div>
                                      )}
                                      
                                      {/* 已选择的图片预览 - 紧凑版 */}
                                      {uploadedImages.length > 0 && (
                                          <div className="flex gap-1.5 mt-2 overflow-x-auto scrollbar-hide">
                                              {uploadedImages.map((img, idx) => (
                                                  <div key={idx} className="relative group flex-shrink-0">
                                                      <img
                                                          src={img instanceof File ? URL.createObjectURL(img) : img}
                                                          alt={`Reference ${idx + 1}`}
                                                          className="w-16 h-16 object-cover rounded border border-white/10"
                                                      />
                                                      <button
                                                          onClick={() => setUploadedImages(prev => prev.filter((_, i) => i !== idx))}
                                                          className="absolute -top-1 -right-1 p-0.5 bg-cinnabar/90 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                                      >
                                                          <XCircle size={12} className="text-white" />
                                                      </button>
                                                  </div>
                                              ))}
                                          </div>
                                      )}
                                  </div>

                                  {/* 参数设置 - 紧凑版 */}
                                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-white/5">
                                      <div>
                                          <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-1.5">{lang === 'zh' ? '模型' : 'Model'}</label>
                                          <select value={nanoModel} onChange={(e) => setNanoModel(e.target.value as any)} className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cinnabar">
                                              <option value="nano-banana">nano-banana</option>
                                              <option value="nano-banana-pro">nano-banana-pro</option>
                                          </select>
                                      </div>
                                      <div>
                                          <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-1.5">{lang === 'zh' ? '分辨率' : 'Resolution'}</label>
                                          <select value={nanoResolution} onChange={(e) => setNanoResolution(e.target.value as any)} className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cinnabar">
                                              <option value="1K">1K</option>
                                              <option value="2K">2K</option>
                                              <option value="4K">4K</option>
                                          </select>
                                      </div>
                                      <div>
                                          <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-1.5">{lang === 'zh' ? '数量' : 'Count'}</label>
                                          <input type="number" min="1" max="4" value={nanoNumImages} onChange={(e) => setNanoNumImages(Math.min(4, Math.max(1, parseInt(e.target.value) || 1)))} className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cinnabar" />
                                      </div>
                                      <div>
                                          <label className="block text-[10px] text-white/40 uppercase tracking-widest mb-1.5">{lang === 'zh' ? '比例' : 'Aspect'}</label>
                                          <select value={nanoAspectRatio} onChange={(e) => setNanoAspectRatio(e.target.value as any)} className="w-full bg-white/5 border border-white/10 rounded-lg px-2.5 py-1.5 text-white text-xs focus:outline-none focus:border-cinnabar">
                                              <option value="1:1">1:1</option>
                                              <option value="16:9">16:9</option>
                                              <option value="9:16">9:16</option>
                                              <option value="4:3">4:3</option>
                                              <option value="3:4">3:4</option>
                                              <option value="3:2">3:2</option>
                                              <option value="2:3">2:3</option>
                                              <option value="21:9">21:9</option>
                                              <option value="5:4">5:4</option>
                                              <option value="4:5">4:5</option>
                                          </select>
                                      </div>
                                  </div>
                              </div>
                          )}
                      </div>
                  )}
                  <div className="relative group">
                    <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder={t.inputPlaceholder} disabled={isLoading} className="w-full bg-white/[0.03] border border-white/10 text-white rounded-3xl pl-8 pr-20 py-6 focus:outline-none focus:border-cinnabar/50 transition-all text-lg font-light"/>
                    <button onClick={() => handleSend()} disabled={isLoading || !input.trim()} className={`absolute right-3 top-3 bottom-3 px-6 rounded-2xl transition-all ${isLoading || !input.trim() ? 'text-white/20' : 'bg-cinnabar text-white hover:scale-105'}`}>
                        <Send size={16} />
                    </button>
                  </div>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default HistoryModule;