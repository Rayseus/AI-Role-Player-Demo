# 开发过程问题汇总 (Troubleshooting Log)

本文档记录了在开发 AI Role Player 后端服务（基于 Google Gemini）过程中遇到的主要问题及其解决方案。

## 1. 依赖缺失 (Dependency Issues)

### 问题描述
启动后端时出现 `ModuleNotFoundError`。
- `No module named 'openai'`
- `No module named 'dotenv'`
- `No module named 'google-generativeai'`

### 解决方案
安装必要的 Python 包：
```bash
pip install fastapi uvicorn python-dotenv google-generativeai
```
*注意：由于我们从 OpenAI 切换到了 Gemini，需要移除 `openai` 依赖并添加 `google-generativeai`。*

## 2. 环境变量与代理配置 (Environment & Proxy)

### 问题描述
- 代码无法读取 API Key。
- 在 VPN 环境下无法连接 Google API (连接超时或无响应)。

### 解决方案
1. 创建 `.env` 文件并配置 API Key：
   ```env
   GOOGLE_API_KEY=your_key_here
   ```
2. **配置本地代理**：
   由于 `google-generativeai` 默认使用 gRPC，在代理环境下可能不稳定。我们采取了双重措施：
   - 在 `.env` 中显式设置代理地址（根据 VPN 软件不同，通常是 7890 或 1087）：
     ```env
     HTTP_PROXY=http://127.0.0.1:7890
     HTTPS_PROXY=http://127.0.0.1:7890
     ```
   - 在代码中强制使用 REST 传输协议：
     ```python
     genai.configure(api_key=..., transport='rest')
     ```

## 3. 端口占用与进程残留 (Port Conflicts)

### 问题描述
- 使用 `Ctrl+C` 无法完全终止后端进程。
- 重启服务时报错 `[Errno 48] Address already in use`。

### 解决方案
使用命令行强制查找并杀死占用 8000 端口的进程：
```bash
lsof -i :8000 | awk 'NR>1 {print $2}' | xargs kill -9
```

## 4. Gemini 模型版本问题 (Model Not Found - 404)

### 问题描述
报错 `404 ... models/gemini-1.5-flash is not found`。
这通常是因为 API 版本更新或模型名称变更，或者当前账号/地区暂不支持特定模型 ID。

### 解决方案
使用指向最新稳定版的别名，或通过 `genai.list_models()` 查询可用模型。
最终我们使用了：
```python
model = genai.GenerativeModel('gemini-flash-latest')
```

## 5. 配额超限 (Rate Limit - 429)

### 问题描述
报错 `429 ... You exceeded your current quota`。
Google Gemini 的免费层级（Free Tier）有每分钟请求数（RPM）限制。

### 解决方案
- 切换到更轻量级的模型（如 Flash 系列）。
- 增加错误重试机制（虽然本次开发中我们主要通过切换模型解决）。
- 避免短时间内发送大量请求。

## 6. 异步调用错误 (Async/Await TypeError)

### 问题描述
报错 `TypeError: object GenerateContentResponse can't be used in 'await' expression`。
在使用 `transport='rest'` 配置下，`generate_content_async` 方法的行为可能与预期不符，或者返回了非 awaitable 对象。

### 解决方案
放弃直接使用 `await model.generate_content_async(...)`，改为在 `asyncio` 的线程池中运行同步方法。这种方式既能兼容 REST 传输，又能避免阻塞 FastAPI 的主线程：

```python
import asyncio
import functools

loop = asyncio.get_running_loop()
response = await loop.run_in_executor(
    None, 
    functools.partial(self.model.generate_content, full_prompt)
)
```
