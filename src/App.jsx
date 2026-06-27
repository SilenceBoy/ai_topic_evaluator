import { useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Download,
  FlaskConical,
  Leaf,
  NotebookTabs,
  Route,
  ShieldAlert,
  Sparkles,
  Star,
  StarHalf,
  TriangleAlert,
  Users,
} from "lucide-react";
import { requestTopicEvaluation } from "./api.js";
import { saveReportToHistory } from "./reportStorage.js";
import { initialForm, sampleReport } from "./sampleReport.js";

const metricNames = ["受众明确度", "痛点强度", "传播潜力", "转化潜力", "差异化空间", "执行难度"];
const monetizationOptions = ["品牌合作", "知识付费", "带货佣金", "咨询服务"];

function formatTime(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function createReportId() {
  return globalThis.crypto?.randomUUID?.() ?? `report-${Date.now()}`;
}

function Toast({ message }) {
  return (
    <div className={`toast ${message ? "is-visible" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}

export function App() {
  const [form, setForm] = useState(initialForm);
  const [report, setReport] = useState(sampleReport);
  const [reportTime, setReportTime] = useState("2026-06-28 01:32");
  const [currentReportId, setCurrentReportId] = useState("sample-report");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showError, setShowError] = useState(false);
  const [toast, setToast] = useState("");

  const statusText = isLoading ? "评估中" : "评估完成";
  const isTopicEmpty = form.topic.trim().length === 0;

  const toastApi = (message) => {
    setToast(message);
    window.clearTimeout(toastApi.timer);
    toastApi.timer = window.setTimeout(() => setToast(""), 2200);
  };

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (field === "topic") setShowError(false);
  };

  const generateReport = async (event) => {
    event.preventDefault();
    if (isTopicEmpty) {
      setShowError(true);
      toastApi("请先输入内容选题标题");
      return;
    }

    setIsLoading(true);
    try {
      const nextReport = await requestTopicEvaluation(form);
      setReport(nextReport);
      setReportTime(formatTime(new Date()));
      setCurrentReportId(createReportId());
      setIsSaved(false);
      toastApi("评估报告已生成");
    } catch (error) {
      toastApi(error.message || "评估报告生成失败");
    } finally {
      setIsLoading(false);
    }
  };

  const saveCurrentReport = () => {
    saveReportToHistory({
      id: currentReportId,
      savedAt: formatTime(new Date()),
      input: form,
      report,
    });
    setIsSaved(true);
    toastApi("报告已保存到我的报告");
  };

  const exportReport = () => {
    const content = [
      `# ${form.topic} - 选题评估报告`,
      "",
      `评分：${report.score}/100`,
      `结论：${report.verdict}`,
      "",
      report.summary,
      "",
      "## 标题建议",
      ...report.titles.map((title) => `- ${title}`),
      "",
      "## 变现路径",
      ...report.paths.map(([title, body]) => `- ${title}：${body}`),
    ].join("\n");
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "topic-evaluation-report.md";
    link.click();
    URL.revokeObjectURL(url);
    toastApi("Markdown 报告已导出");
  };

  const metricRows = useMemo(
    () =>
      metricNames.map((name, index) => ({
        name,
        value: report.metrics[index],
      })),
    [report.metrics],
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">AI</div>
          <div>
            <h1>AI 选题变现评估器</h1>
            <span>编辑智能工作室</span>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="主导航">
          {["评估器", "选题库", "案例库", "变现指南", "我的报告"].map((item, index) => (
            <button className={`nav-tab ${index === 0 ? "active" : ""}`} type="button" key={item}>
              {item}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <button className="ghost-button" type="button" onClick={() => toastApi("先输入具体选题，再补充人群、平台和变现方式，结果会更准")}>
            <BookOpen />
            使用指南
          </button>
          <button className="icon-button" type="button" aria-label="最近记录">
            <Clock3 />
          </button>
          <div className="user-chip">
            <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=96&q=80" alt="用户头像" />
            <span>林小墨</span>
            <ChevronDown />
          </div>
        </div>
      </header>

      <main className="workspace">
        <aside className="input-pane" aria-label="选题输入">
          <div className="pane-heading">
            <p className="eyebrow">Topic Brief</p>
            <h2>输入你的内容选题</h2>
            <p>越具体，评估越准确。</p>
          </div>

          <form onSubmit={generateReport} noValidate>
            <label className={`field ${showError ? "invalid" : ""}`}>
              <span>
                内容选题标题 <b>*</b>
              </span>
              <textarea
                maxLength={80}
                value={form.topic}
                onChange={(event) => updateField("topic", event.target.value)}
                placeholder="例如：小红书博主如何从 0 到 1 接到第一单？"
              />
              <small>{form.topic.length} / 80</small>
              <strong className="field-error">请输入内容选题标题</strong>
            </label>

            <label className="field">
              <span>
                目标人群 <b>*</b>
              </span>
              <div className="select-wrap">
                <Users />
                <select value={form.audience} onChange={(event) => updateField("audience", event.target.value)}>
                  <option>小红书新手博主、内容创作者、自由职业者</option>
                  <option>公众号作者、知识付费创业者</option>
                  <option>短视频创作者、个人 IP 操盘手</option>
                  <option>咨询师、教练、轻服务创业者</option>
                </select>
              </div>
            </label>

            <label className="field">
              <span>
                平台 <b>*</b>
              </span>
              <div className="select-wrap">
                <BadgeCheck />
                <select value={form.platform} onChange={(event) => updateField("platform", event.target.value)}>
                  <option>小红书</option>
                  <option>公众号</option>
                  <option>视频号</option>
                  <option>抖音</option>
                </select>
              </div>
            </label>

            <label className="field">
              <span>
                内容形式 <b>*</b>
              </span>
              <div className="select-wrap">
                <NotebookTabs />
                <select value={form.format} onChange={(event) => updateField("format", event.target.value)}>
                  <option>图文教程（步骤拆解 + 案例）</option>
                  <option>短视频脚本（痛点开场 + 方法）</option>
                  <option>长文指南（系统框架 + 清单）</option>
                  <option>直播主题（诊断 + 互动答疑）</option>
                </select>
              </div>
            </label>

            <fieldset className="field">
              <legend>
                变现方式 <b>*</b>
              </legend>
              <div className="chip-group">
                {monetizationOptions.map((item) => (
                  <button className={`choice-chip ${form.monetization === item ? "active" : ""}`} type="button" key={item} onClick={() => updateField("monetization", item)}>
                    {item}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className="field">
              <span>
                补充说明 <em>选填</em>
              </span>
              <textarea
                maxLength={200}
                value={form.notes}
                onChange={(event) => updateField("notes", event.target.value)}
                placeholder="补充你的目标、已有账号情况或希望转化的产品。"
              />
              <small>{form.notes.length} / 200</small>
            </label>

            <button className="primary-button" type="submit" disabled={isLoading}>
              <FlaskConical />
              <span>{isLoading ? "正在评估..." : "生成评估报告"}</span>
            </button>
            <p className="estimate">预计需要 10-20 秒</p>
          </form>
        </aside>

        <section className="report-pane" aria-label="评估报告">
          <div className="report-toolbar">
            <div>
              <span>{statusText}</span>
              <span className="dot">·</span>
              <time>{reportTime}</time>
            </div>
            <div className="report-actions">
              <button className="text-button" type="button" onClick={exportReport}>
                <Download />
                导出报告
              </button>
              <button
                className="text-button"
                type="button"
                onClick={saveCurrentReport}
              >
                {isSaved ? <BookmarkCheck /> : <Bookmark />}
                {isSaved ? "已保存" : "保存报告"}
              </button>
            </div>
          </div>

          <div className={`loading-state ${isLoading ? "is-visible" : ""}`} aria-hidden={!isLoading}>
            <div className="loader" />
            <strong>正在拆解受众、痛点和变现路径</strong>
            <span>AI 正在生成结构化评估报告</span>
          </div>

          <div className={`report-content ${isLoading ? "is-dimmed" : ""}`}>
            <section className="hero-report">
              <div className="score-block">
                <p className="score">
                  <span>{report.score}</span>
                  <small>/100</small>
                </p>
                <h2>{report.verdict}</h2>
                <p>{report.summary}</p>
                <div className="tag-row">
                  {report.tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              </div>

              <div className="metric-list">
                {metricRows.map((metric) => (
                  <div className={`metric-row ${metric.value < 70 ? "warning" : ""}`} key={metric.name}>
                    <span>{metric.name}</span>
                    <div className="metric-track">
                      <div className="metric-fill" style={{ width: `${metric.value}%` }} />
                    </div>
                    <strong>{metric.value}</strong>
                  </div>
                ))}
              </div>

              <img className="workspace-photo" src="/assets/content-workspace.png" alt="内容策划工作台" />
            </section>

            <section className="insight-grid">
              <article className="insight-section">
                <div className="section-title">
                  <Leaf />
                  <div>
                    <h3>标题优化</h3>
                    <p>更具吸引力的标题建议</p>
                  </div>
                </div>
                <div className="suggestion-stack">
                  {report.titles.map((title, index) => (
                    <div className="suggestion" key={title}>
                      <span>{title}</span>
                      {index === 0 && <em className="recommend-badge">推荐</em>}
                    </div>
                  ))}
                </div>
                <button className="link-button" type="button">
                  更多标题建议 <ArrowRight />
                </button>
              </article>

              <article className="insight-section">
                <div className="section-title">
                  <Route />
                  <div>
                    <h3>内容钩子</h3>
                    <p>开头抓住用户的关键钩子</p>
                  </div>
                </div>
                <blockquote>{report.hook}</blockquote>
                <ul className="check-list">
                  {report.checks.map((item) => (
                    <li key={item}>
                      <CheckCircle2 />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <button className="link-button" type="button">
                  更多钩子示例 <ArrowRight />
                </button>
              </article>

              <article className="insight-section path-section">
                <div className="section-title">
                  <CircleDollarSign />
                  <div>
                    <h3>变现路径</h3>
                    <p>推荐的变现策略与路径</p>
                  </div>
                </div>
                <ol className="path-list">
                  {report.paths.map(([title, body], index) => (
                    <li key={title}>
                      <span className="path-index">{index + 1}</span>
                      <div>
                        <strong>{title}</strong>
                        <p>{body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <button className="link-button" type="button">
                  查看完整路径图 <ArrowRight />
                </button>
              </article>

              <article className="insight-section risk-section">
                <div className="section-title">
                  <ShieldAlert />
                  <div>
                    <h3>风险提醒</h3>
                    <p>潜在风险与注意事项</p>
                  </div>
                </div>
                <div className="risk-list">
                  {report.risks.map((risk) => (
                    <div className="risk-item" key={risk}>
                      <TriangleAlert />
                      <span>{risk}</span>
                    </div>
                  ))}
                </div>
                <button className="link-button danger" type="button">
                  查看风险应对建议 <ArrowRight />
                </button>
              </article>
            </section>

            <section className="summary-strip">
              <div>
                <div className="summary-heading">
                  <Sparkles />
                  <h3>评估总结</h3>
                </div>
                <p>{report.finalSummary}</p>
              </div>
              <aside>
                <span>预期效果</span>
                <strong>{report.level}</strong>
                <div className="stars" aria-label="四星半评级">
                  <Star />
                  <Star />
                  <Star />
                  <Star />
                  <StarHalf />
                </div>
                <small>预计见效周期：2-4 周</small>
              </aside>
            </section>
          </div>
        </section>
      </main>

      <Toast message={toast} />
    </div>
  );
}
