import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TimbreSelector } from "@/components/TimbreSelector";

describe("TimbreSelector", () => {
  it("renders one radio per timbre label", () => {
    render(<TimbreSelector value={null} onChange={() => {}} />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    expect(
      screen.getByRole("radio", { name: "따뜻한" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "밝은" })).toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: "공기감 있는" }),
    ).toBeInTheDocument();
  });

  it("declares no option as checked when value is null", () => {
    render(<TimbreSelector value={null} onChange={() => {}} />);
    for (const r of screen.getAllByRole("radio")) {
      expect(r).toHaveAttribute("aria-checked", "false");
    }
  });

  it("marks the selected value as checked", () => {
    render(<TimbreSelector value="bright" onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: "밝은" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "따뜻한" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("calls onChange with the clicked label", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value={null} onChange={onChange} />);

    await user.click(screen.getByRole("radio", { name: "따뜻한" }));
    expect(onChange).toHaveBeenCalledWith("warm");

    await user.click(screen.getByRole("radio", { name: "공기감 있는" }));
    expect(onChange).toHaveBeenLastCalledWith("airy");
  });

  it("disables all options when disabled is true", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <TimbreSelector value="warm" onChange={onChange} disabled />,
    );

    const warm = screen.getByRole("radio", { name: "따뜻한" });
    expect(warm).toBeDisabled();

    await user.click(warm);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("groups radios under role=radiogroup with aria-label", () => {
    render(<TimbreSelector value={null} onChange={() => {}} />);
    expect(screen.getByRole("radiogroup")).toHaveAttribute(
      "aria-label",
      "음색 선택",
    );
  });

  it("uses roving tabindex: only one radio is tabbable", () => {
    render(<TimbreSelector value={null} onChange={() => {}} />);
    const radios = screen.getAllByRole("radio");
    // when value is null, the first option is the tab entry point
    expect(radios[0]).toHaveAttribute("tabindex", "0");
    expect(radios[1]).toHaveAttribute("tabindex", "-1");
    expect(radios[2]).toHaveAttribute("tabindex", "-1");
  });

  it("uses the selected radio as the single tabbable element", () => {
    render(<TimbreSelector value="airy" onChange={() => {}} />);
    expect(
      screen.getByRole("radio", { name: "공기감 있는" }),
    ).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("radio", { name: "따뜻한" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
    expect(screen.getByRole("radio", { name: "밝은" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  it("ArrowRight moves selection to the next option and wraps", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value="warm" onChange={onChange} />);

    screen.getByRole("radio", { name: "따뜻한" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("bright");

    onChange.mockClear();
    // simulate the parent updating value
    screen.getByRole("radio", { name: "공기감 있는" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("warm"); // wrap to first
  });

  it("ArrowLeft moves selection to the previous option and wraps", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value="warm" onChange={onChange} />);

    screen.getByRole("radio", { name: "따뜻한" }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith("airy"); // wrap to last
  });

  it("Home/End jump to the first/last option", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value="bright" onChange={onChange} />);

    screen.getByRole("radio", { name: "밝은" }).focus();
    await user.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith("airy");

    onChange.mockClear();
    screen.getByRole("radio", { name: "공기감 있는" }).focus();
    await user.keyboard("{Home}");
    expect(onChange).toHaveBeenLastCalledWith("warm");
  });

  it("ignores arrow keys when disabled", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value="warm" onChange={onChange} disabled />);

    screen.getByRole("radio", { name: "따뜻한" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).not.toHaveBeenCalled();
  });
});
