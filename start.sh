#!/bin/bash
# 启动脚本：同时启动前端和后端服务器

echo "🚀 启动文化教育AI平台..."

# 检查 ComfyUI 是否运行
echo "📡 检查 ComfyUI 连接..."
if curl -s http://localhost:8188/system_stats > /dev/null 2>&1; then
    echo "✅ ComfyUI 运行中 (http://localhost:8188)"
else
    echo "⚠️  警告: ComfyUI 未运行或无法连接 (http://localhost:8188)"
    echo "   请确保 ComfyUI 已启动在 localhost:8188"
fi

if curl -s http://localhost:8080/api/health > /dev/null 2>&1; then
    echo "✅ ComfyUI API 运行中 (http://localhost:8080)"
else
    echo "⚠️  警告: ComfyUI API 未运行或无法连接 (http://localhost:8080)"
    echo "   请确保 ComfyUI API 已启动在 localhost:8080"
fi

echo ""
echo "🔧 启动后端服务器 (端口 3001)..."
cd /root/culture_edu_ai_platform
node server/index.js &
BACKEND_PID=$!

# 等待后端启动
sleep 2

echo "🎨 启动前端开发服务器 (端口 3000)..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ 服务已启动！"
echo "   - 前端: http://localhost:3000"
echo "   - 后端: http://localhost:3001"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 等待用户中断
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait

