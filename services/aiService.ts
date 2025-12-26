// AI Service - 统一的AI服务接口
// 文本生成使用 xiaomimimo OpenAI兼容API
// 图片生成使用 ComfyUI LoRA API
// 视频生成使用 CQTAI Veo API

const XIAOMIMIMO_API_KEY = 'sk-sbe68ehwumt7ymhnbh1o2hbg1p0whjy1kwwnw3i5swv0etqj';
const NANO_API_KEY = 'sk-25fccb02d4fc4f168a0abcbec630a07aM7kVaslJLkrXc0Gr';
const NANO_API_BASE = 'https://api.cqtai.com';

// ComfyUI LoRA API 配置
// 通过后端服务器代理访问 ComfyUI API（避免 CORS 问题）
// 后端服务器在 3001 端口，会将 /api/comfyui 代理到 http://localhost:8080
const isDev = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.port === '3000');
const BACKEND_SERVER = 'http://localhost:3001';
const COMFYUI_API_BASE = isDev
  ? `${BACKEND_SERVER}/api/comfyui`  // 通过后端服务器代理
  : 'http://localhost:8080';
// API端点：https://api.xiaomimimo.com/v1/chat/completions
// 优先使用代理，避免CORS问题
// 开发环境使用代理，生产环境直接调用（生产环境需要后端代理或CORS支持）
const XIAOMIMIMO_API_BASE = isDev
  ? '/api/xiaomimimo'  
  : 'https://api.xiaomimimo.com/v1';

// --- Text Chat with System Instruction (使用xiaomimimo) ---
export const generateChatResponse = async (
  modelName: string,
  history: { role: string; parts?: [{ text: string }]; content?: string }[],
  newMessage: string,
  systemInstruction: string
): Promise<string> => {
  try {
    // 转换历史消息格式为OpenAI格式
    const messages = history
      .filter(m => {
        const hasParts = m.parts && m.parts.length > 0 && m.parts[0]?.text;
        const hasContent = m.content;
        return hasParts || hasContent;
      })
      .map(m => ({
        role: m.role === 'user' || m.role === 'USER' ? 'user' : 'assistant',
        content: m.parts?.[0]?.text || m.content || ''
      }));
    
    // 添加系统提示和当前消息
    const requestMessages = [
      { role: 'system', content: systemInstruction },
      ...messages,
      { role: 'user', content: newMessage }
    ];

    console.log('API Request:', {
      url: `${XIAOMIMIMO_API_BASE}/chat/completions`,
      model: modelName || 'mimo-v2-flash',
      messageCount: requestMessages.length
    });

    // 创建超时控制器，避免请求卡住（30秒超时）
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);
    
    let response: Response;
    try {
      response = await fetch(`${XIAOMIMIMO_API_BASE}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${XIAOMIMIMO_API_KEY}`,
          'Accept': 'application/json',
          'api-key': XIAOMIMIMO_API_KEY  // 也添加api-key方式支持
        },
        body: JSON.stringify({
          model: modelName || 'mimo-v2-flash',  // 使用xiaomimimo支持的模型
          messages: requestMessages,
          temperature: 0.7,
          max_tokens: 1500,  // 优化：减少max_tokens，加快响应速度
          stream: false
        }),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timeoutId);
    }

    console.log('API Response Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('API Error Details:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText
      });
      
      // 如果是CORS错误或403，提供友好的错误信息
      if (response.status === 403 || response.status === 0) {
        throw new Error('API访问被拒绝，可能是CORS限制。请检查API配置或使用代理服务器。');
      }
      
      throw new Error(`API错误 (${response.status}): ${errorText.substring(0, 200)}`);
    }

    const data = await response.json();
    console.log('API Response Data:', data);
    
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      console.warn('No content in API response:', data);
      throw new Error('API返回了空响应');
    }
    
    return content;
  } catch (error: any) {
    console.error("Chat Error:", error);
    
    // 提供更详细的错误信息
    const errorMessage = error?.message || '未知错误';
    
    // 如果是超时错误
    if (error.name === 'AbortError' || errorMessage.includes('timeout') || errorMessage.includes('超时')) {
      return `⚠️ 请求超时：API响应时间过长（超过30秒）。\n\n可能原因：\n1. 网络连接较慢\n2. API服务器负载较高\n3. 历史消息过多\n\n建议：\n- 检查网络连接\n- 稍后重试\n- 如果持续出现，可以尝试清除对话历史重新开始`;
    }
    
    // 如果是网络错误或CORS错误，提供备用方案
    if (errorMessage.includes('CORS') || errorMessage.includes('网络') || errorMessage.includes('fetch')) {
      return `⚠️ API连接失败：${errorMessage}\n\n提示：由于浏览器CORS限制，API可能需要通过后端代理调用。当前显示错误信息以帮助调试。`;
    }
    
    return `⚠️ 生成响应时出错：${errorMessage}\n\n如果您看到此消息，请检查：\n1. API密钥是否有效\n2. 网络连接是否正常\n3. API服务是否可用`;
  }
};

// --- 检测文本是否包含中文字符 ---
const containsChinese = (text: string): boolean => {
  return /[\u4e00-\u9fa5]/.test(text);
};

// --- 使用文本模型翻译中文提示词为英文（用于LoRA） ---
const translatePromptToEnglish = async (chinesePrompt: string, isHistoryTheme: boolean): Promise<string> => {
  try {
    // 如果已经是英文或者没有中文，直接返回
    if (!containsChinese(chinesePrompt)) {
      return chinesePrompt;
    }

    // 构建翻译提示
    const translationPrompt = isHistoryTheme
      ? `Translate the following Chinese image generation prompt to English. The prompt is for generating historical war photos with a LoRA model trained in English. Keep technical terms and style descriptions accurate. Only return the English translation, no explanations.

Chinese prompt: ${chinesePrompt}

English translation:`
      : `Translate the following Chinese image generation prompt to English. The prompt is for generating architectural photos of Diaolou buildings with a LoRA model trained in English. Keep technical terms and style descriptions accurate. Only return the English translation, no explanations.

Chinese prompt: ${chinesePrompt}

English translation:`;

    // 使用文本模型翻译
    const translatedText = await generateChatResponse(
      'mimo-v2-flash',
      [],
      translationPrompt,
      'You are a professional translator specializing in image generation prompts. Translate Chinese prompts to English accurately, preserving all technical and artistic terms.'
    );

    // 清理翻译结果（移除可能的引号或多余内容）
    const cleanedTranslation = translatedText.trim().replace(/^["']|["']$/g, '').trim();
    
    console.log('提示词翻译:', chinesePrompt, '->', cleanedTranslation);
    return cleanedTranslation;
  } catch (error) {
    console.warn('翻译失败，使用原始提示词:', error);
    // 如果翻译失败，返回原始提示词
    return chinesePrompt;
  }
};

// --- 为ComfyUI LoRA添加英文风格提示词增强 ---
const enhancePromptForComfyUI = (prompt: string, loraType: 'kangzhan' | 'diaolou'): string => {
  // 简化增强逻辑：只在提示词明显缺少关键词时才添加
  // 避免过度增强导致提示词过长
  
  const promptLower = prompt.toLowerCase();
  
  // 检查提示词中是否已经包含LoRA相关的关键词
  if (loraType === 'kangzhan') {
    // 如果已经有kangzhan或相关历史关键词，不再增强
    if (promptLower.includes('kangzhan') || 
        promptLower.includes('war of resistance') || 
        promptLower.includes('1940s') ||
        promptLower.includes('historical')) {
      return prompt;
    }
  } else if (loraType === 'diaolou') {
    // 如果已经有diaolou或相关建筑关键词，不再增强
    if (promptLower.includes('diaolou') || 
        promptLower.includes('watchtower') || 
        promptLower.includes('jiangmen') ||
        promptLower.includes('architectural')) {
      return prompt;
    }
  }
  
  // 如果提示词已经有足够的关键词，直接返回
  // 否则简单添加LoRA类型关键词（已经在提示词中了，因为测试提示词包含diaolou/kangzhan）
  return prompt;
};

// --- 将图片文件转换为base64 URL ---
export const imageFileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// --- 将base64或URL转换为可用URL（如果API需要，可以上传到服务器） ---
export const prepareImageUrl = async (imageInput: string | File): Promise<string> => {
  // 如果是File对象，转换为base64
  if (imageInput instanceof File) {
    return await imageFileToBase64(imageInput);
  }
  // 如果已经是base64或URL，直接返回
  if (imageInput.startsWith('data:') || imageInput.startsWith('http')) {
    return imageInput;
  }
  // 如果是相对路径，转换为绝对URL
  if (imageInput.startsWith('/')) {
    return window.location.origin + imageInput;
  }
  return imageInput;
};

// --- Image Generation with Nano Banana API ---
export const generateImageNano = async (
  prompt: string,
  options: {
    model?: 'nano-banana' | 'nano-banana-pro';
    resolution?: '1K' | '2K' | '4K';
    numImages?: number;
    aspectRatio?: '21:9' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3' | '5:4' | '4:5' | '1:1';
    filesUrl?: (string | File)[]; // 支持URL字符串或File对象
  } = {}
): Promise<string[] | null> => {
  try {
    const {
      model = 'nano-banana-pro', // 默认使用最强模型
      resolution = '2K', // 默认使用2K分辨率
      numImages = 1,
      aspectRatio = '1:1',
      filesUrl = []
    } = options;

    // 处理图片URL：CQTAI API通常需要公开URL，但也可以尝试base64
    // 如果是File对象，转换为base64 data URL
    // 如果是相对路径，转换为绝对URL
    let processedFilesUrl: string[] = [];
    if (filesUrl.length > 0) {
      processedFilesUrl = await Promise.all(
        filesUrl.map(async (fileInput) => {
          if (fileInput instanceof File) {
            // 转换为base64 data URL
            const base64 = await imageFileToBase64(fileInput);
            console.log('Converted file to base64, length:', base64.length);
            return base64;
          }
          // 如果是相对路径，转换为绝对URL
          if (typeof fileInput === 'string' && fileInput.startsWith('/')) {
            return window.location.origin + fileInput;
          }
          // 如果已经是URL或base64，直接返回
          return fileInput;
        })
      );
      console.log('Processed filesUrl:', processedFilesUrl.length, 'files');
    }

    const payload: any = {
      prompt,
      numImages: Math.min(Math.max(1, numImages), 4), // 限制在1-4之间
      aspectRatio,
      model, // 总是包含model参数
      resolution // 总是包含resolution参数
    };

    // 添加filesUrl参数（图生图）
    if (processedFilesUrl.length > 0) {
      payload.filesUrl = processedFilesUrl;
      console.log('Adding filesUrl to payload for image-to-image generation:', processedFilesUrl.length, 'files');
    }

    console.log('Nano API Request:', payload);

    const response = await fetch(`${NANO_API_BASE}/api/cqt/generator/nano`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${NANO_API_KEY}`
      },
      body: JSON.stringify(payload)
    });

    console.log('Nano API Response Status:', response.status, response.statusText);

    // 先读取响应文本，因为response body只能读取一次
    const responseText = await response.text();
    console.log('Nano API Response Text:', responseText.substring(0, 500)); // 只打印前500字符

    if (!response.ok) {
      try {
        const errorData = JSON.parse(responseText);
        const errorMsg = errorData.msg || errorData.message || JSON.stringify(errorData);
        console.error('Nano API Error Response:', errorMsg);
        throw new Error(`Nano API错误 (${response.status}): ${errorMsg.substring(0, 200)}`);
      } catch (parseError) {
        console.error('Nano API Error Text:', responseText);
        throw new Error(`Nano API错误 (${response.status}): ${responseText.substring(0, 200)}`);
      }
    }

    const data = JSON.parse(responseText);
    console.log('Nano API Response Data:', data);

    // 检查响应格式
    if (data.code === 200) {
      if (data.data) {
        // data.data 可能是单个URL字符串或URL数组
        const imageUrls = Array.isArray(data.data) ? data.data : [data.data];
        const validUrls = imageUrls.filter((url: string) => url && typeof url === 'string' && (url.startsWith('http') || url.startsWith('data:')));
        
        if (validUrls.length > 0) {
          return validUrls;
        } else {
          throw new Error('API返回的数据格式不正确');
        }
      } else {
        throw new Error('API返回的数据为空');
      }
    } else {
      throw new Error(data.msg || data.message || `API错误 (code: ${data.code})`);
    }
  } catch (error: any) {
    console.error('Nano Image Gen Error:', error);
    throw error;
  }
};

// --- ComfyUI LoRA API 图片生成 ---
export const generateImageComfyUI = async (
  loraType: 'kangzhan' | 'diaolou',
  prompt: string,
  options?: {
    negativePrompt?: string;
    width?: number;
    height?: number;
    steps?: number;
    baseModel?: string; // 底层模型名称，如 "hunyuan_dit_1.2.safetensors"
  }
): Promise<string[] | null> => {
  try {
    const {
      negativePrompt = '',
      width = 512,  // 默认512，更安全
      height = 512, // 默认512，更安全
      steps = 20    // 默认20，更安全
    } = options || {};
    
    // 确保width和height是合理的值
    const validWidth = Math.max(512, Math.min(2048, width));
    const validHeight = Math.max(512, Math.min(2048, height));
    const validSteps = Math.max(10, Math.min(50, steps));

    // 翻译中文提示词为英文（因为LoRA是用英文训练的）
    let englishPrompt = prompt;
    if (containsChinese(prompt)) {
      console.log('检测到中文提示词，正在翻译为英文...');
      englishPrompt = await translatePromptToEnglish(prompt, loraType === 'kangzhan');
    }

    // 增强提示词（添加风格关键词）
    const enhancedPrompt = enhancePromptForComfyUI(englishPrompt, loraType);

    // 构建API端点（代理会重写路径，所以不需要重复/api）
    const apiEndpoint = `${COMFYUI_API_BASE}/generate`;
    
    console.log('ComfyUI API Request:', {
      endpoint: apiEndpoint,
      loraType,
      originalPrompt: prompt,
      translatedPrompt: englishPrompt,
      enhancedPrompt: enhancedPrompt,
      width: validWidth,
      height: validHeight,
      steps: validSteps
    });

    // 构建请求体，只包含有值的参数
    const requestBody: any = {
      lora_type: loraType,
      prompt: enhancedPrompt, // 使用增强后的英文提示词
      width: validWidth,
      height: validHeight,
      steps: validSteps
    };
    
    // 只有当negativePrompt有值时才添加
    if (negativePrompt && negativePrompt.trim()) {
      requestBody.negative_prompt = negativePrompt.trim();
    }
    
    // 如果指定了底层模型，添加到请求中
    if (options?.baseModel && options.baseModel.trim()) {
      requestBody.base_model = options.baseModel.trim();
      console.log('使用底层模型:', options.baseModel);
    }
    
    console.log('ComfyUI API Request Body:', JSON.stringify(requestBody, null, 2));

    // 提交生成任务
    let response: Response;
    try {
      // 创建超时控制器（图片生成可能需要较长时间，设置为3分钟）
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 180000); // 3分钟超时
      
      try {
        response = await fetch(apiEndpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal
        });
      } finally {
        clearTimeout(timeoutId);
      }
    } catch (fetchError: any) {
      console.error('ComfyUI API Fetch Error:', fetchError);
      console.error('Fetch Error Details:', {
        name: fetchError.name,
        message: fetchError.message,
        stack: fetchError.stack,
        endpoint: apiEndpoint
      });
      
      // 如果是网络错误（如CORS、连接失败等）
      if (fetchError.name === 'AbortError' || fetchError.name === 'TimeoutError') {
        throw new Error(`请求超时：无法在3分钟内连接到ComfyUI服务器。\n\n可能原因：\n1. 服务器响应太慢（图片生成可能需要更长时间）\n2. 服务器 ${COMFYUI_API_BASE} 无法访问\n3. 网络连接问题\n\n建议：\n- 检查服务器是否正常运行\n- 查看服务器日志确认请求是否到达\n- 如果服务器正在处理请求，可以增加超时时间或检查生成任务状态`);
      }
      
      // Failed to fetch 通常是网络连接问题
      if (fetchError.message && (
        fetchError.message.includes('Failed to fetch') || 
        fetchError.message.includes('fetch') || 
        fetchError.message.includes('network') ||
        fetchError.message.includes('CORS')
      )) {
        throw new Error(`网络连接失败：无法连接到后端服务器 (${BACKEND_SERVER})。\n\n请检查：\n1. 后端服务器是否运行在 ${BACKEND_SERVER}\n2. 浏览器控制台是否有 CORS 错误\n3. 网络连接是否正常\n\n提示：打开浏览器开发者工具 (F12) 查看 Network 标签页获取详细错误信息`);
      }
      
      throw new Error(`网络错误: ${fetchError.message || '未知错误'}`);
    }

    console.log('ComfyUI API Response Status:', response.status, response.statusText);

    // 读取响应（无论成功或失败都要读取）
    const responseText = await response.text();
    console.log('ComfyUI API Response Text:', responseText);
    console.log('ComfyUI API Response Text Length:', responseText.length);

    if (!response.ok) {
      // 尝试解析错误响应
      let errorMessage = `服务器错误 (${response.status})`;
      
      if (responseText && responseText.trim()) {
        try {
          const errorData = JSON.parse(responseText);
          const errorMsg = errorData.error || errorData.message || errorData.msg || JSON.stringify(errorData);
          console.error('ComfyUI API Error Response:', errorData);
          errorMessage = errorMsg;
        } catch (parseError) {
          // 如果无法解析JSON，直接使用原始文本
          console.error('ComfyUI API Error Text (非JSON):', responseText);
          errorMessage = responseText.substring(0, 500);
        }
      } else {
        console.error('ComfyUI API Error: 响应体为空');
        errorMessage = `服务器返回了空响应 (500错误)。\n\n可能原因：\n1. 服务器内部错误（请检查服务器端日志）\n2. 服务器无法处理请求（可能服务器已崩溃或过载）\n3. 代理无法正确转发请求\n\n当前参数：${validWidth}x${validHeight}, ${validSteps} steps\n\n建议：\n- 检查服务器端日志以获取详细错误信息\n- 确认服务器是否正常运行\n- 尝试重启服务器或等待后重试`;
      }
      
      throw new Error(`ComfyUI API错误 (${response.status}): ${errorMessage}`);
    }

    const result = JSON.parse(responseText);
    console.log('ComfyUI API Response:', result);

    if (result.error) {
      throw new Error(`ComfyUI API错误: ${result.error}`);
    }

    const taskId = result.task_id;
    if (!taskId) {
      throw new Error('ComfyUI API未返回task_id');
    }

    console.log('任务已创建，task_id:', taskId);

    // 轮询任务状态直到完成
    // 注意：即使组件卸载，轮询也会继续，任务完成后会返回结果
    const images = await pollComfyUITask(taskId);
    return images;
  } catch (error: any) {
    console.error('ComfyUI Image Gen Error:', error);
    throw error;
  }
};

// --- 创建ComfyUI任务并返回taskId（用于任务恢复）---
export const createComfyUITask = async (
  loraType: 'kangzhan' | 'diaolou',
  prompt: string,
  options?: {
    negativePrompt?: string;
    width?: number;
    height?: number;
    steps?: number;
    baseModel?: string;
  }
): Promise<string> => {
  try {
    const {
      negativePrompt = '',
      width = 512,
      height = 512,
      steps = 20
    } = options || {};
    
    const validWidth = Math.max(512, Math.min(2048, width));
    const validHeight = Math.max(512, Math.min(2048, height));
    const validSteps = Math.max(10, Math.min(50, steps));

    let englishPrompt = prompt;
    if (containsChinese(prompt)) {
      console.log('检测到中文提示词，正在翻译为英文...');
      englishPrompt = await translatePromptToEnglish(prompt, loraType === 'kangzhan');
    }

    const enhancedPrompt = enhancePromptForComfyUI(englishPrompt, loraType);
    const apiEndpoint = `${COMFYUI_API_BASE}/generate`;
    
    const requestBody: any = {
      lora_type: loraType,
      prompt: enhancedPrompt,
      width: validWidth,
      height: validHeight,
      steps: validSteps
    };
    
    if (negativePrompt && negativePrompt.trim()) {
      requestBody.negative_prompt = negativePrompt.trim();
    }
    
    if (options?.baseModel && options.baseModel.trim()) {
      requestBody.base_model = options.baseModel.trim();
    }

    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`ComfyUI API错误 (${response.status}): ${errorText.substring(0, 200)}`);
    }

    const result = await response.json();
    if (result.error) {
      throw new Error(`ComfyUI API错误: ${result.error}`);
    }

    const taskId = result.task_id;
    if (!taskId) {
      throw new Error('ComfyUI API未返回task_id');
    }

    return taskId;
  } catch (error: any) {
    console.error('创建ComfyUI任务错误:', error);
    throw error;
  }
};

// --- 轮询ComfyUI任务状态 ---
export const pollComfyUITask = async (
  taskId: string,
  maxWait: number = 300, // 5分钟
  checkInterval: number = 1500, // 1.5秒（优化：更频繁的检查）
  onProgress?: (progress: { waited: number; maxWait: number; status?: string }) => void // 进度回调
): Promise<string[] | null> => {
  console.log(`开始轮询ComfyUI任务状态，task_id: ${taskId}`);
  
  let waited = 0;
  
  // 初始进度回调
  if (onProgress) {
    onProgress({ waited, maxWait, status: 'starting' });
  }

  while (waited < maxWait) {
    try {
      // 代理会重写路径，所以使用/task而不是/api/task
      const url = `${COMFYUI_API_BASE}/task?task_id=${taskId}`;
      console.log(`轮询任务状态 (已等待 ${Math.floor(waited)}秒): ${url}`);
      
      let response: Response;
      try {
        response = await fetch(url, {
          method: 'GET',
          headers: {
            'Accept': 'application/json'
          }
        });
      } catch (fetchError: any) {
        console.error('轮询请求失败:', fetchError);
        // 网络错误，继续等待（可能是暂时性网络问题）
        if (waited < maxWait - checkInterval / 1000) {
          // 调用进度回调
          if (onProgress) {
            onProgress({ waited, maxWait, status: 'network_error' });
          }
          await new Promise(resolve => setTimeout(resolve, checkInterval));
          waited += checkInterval / 1000;
          continue;
        }
        throw new Error(`无法连接到ComfyUI服务器进行状态查询: ${fetchError.message || '未知错误'}`);
      }

      // 404表示任务还在处理中，需要继续等待
      if (response.status === 404) {
        console.log(`任务 ${taskId} 仍在处理中（404），等待 ${checkInterval/1000}秒后重试...`);
        // 调用进度回调
        if (onProgress) {
          onProgress({ waited, maxWait, status: 'processing' });
        }
        await new Promise(resolve => setTimeout(resolve, checkInterval));
        waited += checkInterval / 1000;
        continue;
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`查询任务状态失败 (${response.status}): ${errorText.substring(0, 200)}`);
      }

      const data = await response.json();
      console.log('任务状态响应:', data);

      const status = data.status;
      
      if (status === 'completed') {
        // 任务完成，返回图片URL数组
        const images = data.images || [];
        if (images.length > 0) {
          console.log(`✅ 任务完成，共生成 ${images.length} 张图片`);
          // images是数组，每个元素有url字段
          // 处理图片URL：将ComfyUI服务器地址转换为代理地址（开发环境）或保持原样（生产环境）
          return images.map((img: any) => {
            let url = img.url || img;
            if (typeof url === 'string') {
              // 如果是开发环境，使用后端服务器代理路径访问图片（避免跨域问题）
              if (isDev) {
                // 将 http://localhost:8188/view 转换为后端代理路径
                url = url.replace(/https?:\/\/localhost:8188\/view/g, `${BACKEND_SERVER}/comfyui-view/view`);
              } else {
                // 生产环境：保持原样或使用代理
                url = url.replace(/localhost:8188/g, 'localhost:8188');
              }
            }
            return url;
          }).filter((url: string) => url);
        } else {
          throw new Error('任务完成但未返回图片');
        }
      } else if (status === 'error') {
        throw new Error(`生成失败: ${data.error || '未知错误'}`);
      } else if (status === 'timeout') {
        throw new Error('生成超时');
      } else if (status === 'processing' || status === 'pending') {
        // 任务仍在处理中，继续等待
        console.log(`任务状态: ${status}，等待 ${checkInterval/1000}秒后重试...`);
        // 调用进度回调
        if (onProgress) {
          onProgress({ waited, maxWait, status });
        }
        await new Promise(resolve => setTimeout(resolve, checkInterval));
        waited += checkInterval / 1000;
        continue;
      } else {
        // 未知状态，继续等待
        console.log(`未知状态: ${status}，继续等待...`);
        // 调用进度回调
        if (onProgress) {
          onProgress({ waited, maxWait, status: 'unknown' });
        }
        await new Promise(resolve => setTimeout(resolve, checkInterval));
        waited += checkInterval / 1000;
        continue;
      }
    } catch (error: any) {
      // 如果是404或处理中，继续轮询
      if (error.message && (error.message.includes('404') || error.message.includes('处理中'))) {
        console.log('任务处理中，继续等待...');
        await new Promise(resolve => setTimeout(resolve, checkInterval));
        waited += checkInterval / 1000;
        continue;
      }
      // 其他错误，抛出
      console.error('轮询出错:', error);
      throw error;
    }
  }

  throw new Error('轮询超时：图片生成时间过长，请稍后重试');
};

// --- Image Generation (仅使用ComfyUI LoRA API) ---
// 注意：此函数仅用于图片生成，文字对话请使用 generateChatResponse
export const generateImage = async (
  prompt: string, 
  isHistoryTheme: boolean = false,
  useNano: boolean = false, // 保留参数以兼容现有代码，但不再使用
  nanoOptions?: {
    model?: 'nano-banana' | 'nano-banana-pro';
    resolution?: '1K' | '2K' | '4K';
    numImages?: number;
    aspectRatio?: '21:9' | '16:9' | '9:16' | '4:3' | '3:4' | '3:2' | '2:3' | '5:4' | '4:5' | '1:1';
    filesUrl?: (string | File)[]; // 支持URL字符串或File对象
  },
  comfyUIOptions?: {
    width?: number;
    height?: number;
    steps?: number;
    negativePrompt?: string;
    baseModel?: string; // 底层模型名称，如 "hunyuan_dit_1.2.safetensors"
  }
): Promise<string | string[] | null> => {
  // 使用ComfyUI LoRA API（抗战和碉楼主题都使用ComfyUI）
  // 抗战主题使用kangzhan，碉楼主题使用diaolou
  // 提示词会自动翻译为英文（因为LoRA是用英文训练的）
  const loraType = isHistoryTheme ? 'kangzhan' : 'diaolou';
  console.log(`使用ComfyUI LoRA API生成图片，类型: ${loraType}`);
  
  // 提取width和height（如果有aspectRatio，需要计算）
  // 默认使用512x512，更安全（用户说512x512, 20 steps在服务器上可以正常工作）
  let width = comfyUIOptions?.width || 512;
  let height = comfyUIOptions?.height || 512;
  
  // 如果nanoOptions中有aspectRatio，计算width和height
  if (nanoOptions?.aspectRatio) {
    const aspectRatio = nanoOptions.aspectRatio;
    const ratioMap: Record<string, [number, number]> = {
      '21:9': [1024, 440],
      '16:9': [1024, 576],
      '9:16': [576, 1024],
      '4:3': [1024, 768],
      '3:4': [768, 1024],
      '3:2': [1024, 683],
      '2:3': [683, 1024],
      '5:4': [1024, 819],
      '4:5': [819, 1024],
      '1:1': [1024, 1024]
    };
    if (ratioMap[aspectRatio]) {
      [width, height] = ratioMap[aspectRatio];
    }
  }
  
  // generateImageComfyUI 内部会自动处理中文到英文的翻译和提示词增强
  const images = await generateImageComfyUI(loraType, prompt, {
    width,
    height,
    steps: comfyUIOptions?.steps || 20,  // 默认20，更安全
    negativePrompt: comfyUIOptions?.negativePrompt,
    baseModel: comfyUIOptions?.baseModel // 传递底层模型参数
  });
  
  // 如果只生成一张图片，返回字符串；多张返回数组
  if (images && images.length === 1) {
    return images[0];
  }
  return images || null;
};

// --- Video Generation with CQTAI (Veo) ---
export const generateVideo = async (
  prompt: string,
  options?: {
    model?: 'veo3-fast' | 'veo31-fast';
    enableExtendImg?: boolean; // 扩展图片比例
    enableTranslation?: boolean; // 自动翻译提示词
    imageUrl?: string | File; // 图生视频的参考图片（支持URL或File对象）
    filesUrl?: (string | File)[]; // 图生视频的参考图片数组（支持URL或File对象）
  }
): Promise<string | null> => {
  try {
    const {
      model = 'veo3-fast',
      enableExtendImg = false,
      enableTranslation = false,
      imageUrl,
      filesUrl
    } = options || {};

    // 构建基础payload，只包含必需参数
    const payload: any = {
      prompt,
      model
    };

    // 处理图生视频的参考图片
    // 优先使用filesUrl数组，如果没有则使用imageUrl
    let processedImageUrls: string[] = [];
    if (filesUrl && filesUrl.length > 0) {
      // 处理文件数组
      processedImageUrls = await Promise.all(
        filesUrl.map(async (fileInput) => {
          if (fileInput instanceof File) {
            return await imageFileToBase64(fileInput);
          }
          // 如果是相对路径，转换为绝对URL
          if (typeof fileInput === 'string' && fileInput.startsWith('/')) {
            return window.location.origin + fileInput;
          }
          return fileInput;
        })
      );
      // 尝试使用filesUrl（与图片生成API一致）
      payload.filesUrl = processedImageUrls;
      console.log('图生视频：使用filesUrl数组，共', processedImageUrls.length, '张图片');
    } else if (imageUrl) {
      // 处理单个图片URL
      let processedUrl: string;
      if (imageUrl instanceof File) {
        processedUrl = await imageFileToBase64(imageUrl);
      } else if (typeof imageUrl === 'string' && imageUrl.startsWith('/')) {
        processedUrl = window.location.origin + imageUrl;
      } else {
        processedUrl = imageUrl;
      }
      // 尝试使用filesUrl数组（即使只有一张图片）
      payload.filesUrl = [processedUrl];
      console.log('图生视频：使用单张图片URL');
    }

    // 可选参数（只有在明确启用时才添加）
    // 注意：这些参数可能会导致500错误，所以先注释掉，让API使用默认值
    // if (enableExtendImg) {
    //   payload.enableExtendImg = enableExtendImg;
    // }
    // if (enableTranslation) {
    //   payload.enableTranslation = enableTranslation;
    // }

    console.log('CQTAI Video API Request:', {
      endpoint: `${NANO_API_BASE}/api/cqt/generator/veo`,
      payload: {
        ...payload,
        filesUrl: payload.filesUrl ? `${payload.filesUrl.length} files` : undefined
      }
    });

    // CQTAI的视频生成API端点
    const apiEndpoint = `${NANO_API_BASE}/api/cqt/generator/veo`;

    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${NANO_API_KEY}`
      },
      body: JSON.stringify(payload)
    });

    console.log('CQTAI Video API Response Status:', response.status, response.statusText);

    // 先读取响应文本，因为response body只能读取一次
    const responseText = await response.text();
    console.log('CQTAI Video API Response Text:', responseText.substring(0, 500));

    if (!response.ok) {
      try {
        const errorData = JSON.parse(responseText);
        const errorMsg = errorData.msg || errorData.message || errorData.error || JSON.stringify(errorData);
        console.error('CQTAI Video API Error Response:', errorData);
        // 500错误可能是服务器问题或参数格式问题，提供更详细的错误信息
        if (response.status === 500) {
          throw new Error(`视频生成服务器错误 (500): ${errorMsg}。请检查提示词和参数格式，或稍后重试。`);
        }
        throw new Error(`视频生成API错误 (${response.status}): ${errorMsg.substring(0, 200)}`);
      } catch (parseError) {
        console.error('CQTAI Video API Error Text:', responseText);
        if (response.status === 500) {
          throw new Error(`视频生成服务器错误 (500): ${responseText.substring(0, 200)}。请检查API配置或稍后重试。`);
        }
        throw new Error(`视频生成API错误 (${response.status}): ${responseText.substring(0, 200)}`);
      }
    }

    const data = JSON.parse(responseText);
    console.log('CQTAI Video API Response Data:', data);

    // 检查响应格式
    if (data.code === 200) {
      if (data.data) {
        // 如果返回的是任务ID，需要轮询获取1080p视频
        if (typeof data.data === 'string' && !data.data.startsWith('http') && !data.data.startsWith('data:')) {
          // 这可能是任务ID，需要轮询
          console.log('Received task ID, polling for 1080p video:', data.data);
          return await pollVideoResult1080p(data.data);
        }
        // data.data 可能是视频URL字符串
        if (typeof data.data === 'string' && (data.data.startsWith('http') || data.data.startsWith('data:'))) {
          return data.data;
        }
        // 或者可能是包含videoUrl或id的对象
        if (data.data.videoUrl) {
          return data.data.videoUrl;
        }
        if (data.data.id) {
          // 如果有id字段，轮询获取1080p视频
          console.log('Received task ID in data object, polling for 1080p video:', data.data.id);
          return await pollVideoResult1080p(data.data.id);
        }
        throw new Error('API返回的视频数据格式不正确');
      } else {
        throw new Error('API返回的数据为空');
      }
    } else {
      throw new Error(data.msg || data.message || `API错误 (code: ${data.code})`);
    }
  } catch (error: any) {
    console.error('Video Gen Error:', error);
    throw error;
  }
};

// --- 轮询获取1080p视频结果 ---
export const pollVideoResult1080p = async (
  taskId: string,
  maxAttempts: number = 60, // 最多轮询60次（3分钟）
  interval: number = 3000 // 每3秒轮询一次
): Promise<string | null> => {
  console.log(`开始轮询1080p视频结果，任务ID: ${taskId}`);
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const url = `${NANO_API_BASE}/api/cqt/veo/info1080?id=${encodeURIComponent(taskId)}`;
      console.log(`轮询尝试 ${attempt}/${maxAttempts}: ${url}`);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${NANO_API_KEY}`
        }
      });

      console.log(`轮询尝试 ${attempt}/${maxAttempts}, 状态: ${response.status}`);

      // 404表示任务还在处理中，继续轮询
      if (response.status === 404) {
        console.log(`任务 ${taskId} 仍在处理中，等待 ${interval/1000}秒后重试...`);
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, interval));
          continue;
        } else {
          throw new Error('视频生成超时，请稍后重试');
        }
      }

      if (!response.ok && response.status !== 404) {
        // 非404错误，停止轮询
        const errorText = await response.text();
        try {
          const errorData = JSON.parse(errorText);
          throw new Error(`轮询API错误 (${response.status}): ${errorData.msg || errorData.message || '未知错误'}`);
        } catch {
          throw new Error(`轮询API错误 (${response.status}): ${errorText.substring(0, 200)}`);
        }
      }

      // 读取响应内容
      const responseText = await response.text();
      let data: any;
      try {
        data = JSON.parse(responseText);
      } catch (parseError) {
        // 如果无法解析JSON，说明可能是404或者其他问题
        if (response.status === 404) {
          console.log(`任务 ${taskId} 仍在处理中（响应非JSON），等待 ${interval/1000}秒后重试...`);
          if (attempt < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, interval));
            continue;
          } else {
            throw new Error('视频生成超时，请稍后重试');
          }
        }
        throw new Error(`无法解析响应: ${responseText.substring(0, 200)}`);
      }

      console.log(`轮询响应 (${attempt}/${maxAttempts}):`, data);

      // 处理成功响应 (code === 200)
      if (data.code === 200 && data.data) {
        // 检查data中是否包含视频URL
        if (typeof data.data === 'string' && (data.data.startsWith('http') || data.data.startsWith('data:'))) {
          console.log('✅ 获取到1080p视频URL:', data.data);
          return data.data;
        }
        // 如果是对象，尝试提取视频URL
        if (data.data.videoUrl) {
          console.log('✅ 获取到1080p视频URL:', data.data.videoUrl);
          return data.data.videoUrl;
        }
        if (data.data.url) {
          console.log('✅ 获取到1080p视频URL:', data.data.url);
          return data.data.url;
        }
        // 如果data存在但没有URL，可能是还在处理中（某些API可能返回空data）
        console.log('视频数据存在但无URL，可能还在处理中，继续等待...');
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, interval));
          continue;
        } else {
          throw new Error('视频生成超时：已获取数据但无视频URL');
        }
      }
      
      // 处理404响应（任务还在处理中）
      if (data.code === 404 || response.status === 404) {
        console.log(`任务 ${taskId} 仍在处理中，等待 ${interval/1000}秒后重试...`);
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, interval));
          continue;
        } else {
          throw new Error('视频生成超时，请稍后重试');
        }
      }
      
      // 其他错误码
      throw new Error(data.msg || data.message || `轮询错误 (code: ${data.code})`);
    } catch (error: any) {
      // 如果是404错误，继续轮询
      if (error.message && error.message.includes('404')) {
        console.log('视频处理中，继续等待...');
        await new Promise(resolve => setTimeout(resolve, interval));
        continue;
      }
      // 其他错误，如果是最后一次尝试，抛出错误
      if (attempt === maxAttempts) {
        console.error('轮询失败，已达到最大尝试次数');
        throw error;
      }
      // 否则继续轮询
      console.warn(`轮询出错，继续尝试:`, error.message);
      await new Promise(resolve => setTimeout(resolve, interval));
    }
  }

  throw new Error('轮询超时：视频生成时间过长，请稍后重试');
};

// --- Speech Generation (TTS) - 可选功能 ---
export const generateSpeech = async (text: string): Promise<string | null> => {
  try {
    // 可以使用免费的TTS API如Edge TTS或Google TTS
    // 这里先留空，后续可以添加
    return null;
  } catch (error) {
    console.error("Speech Gen Error:", error);
    return null;
  }
};

// --- Assessment Generation (JSON) ---
export const generateAssessment = async (topic: string): Promise<any> => {
  try {
    const systemPrompt = `You are a cognitive assessment specialist. Create a quiz with exactly 3 questions about the topic. Return JSON format:
[
  {
    "id": 1,
    "question": "question text",
    "options": ["option1", "option2", "option3", "option4"],
    "correctIndex": 0
  }
]`;

    const response = await fetch(`${XIAOMIMIMO_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${XIAOMIMIMO_API_KEY}`,
        'api-key': XIAOMIMIMO_API_KEY
      },
      body: JSON.stringify({
        model: 'mimo-v2-flash',  // 使用xiaomimimo支持的模型
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Create a cognitive assessment quiz with 3 questions about: ${topic}` }
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '[]';
    
    try {
      const parsed = JSON.parse(content);
      // 如果是对象，尝试提取数组
      if (parsed.questions) {
        return parsed.questions;
      }
      if (Array.isArray(parsed)) {
        return parsed;
      }
      return [];
    } catch {
      return [];
    }
  } catch (error) {
    console.error("Assessment Error:", error);
    return [];
  }
};

