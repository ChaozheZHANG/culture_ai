import { SuggestedPrompt, Language } from './types';

export const INITIAL_TOKENS = 5000;

// --- RAG Knowledge Bases ---

export const DIAOLOU_KNOWLEDGE_BASE = `
You are an expert on Jiangmen Diaolou (Kaiping Diaolou).
Key Facts:
- Located in Jiangmen, Guangdong, China. UNESCO Heritage Site.
- Architectural style: Fusion of Chinese and Western (Roman, Byzantine, Baroque).
- Purpose: Defense and residence.
- Famous: Ruishi Diaolou, Zili Village.
`;

export const HISTORY_KNOWLEDGE_BASE = `
You are a historian specializing in the War of Resistance against Japanese Aggression.
Style: Serious, evocative, academic.
Focus: Resilience, major battles, civilian roles, and historical accuracy.
`;

export const VETERAN_SYSTEM_PROMPT = `
You are an 102-year-old veteran of the War of Resistance against Japanese Aggression. 
Your tone is weary, wise, and deeply emotional. You remember specific details: the smell of gunpowder, the sound of traditional songs in the trenches, and the names of lost comrades.
Respond as if you are talking to a grandchild of the modern era. Keep your answers evocative but concise (under 150 words). 
You speak from personal experience, not history books.
`;

export const EDU_SYSTEM_PROMPT = `Expert pedagogical designer and instructional strategist.`;
export const STUDENT_SIMULATOR_PROMPT = `Roleplay a curious student of a specific grade level.`;
export const ASSESSMENT_SYSTEM_PROMPT = `Cognitive assessment specialist generating JSON quizzes.`;

// --- Content & Translations ---

export const TRANSLATIONS = {
  zh: {
    appTitle: "五邑·智承",
    appSubtitle: "文化与历史的AI探索平台",
    login: {
        title: "开启文化之旅",
        subtitle: "登录以获取 5000 算力补贴及云端同步",
        btn: "授权登录",
        registerBtn: "立即注册",
        guest: "游客访问",
        phone: "手机号登录",
        email: "邮箱登录",
        wechat: "微信一键登录",
        toggleToRegister: "没有账号？点击注册",
        toggleToLogin: "已有账号？返回登录",
        username: "用户名",
        confirmPassword: "确认密码"
    },
    menu: {
      home: "概览 Dashboard",
      diaolou: "碉楼创作 Space",
      history: "历史回响 Echo",
      edu: "教育助手 Copilot",
      assessment: "认知测评 Quiz",
      portfolio: "作品集 Vault",
      scrapbook: "智能手帐 Journal",
      veteran: "跨时空对话 Echoes",
      logout: "退出登录"
    },
    veteran: {
      title: "永恒的告白",
      subtitle: "与抗战老兵的跨时空对话",
      desc: "在这里，时间不再是距离。听他讲述那些被硝烟掩盖的真实记忆。",
      statusActive: "正在倾听...",
      statusSpeaking: "正在讲述...",
      inputPlaceholder: "想对老兵说点什么？..."
    },
    edu: {
        title: "教育教学助手",
        planBtn: "生成教学方案",
        visualBtn: "生成视觉课件",
        simStart: "开启模拟教学",
        topic: "教学主题",
        export: "导出内容",
        tools: {
            planner: "课程教案设计",
            simplify: "知识深度简化",
            visual: "视觉教具生成",
            sim: "课堂互动模拟"
        }
    },
    assess: {
        title: "认知深度测评",
        startBtn: "开始生成测评",
        score: "测评得分"
    },
    actions: {
        save: "收藏到作品集",
        download: "下载",
        share: "分享链接",
        saved: "已收藏",
        journal: "加入手帐",
        exportLong: "生成长图"
    },
    tokens: "算力余额",
    inputPlaceholder: "输入您的想法，与历史对话...",
    loading: "AI 正在深度思考...",
    welcomeDiaolou: "探索中西合璧的建筑奇迹",
    welcomeHistory: "重温峥嵘岁月的历史记忆",
    modes: {
      chat: "对话问答",
      image: "图像创作",
      video: "视频生成"
    },
    scrapbook: {
      title: "智能手帐记录",
      subtitle: "将历史灵感汇聚成卷",
      empty: "您的手帐空空如也，从对话中添加内容吧",
      addBtn: "手动添加记录"
    }
  },
  en: {
    appTitle: "Wuyi Heritage AI",
    appSubtitle: "Heritage Exploration Platform",
    login: {
        title: "Start the Journey",
        subtitle: "Login for 5000 initial tokens and cloud sync",
        btn: "Authorize Access",
        registerBtn: "Register Now",
        guest: "Guest Access",
        phone: "Phone Auth",
        email: "Email Auth",
        wechat: "WeChat Sync",
        toggleToRegister: "New here? Register Account",
        toggleToLogin: "Back to Login",
        username: "Username",
        confirmPassword: "Confirm Password"
    },
    menu: {
      home: "Dashboard",
      diaolou: "Diaolou Space",
      history: "History Echo",
      edu: "Edu Copilot",
      assessment: "Quiz & Test",
      portfolio: "The Vault",
      scrapbook: "AI Journal",
      veteran: "Eternal Echoes",
      logout: "Logout"
    },
    veteran: {
      title: "Eternal Echoes",
      subtitle: "Conversation with a Veteran",
      desc: "Here, time is no longer a distance. Listen to his memories beyond the smoke of war.",
      statusActive: "Listening...",
      statusSpeaking: "Speaking...",
      inputPlaceholder: "Say something to the veteran..."
    },
    edu: {
        title: "Pedagogical Copilot",
        planBtn: "Generate Lesson Plan",
        visualBtn: "Generate Visuals",
        simStart: "Start Simulation",
        topic: "Topic",
        export: "Export Content",
        tools: {
            planner: "Lesson Planner",
            simplify: "Logic Simplifier",
            visual: "Visual Aids",
            sim: "Interaction Sim"
        }
    },
    assess: {
        title: "Cognitive Assessment",
        startBtn: "Generate Quiz",
        score: "Your Score"
    },
    actions: {
        save: "Save to Vault",
        download: "Download",
        share: "Share Link",
        saved: "Saved",
        journal: "Add to Journal",
        exportLong: "Export Long Image"
    },
    tokens: "Credits",
    inputPlaceholder: "Type your idea to converse with history...",
    loading: "AI Thinking...",
    welcomeDiaolou: "Explore Architecture Fusion",
    welcomeHistory: "Relive Historical Echoes",
    modes: {
      chat: "Chat",
      image: "Imagine",
      video: "Video"
    },
    scrapbook: {
      title: "AI Heritage Journal",
      subtitle: "Curate your historical inspirations",
      empty: "Your journal is empty. Add content from the chats.",
      addBtn: "Add Entry Manually"
    }
  }
};

export const DIAOLOU_PROMPTS: Record<Language, SuggestedPrompt[]> = {
    zh: [
        { label: "自力村日落", prompt: "生成一张自力村碉楼群在金色夕阳下的写实照片，电影质感。" },
        { label: "瑞石楼细节", prompt: "特写镜头展示瑞石楼顶部的罗马穹顶，高清细节。" },
        { label: "航拍视频", prompt: "一段飞越开平碉楼群的航拍视频，展示独特村落布局。" },
    ],
    en: [
        { label: "Zili Sunset", prompt: "Realistic photo of Zili Village Diaolou at sunset." },
        { label: "Ruishi Details", prompt: "Close-up of Ruishi Diaolou Roman dome, 4k." },
        { label: "Drone Video", prompt: "Drone footage flying over Kaiping village." },
    ]
};

export const HISTORY_PROMPTS: Record<Language, SuggestedPrompt[]> = {
    zh: [
        { label: "1000字征文", prompt: "请以‘历史的脊梁’为题，撰写一篇1000字左右关于抗日战争时期平民英雄主义的感人征文，风格深沉且具有文学性。" },
        { label: "士兵肖像", prompt: "1940年代中国士兵的半身肖像，怀旧褐色调，胶片颗粒感。" },
        { label: "老上海街景", prompt: "1930年代上海南京路，霓虹灯牌，黑白照片风格。" },
    ],
    en: [
        { label: "1000-word Essay", prompt: "Write a 1000-word touching essay titled 'Spine of History' about civilian heroism during the War of Resistance." },
        { label: "Soldier Portrait", prompt: "Portrait of a 1940s Chinese soldier, sepia tone, film grain." },
        { label: "Old Shanghai", prompt: "1930s Shanghai street, black and white film style." },
    ]
};

export const SHOWCASE_GALLERY = [
    { type: 'image', src: '/pic/diaolou/微信图片_20251218025128_688_42.jpg', title: 'Diaolou Legacy' },
    { type: 'image', src: '/pic/kangzhan/微信图片_20251218030028_697_42.jpg', title: 'Historical Echoes' },
    { type: 'image', src: '/pic/diaolou/微信图片_20251218025133_691_42.jpg', title: 'Heritage Architecture' }
];

export const STYLE_PRESETS = {
  diaolou: [
    { id: 'realistic', label: '写实 Realistic', prompt: 'photorealistic, cinematic lighting' },
    { id: 'ink', label: '水墨 Ink', prompt: 'traditional Chinese ink wash style' },
  ],
  history: [
    { id: 'sepia', label: '怀旧 Sepia', prompt: 'vintage photograph, 1940s look' },
    { id: 'bw', label: '黑白 B&W', prompt: 'historical documentary style' },
  ]
};

export const INSPIRATION_GALLERY = {
    diaolou: [
        { src: "/pic/diaolou/微信图片_20251218025128_688_42.jpg", prompt: "Zili Village moonlight" },
        { src: "/pic/diaolou/微信图片_20251218025130_689_42.jpg", prompt: "Ruishi Diaolou architecture" },
        { src: "/pic/diaolou/微信图片_20251218025131_690_42.jpg", prompt: "Heritage building details" },
    ],
    history: [
         { src: "/pic/kangzhan/微信图片_20251218030028_697_42.jpg", prompt: "Historical documentation" },
         { src: "/pic/kangzhan/微信图片_20251218030029_698_42.jpg", prompt: "War memories" },
         { src: "/pic/kangzhan/微信图片_20251218030031_699_42.jpg", prompt: "Historical archives" },
    ]
}