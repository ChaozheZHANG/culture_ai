#!/bin/bash
# 检查 ComfyUI 服务状态

echo "🔍 检查 ComfyUI 服务状态..."
echo ""

# 检查 ComfyUI Web UI (8188)
echo "1. ComfyUI Web UI (端口 8188):"
if curl -s -m 3 http://localhost:8188/system_stats > /dev/null 2>&1; then
    echo "   ✅ 运行中 - http://localhost:8188"
else
    echo "   ❌ 未运行"
fi

# 检查 ComfyUI API (8080)
echo "2. ComfyUI API (端口 8080):"
if curl -s -m 3 http://localhost:8080/api/health > /dev/null 2>&1; then
    echo "   ✅ 运行中 - http://localhost:8080"
    curl -s http://localhost:8080/api/health | head -3
else
    echo "   ❌ 未运行"
    echo "   💡 提示: 需要启动 ComfyUI API 服务"
fi

echo ""
echo "3. 前端服务:"
if curl -s -m 2 http://localhost:3000 > /dev/null 2>&1; then
    echo "   ✅ 运行中 - http://localhost:3000"
else
    echo "   ❌ 未运行"
fi

echo ""
echo "4. 后端服务:"
if curl -s -m 2 http://localhost:3001/api/health > /dev/null 2>&1; then
    echo "   ✅ 运行中 - http://localhost:3001"
else
    echo "   ❌ 未运行"
fi

echo ""
echo "📝 如果 ComfyUI API 未运行，请启动它："
echo "   通常 ComfyUI API 会在启动 ComfyUI 时自动运行"
echo "   或者需要单独启动 API 服务"

