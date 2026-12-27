import type { ColumnDef } from "@tanstack/react-table";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable } from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Rating } from "@/components/streaming/rating";
import { formatNumber } from "@/lib/formatters";

describe("reusable UI components", () => {
  it("renders button variants and disabled state", () => {
    render(
      <Button variant="danger" disabled>
        Delete
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Delete" });
    expect(button).toBeDisabled();
    expect(button).toHaveClass("bg-danger");
  });

  it("renders badges, empty states, error states, and ratings", () => {
    render(
      <div>
        <Badge variant="success">Ready</Badge>
        <EmptyState title="Nothing here" description="Try another filter." />
        <ErrorState title="Something failed" description="Please retry." />
        <Rating value={8.7} showSource />
      </div>,
    );

    expect(screen.getByText("Ready")).toHaveClass("text-success");
    expect(screen.getByRole("heading", { name: "Nothing here" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Something failed");
    expect(screen.getByText(formatNumber(8.7))).toBeInTheDocument();
    expect(screen.getByTitle(/امتیاز نمایشی/)).toBeInTheDocument();
  });

  it("navigates months and selects a calendar day", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<Calendar month={new Date(2026, 0, 15)} onSelect={onSelect} />);

    const nextMonth = screen.getByRole("button", { name: "ماه بعد" });
    await user.click(nextMonth);
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();

    const day = screen.getAllByRole("button").find((button) => button.textContent === formatNumber(16));
    expect(day).toBeDefined();
    await user.click(day!);
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect.mock.calls[0][0].getDate()).toBe(16);
  });

  it("filters, selects, and runs bulk actions in the data table", async () => {
    const user = userEvent.setup();
    const onBulk = vi.fn();
    interface Row {
      id: string;
      name: string;
      score: number;
    }
    const rows: Row[] = [
      { id: "1", name: "Alpha", score: 10 },
      { id: "2", name: "Beta", score: 20 },
      { id: "3", name: "Gamma", score: 30 },
    ];
    const columns: ColumnDef<Row, unknown>[] = [
      { accessorKey: "name", header: "Name" },
      { accessorKey: "score", header: "Score" },
    ];

    render(
      <DataTable
        data={rows}
        columns={columns}
        getRowId={(row) => row.id}
        pageSize={2}
        searchPlaceholder="Search rows"
        bulkActions={(selected, clear) => (
          <button
            type="button"
            onClick={() => {
              onBulk(selected.map((row) => row.id));
              clear();
            }}
          >
            Bulk action
          </button>
        )}
      />,
    );

    expect(screen.getByText("Alpha")).toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: "Search rows" }), "Beta");
    expect(screen.getByText("Beta")).toBeInTheDocument();
    expect(screen.queryByText("Alpha")).not.toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "انتخاب ردیف" }));
    await user.click(screen.getByRole("button", { name: "Bulk action" }));
    expect(onBulk).toHaveBeenCalledWith(["2"]);
  });
});
