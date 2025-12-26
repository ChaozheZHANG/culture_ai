# 网络问题修复说明

## 问题诊断

"Failed to fetch" 错误的原因：

1. **ComfyUI Web UI 未运行** - ComfyUI API 需要连接到 ComfyUI Web UI (localhost:8188)
2. **请求超时** - ComfyUI API 处理请求时间过长（超过3分钟）

## 解决方案

### 1. 启动 ComfyUI Web UI

ComfyUI API 需要连接到 ComfyUI Web UI 才能生成图片。请确保 ComfyUI Web UI 已启动：

```bash
# 检查 ComfyUI Web UI 是否运行
curl http://localhost:8188/system_stats

# 如果没有运行，需要启动 ComfyUI
# 通常命令是：
cd /path/to/ComfyUI
python main.py --port 8188
```

### 2. 检查服务状态

运行检查脚本：
```bash
cd /root/culture_edu_ai_platform
./check_comfyui.sh
```

### 3. 查看日志

```bash
# ComfyUI API 日志
tail -f /tmp/comfyui_api.log

# 后端日志
tail -f /tmp/backend.log
```

### 4. 测试连接

在浏览器中打开：http://localhost:3000/test_connection.html

点击按钮测试各个服务的连接状态。

## 当前配置

- **前端**: http://localhost:3000 ✅
- **后端**: http://localhost:3001 ✅
- **ComfyUI API**: http://localhost:8080 ✅
- **ComfyUI Web UI**: http://localhost:8188 ❌ **需要启动**

## 重要提示

ComfyUI API 只是一个代理服务，它需要连接到实际的 ComfyUI Web UI 才能生成图片。如果 ComfyUI Web UI 没有运行，API 会超时或返回错误。

