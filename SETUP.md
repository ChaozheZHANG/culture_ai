# 完整设置指南

## 功能说明

### ✅ 已实现的功能

1. **Markdown渲染** - API响应支持Markdown格式，美观显示
2. **对话记录持久化** - 所有对话自动保存到localStorage，切换页面不会丢失
3. **JWT认证系统** - 真实的用户认证（支持用户名密码）
4. **微信授权登录** - 集成微信扫码登录（需要配置AppID）

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 启动后端服务器（可选）

如果需要真实的JWT认证：

```bash
# 安装后端依赖
npm install express jsonwebtoken bcryptjs cors

# 启动后端服务器
npm run dev:server
```

后端服务器将在 `http://localhost:3001` 运行。

### 3. 启动前端开发服务器

```bash
npm run dev
```

访问 `http://localhost:3000`

## 登录方式

### 方式一：用户名密码登录（推荐）

1. 在登录页面选择"注册"创建账号
2. 输入用户名和密码
3. 登录后所有数据会保存到localStorage

### 方式二：微信登录

1. 点击"微信一键登录"
2. 会跳转到微信授权页面
3. 授权后返回并登录

**注意**：微信登录需要配置微信开放平台的AppID。

## 对话记录持久化

- ✅ 所有对话记录自动保存到浏览器localStorage
- ✅ 切换页面后回来，对话记录还在
- ✅ 可以保存到智能手帐
- ✅ 作品集也会自动保存

## Markdown渲染

API返回的Markdown格式文本会自动渲染为美观的格式：
- 标题（H1-H6）
- 代码块
- 列表
- 粗体、斜体
- 链接

## 配置微信登录

1. 访问 https://open.weixin.qq.com/
2. 注册并创建网站应用
3. 获取 AppID
4. 创建 `.env.local` 文件：

```
VITE_WECHAT_APPID=your_wechat_appid
VITE_API_BASE=http://localhost:3001/api
```

## 生产环境部署

### 前端构建

```bash
npm run build
```

### 后端部署

1. 部署 `server/index.js` 到服务器
2. 配置环境变量（JWT_SECRET等）
3. 配置Nginx反向代理

### Nginx配置示例

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # 前端静态文件
    location / {
        root /path/to/dist;
        try_files $uri $uri/ /index.html;
    }
    
    # 后端API代理
    location /api {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

