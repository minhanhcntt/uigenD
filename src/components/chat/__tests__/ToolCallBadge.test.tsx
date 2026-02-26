import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolCallBadge, getToolLabel } from "../ToolCallBadge";

afterEach(() => {
  cleanup();
});

// --- getToolLabel unit tests ---

test("getToolLabel: str_replace_editor create", () => {
  expect(
    getToolLabel("str_replace_editor", { command: "create", path: "/components/Card.tsx" })
  ).toBe("Creating Card.tsx");
});

test("getToolLabel: str_replace_editor str_replace", () => {
  expect(
    getToolLabel("str_replace_editor", { command: "str_replace", path: "/App.jsx" })
  ).toBe("Editing App.jsx");
});

test("getToolLabel: str_replace_editor insert", () => {
  expect(
    getToolLabel("str_replace_editor", { command: "insert", path: "/lib/utils.ts" })
  ).toBe("Editing utils.ts");
});

test("getToolLabel: str_replace_editor view", () => {
  expect(
    getToolLabel("str_replace_editor", { command: "view", path: "/components/Button.jsx" })
  ).toBe("Reading Button.jsx");
});

test("getToolLabel: str_replace_editor undo_edit", () => {
  expect(
    getToolLabel("str_replace_editor", { command: "undo_edit", path: "/App.jsx" })
  ).toBe("Undoing edit in App.jsx");
});

test("getToolLabel: file_manager rename", () => {
  expect(
    getToolLabel("file_manager", {
      command: "rename",
      path: "/components/OldName.tsx",
      new_path: "/components/NewName.tsx",
    })
  ).toBe("Renaming OldName.tsx → NewName.tsx");
});

test("getToolLabel: file_manager delete", () => {
  expect(
    getToolLabel("file_manager", { command: "delete", path: "/components/Unused.tsx" })
  ).toBe("Deleting Unused.tsx");
});

test("getToolLabel: unknown tool falls back to toolName", () => {
  expect(getToolLabel("some_other_tool", {})).toBe("some_other_tool");
});

test("getToolLabel: root-level file has correct basename", () => {
  expect(
    getToolLabel("str_replace_editor", { command: "create", path: "/App.jsx" })
  ).toBe("Creating App.jsx");
});

// --- ToolCallBadge rendering tests ---

test("ToolCallBadge shows friendly label and green dot when state is result", () => {
  render(
    <ToolCallBadge
      toolName="str_replace_editor"
      args={{ command: "create", path: "/components/Card.tsx" }}
      state="result"
    />
  );

  expect(screen.getByText("Creating Card.tsx")).toBeDefined();
  // Green dot present, no spinner
  const badge = screen.getByText("Creating Card.tsx").closest("div");
  expect(badge?.querySelector(".bg-emerald-500")).toBeDefined();
  expect(badge?.querySelector(".animate-spin")).toBeNull();
});

test("ToolCallBadge shows spinner when state is call", () => {
  render(
    <ToolCallBadge
      toolName="str_replace_editor"
      args={{ command: "str_replace", path: "/App.jsx" }}
      state="call"
    />
  );

  expect(screen.getByText("Editing App.jsx")).toBeDefined();
  const badge = screen.getByText("Editing App.jsx").closest("div");
  expect(badge?.querySelector(".animate-spin")).toBeDefined();
  expect(badge?.querySelector(".bg-emerald-500")).toBeNull();
});

test("ToolCallBadge shows spinner when state is partial-call", () => {
  render(
    <ToolCallBadge
      toolName="file_manager"
      args={{ command: "delete", path: "/components/Old.tsx" }}
      state="partial-call"
    />
  );

  expect(screen.getByText("Deleting Old.tsx")).toBeDefined();
  const badge = screen.getByText("Deleting Old.tsx").closest("div");
  expect(badge?.querySelector(".animate-spin")).toBeDefined();
});

test("ToolCallBadge shows rename label with arrow", () => {
  render(
    <ToolCallBadge
      toolName="file_manager"
      args={{ command: "rename", path: "/Foo.tsx", new_path: "/Bar.tsx" }}
      state="result"
    />
  );

  expect(screen.getByText("Renaming Foo.tsx → Bar.tsx")).toBeDefined();
});
