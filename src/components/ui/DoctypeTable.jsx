// FrappeSmartTableV3.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  useFrappeGetDocList,
  useFrappeGetDocCount,
  useFrappeUpdateDoc,
} from "frappe-react-sdk";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import debounce from "lodash.debounce";


export default function DoctypeTable({
  doctype,
  fields = ["name"],
  initialLimit = 10,
  initialPage = 1,
  columnDefs = null,
}) {
  // ---------- Server (global) state ----------
  const [globalSearch, setGlobalSearch] = useState("");
  const [serverFilters, setServerFilters] = useState([]); 
  const [serverOrderBy, setServerOrderBy] = useState(undefined);
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);

  const debouncedApplyGlobalSearch = useMemo(
    () =>
      debounce((value) => {
        if (!value || value.trim() === "") {
          setServerFilters((prev) => prev.filter((f) => f._source !== "global_search"));
        } else {
          const q = value.trim();
          const searchFilters = [
            ["name", "like", `%${q}%`, "_source", "global_search"],
          ];
          setServerFilters((prev) => [
            ...prev.filter((f) => f._source !== "global_search"),
            ...searchFilters,
          ]);
        }
        setPage(1);
      }, 450),
    []
  );

  useEffect(() => {
    debouncedApplyGlobalSearch(globalSearch);
  }, [globalSearch, debouncedApplyGlobalSearch]);

  const effectiveServerFilters = useMemo(() => {
    if (!Array.isArray(serverFilters) || serverFilters.length === 0) return undefined;
    return serverFilters
      .filter((f) => Array.isArray(f) && f.length >= 3)
      .map((f) => f.slice(0, 3));
  }, [serverFilters]);

  // ---------- hook ----------
  const { data: totalCountRaw, isLoading: loadingCount } = useFrappeGetDocCount(
    doctype,
    effectiveServerFilters
  );

  const limitStart = (page - 1) * limit;
  const {
    data: serverData = [],
    isLoading: loadingPage,
    error: serverError,
  } = useFrappeGetDocList(doctype, {
    fields,
    filters: effectiveServerFilters,
    limit,
    limit_start: limitStart,
    order_by: serverOrderBy,
  });

  const totalCount = Number(totalCountRaw || 0);
  const totalPages = totalCount ? Math.max(1, Math.ceil(totalCount / limit)) : 1;

  // ---------- Local (client) state for page data ----------
  const [pageRows, setPageRows] = useState([]);
  useEffect(() => {
    setPageRows(Array.isArray(serverData) ? [...serverData] : []);
  }, [serverData]);

  const [localFilters, setLocalFilters] = useState({}); // { colId: {op, value} }
  const [localSort, setLocalSort] = useState([]); // [{id, desc}]

  // ---------- Apply local filters + local sort to pageRows ----------
  const processedRows = useMemo(() => {
    let rows = Array.isArray(pageRows) ? [...pageRows] : [];

    // local column filters
    Object.entries(localFilters).forEach(([colId, filterObj]) => {
      if (!filterObj) return;
      const { op = "contains", value } = filterObj;
      if (value === undefined || value === null || String(value).trim() === "") return;
      const v = String(value).toLowerCase();
      rows = rows.filter((r) => {
        const cell = r[colId];
        if (cell === undefined || cell === null) return false;
        const s = String(cell).toLowerCase();
        if (op === "equals") return s === v;
        if (op === "in") return String(value).split(",").map(x => x.trim()).includes(String(cell));
        if (op === "starts") return s.startsWith(v);
        return s.includes(v);
      });
    });

    // local sort (single-column simple)
    if (localSort && localSort.length > 0) {
      const sort = localSort[0];
      const col = sort.id;
      const desc = !!sort.desc;
      rows.sort((a, b) => {
        const A = a[col];
        const B = b[col];
        if (A == null && B == null) return 0;
        if (A == null) return desc ? -1 : 1;
        if (B == null) return desc ? 1 : -1;
        if (A === B) return 0;
        return (A > B ? 1 : -1) * (desc ? -1 : 1);
      });
    }

    return rows;
  }, [pageRows, localFilters, localSort]);

  // ---------- Columns (TanStack) ----------
  const columnHelper = createColumnHelper();
  const columns = useMemo(() => {
    if (Array.isArray(columnDefs) && columnDefs.length) {
      return columnDefs.map((c) =>
        columnHelper.accessor(c.accessor || c.id, {
          id: c.id || c.accessor,
          header: () => c.header || c.id,
          cell: (info) => (c.formatter ? c.formatter(info.getValue(), info.row.original) : info.getValue() ?? "—"),
        })
      );
    }
    return fields.map((f) =>
      columnHelper.accessor(f, {
        id: f,
        header: () => f,
        cell: (info) => info.getValue() ?? "—",
      })
    );
  }, [fields, columnDefs, columnHelper]);

  // TanStack instance using processedRows
  const table = useReactTable({
    data: processedRows,
    columns,
    state: { sorting: localSort },
    onSortingChange: setLocalSort,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // ---------- Optimistic update hook ----------
  const updateMutation = useFrappeUpdateDoc ? useFrappeUpdateDoc() : null;
  const editCellOptimistic = useCallback(
    async ({ rowIndex, columnId, newValue }) => {
      const prev = pageRows[rowIndex];
      if (!prev) return;
      const newRow = { ...prev, [columnId]: newValue };

      setPageRows((r) => {
        const copy = [...r];
        copy[rowIndex] = newRow;
        return copy;
      });

      try {
        if (updateMutation && typeof updateMutation.mutateAsync === "function") {
          await updateMutation.mutateAsync({ name: prev.name, data: { [columnId]: newValue } });
        } else {
          const res = await fetch(`/api/resource/${doctype}/${encodeURIComponent(prev.name)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [columnId]: newValue }),
          });
          if (!res.ok) throw new Error("Update failed");
        }
      } catch (err) {
        setPageRows((r) => {
          const copy = [...r];
          copy[rowIndex] = prev;
          return copy;
        });
        console.error("Optimistic update failed:", err);
        alert("Update failed — rolled back");
      }
    },
    [pageRows, updateMutation, doctype]
  );

  // ---------- Helpers for column popup and values ----------
  const uniqueValuesForColumn = (colId) =>
    Array.from(new Set((pageRows || []).map((r) => r && r[colId]).filter((v) => v !== undefined && v !== null)));

  const [openColumnMenu, setOpenColumnMenu] = useState(null);
  const toggleColumnMenu = (colId) => setOpenColumnMenu((prev) => (prev === colId ? null : colId));

  // local column filter apply (used by quick-values or popup actions)
  const applyLocalColumnFilter = (colId, op, value) => {
    setLocalFilters((prev) => ({ ...prev, [colId]: { op, value } }));
  };
  const clearLocalColumnFilter = (colId) => {
    setLocalFilters((prev) => {
      const copy = { ...prev };
      delete copy[colId];
      return copy;
    });
  };

  // ---------- Global server-level sort control (table-level) ----------
  const applyServerOrderBy = (field, dir) => {
    if (!field) {
      setServerOrderBy(undefined);
    } else {
      setServerOrderBy(`${field} ${dir}`);
    }
    setPage(1);
  };

  // ---------- Global filters builder (same as before) ----------
  const addGlobalFilter = (field, op, value) => {
    if (!field || !op) return;
    setServerFilters((prev) => [...prev, [field, op, value]]);
    setPage(1);
  };
  const removeGlobalFilterAt = (index) => {
    setServerFilters((prev) => prev.filter((_, i) => i !== index));
    setPage(1);
  };
  const clearAllGlobalFilters = () => {
    setServerFilters([]);
    setServerOrderBy(undefined);
    setPage(1);
  };

  // ---------- Loading / Error ----------
  if (loadingCount || loadingPage) return <div className="py-4">Loading...</div>;
  if (serverError) return <div className="text-red-600">Error: {serverError.message}</div>;

  // Per requirement: primary count = rendered rows on page (after local filters)
  const renderedCount = processedRows.length;

  return (
    <div className="frappe-smart-table">
      {/* Top controls: global search (server), limit, global server sort */}
      <div className="mb-3 flex gap-2 items-center">
        <input
          className="px-2 py-1 border rounded"
          placeholder="Global search (server)"
          value={globalSearch}
          onChange={(e) => setGlobalSearch(e.target.value)}
        />

        <select
          value={limit}
          onChange={(e) => {
            setLimit(Number(e.target.value));
            setPage(1);
          }}
          className="px-2 py-1 border rounded"
        >
          {[5, 10, 25, 50].map((n) => (
            <option key={n} value={n}>
              {n} / page
            </option>
          ))}
        </select>

        {/* Global server-side sort control */}
        <div className="flex items-center gap-2">
          <select
            value={serverOrderBy ? serverOrderBy.split(" ")[0] : ""}
            onChange={(e) => applyServerOrderBy(e.target.value || undefined, serverOrderBy && serverOrderBy.endsWith("desc") ? "desc" : "asc")}
            className="px-2 py-1 border rounded"
          >
            <option value="">-- Server sort field --</option>
            {fields.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>

          <select
            value={serverOrderBy && serverOrderBy.endsWith("desc") ? "desc" : "asc"}
            onChange={(e) => {
              const field = serverOrderBy ? serverOrderBy.split(" ")[0] : "";
              if (!field) return;
              applyServerOrderBy(field, e.target.value);
            }}
            className="px-2 py-1 border rounded"
          >
            <option value="asc">asc</option>
            <option value="desc">desc</option>
          </select>

          <button onClick={() => applyServerOrderBy(undefined, undefined)} className="px-2 py-1 border rounded">
            Clear server sort
          </button>
        </div>

        <div style={{ marginLeft: "auto" }} className="text-sm text-gray-600">
          Showing <strong>{renderedCount}</strong> {totalCount ? ` (of ${totalCount} total)` : ""}
        </div>
      </div>

      {/* Global filters builder (unchanged) */}
      <GlobalFiltersBuilder
        fields={fields}
        onAdd={addGlobalFilter}
        filters={serverFilters}
        onRemove={removeGlobalFilterAt}
        onClear={clearAllGlobalFilters}
      />

      {/* Table */}
      <table className="min-w-full table-auto border-collapse w-full">
        <thead>
          {table.getHeaderGroups().map((hg) => (
            <tr key={hg.id}>
              {hg.headers.map((h) => (
                <th key={h.id} className="border px-2 py-1 align-top relative">
                  {/* header row */}
                  <div className="flex items-center gap-2">
                    <div className="font-medium">{flexRender(h.column.columnDef.header, h.getContext())}</div>

                    {/* column popup: only local sort and quick-values; no server sort/filter */}
                    <div style={{ marginLeft: "auto" }}>
                      <button
                        onClick={() => toggleColumnMenu(h.id)}
                        className="text-xs px-1 py-0.5 border rounded"
                        aria-expanded={openColumnMenu === h.id}
                      >
                        ⋮
                      </button>
                    </div>
                  </div>

                  {/* local column search input BELOW the header (visible inline) */}
                  <div className="mt-1">
                    <input
                      value={(localFilters[h.id] && localFilters[h.id].value) || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!val) clearLocalColumnFilter(h.id);
                        else applyLocalColumnFilter(h.id, "contains", val);
                      }}
                      placeholder={`Search ${h.id}`}
                      className="mt-1 w-full px-2 py-1 border rounded text-sm"
                    />
                  </div>

                  {/* Column popup: local sort + quick-values (NO server actions) */}
                  {openColumnMenu === h.id && (
                    <div
                      className="p-2 border bg-white shadow-md mt-1"
                      style={{ position: "absolute", zIndex: 50 }}
                      onMouseLeave={() => setOpenColumnMenu(null)}
                    >
                      <div className="mb-1 text-sm font-semibold">Column actions</div>

                      <div className="flex flex-col gap-1">
                        <button
                          onClick={() => {
                            setLocalSort([{ id: h.id, desc: false }]);
                            setOpenColumnMenu(null);
                          }}
                          className="text-sm px-2 py-1 text-left"
                        >
                          Sort local ↑
                        </button>

                        <button
                          onClick={() => {
                            setLocalSort([{ id: h.id, desc: true }]);
                            setOpenColumnMenu(null);
                          }}
                          className="text-sm px-2 py-1 text-left"
                        >
                          Sort local ↓
                        </button>

                        <button
                          onClick={() => {
                            setLocalSort([]);
                            setOpenColumnMenu(null);
                          }}
                          className="text-sm px-2 py-1 text-left"
                        >
                          Clear local sort
                        </button>

                        <hr />

                        {/* <div className="text-xs font-medium">Quick values (page)</div>
                        <div className="flex flex-col max-h-36 overflow-auto">
                          {uniqueValuesForColumn(h.id).slice(0, 50).map((val, idx) => (
                            <div key={idx} className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  applyLocalColumnFilter(h.id, "equals", val);
                                  setOpenColumnMenu(null);
                                }}
                                className="text-sm px-1 py-0.5 border rounded mr-2"
                              >
                                filter
                              </button>
                              <div className="text-xs truncate">{String(val)}</div>
                            </div>
                          ))}
                          {uniqueValuesForColumn(h.id).length === 0 && <div className="text-xs">No values</div>}
                        </div> */}
                      </div>
                    </div>
                  )}
                </th>
              ))}
            </tr>
          ))}
        </thead>

        <tbody>
          {table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="p-4 text-center">
                No records
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row, rIdx) => (
              <tr key={row.id} className="odd:bg-gray-50">
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="border px-2 py-1">
                    <EditableCell
                      value={cell.getValue()}
                      onSave={(newValue) => editCellOptimistic({ rowIndex: rIdx, columnId: cell.column.id, newValue })}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </EditableCell>
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* Pagination */}
      <div className="mt-3 flex items-center gap-2">
        <button disabled={page <= 1} onClick={() => setPage(1)}>
          {"<<"}
        </button>
        <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
          Prev
        </button>

        <span>
          Page {page} / {totalPages} — Showing {renderedCount} {totalCount ? `(of ${totalCount})` : ""}
        </span>

        <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
          Next
        </button>
        <button disabled={page >= totalPages} onClick={() => setPage(totalPages)}>
          {">>"}
        </button>
      </div>
    </div>
  );
}

/* ----------------- Helpers ----------------- */

function GlobalFiltersBuilder({ fields, onAdd, filters = [], onRemove, onClear }) {
  const [field, setField] = useState(fields?.[0] ?? "");
  const [op, setOp] = useState("=");
  const [value, setValue] = useState("");

  useEffect(() => {
    if (!field && fields && fields.length > 0) setField(fields[0]);
  }, [fields]);

  return (
    <div className="mb-3 p-2 border rounded">
      <div className="flex gap-2 items-center">
        <select className="px-2 py-1 border rounded" value={field} onChange={(e) => setField(e.target.value)}>
          {fields.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>

        <select className="px-2 py-1 border rounded" value={op} onChange={(e) => setOp(e.target.value)}>
          <option value="=">=</option>
          <option value="!=">!=</option>
          <option value="like">like</option>
          <option value="in">in</option>
          <option value=">">&gt;</option>
          <option value="<">&lt;</option>
        </select>

        <input className="px-2 py-1 border rounded flex-1" value={value} onChange={(e) => setValue(e.target.value)} />

        <button
          className="px-2 py-1 border rounded"
          onClick={() => {
            if (!field) return;
            onAdd(field, op, op === "in" ? value.split(",").map((v) => v.trim()) : value);
            setValue("");
          }}
        >
          Add
        </button>

        <button className="px-2 py-1 border rounded" onClick={onClear}>
          Clear All Global
        </button>
      </div>

      {filters && filters.length > 0 && (
        <div className="mt-2 flex gap-1 flex-wrap">
          {filters.map((f, i) => (
            <div key={i} className="px-2 py-1 bg-gray-100 rounded text-sm flex items-center gap-2">
              <span>{Array.isArray(f) ? `${f[0]} ${f[1]} ${String(f[2])}` : JSON.stringify(f)}</span>
              <button onClick={() => onRemove(i)} className="px-1 py-0.5 text-xs border rounded">
                x
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EditableCell({ value: initialValue, onSave, children }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initialValue ?? "");

  useEffect(() => setValue(initialValue ?? ""), [initialValue]);

  return (
    <div onDoubleClick={() => setEditing(true)}>
      {editing ? (
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setEditing(false);
              if (value !== initialValue) onSave(value);
            } else if (e.key === "Escape") {
              setEditing(false);
              setValue(initialValue ?? "");
            }
          }}
          onBlur={() => {
            setEditing(false);
            if (value !== initialValue) onSave(value);
          }}
          autoFocus
          className="px-1 py-0.5 border rounded"
        />
      ) : (
        <span>{children}</span>
      )}
    </div>
  );
}
