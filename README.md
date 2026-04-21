# 拱火翻译大师 MVP

把普通表达翻译成可控毒舌表达的中英双语 MVP。

## 运行

```bash
npm install
npm run dev
```

前端默认运行在 Vite 给出的地址，后端运行在 `http://127.0.0.1:8791`。

## 模型配置

复制 `.env.example` 为 `.env`，填入 OpenAI-compatible 配置：

```bash
OPENAI_API_KEY=your_key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4.1-mini
```

也可以使用 DashScope 兼容接口：

```bash
OPENAI_API_KEY=your_dashscope_key
OPENAI_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1
OPENAI_MODEL=qwen-plus
```

没有 API key 时，后端会使用本地 fallback，方便先验证产品交互。
