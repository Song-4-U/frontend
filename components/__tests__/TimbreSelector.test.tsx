import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TimbreSelector } from "@/components/TimbreSelector";

describe("TimbreSelector", () => {
  it("renders one radio per timbre label", () => {
    render(<TimbreSelector value={null} onChange={() => {}} />);
    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(3);
    expect(screen.getByRole("radio", { name: "허스키" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "노멀" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "클리어" })).toBeInTheDocument();
  });

  it("declares no option as checked when value is null", () => {
    render(<TimbreSelector value={null} onChange={() => {}} />);
    for (const r of screen.getAllByRole("radio")) {
      expect(r).toHaveAttribute("aria-checked", "false");
    }
  });

  it("marks the selected value as checked", () => {
    render(<TimbreSelector value="Clear" onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: "클리어" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(screen.getByRole("radio", { name: "허스키" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("calls onChange with the clicked label", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value={null} onChange={onChange} />);

    await user.click(screen.getByRole("radio", { name: "허스키" }));
    expect(onChange).toHaveBeenCalledWith("Husky");

    await user.click(screen.getByRole("radio", { name: "클리어" }));
    expect(onChange).toHaveBeenLastCalledWith("Clear");
  });

  it("disables all options when disabled is true", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <TimbreSelector value="Husky" onChange={onChange} disabled />,
    );

    const husky = screen.getByRole("radio", { name: "허스키" });
    expect(husky).toBeDisabled();

    await user.click(husky);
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
    expect(radios[0]).toHaveAttribute("tabindex", "0");
    expect(radios[1]).toHaveAttribute("tabindex", "-1");
    expect(radios[2]).toHaveAttribute("tabindex", "-1");
  });

  it("uses the selected radio as the single tabbable element", () => {
    render(<TimbreSelector value="Clear" onChange={() => {}} />);
    expect(screen.getByRole("radio", { name: "클리어" })).toHaveAttribute(
      "tabindex",
      "0",
    );
    expect(screen.getByRole("radio", { name: "허스키" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
    expect(screen.getByRole("radio", { name: "노멀" })).toHaveAttribute(
      "tabindex",
      "-1",
    );
  });

  it("ArrowRight moves selection to the next option and wraps", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value="Husky" onChange={onChange} />);

    screen.getByRole("radio", { name: "허스키" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("Normal");

    onChange.mockClear();
    screen.getByRole("radio", { name: "클리어" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenLastCalledWith("Husky");
  });

  it("ArrowLeft moves selection to the previous option and wraps", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value="Husky" onChange={onChange} />);

    screen.getByRole("radio", { name: "허스키" }).focus();
    await user.keyboard("{ArrowLeft}");
    expect(onChange).toHaveBeenLastCalledWith("Clear");
  });

  it("Home/End jump to the first/last option", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value="Normal" onChange={onChange} />);

    screen.getByRole("radio", { name: "노멀" }).focus();
    await user.keyboard("{End}");
    expect(onChange).toHaveBeenLastCalledWith("Clear");

    onChange.mockClear();
    screen.getByRole("radio", { name: "클리어" }).focus();
    await user.keyboard("{Home}");
    expect(onChange).toHaveBeenLastCalledWith("Husky");
  });

  it("ignores arrow keys when disabled", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<TimbreSelector value="Husky" onChange={onChange} disabled />);

    screen.getByRole("radio", { name: "허스키" }).focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).not.toHaveBeenCalled();
  });
});
