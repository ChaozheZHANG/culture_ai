#!/usr/bin/env python3
"""
ComfyUI LoRA API 服务
支持抗战LoRA和碉楼LoRA的远程调用
适用于网站部署
"""

import json
import urllib.request
import urllib.parse
import time
import threading
import base64
import os
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import uuid

# 配置
COMFYUI_SERVER = "http://localhost:8188"
API_PORT = 8080

# LoRA 模型配置
LORA_MODELS = {
    "kangzhan": {
        "name": "kangzhan_LORA_v1.0.safetensors",
        "trigger": "kangzhan",
        "description": "抗战主题LoRA"
    },
    "diaolou": {
        "name": "diaolou_LORA.safetensors",
        "trigger": "diaolou",
        "description": "碉楼建筑主题LoRA"
    }
}

# 任务状态存储
tasks = {}

class ComfyUIAPI:
    """ComfyUI API 客户端"""
    
    def __init__(self, server_address):
        self.server = server_address
    
    def queue_prompt(self, prompt, client_id=None):
        """提交生成任务"""
        p = {"prompt": prompt}
        if client_id:
            p["client_id"] = client_id
        
        data = json.dumps(p).encode('utf-8')
        req = urllib.request.Request(f"{self.server}/prompt", data=data)
        req.add_header('Content-Type', 'application/json')
        
        try:
            response = urllib.request.urlopen(req, timeout=30)
            return json.loads(response.read())
        except Exception as e:
            print(f"错误: {e}")
            return None
    
    def get_history(self, prompt_id):
        """获取生成历史"""
        try:
            with urllib.request.urlopen(f"{self.server}/history/{prompt_id}", timeout=10) as response:
                return json.loads(response.read())
        except Exception as e:
            print(f"错误: {e}")
            return None
    
    def get_image_url(self, filename, subfolder="", folder_type="output"):
        """获取图片URL"""
        data = {"filename": filename, "subfolder": subfolder, "type": folder_type}
        url_values = urllib.parse.urlencode(data)
        return f"{self.server}/view?{url_values}"
    
    def get_image_data(self, filename, subfolder="", folder_type="output"):
        """下载图片数据"""
        url = self.get_image_url(filename, subfolder, folder_type)
        try:
            with urllib.request.urlopen(url, timeout=30) as response:
                return response.read()
        except Exception as e:
            print(f"错误: {e}")
            return None
    
    def get_queue_status(self):
        """获取队列状态"""
        try:
            with urllib.request.urlopen(f"{self.server}/queue", timeout=10) as response:
                return json.loads(response.read())
        except Exception as e:
            print(f"错误: {e}")
            return None

def create_workflow(lora_type="kangzhan", 
                   prompt_text="",
                   negative_prompt="错误的眼睛，糟糕的人脸，毁容，糟糕的艺术，变形，多余的肢体，模糊的颜色，模糊，重复，病态，残缺，",
                   width=1024, 
                   height=1024, 
                   steps=30, 
                   seed=None,
                   lora_strength_model=1.0,
                   lora_strength_clip=1.0,
                   base_model="hunyuan_dit_1.2.safetensors"):
    """
    创建工作流
    lora_type: "kangzhan" 或 "diaolou"
    base_model: 底层模型名称，默认 "hunyuan_dit_1.2.safetensors"
    """
    if seed is None:
        import random
        seed = random.randint(0, 2**32 - 1)
    
    # 获取LoRA配置
    lora_config = LORA_MODELS.get(lora_type, LORA_MODELS["kangzhan"])
    lora_name = lora_config["name"]
    trigger = lora_config["trigger"]
    
    # 如果提示词中没有触发词，自动添加
    if trigger not in prompt_text:
        prompt_text = f"{trigger}, {prompt_text}"
    
    workflow = {
        "4": {
            "class_type": "CheckpointLoaderSimple",
            "inputs": {
                "ckpt_name": base_model
            }
        },
        "10": {
            "class_type": "LoraLoader",
            "inputs": {
                "model": ["4", 0],
                "clip": ["4", 1],
                "lora_name": lora_name,
                "strength_model": lora_strength_model,
                "strength_clip": lora_strength_clip
            }
        },
        "5": {
            "class_type": "EmptyLatentImage",
            "inputs": {
                "width": width,
                "height": height,
                "batch_size": 1
            }
        },
        "6": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "clip": ["10", 1],
                "text": prompt_text
            }
        },
        "7": {
            "class_type": "CLIPTextEncode",
            "inputs": {
                "clip": ["10", 1],
                "text": negative_prompt
            }
        },
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": steps,
                "cfg": 8.0,
                "sampler_name": "dpmpp_2m",  # 使用更快的采样器（dpmpp_2m 比 euler 快约 30-50%）
                "scheduler": "karras",  # 使用 karras 调度器，通常更快
                "denoise": 1.0,
                "model": ["10", 0],
                "positive": ["6", 0],
                "negative": ["7", 0],
                "latent_image": ["5", 0]
            }
        },
        "8": {
            "class_type": "VAEDecode",
            "inputs": {
                "samples": ["3", 0],
                "vae": ["4", 2]
            }
        },
        "9": {
            "class_type": "SaveImage",
            "inputs": {
                "filename_prefix": lora_type,
                "images": ["8", 0]
            }
        }
    }
    return workflow

def process_task(task_id, lora_type, prompt_text, negative_prompt, width, height, steps, seed, lora_strength_model, lora_strength_clip, base_model="hunyuan_dit_1.2.safetensors"):
    """处理生成任务（在后台线程中运行）"""
    tasks[task_id]["status"] = "processing"
    
    try:
        # 创建工作流
        workflow = create_workflow(
            lora_type=lora_type,
            prompt_text=prompt_text,
            negative_prompt=negative_prompt,
            width=width,
            height=height,
            steps=steps,
            seed=seed,
            lora_strength_model=lora_strength_model,
            lora_strength_clip=lora_strength_clip,
            base_model=base_model
        )
        
        # 提交任务
        api = ComfyUIAPI(COMFYUI_SERVER)
        result = api.queue_prompt(workflow)
        
        if result is None:
            tasks[task_id]["status"] = "error"
            tasks[task_id]["error"] = "无法提交任务到ComfyUI"
            return
        
        prompt_id = result.get('prompt_id')
        if not prompt_id:
            tasks[task_id]["status"] = "error"
            tasks[task_id]["error"] = "未获取到prompt_id"
            return
        
        tasks[task_id]["comfyui_prompt_id"] = prompt_id
        
        # 等待完成
        max_wait = 300  # 5分钟
        waited = 0
        while waited < max_wait:
            time.sleep(2)
            history = api.get_history(prompt_id)
            if history and prompt_id in history:
                outputs = history[prompt_id].get('outputs', {})
                if outputs:
                    # 找到图片
                    images = []
                    for node_id, node_output in outputs.items():
                        if 'images' in node_output:
                            for image_info in node_output['images']:
                                image_url = api.get_image_url(
                                    image_info['filename'],
                                    image_info.get('subfolder', ''),
                                    image_info.get('type', 'output')
                                )
                                images.append({
                                    "url": image_url,
                                    "filename": image_info['filename']
                                })
                    if images:
                        tasks[task_id]["status"] = "completed"
                        tasks[task_id]["images"] = images
                        tasks[task_id]["prompt_id"] = prompt_id
                        return
            waited += 2
        
        tasks[task_id]["status"] = "timeout"
        tasks[task_id]["error"] = "生成超时"
        
    except Exception as e:
        tasks[task_id]["status"] = "error"
        tasks[task_id]["error"] = str(e)

class APIHandler(BaseHTTPRequestHandler):
    """API请求处理器"""
    
    def do_OPTIONS(self):
        """处理CORS预检请求"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def send_json_response(self, data, status=200):
        """发送JSON响应"""
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))
    
    def do_GET(self):
        """处理GET请求"""
        parsed_path = urlparse(self.path)
        path = parsed_path.path
        query = parse_qs(parsed_path.query)
        
        if path == '/api/status':
            # 服务状态
            api = ComfyUIAPI(COMFYUI_SERVER)
            queue_status = api.get_queue_status()
            self.send_json_response({
                "status": "running",
                "comfyui_server": COMFYUI_SERVER,
                "queue": queue_status,
                "available_loras": list(LORA_MODELS.keys())
            })
        
        elif path == '/api/task':
            # 查询任务状态
            task_id = query.get('task_id', [None])[0]
            if not task_id or task_id not in tasks:
                self.send_json_response({"error": "任务不存在"}, 404)
                return
            
            task = tasks[task_id].copy()
            self.send_json_response(task)
        
        elif path == '/api/models':
            # 获取可用模型列表
            self.send_json_response({
                "loras": LORA_MODELS
            })
        
        elif path == '/api/health':
            # 健康检查
            try:
                api = ComfyUIAPI(COMFYUI_SERVER)
                queue_status = api.get_queue_status()
                self.send_json_response({"status": "healthy", "comfyui_connected": True})
            except:
                self.send_json_response({"status": "unhealthy", "comfyui_connected": False}, 503)
        
        else:
            self.send_json_response({"error": "Not found"}, 404)
    
    def do_POST(self):
        """处理POST请求"""
        parsed_path = urlparse(self.path)
        path = parsed_path.path
        
        if path == '/api/generate':
            # 生成图片
            try:
                content_length = int(self.headers['Content-Length'])
                post_data = self.rfile.read(content_length)
                data = json.loads(post_data.decode('utf-8'))
            except Exception as e:
                self.send_json_response({"error": f"无效的请求数据: {str(e)}"}, 400)
                return
            
            # 验证参数
            lora_type = data.get('lora_type', 'kangzhan')
            if lora_type not in LORA_MODELS:
                self.send_json_response({"error": f"无效的LoRA类型，可选: {list(LORA_MODELS.keys())}"}, 400)
                return
            
            prompt_text = data.get('prompt', '')
            if not prompt_text:
                self.send_json_response({"error": "提示词不能为空"}, 400)
                return
            
            # 创建任务
            task_id = str(uuid.uuid4())
            tasks[task_id] = {
                "task_id": task_id,
                "status": "queued",
                "lora_type": lora_type,
                "prompt": prompt_text,
                "created_at": time.time()
            }
            
            # 启动后台任务
            thread = threading.Thread(
                target=process_task,
                args=(
                    task_id,
                    lora_type,
                    prompt_text,
                    data.get('negative_prompt', '错误的眼睛，糟糕的人脸，毁容，糟糕的艺术，变形，多余的肢体，模糊的颜色，模糊，重复，病态，残缺，'),
                    data.get('width', 1024),
                    data.get('height', 1024),
                    data.get('steps', 30),
                    data.get('seed'),
                    data.get('lora_strength_model', 1.0),
                    data.get('lora_strength_clip', 1.0),
                    data.get('base_model', 'hunyuan_dit_1.2.safetensors')  # 支持指定底层模型
                )
            )
            thread.daemon = True
            thread.start()
            
            self.send_json_response({
                "task_id": task_id,
                "status": "queued",
                "message": "任务已创建，请使用 /api/task?task_id={} 查询状态".format(task_id)
            })
        
        else:
            self.send_json_response({"error": "Not found"}, 404)
    
    def log_message(self, format, *args):
        """自定义日志格式"""
        print(f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] {format % args}")

def main():
    """启动API服务"""
    print("=" * 60)
    print("ComfyUI LoRA API 服务")
    print("=" * 60)
    print(f"API服务地址: http://0.0.0.0:{API_PORT}")
    print(f"ComfyUI服务器: {COMFYUI_SERVER}")
    print(f"可用LoRA模型: {', '.join(LORA_MODELS.keys())}")
    print("\nAPI端点:")
    print(f"  POST /api/generate - 生成图片")
    print(f"  GET  /api/task?task_id=xxx - 查询任务状态")
    print(f"  GET  /api/models - 获取可用模型列表")
    print(f"  GET  /api/status - 服务状态")
    print(f"  GET  /api/health - 健康检查")
    print("\n服务启动中...")
    
    server = HTTPServer(('0.0.0.0', API_PORT), APIHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务已停止")
        server.shutdown()

if __name__ == "__main__":
    main()

