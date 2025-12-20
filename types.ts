export enum AppView {
  LOGIN = 'LOGIN',
  HOME = 'HOME',
  DIAOLOU = 'DIAOLOU',
  HISTORY = 'HISTORY',
  EDUCATION = 'EDUCATION',
  ASSESSMENT = 'ASSESSMENT',
  PORTFOLIO = 'PORTFOLIO',
  SCRAPBOOK = 'SCRAPBOOK',
  VETERAN = 'VETERAN'
}

export type Language = 'zh' | 'en';

export enum MessageRole {
  USER = 'user',
  MODEL = 'model'
}

export interface User {
  username: string;
  avatar: string;
  isPro: boolean;
  tokens: number;
}

export interface SavedItem {
  id: string;
  type: 'image' | 'video';
  url: string;
  prompt: string;
  createdAt: number;
}

export interface ScrapbookEntry {
  id: string;
  content: string;
  imageUrl?: string;
  timestamp: number;
  title: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  text?: string;
  image?: string | string[]; // base64 or URL, or array of URLs for multiple images
  videoUri?: string; // uri for video
  isThinking?: boolean;
}

export interface AssessmentQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex?: number;
}

export interface TokenContextType {
  tokens: number;
  consumeTokens: (amount: number) => boolean;
  resetTokens: () => void;
}

export interface SuggestedPrompt {
    label: string;
    prompt: string;
}

// Nano图片生成参数
export interface NanoImageOptions {
    model?: 'nano-banana' | 'nano-banana-pro';
    resolution?: '1K' | '2K' | '4K';
    numImages?: number; // 1-4
    aspectRatio?: '21:9' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3' | '5:4' | '4:5' | '1:1';
    filesUrl?: string[]; // 输入图片数组
}