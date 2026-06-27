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
import { requestTopicEvaluation, requestTopicSuggestion } from "./api.js";
import { deleteReportFromHistory, loadReportHistory, saveReportToHistory } from "./reportStorage.js";
import { initialForm, sampleReport } from "./sampleReport.js";

const metricNames = ["受众明确度", "痛点强度", "传播潜力", "转化潜力", "差异化空间", "执行难度"];
const monetizationOptions = ["品牌合作", "知识付费", "带货佣金", "咨询服务"];
const customValue = "__custom__";
const unavailableFeatureMessage = "该功能暂未开通，请耐心等待";
const emptyValidationErrors = {
  topic: false,
  audience: false,
  platform: false,
  format: false,
  monetization: false,
};

const selectFields = {
  audience: ["小红书新手博主、内容创作者、自由职业者", "公众号作者、知识付费创业者", "短视频创作者、个人 IP 操盘手", "咨询师、教练、轻服务创业者"],
  platform: ["小红书", "公众号", "视频号", "抖音"],
  format: ["图文教程（步骤拆解 + 案例）", "短视频脚本（痛点开场 + 方法）", "长文指南（系统框架 + 清单）", "直播主题（诊断 + 互动答疑）"],
};

function formatTime(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function createReportId() {
  return globalThis.crypto?.randomUUID?.() ?? `report-${Date.now()}`;
}

function getCustomFieldState(input) {
  return {
    audience: !selectFields.audience.includes(input.audience),
    platform: !selectFields.platform.includes(input.platform),
    format: !selectFields.format.includes(input.format),
    monetization: !monetizationOptions.includes(input.monetization),
  };
}

function createDraftReport({ form, report, reportTime }) {
  return {
    id: "__draft__",
    savedAt: "临时保存",
    input: form,
    report,
    reportTime,
    isDraft: true,
  };
}

function formatInputLines(input) {
  return [
    `- 内容选题标题：${input.topic}`,
    `- 目标人群：${input.audience}`,
    `- 平台：${input.platform}`,
    `- 内容形式：${input.format}`,
    `- 变现方式：${input.monetization}`,
    `- 补充说明：${input.notes?.trim() || "无"}`,
  ];
}

function buildExportFileName(topic) {
  const safeTitle = topic
    .trim()
    .replace(/[\\/:*?"<>|？]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return `${safeTitle || "topic-evaluation-report"}.md`;
}

function isSameInput(left, right) {
  return ["topic", "audience", "platform", "format", "monetization", "notes"].every((field) => left[field] === right[field]);
}

function getValidationErrors(input) {
  return {
    topic: input.topic.trim().length === 0,
    audience: input.audience.trim().length === 0,
    platform: input.platform.trim().length === 0,
    format: input.format.trim().length === 0,
    monetization: input.monetization.trim().length === 0,
  };
}

function hasValidationError(errors) {
  return Object.values(errors).some(Boolean);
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
  const [customFields, setCustomFields] = useState({
    audience: false,
    platform: false,
    format: false,
    monetization: false,
  });
  const [report, setReport] = useState(sampleReport);
  const [reportTime, setReportTime] = useState("2026-06-28 01:32");
  const [currentReportId, setCurrentReportId] = useState("sample-report");
  const [isLoading, setIsLoading] = useState(false);
  const [isGuessing, setIsGuessing] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [savedReports, setSavedReports] = useState(() => loadReportHistory());
  const [draftReport, setDraftReport] = useState(null);
  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [validationErrors, setValidationErrors] = useState(emptyValidationErrors);
  const [toast, setToast] = useState("");

  const statusText = isLoading ? "评估中" : "评估完成";
  const hasUnsavedPage = !isSaved && (currentReportId !== "sample-report" || !isSameInput(form, initialForm));
  const reportList = draftReport ? [draftReport, ...savedReports] : savedReports;

  const toastApi = (message) => {
    setToast(message);
    window.clearTimeout(toastApi.timer);
    toastApi.timer = window.setTimeout(() => setToast(""), 2200);
  };

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    if (field in validationErrors && value.trim().length > 0) {
      setValidationErrors((current) => ({ ...current, [field]: false }));
    }
  };

  const updateSelectField = (field, value) => {
    const isCustom = value === customValue;
    setCustomFields((current) => ({ ...current, [field]: isCustom }));
    setForm((current) => ({ ...current, [field]: isCustom ? "" : value }));
    if (!isCustom && value) {
      setValidationErrors((current) => ({ ...current, [field]: false }));
    }
  };

  const useCustomMonetization = () => {
    setCustomFields((current) => ({ ...current, monetization: true }));
    setForm((current) => ({ ...current, monetization: "" }));
  };

  const updateMonetization = (value) => {
    setCustomFields((current) => ({ ...current, monetization: false }));
    updateField("monetization", value);
  };

  const applyGuessValue = (currentForm, currentCustomFields, field, value) => {
    if (currentForm[field]?.trim()) {
      return {
        form: currentForm,
        customFields: currentCustomFields,
      };
    }

    const nextForm = { ...currentForm, [field]: value };
    let isCustom = false;
    if (field === "monetization") {
      isCustom = !monetizationOptions.includes(value);
    } else if (field in selectFields) {
      isCustom = !selectFields[field].includes(value);
    }

    return {
      form: nextForm,
      customFields: field in currentCustomFields ? { ...currentCustomFields, [field]: isCustom } : currentCustomFields,
    };
  };

  const guessInput = async () => {
    setIsGuessing(true);
    let guess;
    try {
      guess = await requestTopicSuggestion(form);
    } catch (error) {
      toastApi(error.message || "AI 补全失败");
      setIsGuessing(false);
      return;
    }

    let nextForm = form;
    let nextCustomFields = customFields;

    ["topic", "audience", "platform", "format", "monetization", "notes"].forEach((field) => {
      const result = applyGuessValue(nextForm, nextCustomFields, field, guess[field]);
      nextForm = result.form;
      nextCustomFields = result.customFields;
    });

    setForm(nextForm);
    setCustomFields(nextCustomFields);
    setValidationErrors(getValidationErrors(nextForm));
    toastApi("AI 已帮你补全未填写项");
    setIsGuessing(false);
  };

  const showUnavailableFeature = () => {
    toastApi(unavailableFeatureMessage);
  };

  const generateReport = async (event) => {
    event.preventDefault();
    const nextValidationErrors = getValidationErrors(form);
    setValidationErrors(nextValidationErrors);
    if (hasValidationError(nextValidationErrors)) {
      toastApi("请补全必填项");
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
    const result = saveReportToHistory({
      id: currentReportId,
      savedAt: formatTime(new Date()),
      input: form,
      report,
    });

    if (!result.ok) {
      toastApi("我的报告最多保存 10 个，请先删除后再保存");
      return;
    }

    setSavedReports(result.history);
    setIsSaved(true);
    toastApi("报告已保存到我的报告");
  };

  const openSavedReports = () => {
    setSavedReports(loadReportHistory({ fallbackInput: form }));
    if (hasUnsavedPage) {
      setDraftReport(createDraftReport({ form, report, reportTime }));
    }
    setIsReportsOpen(true);
  };

  const restoreSavedReport = (item) => {
    const nextInput = { ...initialForm, ...item.input };
    setForm(nextInput);
    setCustomFields(getCustomFieldState(nextInput));
    setReport(item.report);
    setReportTime(item.isDraft ? item.reportTime : item.savedAt);
    setCurrentReportId(item.isDraft ? createReportId() : item.id);
    setIsSaved(!item.isDraft);
    setIsReportsOpen(false);
    toastApi(item.isDraft ? "已恢复临时保存页面" : "已打开保存的报告");
  };

  const deleteSavedReport = (id) => {
    const nextHistory = deleteReportFromHistory(id);
    setSavedReports(nextHistory);
    if (id === currentReportId) setIsSaved(false);
    toastApi("报告已删除");
  };

  const exportReport = () => {
    const content = [
      `# ${form.topic} - 选题评估报告`,
      "",
      "## 输入内容",
      ...formatInputLines(form),
      "",
      "## 评估结果",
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
    link.download = buildExportFileName(form.topic);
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

  const renderCustomSelect = ({ field, label, icon: Icon, placeholder }) => {
    const options = selectFields[field];
    const selectValue = customFields[field] ? customValue : form[field];

    return (
      <label className={`field ${validationErrors[field] ? "invalid" : ""}`}>
        <span>
          {label} <b>*</b>
        </span>
        <div className="select-wrap">
          <Icon />
          <select aria-label={label} value={selectValue} onChange={(event) => updateSelectField(field, event.target.value)}>
            <option value="" disabled>
              未选择
            </option>
            {options.map((option) => (
              <option key={option}>{option}</option>
            ))}
            <option value={customValue}>自定义</option>
          </select>
        </div>
        {customFields[field] && (
          <input
            className="custom-input"
            value={form[field]}
            onChange={(event) => updateField(field, event.target.value)}
            placeholder={placeholder}
          />
        )}
        <strong className="field-error">请选择{label}</strong>
      </label>
    );
  };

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
            <button className={`nav-tab ${index === 0 ? "active" : ""}`} type="button" key={item} onClick={item === "我的报告" ? openSavedReports : index === 0 ? undefined : showUnavailableFeature}>
              {item}
            </button>
          ))}
        </nav>

        <div className="header-actions">
          <button className="ghost-button" type="button" onClick={showUnavailableFeature}>
            <BookOpen />
            使用指南
          </button>
          <button className="icon-button" type="button" aria-label="最近记录" onClick={showUnavailableFeature}>
            <Clock3 />
          </button>
          <button className="user-chip" type="button" onClick={showUnavailableFeature}>
            <span className="user-avatar" aria-hidden="true">B</span>
            <span>Bin哥</span>
            <ChevronDown />
          </button>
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
            <label className={`field ${validationErrors.topic ? "invalid" : ""}`}>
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

            {renderCustomSelect({ field: "audience", label: "目标人群", icon: Users, placeholder: "请输入自定义目标人群" })}

            {renderCustomSelect({ field: "platform", label: "平台", icon: BadgeCheck, placeholder: "请输入自定义平台" })}

            {renderCustomSelect({ field: "format", label: "内容形式", icon: NotebookTabs, placeholder: "请输入自定义内容形式" })}

            <fieldset className={`field ${validationErrors.monetization ? "invalid" : ""}`}>
              <legend>
                变现方式 <b>*</b>
              </legend>
              <div className="chip-group">
                {monetizationOptions.map((item) => (
                  <button className={`choice-chip ${!customFields.monetization && form.monetization === item ? "active" : ""}`} type="button" key={item} onClick={() => updateMonetization(item)}>
                    {item}
                  </button>
                ))}
                <button className={`choice-chip ${customFields.monetization ? "active" : ""}`} type="button" onClick={useCustomMonetization}>
                  自定义
                </button>
              </div>
              {customFields.monetization && (
                <input
                  className="custom-input"
                  value={form.monetization}
                  onChange={(event) => updateField("monetization", event.target.value)}
                  placeholder="请输入自定义变现方式"
                />
              )}
              <strong className="field-error">请选择变现方式</strong>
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
            <div className="form-assist-row">
              <button className="guess-button" type="button" onClick={guessInput} disabled={isGuessing}>
                <Sparkles />
                {isGuessing ? "AI思考中" : "AI猜一猜"}
              </button>
              <p className="estimate">预计需要 10-20 秒</p>
            </div>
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
                <button className="link-button" type="button" onClick={showUnavailableFeature}>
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
                <button className="link-button" type="button" onClick={showUnavailableFeature}>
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
                <button className="link-button" type="button" onClick={showUnavailableFeature}>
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
                <button className="link-button danger" type="button" onClick={showUnavailableFeature}>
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

      {isReportsOpen && (
        <div className="modal-backdrop">
          <section className="saved-reports-dialog" role="dialog" aria-modal="true" aria-label="我的报告">
            <div className="saved-reports-header">
              <div>
                <p className="eyebrow">Saved Reports</p>
                <h2>我的报告</h2>
              </div>
              <button className="icon-button" type="button" aria-label="关闭我的报告" onClick={() => setIsReportsOpen(false)}>
                ×
              </button>
            </div>

            {reportList.length === 0 ? (
              <div className="empty-reports">
                <strong>还没有保存的报告</strong>
                <p>生成评估报告后点击「保存报告」，这里会显示你的历史记录。</p>
              </div>
            ) : (
              <div className="saved-report-list">
                {reportList.map((item) => (
                  <article className={`saved-report-item ${item.isDraft ? "is-draft" : ""}`} key={item.id}>
                    <div>
                      <strong>{item.input.topic || "未命名选题"}</strong>
                      <p>
                        {item.savedAt} · {item.report.verdict}
                        {item.isDraft && <span className="draft-badge">临时保存</span>}
                      </p>
                    </div>
                    <span>{item.report.score} 分</span>
                    <div className="saved-report-actions">
                      <button className="text-button" type="button" onClick={() => restoreSavedReport(item)}>
                        查看
                      </button>
                      {!item.isDraft && (
                        <button className="text-button danger-text-button" type="button" onClick={() => deleteSavedReport(item.id)}>
                          删除
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <Toast message={toast} />
    </div>
  );
}
