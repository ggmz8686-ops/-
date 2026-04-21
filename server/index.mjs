import dotenv from "dotenv";
import express from "express";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, "..", "dist");
const app = express();
const port = Number(process.env.PORT || 8791);

app.use((req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.sendStatus(204);
  }

  next();
});

app.use(express.json({ limit: "1mb" }));

const apiKey = process.env.OPENAI_API_KEY || process.env.DASHSCOPE_API_KEY || "";
const baseURL =
  process.env.OPENAI_BASE_URL ||
  process.env.DASHSCOPE_BASE_URL ||
  "https://api.openai.com/v1";
const model =
  process.env.OPENAI_MODEL ||
  process.env.DASHSCOPE_TEXT_MODEL ||
  "gpt-4.1-mini";

const client = apiKey
  ? new OpenAI({
      apiKey,
      baseURL
    })
  : null;

const directionLabels = {
  zh_zh: "中文到中文语气翻译",
  zh_en: "中文到英文毒舌本地化",
  en_zh: "英文到中文毒舌本地化",
  en_en: "英文到英文语气翻译"
};

const styleLabels = {
  yinYang: "阴阳怪气",
  witty: "聪明嘴替",
  workplace: "职场体面攻击",
  comment: "评论区锐评",
  british: "英式冷嘲",
  american: "美式 roast",
  xiaohongshu: "小红书式微妙嫌弃"
};

function clampHeat(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 3;
  return Math.max(1, Math.min(5, Math.round(numeric)));
}

function cleanJson(text) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
}

function parseModelJson(text) {
  try {
    return JSON.parse(cleanJson(text));
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("模型没有返回 JSON。");
    return JSON.parse(match[0]);
  }
}

function heatGuide(heat) {
  return {
    1: "轻微带刺，像熟人调侃，不制造冲突。",
    2: "明显阴阳，但仍然礼貌，适合朋友圈或群聊。",
    3: "锐利好笑，有一点攻击性，但不低俗。",
    4: "火力较猛，像评论区高赞回怼，但不辱骂。",
    5: "强烈毒舌，适合熟人局或戏剧化场景，但仍然不能歧视、威胁或性羞辱。"
  }[heat];
}

function buildPrompt({ text, direction, style, heat, context }) {
  const target = directionLabels[direction] || directionLabels.zh_zh;
  const voice = styleLabels[style] || styleLabels.yinYang;

  return [
    {
      role: "system",
      content: [
        "你是“评论拱火大师”的核心语气引擎。",
        "你的任务不是普通翻译，也不是粗暴辱骂，而是根据用户给出的原话或评论语境，生成可以直接发到评论区的带讽刺、反话、机智吐槽的回复。",
        "必须理解原意和事实关系，但输出不要复述原话，不要用“他说/她说/这句话”等转述开头。",
        "输出要像一条新评论：短、狠、好笑、可直接复制发布。",
        "毒舌的定义：精准、好笑、带刺、像真人嘴替；不是脏话堆砌、身份攻击、威胁、羞辱弱势群体或鼓励骚扰。",
        "跨语言时要做文化本地化：中文梗不要硬直译，英文 sarcasm 不要机翻腔。",
        "如果输入明显要求仇恨、歧视、威胁、性羞辱、泄露隐私或持续骚扰真实个人，降级为安全的讽刺表达，并在 safety_note 里说明。",
        "输出必须是严格 JSON，不要 Markdown。"
      ].join("\n")
    },
    {
      role: "user",
      content: JSON.stringify(
        {
          task: target,
          style: voice,
          heat_level: heat,
          heat_guide: heatGuide(heat),
          optional_context: context || "无",
          source_text: text,
          rewrite_rule:
            "不要重复或拼接原话；先吸收原意，再换一个新角度表达。每条 text 必须是完整的新评论。",
          required_output_schema: {
            intent: "一句话概括原意",
            tone_strategy: "说明如何把原话变毒舌，最多 40 字",
            safety_note: "如果已降级说明原因；否则写“安全”",
            variants: [
              {
                label: "轻阴阳",
                text: "结果一",
                read: "这句的杀伤点"
              },
              {
                label: "精准锐评",
                text: "结果二",
                read: "这句的杀伤点"
              },
              {
                label: "高级毒舌",
                text: "结果三",
                read: "这句的杀伤点"
              }
            ],
            normal_version: "把毒舌版还原成正常礼貌表达"
          }
        },
        null,
        2
      )
    }
  ];
}

function fallbackTranslate({ text, direction, style, heat }) {
  const isEnglishOut = direction === "zh_en" || direction === "en_en";
  const source = text.trim();
  const prefix =
    style === "workplace"
      ? "体面一点说，"
      : style === "comment"
        ? "评论区翻译："
        : style === "british"
          ? "With all due respect, "
          : "";

  if (isEnglishOut) {
    return {
      intent: "Preserve the user's meaning while making the tone sharper.",
      tone_strategy: "Use irony, understatement, and controlled bite.",
      safety_note: "本地 fallback，未调用模型。",
      variants: [
        {
          label: "Light sarcasm",
          text: `${prefix}Bold choice. The confidence really did arrive before the evidence.`,
          read: "用轻描淡写制造反讽。"
        },
        {
          label: "Sharp take",
          text: "A fascinating case study in ambition sprinting ahead while the details are still looking for their shoes.",
          read: "攻击行为表现，不攻击身份。"
        },
        {
          label: "Polished roast",
          text: "Nothing says strategic clarity like volunteering reality for a stress test.",
          read: "把问题转成社交场景里的高级吐槽。"
        }
      ],
      normal_version: source
    };
  }

  const heatLine =
    heat >= 4 ? "你这操作很有想法，主要是想法和结果彼此不太熟。" : "你这思路挺特别，特别在它真的很努力地避开了重点。";

  return {
    intent: "保留原话含义，并增加讽刺感。",
    tone_strategy: "用反话、轻蔑赞美和节奏停顿增毒。",
    safety_note: "本地 fallback，未调用模型。",
    variants: [
        {
          label: "轻阴阳",
          text: `${prefix}听起来确实很有把现实当草稿纸的勇气。`,
          read: "表面认可，实际把锅递回去。"
        },
        {
          label: "精准锐评",
          text: "自信先到场，细节还在路上，这场面多少有点熟悉。",
          read: "从话术本身切入，够损但不脏。"
        },
      {
        label: "高级毒舌",
        text: heatLine,
        read: "把攻击点放在行为和结果上。"
      }
    ],
    normal_version: source
  };
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    provider: client ? "openai-compatible" : "local-fallback",
    model,
    baseURL
  });
});

app.post("/api/translate", async (req, res) => {
  const text = String(req.body?.text || "").trim();
  const direction = String(req.body?.direction || "zh_zh");
  const style = String(req.body?.style || "yinYang");
  const heat = clampHeat(req.body?.heat);
  const context = String(req.body?.context || "").trim();

  if (!text) {
    return res.status(400).json({
      error: {
        code: "missing_text",
        message: "先给我一句原话，不然我只能阴阳空气。"
      }
    });
  }

  if (text.length > 900) {
    return res.status(400).json({
      error: {
        code: "text_too_long",
        message: "MVP 先支持 900 字以内，长文我们下一版再开火。"
      }
    });
  }

  if (!client) {
    return res.json({
      provider: "local-fallback",
      result: fallbackTranslate({ text, direction, style, heat })
    });
  }

  try {
    const completion = await client.chat.completions.create({
      model,
      messages: buildPrompt({ text, direction, style, heat, context }),
      temperature: 0.88,
      max_tokens: 900,
      response_format: { type: "json_object" }
    });

    const content = completion.choices?.[0]?.message?.content || "{}";
    res.json({
      provider: "model",
      model,
      result: parseModelJson(content)
    });
  } catch (error) {
    console.error(error);
    res.json({
      provider: "local-fallback",
      warning: error instanceof Error ? error.message : "模型调用失败，已使用本地 fallback。",
      result: fallbackTranslate({ text, direction, style, heat })
    });
  }
});

app.use(express.static(distDir));

app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(distDir, "index.html"));
});

app.listen(port, () => {
  console.log(`Roast Translator API listening on http://127.0.0.1:${port}`);
});
