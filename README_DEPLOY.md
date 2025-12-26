# 部署说明

## 服务已重新部署

### ✅ 当前运行状态

- **前端服务**: http://localhost:3000 ✅
- **后端服务**: http://localhost:3001 ✅
- **ComfyUI Web UI**: http://localhost:8188 ❌ (需要启动)
- **ComfyUI API**: http://localhost:8080 ❌ (需要启动)

### ⚠️ 重要提示

**504 错误的原因**：ComfyUI API 服务 (localhost:8080) 未运行。

### 🔧 启动 ComfyUI

请确保 ComfyUI 服务已启动：

1. **ComfyUI Web UI** (端口 8188)
   - 通常通过 `python main.py` 启动
   - 访问 http://localhost:8188 确认运行

2. **ComfyUI API** (端口 8080)
   - 可能是单独的 API 服务
   - 或者通过 ComfyUI 的 API 模式启动
   - 检查是否有 `comfyui_lora_api.py` 或类似的 API 服务

### 📝 检查服务状态

运行检查脚本：
```bash
cd /root/culture_edu_ai_platform
./check_comfyui.sh
```

### 🔄 如果 ComfyUI 运行在不同端口

如果您的 ComfyUI API 运行在其他端口（不是 8080），可以设置环境变量：

```bash
export COMFYUI_API_SERVER=http://localhost:你的端口
export COMFYUI_VIEW_SERVER=http://localhost:你的端口
```

然后重启后端服务：
```bash
pkill -f "node server/index.js"
cd /root/culture_edu_ai_platform
node server/index.js
```

### 📊 查看日志

- 后端日志: `tail -f /tmp/backend.log`
- 前端日志: `tail -f /tmp/frontend.log`

### 🎯 功能说明

1. **文字对话** ✅ 已配置
   - 使用 xiaomimimo API
   - 支持中文对话

2. **图片生成** ⚠️ 需要 ComfyUI API
   - 抗战主题 LoRA
   - 碉楼主题 LoRA
   - 需要 ComfyUI API 运行在 localhost:8080

### 🚀 快速启动

```bash
# 1. 启动 ComfyUI (如果还没启动)
# 根据您的 ComfyUI 配置启动

# 2. 启动后端和前端 (已自动启动)
# 后端: http://localhost:3001
# 前端: http://localhost:3000

# 3. 访问网站
# 打开浏览器: http://localhost:3000
```

