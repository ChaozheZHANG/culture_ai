# 后端API服务器

本项目支持真实的JWT认证系统。您可以创建一个简单的后端服务器来处理认证。

## 快速后端实现（Node.js + Express）

### 安装依赖

```bash
npm install express jsonwebtoken bcryptjs cors dotenv
npm install --save-dev @types/express @types/jsonwebtoken @types/bcryptjs @types/node typescript ts-node nodemon
```

### 基本服务器代码示例

创建 `server/index.ts`:

```typescript
import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const PORT = 3001;

// 模拟用户数据库（实际应使用真实数据库）
const users: any[] = [];

// 注册
app.post('/api/auth/register', async (req, res) => {
  const { username, password, email } = req.body;
  
  // 检查用户是否已存在
  if (users.find(u => u.username === username || u.email === email)) {
    return res.status(400).json({ success: false, message: '用户已存在' });
  }
  
  // 密码加密
  const hashedPassword = await bcrypt.hash(password, 10);
  
  // 创建用户
  const user = {
    id: Date.now().toString(),
    username,
    email,
    password: hashedPassword,
    isPro: false,
    tokens: 5000,
    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`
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
});

// 登录
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  
  // 查找用户（支持用户名或邮箱登录）
  const user = users.find(u => 
    u.username === username || u.email === username
  );
  
  if (!user) {
    return res.status(401).json({ success: false, message: '用户不存在' });
  }
  
  // 验证密码
  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return res.status(401).json({ success: false, message: '密码错误' });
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
});

// 验证token
app.post('/api/auth/verify', (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader?.split(' ')[1];
  
  if (!token) {
    return res.json({ valid: false });
  }
  
  try {
    jwt.verify(token, JWT_SECRET);
    res.json({ valid: true });
  } catch {
    res.json({ valid: false });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
```

## 微信授权登录

### 1. 注册微信开放平台

1. 访问 https://open.weixin.qq.com/
2. 注册并创建网站应用
3. 获取 AppID 和 AppSecret
4. 设置授权回调域名

### 2. 配置环境变量

创建 `.env` 文件：

```
WECHAT_APPID=your_wechat_appid
WECHAT_SECRET=your_wechat_secret
JWT_SECRET=your_jwt_secret_key
```

### 3. 添加微信回调处理

```typescript
// 微信授权回调
app.get('/auth/wechat/callback', async (req, res) => {
  const { code } = req.query;
  
  // 使用code换取access_token
  // 然后获取用户信息
  // 创建或登录用户
  // 返回JWT token
  
  // 重定向到前端并携带token
  res.redirect(`/?token=${token}`);
});
```

## 运行后端

```bash
npm run dev:server
```

## 前端配置

确保前端 `utils/auth.ts` 中的 `API_BASE` 指向后端地址：

```typescript
const API_BASE = import.meta.env.DEV ? 'http://localhost:3001/api' : '/api';
```

