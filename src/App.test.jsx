import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { App } from "./App.jsx";
import { loadReportHistory } from "./reportStorage.js";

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
    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));
    await waitFor(() => expect(screen.getByText("这是来自后端 API 的真实评估摘要。")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "保存报告" }));

    fireEvent.click(screen.getByRole("button", { name: "我的报告" }));

    const dialog = screen.getByRole("dialog", { name: "我的报告" });
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByText("小红书博主如何从 0 到 1 接到第一单？")).toBeInTheDocument();
    expect(within(dialog).getByText("91 分")).toBeInTheDocument();
  });

  test("submits custom values for selectable fields", async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ report: apiReport }),
    });

    render(<App />);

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
