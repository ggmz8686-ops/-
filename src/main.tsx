import React from "react";
import { createRoot } from "react-dom/client";
import { Copy, Flame, Languages, Loader2, RotateCcw, Send, Sparkles } from "lucide-react";
import "./styles.css";

type Direction = "zh_zh" | "zh_en" | "en_zh" | "en_en";
type StyleId = "yinYang" | "witty" | "workplace" | "comment" | "british" | "american" | "xiaohongshu";

type RoastVariant = {
  label: string;
  text: string;
  read: string;
};

type RoastResult = {
  intent: string;
  tone_strategy: string;
  safety_note: string;
  variants: RoastVariant[];
  normal_version: string;
};

const directions: Array<{ id: Direction; label: string; helper: string }> = [
  { id: "zh_zh", label: "中中互译", helper: "普通话变阴阳怪气" },
  { id: "zh_en", label: "中译英", helper: "中文梗变英文毒舌" },
  { id: "en_zh", label: "英译中", helper: "英文 roast 变中文嘴替" },
  { id: "en_en", label: "英英互译", helper: "英文改成 sarcasm" }
];

const styles: Array<{ id: StyleId; label: string; helper: string }> = [
  { id: "yinYang", label: "阴阳怪气", helper: "表面客气，背后一刀" },
  { id: "witty", label: "聪明嘴替", helper: "机智、精确、不低俗" },
  { id: "workplace", label: "职场体面攻击", helper: "邮件能发，心里有火" },
  { id: "comment", label: "评论区锐评", helper: "像高赞网友路过" },
  { id: "british", label: "英式冷嘲", helper: "克制到让人冒汗" },
  { id: "american", label: "美式 Roast", helper: "直接、夸张、带节奏" },
  { id: "xiaohongshu", label: "小红书嫌弃", helper: "温柔但不好惹" }
];

const examples = [
  "你这个方案还需要再优化一下。",
  "他说自己很懂这个行业。",
  "I think this idea needs more work.",
  "谢谢你的建议，我会认真考虑。"
];

function App() {
  const [text, setText] = React.useState("他说这个项目很简单，两天就能做完。");
  const [context, setContext] = React.useState("朋友聊天，想调侃但别撕破脸");
  const [direction, setDirection] = React.useState<Direction>("zh_zh");
  const [style, setStyle] = React.useState<StyleId>("yinYang");
  const [heat, setHeat] = React.useState(3);
  const [result, setResult] = React.useState<RoastResult | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState("");

  async function translateRoast(nextText = text) {
    const cleanText = nextText.trim();
    if (!cleanText) {
      setError("先输入一句原话，空气已经够会阴阳了。");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleanText, direction, style, heat, context })
      });
      const rawPayload = await response.text();
      const payload = rawPayload ? JSON.parse(rawPayload) : {};
      if (!response.ok) {
        throw new Error(payload?.error?.message || `API 没有正常响应：${response.status}`);
      }
      setResult(payload.result);
    } catch (err) {
      const message = err instanceof Error ? err.message : "翻译失败";
      setError(
        message.includes("JSON")
          ? "API 返回了 Not Found。请确认 Render 部署的是 Web Service，不是 Static Site。"
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  function useExample(example: string) {
    setText(example);
    void translateRoast(example);
  }

  async function copyText(value: string) {
    await navigator.clipboard.writeText(value);
  }

  return (
    <main className="app-shell">
      <section className="workspace">
        <div className="intro">
          <div className="brand-pill">
            <Flame size={18} />
          评论拱火大师
          </div>
          <h1>给评论区配一条刚刚好带刺的回复。</h1>
          <p>
            丢进来一句原话、观点或评论语境，生成能直接发出去的阴阳回复。好笑要准，嘴损要稳，别把高级阴阳做成低级骂街。
          </p>
        </div>

        <div className="tool-grid">
          <section className="panel input-panel">
            <div className="panel-title">
              <Languages size={20} />
              评论语境
            </div>

            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="把你想回的那句话、对方观点或评论背景丢进来。"
              maxLength={900}
            />

            <div className="context-row">
              <label htmlFor="context">场景</label>
              <input
                id="context"
                value={context}
                onChange={(event) => setContext(event.target.value)}
                placeholder="比如：评论区、同事群、朋友圈、熟人互损"
              />
            </div>

            <div className="section-label">语言方向</div>
            <div className="choice-grid">
              {directions.map((item) => (
                <button
                  className={direction === item.id ? "choice active" : "choice"}
                  type="button"
                  key={item.id}
                  onClick={() => setDirection(item.id)}
                >
                  <span>{item.label}</span>
                  <small>{item.helper}</small>
                </button>
              ))}
            </div>

            <div className="section-label">毒舌风格</div>
            <div className="style-grid">
              {styles.map((item) => (
                <button
                  className={style === item.id ? "choice active" : "choice"}
                  type="button"
                  key={item.id}
                  onClick={() => setStyle(item.id)}
                >
                  <span>{item.label}</span>
                  <small>{item.helper}</small>
                </button>
              ))}
            </div>

            <div className="heat-box">
              <div>
                <div className="section-label">毒度</div>
                <strong>{heat}/5</strong>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={heat}
                onChange={(event) => setHeat(Number(event.target.value))}
              />
              <div className="heat-copy">
                {heat <= 2 ? "点到为止" : heat === 3 ? "锐利但不撕破脸" : "熟人局请坐稳"}
              </div>
            </div>

            <div className="actions">
              <button className="primary-button" type="button" onClick={() => translateRoast()} disabled={loading}>
                {loading ? <Loader2 className="spin" size={18} /> : <Send size={18} />}
                生成评论
              </button>
              <button
                className="ghost-button"
                type="button"
                onClick={() => {
                  setText("");
                  setResult(null);
                  setError("");
                }}
              >
                <RotateCcw size={18} />
                清空
              </button>
            </div>

            <div className="example-row">
              {examples.map((example) => (
                <button type="button" key={example} onClick={() => useExample(example)}>
                  {example}
                </button>
              ))}
            </div>
          </section>

          <section className="panel output-panel">
            <div className="panel-title">
              <Sparkles size={20} />
              毒舌译文
            </div>

            {error && <div className="error-box">{error}</div>}

            {!result && !loading && (
              <div className="empty-state">
                <div className="empty-mark">火</div>
                <p>第一句会决定气质。别急，先让它有点攻击性地优雅起来。</p>
              </div>
            )}

            {loading && (
              <div className="loading-state">
                <Loader2 className="spin" size={24} />
                正在把语境拆成原意、语气、毒度和评论角度。
              </div>
            )}

            {result && (
              <div className="result-stack">
                {result.variants.map((variant) => (
                  <article className="result-card" key={`${variant.label}-${variant.text}`}>
                    <div className="result-head">
                      <strong>{variant.label}</strong>
                      <button type="button" onClick={() => copyText(variant.text)}>
                        <Copy size={16} />
                        复制
                      </button>
                    </div>
                    <p className="result-text">{variant.text}</p>
                    <p className="read-line">{variant.read}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <section className="logic-band">
          <div>
            <strong>让模型懂毒舌的关键</strong>
            <p>先判原意，再换角度写成新评论：反话、克制夸奖、语义错位、节奏停顿。攻击对象只允许是观点、行为和结果。</p>
          </div>
          <div>
            <strong>可控毒度</strong>
            <p>1 到 5 不是脏话等级，而是冲突强度。越高越锐利，但边界不变。</p>
          </div>
          <div>
            <strong>中英本地化</strong>
            <p>中文讲阴阳，英文讲 understatement 和 punchline。跨语言时翻的是社交效果。</p>
          </div>
        </section>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
