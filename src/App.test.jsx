import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { App } from "./App.jsx";
import { loadReportHistory, saveReportToHistory } from "./reportStorage.js";

const apiReport = {
  score: 91,
  verdict: "值得优先做",
  level: "高潜力",
  tags: ["小红书", "知识付费", "快速验证"],
  summary: "这是来自后端 API 的真实评估摘要。",
  metrics: [91, 90, 88, 86, 80, 72],
  titles: ["API 返回标题 1", "API 返回标题 2", "API 返回标题 3"],
  hook: "API 返回的钩子。",
  checks: ["检查点 1", "检查点 2", "检查点 3"],
  paths: [["路径 1", "路径说明 1"]],
  risks: ["风险 1"],
  finalSummary: "API 返回的最终总结。",
};

function readBlobAsText(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

function fillRequiredForm(topic = "小红书博主如何从 0 到 1 接到第一单？") {
  fireEvent.change(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？"), { target: { value: topic } });
  fillRequiredOptions();
}

function fillRequiredOptions() {
  fireEvent.change(screen.getByLabelText("目标人群"), { target: { value: "小红书新手博主、内容创作者、自由职业者" } });
  fireEvent.change(screen.getByLabelText("平台"), { target: { value: "小红书" } });
  fireEvent.change(screen.getByLabelText("内容形式"), { target: { value: "图文教程（步骤拆解 + 案例）" } });
  fireEvent.click(screen.getByRole("button", { name: "品牌合作" }));
}

describe("App API integration", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  test("generates a report through the backend API", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ report: apiReport }),
    });

    render(<App />);
    fillRequiredForm();
    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));

    expect(screen.getByText("AI 正在生成结构化评估报告")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("这是来自后端 API 的真实评估摘要。")).toBeInTheDocument());
    expect(screen.getAllByText("91").length).toBeGreaterThan(0);
    expect(fetch).toHaveBeenCalledWith("/api/topic-evaluation", expect.any(Object));
  });

  test("shows API errors and keeps the previous report visible", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: { message: "DeepSeek 请求失败" } }),
    });

    render(<App />);
    fillRequiredForm();
    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("DeepSeek 请求失败"));
    expect(screen.getByText("该选题受众较明确，痛点真实，具备较好的传播和变现潜力。建议优先优化标题与开头钩子，把内容从经验分享升级为可复用方法论，并通过案例证明效果。")).toBeInTheDocument();
  });

  test("saves the current report to localStorage history", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ report: apiReport }),
    });

    render(<App />);
    fillRequiredForm();
    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));
    await waitFor(() => expect(screen.getByText("这是来自后端 API 的真实评估摘要。")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "保存报告" }));

    expect(screen.getByRole("button", { name: "已保存" })).toBeInTheDocument();
    expect(loadReportHistory()[0].report).toEqual(apiReport);
  });

  test("opens saved reports from the My Reports navigation item", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ report: apiReport }),
    });

    render(<App />);
    fillRequiredForm();
    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));
    await waitFor(() => expect(screen.getByText("这是来自后端 API 的真实评估摘要。")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "保存报告" }));

    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));

    const dialog = screen.getByRole("dialog", { name: "我的报告" });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText("小红书博主如何从 0 到 1 接到第一单？")).toBeInTheDocument();
    expect(within(dialog).getByText("91 分")).toBeInTheDocument();
  });

  test("restores saved report input including custom fields", () => {
    saveReportToHistory({
      id: "custom-report",
      savedAt: "2026-06-28 03:20",
      input: {
        topic: "AI 写真套餐如何定价？",
        audience: "摄影工作室主理人",
        platform: "即刻",
        format: "闭门直播",
        monetization: "私域陪跑",
        notes: "测试自定义恢复",
      },
      report: apiReport,
    });

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));
    fireEvent.click(screen.getByRole("button", { name: "查看" }));

    expect(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？")).toHaveValue("AI 写真套餐如何定价？");
    expect(screen.getByPlaceholderText("请输入自定义目标人群")).toHaveValue("摄影工作室主理人");
    expect(screen.getByPlaceholderText("请输入自定义平台")).toHaveValue("即刻");
    expect(screen.getByPlaceholderText("请输入自定义内容形式")).toHaveValue("闭门直播");
    expect(screen.getByPlaceholderText("请输入自定义变现方式")).toHaveValue("私域陪跑");
  });

  test("exports markdown with input content", () => {
    let exportedBlob;
    let anchor;
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
      exportedBlob = blob;
      return "blob:topic-report";
    });
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function clickAnchor() {
      anchor = this;
    });

    render(<App />);
    fillRequiredForm("AI 写真/体验课 如何转化？");
    fireEvent.click(screen.getByRole("button", { name: "导出报告" }));

    return readBlobAsText(exportedBlob).then((markdown) => {
      expect(markdown).toContain("## 输入内容");
      expect(markdown).toContain("内容选题标题：AI 写真/体验课 如何转化？");
      expect(markdown).toContain("目标人群：小红书新手博主、内容创作者、自由职业者");
      expect(markdown).toContain("平台：小红书");
      expect(markdown).toContain("内容形式：图文教程（步骤拆解 + 案例）");
      expect(markdown).toContain("变现方式：品牌合作");
      expect(anchor.download).toBe("AI-写真-体验课-如何转化.md");

      click.mockRestore();
      createObjectURL.mockRestore();
      revokeObjectURL.mockRestore();
    });
  });

  test("prevents saving more than ten reports until one is deleted", () => {
    for (let index = 0; index < 10; index += 1) {
      saveReportToHistory({
        id: `existing-${index}`,
        savedAt: `2026-06-28 03:${String(index).padStart(2, "0")}`,
        input: { topic: `历史报告 ${index}` },
        report: { ...apiReport, score: 80 + index },
      });
    }

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "保存报告" }));

    expect(screen.getByRole("status")).toHaveTextContent("我的报告最多保存 10 个，请先删除后再保存");
    expect(loadReportHistory()).toHaveLength(10);
  });

  test("deletes a saved report from My Reports", () => {
    saveReportToHistory({
      id: "delete-me",
      savedAt: "2026-06-28 03:25",
      input: { topic: "需要删除的报告" },
      report: apiReport,
    });

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));
    fireEvent.click(screen.getByRole("button", { name: "删除" }));

    expect(loadReportHistory()).toEqual([]);
    expect(screen.queryByText("需要删除的报告")).not.toBeInTheDocument();
  });

  test("keeps the current unsaved page as a temporary item before opening another report", () => {
    saveReportToHistory({
      id: "saved-one",
      savedAt: "2026-06-28 03:26",
      input: { topic: "已保存报告" },
      report: apiReport,
    });

    render(<App />);
    fireEvent.change(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？"), { target: { value: "当前未保存页面" } });
    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));

    const dialog = screen.getByRole("dialog", { name: "我的报告" });
    expect(within(dialog).getByText("当前未保存页面")).toBeInTheDocument();
    expect(within(dialog).getByText("临时保存")).toBeInTheDocument();
  });

  test("keeps the previous temporary report after opening a saved report", () => {
    saveReportToHistory({
      id: "saved-one",
      savedAt: "2026-06-28 03:26",
      input: { topic: "已保存报告" },
      report: apiReport,
    });

    render(<App />);
    fireEvent.change(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？"), { target: { value: "最近一次未保存报告" } });
    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));

    const firstDialog = screen.getByRole("dialog", { name: "我的报告" });
    const savedReportItem = within(firstDialog).getByText("已保存报告").closest("article");
    fireEvent.click(within(savedReportItem).getByRole("button", { name: "查看" }));

    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));

    const nextDialog = screen.getByRole("dialog", { name: "我的报告" });
    expect(within(nextDialog).getByText("最近一次未保存报告")).toBeInTheDocument();
    expect(within(nextDialog).getByText("临时保存")).toBeInTheDocument();
    expect(within(nextDialog).getByText("已保存报告")).toBeInTheDocument();
  });

  test("replaces the temporary report when a newer unsaved report is opened in My Reports", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ report: apiReport }),
    });

    render(<App />);
    fireEvent.change(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？"), { target: { value: "第一份未保存报告" } });
    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));
    expect(within(screen.getByRole("dialog", { name: "我的报告" })).getByText("第一份未保存报告")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "关闭我的报告" }));
    fireEvent.change(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？"), { target: { value: "第二份未保存报告" } });
    fillRequiredOptions();
    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));
    await waitFor(() => expect(screen.getByText("这是来自后端 API 的真实评估摘要。")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));

    const dialog = screen.getByRole("dialog", { name: "我的报告" });
    expect(within(dialog).queryByText("第一份未保存报告")).not.toBeInTheDocument();
    expect(within(dialog).getByText("第二份未保存报告")).toBeInTheDocument();
    expect(within(dialog).getAllByText("临时保存")).toHaveLength(1);
  });

  test("submits custom values for selectable fields", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ report: apiReport }),
    });

    render(<App />);
    fireEvent.change(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？"), { target: { value: "AI 写真工作室如何做私域转化？" } });

    fireEvent.change(screen.getByLabelText("目标人群"), { target: { value: "__custom__" } });
    fireEvent.change(screen.getByPlaceholderText("请输入自定义目标人群"), { target: { value: "AI 写真工作室主理人" } });
    fireEvent.change(screen.getByLabelText("平台"), { target: { value: "__custom__" } });
    fireEvent.change(screen.getByPlaceholderText("请输入自定义平台"), { target: { value: "即刻" } });
    fireEvent.change(screen.getByLabelText("内容形式"), { target: { value: "__custom__" } });
    fireEvent.change(screen.getByPlaceholderText("请输入自定义内容形式"), { target: { value: "案例拆解直播" } });
    fireEvent.click(screen.getByRole("button", { name: "自定义" }));
    fireEvent.change(screen.getByPlaceholderText("请输入自定义变现方式"), { target: { value: "私域陪跑" } });

    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    const [, options] = fetch.mock.calls[0];

    expect(JSON.parse(options.body)).toMatchObject({
      audience: "AI 写真工作室主理人",
      platform: "即刻",
      format: "案例拆解直播",
      monetization: "私域陪跑",
    });
  });

  test("starts with empty input fields", () => {
    render(<App />);

    expect(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？")).toHaveValue("");
    expect(screen.getByLabelText("目标人群")).toHaveValue("");
    expect(screen.getByLabelText("平台")).toHaveValue("");
    expect(screen.getByLabelText("内容形式")).toHaveValue("");
    expect(screen.queryByRole("button", { name: "已保存" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "品牌合作" })).not.toHaveClass("active");
  });

  test("validates all required fields before generating a report", () => {
    global.fetch = vi.fn();

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));

    expect(global.fetch).not.toHaveBeenCalled();
    expect(screen.getByText("请输入内容选题标题")).toBeInTheDocument();
    expect(screen.getByText("请选择目标人群")).toBeInTheDocument();
    expect(screen.getByText("请选择平台")).toBeInTheDocument();
    expect(screen.getByText("请选择内容形式")).toBeInTheDocument();
    expect(screen.getByText("请选择变现方式")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("请补全必填项");
  });

  test("shows Bin user with a letter avatar", () => {
    render(<App />);

    expect(screen.getByRole("button", { name: /Bin哥/ })).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
    expect(screen.queryByAltText("用户头像")).not.toBeInTheDocument();
  });

  test("AI guess fills blank inputs with selectable values", () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          suggestion: {
            topic: "小红书新人如何用 7 天完成账号定位？",
            audience: "小红书新手博主、内容创作者、自由职业者",
            platform: "小红书",
            format: "图文教程（步骤拆解 + 案例）",
            monetization: "知识付费",
            notes: "适合用定位模板承接转化。",
          },
        }),
    });

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "AI猜一猜" }));

    return waitFor(() => {
      expect(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？")).toHaveValue("小红书新人如何用 7 天完成账号定位？");
      expect(screen.getByLabelText("目标人群")).toHaveValue("小红书新手博主、内容创作者、自由职业者");
      expect(screen.getByLabelText("平台")).toHaveValue("小红书");
      expect(screen.getByLabelText("内容形式")).toHaveValue("图文教程（步骤拆解 + 案例）");
      expect(screen.getByRole("button", { name: "知识付费" })).toHaveClass("active");
      expect(fetch).toHaveBeenCalledWith("/api/topic-suggestion", expect.objectContaining({ body: JSON.stringify({ topic: "", audience: "", platform: "", format: "", monetization: "", notes: "" }) }));
    });
  });

  test("AI guess uses custom fields for values outside current options and keeps existing input", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          suggestion: {
            topic: "AI 写真馆如何把体验课做成复购入口？",
            audience: "AI 写真工作室主理人",
            platform: "即刻",
            format: "案例拆解直播",
            monetization: "私域陪跑",
            notes: "聚焦获客、体验课转化和私域复购流程。",
          },
        }),
    });

    render(<App />);
    fireEvent.change(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？"), { target: { value: "我已经写好的选题" } });
    fireEvent.click(screen.getByRole("button", { name: "AI猜一猜" }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？")).toHaveValue("我已经写好的选题");
      expect(screen.getByPlaceholderText("请输入自定义目标人群")).toHaveValue("AI 写真工作室主理人");
      expect(screen.getByPlaceholderText("请输入自定义平台")).toHaveValue("即刻");
      expect(screen.getByPlaceholderText("请输入自定义内容形式")).toHaveValue("案例拆解直播");
      expect(screen.getByPlaceholderText("请输入自定义变现方式")).toHaveValue("私域陪跑");
    });
    expect(fetch).toHaveBeenCalledWith(
      "/api/topic-suggestion",
      expect.objectContaining({ body: JSON.stringify({ topic: "我已经写好的选题", audience: "", platform: "", format: "", monetization: "", notes: "" }) }),
    );
  });

  test("AI guess shows a clear error when suggestion API fails", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      json: () => Promise.resolve({ error: { message: "AI 补全失败" } }),
    });

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "AI猜一猜" }));

    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("AI 补全失败"));
  });

  test("shows a waitlist toast for unavailable feature entry points", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "选题库" }));
    expect(screen.getByRole("status")).toHaveTextContent("该功能暂未开通，请耐心等待");

    fireEvent.click(screen.getByRole("button", { name: "使用指南" }));
    expect(screen.getByRole("status")).toHaveTextContent("该功能暂未开通，请耐心等待");

    fireEvent.click(screen.getByRole("button", { name: "更多标题建议" }));
    expect(screen.getByRole("status")).toHaveTextContent("该功能暂未开通，请耐心等待");
  });
});
