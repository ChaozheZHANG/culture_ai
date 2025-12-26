# 快速部署指南

## 项目结构

```
culture_edu_ai_platform/
├── server/              # 后端服务器
│   └── index.js        # Express 服务器，处理认证和 ComfyUI 代理
├── services/            # 前端服务
│   ├── aiService.ts    # AI 服务（文字对话、图片生成）
│   └── geminiService.ts
├── views/               # 页面组件
├── components/         # 通用组件
├── utils/              # 工具函数
├── public/             # 静态资源
└── package.json        # 依赖配置
```

## 快速启动

### 1. 安装依赖

```bash
cd culture_edu_ai_platform
npm install
```

### 2. 配置环境变量（可选）

创建 `.env` 文件（如果需要）：

```bash
# ComfyUI 服务器地址（默认 localhost）
COMFYUI_API_SERVER=http://localhost:8080
COMFYUI_VIEW_SERVER=http://localhost:8188

# JWT 密钥（可选）
JWT_SECRET=your-secret-key
```

### 3. 启动服务

#### 方法1：使用启动脚本

```bash
./start.sh
```

#### 方法2：手动启动

```bash
# 终端1：启动后端
npm run dev:server

# 终端2：启动前端
npm run dev
```

### 4. 启动 ComfyUI（必需）

ComfyUI API 服务需要单独启动：

```bash
# 如果 ComfyUI API 在 /root/comfyui_lora_api.py
cd /root
python3 comfyui_lora_api.py
```

ComfyUI Web UI 也需要启动：

```bash
cd /root/ComfyUI
source /root/miniforge3/bin/activate comfyui
python main.py --port 8188
```

## 服务端口

- **前端**: http://localhost:3000
- **后端 API**: http://localhost:3001
- **ComfyUI API**: http://localhost:8080
- **ComfyUI Web UI**: http://localhost:8188

## 功能说明

1. **文字对话**: 使用 xiaomimimo API
2. **图片生成**: 使用 ComfyUI LoRA API
   - 抗战主题 LoRA
   - 碉楼主题 LoRA

## 依赖服务

- Node.js (v16+)
- ComfyUI 环境
- ComfyUI LoRA API 服务（comfyui_lora_api.py）

## 故障排查

查看日志：
```bash
# 后端日志
tail -f /tmp/backend.log

# ComfyUI API 日志
tail -f /tmp/comfyui_api.log

# ComfyUI Web UI 日志
tail -f /tmp/comfyui_web.log
```

检查服务状态：
```bash
./check_comfyui.sh
```

## 注意事项

1. 确保 ComfyUI Web UI 和 ComfyUI API 都已启动
2. 首次启动 ComfyUI 可能需要几分钟加载模型
3. 图片生成功能需要 ComfyUI 服务运行

