import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";
import { App } from "./App.jsx";

describe("App characterization", () => {
  test("renders the topic evaluator and current report", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "AI 选题变现评估器" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /生成评估报告/ })).toBeInTheDocument();
    expect(screen.getByText("值得优先做")).toBeInTheDocument();
  });

  test("shows validation message when topic is empty", () => {
    render(<App />);

    const topicInput = screen.getByPlaceholderText("例如：小红书博主如何从 0 到 1 接到第一单？");
    fireEvent.change(topicInput, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: /生成评估报告/ }));

    expect(screen.getByText("请输入内容选题标题")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("请先输入内容选题标题");
  });

  test("toggles the saved state", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "保存报告" }));

    expect(screen.getByRole("button", { name: "已保存" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("报告已保存到我的报告");
  });

  test("exports the current report as markdown", () => {
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:topic-report");
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "导出报告" }));

    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:topic-report");

    click.mockRestore();
    createObjectURL.mockRestore();
    revokeObjectURL.mockRestore();
  });
});
