// 简单的JWT认证服务器示例
// 运行: node server/index.js
// 需要先安装: npm install express jsonwebtoken bcryptjs cors http-proxy-middleware

import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cors from 'cors';
import { createProxyMiddleware } from 'http-proxy-middleware';

const app = express();
// CORS 配置 - 允许所有来源（开发环境）
app.use(cors({ 
  origin: true, // 允许所有来源
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
}));
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'heritage-ai-secret-key-2024';
const PORT = process.env.PORT || 3001;

// 模拟用户数据库（生产环境应使用真实数据库）
const users = [];

// 注册接口
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, email } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: '用户名和密码不能为空' 
      });
    }
    
    // 检查用户是否已存在
    const existingUser = users.find(u => 
      u.username === username || (email && u.email === email)
    );
    
    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: '用户已存在' 
      });
    }
    
    // 密码加密
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // 创建用户
    const user = {
      id: Date.now().toString(),
      username,
      email: email || `${username}@example.com`,
      password: hashedPassword,
      isPro: false,
      tokens: 5000,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
      createdAt: Date.now()
    };
    
    users.push(user);
    
    // 生成JWT
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        isPro: user.isPro,
        tokens: user.tokens
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ 
      success: false, 
      message: '注册失败' 
    });
  }
});

// 登录接口
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ 
        success: false, 
        message: '用户名和密码不能为空' 
      });
    }
    
    // 查找用户（支持用户名或邮箱登录）
    const user = users.find(u => 
      u.username === username || u.email === username
    );
    
    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: '用户不存在或密码错误' 
      });
    }
    
    // 验证密码
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ 
        success: false, 
        message: '用户不存在或密码错误' 
      });
    }
    
    // 生成JWT
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        isPro: user.isPro,
        tokens: user.tokens
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: '登录失败' 
    });
  }
});

// 验证token接口
app.post('/api/auth/verify', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(' ')[1];
    
    if (!token) {
      return res.json({ valid: false });
    }
    
    jwt.verify(token, JWT_SECRET);
    res.json({ valid: true });
  } catch (error) {
    res.json({ valid: false });
  }
});

// ComfyUI API 代理 - 在服务器端直接连接
const COMFYUI_API_SERVER = process.env.COMFYUI_API_SERVER || 'http://localhost:8080';
const COMFYUI_VIEW_SERVER = process.env.COMFYUI_VIEW_SERVER || 'http://localhost:8188';

// ComfyUI API 代理 - 使用更明确的配置
const comfyuiProxy = createProxyMiddleware({
  target: COMFYUI_API_SERVER,
  changeOrigin: true,
  secure: false,
  pathRewrite: (path, req) => {
    // Express 已经去掉了 /api/comfyui 前缀，所以 path 直接是 /generate
    // 我们需要将其重写为 /api/generate
    const newPath = path.startsWith('/') ? `/api${path}` : `/api/${path}`;
    console.log(`[Proxy] Path rewrite: ${path} -> ${newPath}`);
    return newPath;
  },
  onError: (err, req, res) => {
    console.error('[Proxy Error]', err.message);
    console.error('[Proxy Error] Request URL:', req.url);
    console.error('[Proxy Error] Error code:', err.code);
    console.error('[Proxy Error] Target:', COMFYUI_API_SERVER);
    if (!res.headersSent) {
      let errorMessage = 'ComfyUI API 连接失败';
      if (err.code === 'ECONNREFUSED') {
        errorMessage = `无法连接到 ComfyUI 服务器 (${COMFYUI_API_SERVER})。请检查服务器是否运行。`;
      } else if (err.code === 'ETIMEDOUT') {
        errorMessage = `连接 ComfyUI 服务器超时 (${COMFYUI_API_SERVER})。`;
      } else if (err.message) {
        errorMessage = `代理错误: ${err.message}`;
      }
      res.status(504).json({ 
        error: errorMessage,
        message: err.message,
        code: err.code,
        target: COMFYUI_API_SERVER,
        requestUrl: req.url
      });
    }
  },
  onProxyReq: (proxyReq, req, res) => {
    const originalPath = req.url;
    const newPath = originalPath.replace(/^\/api\/comfyui/, '/api');
    console.log(`[Proxy Request] ${req.method} ${originalPath}`);
    console.log(`[Proxy Request] -> ${COMFYUI_API_SERVER}${newPath}`);
  },
  onProxyRes: (proxyRes, req, res) => {
    console.log(`[Proxy Response] ${proxyRes.statusCode} ${req.url}`);
  },
  timeout: 180000,
  proxyTimeout: 180000
});

app.use('/api/comfyui', comfyuiProxy);

// ComfyUI 图片服务器代理
app.use('/comfyui-view', createProxyMiddleware({
  target: COMFYUI_VIEW_SERVER,
  changeOrigin: true,
  pathRewrite: {
    '^/comfyui-view': ''
  },
  onError: (err, req, res) => {
    console.error('ComfyUI View Proxy Error:', err.message);
    res.status(500).json({ 
      error: 'ComfyUI 图片服务器连接失败', 
      message: err.message 
    });
  }
}));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', users: users.length });
});

app.listen(PORT, () => {
  console.log(`🚀 Auth server running on http://localhost:${PORT}`);
  console.log(`📝 API endpoints:`);
  console.log(`   POST /api/auth/register`);
  console.log(`   POST /api/auth/login`);
  console.log(`   POST /api/auth/verify`);
  console.log(`\n🎨 ComfyUI API Proxy:`);
  console.log(`   API: /api/comfyui -> ${COMFYUI_API_SERVER}`);
  console.log(`   View: /comfyui-view -> ${COMFYUI_VIEW_SERVER}`);
});

