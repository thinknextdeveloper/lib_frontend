"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface PublisherRow {
  CollegeName: string | null;
  Publisher: string | null;
  Address: string | null;
  Contact: string | null;
}

function normalizeVal(val: unknown): string {
  return val === null || val === undefined ? "" : String(val);
}

function rowsEqual(a: PublisherRow, b: PublisherRow): boolean {
  return (
    normalizeVal(a.CollegeName) === normalizeVal(b.CollegeName) &&
    normalizeVal(a.Publisher) === normalizeVal(b.Publisher) &&
    normalizeVal(a.Address) === normalizeVal(b.Address) &&
    normalizeVal(a.Contact) === normalizeVal(b.Contact)
  );
}

function csvEscape(val: unknown): string {
  if (val === null || val === undefined) return '""';
  return `"${String(val).replace(/"/g, '""')}"`;
}

export default function FrmSettingPublisher() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  // College filter
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  // Grid & baseline rows (mirrors varclg/varpub captured in CellBeginEdit)
  const [rows, setRows] = useState<PublisherRow[]>([]);
  const [savedRows, setSavedRows] = useState<PublisherRow[]>([]);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [selectedRowIdx, setSelectedRowIdx] = useState<number>(0);
  const [editingCell, setEditingCell] = useState<{
    idx: number;
    field: keyof PublisherRow;
  } | null>(null);

  // Status
  const [loading, setLoading] = useState<boolean>(false);
  const [savingIdx, setSavingIdx] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "success" | "" }>({
    text: "",
    type: "",
  });

  // Load assigned colleges on mount
  useEffect(() => {
    async function fetchColleges() {
      try {
        const res = await reduxApiClient.get("demand-books/colleges");
        let list: string[] = [];
        if (res.success && Array.isArray(res.data?.data)) {
          list = res.data.data;
        }
        if (user?.collegeName && !list.includes(user.collegeName)) {
          list = [user.collegeName, ...list];
        }
        setColleges(list);
        setSelectedCollege(list.length === 1 ? list[0] : "Select");
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
          setSelectedCollege(user.collegeName);
        } else {
          setSelectedCollege("Select");
        }
      }
    }
    fetchColleges();
  }, [user]);

  const handleDisplay = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoading(true);
    setHasSearched(true);
    setMsg({ text: "", type: "" });

    try {
      const params = new URLSearchParams({ collegeName: selectedCollege });
      const res = await reduxApiClient.get(`setting-publisher?${params.toString()}`);

      if (res.success) {
        const data: PublisherRow[] = res.data?.data || [];
        setRows(data);
        setSavedRows(data.map((r) => ({ ...r })));
        setSelectedRowIdx(0);
        setEditingCell(null);
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "_No Record Found_", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRows([]);
        setSavedRows([]);
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load publishers",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error loading publishers", err);
      setMsg({ text: "Network error loading publishers", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (idx: number, field: keyof PublisherRow, value: string) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const saveRowIfChanged = async (idx: number) => {
    const row = rows[idx];
    const baseline = savedRows[idx];
    if (!row || !baseline || rowsEqual(row, baseline)) return;

    const origCollegeName = normalizeVal(baseline.CollegeName);
    const origPublisher = normalizeVal(baseline.Publisher);
    if (!origCollegeName || !origPublisher) return;

    const newCollege = normalizeVal(row.CollegeName).trim();
    const newPublisher = normalizeVal(row.Publisher);

    if (!newCollege || newCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!newPublisher.trim()) {
      setMsg({ text: "Enter Publisher", type: "error" });
      return;
    }

    setSavingIdx(idx);
    try {
      const res = await reduxApiClient.put("setting-publisher", {
        origCollegeName,
        origPublisher,
        collegeName: newCollege,
        publisher: newPublisher,
        address: normalizeVal(row.Address),
        contact: normalizeVal(row.Contact),
      });

      if (res.success) {
        setSavedRows((prev) => prev.map((s, i) => (i === idx ? { ...row, CollegeName: newCollege } : s)));
        setMsg({
          text: res.data?.message || `Publisher "${newPublisher.trim()}" updated successfully`,
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to update publisher",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error updating publisher", err);
      setMsg({ text: "Network error updating publisher", type: "error" });
    } finally {
      setSavingIdx(null);
    }
  };

  const handleExportToExcel = () => {
    if (rows.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const headers = ["CollegeName", "Publisher", "Address", "Contact"];
    const lines = [headers.join(",")];
    for (const r of rows) {
      lines.push(
        [
          csvEscape(r.CollegeName),
          csvEscape(r.Publisher),
          csvEscape(r.Address),
          csvEscape(r.Contact),
        ].join(",")
      );
    }

    const csvContent = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeCollege = selectedCollege.replace(/[^a-zA-Z0-9_-]+/g, "_");
    a.download = `Publishers_${safeCollege}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setMsg({ text: `Exported ${rows.length} publisher(s)`, type: "success" });
  };

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Settings</span>
            <span>/</span>
            <span>Publisher</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Publisher
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Display publishers by College Name, edit details inline, and export to Excel/CSV.
          </p>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
              msg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
            }`}
          >
            <span>{msg.type === "success" ? "✓" : "⚠️"}</span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Top Section matching VB Layout: Left Publisher box, Right Actions + Total Publisher */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Left: Publisher GroupBox */}
          <div className="lg:col-span-6 rounded-xl border border-gray-200 dark:border-[#1f2f55] p-4 space-y-3 bg-gray-50/50 dark:bg-[#0a1226]/50">
            <h2 className="text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
              Publisher
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label className="sm:col-span-4 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
                College Name <span className="text-red-500">*</span>
              </label>
              <div className="sm:col-span-8">
                <select
                  value={selectedCollege}
                  onChange={(e) => {
                    setSelectedCollege(e.target.value);
                    setRows([]);
                    setSavedRows([]);
                    setHasSearched(false);
                    setEditingCell(null);
                    setMsg({ text: "", type: "" });
                  }}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                >
                  <option value="Select">Select</option>
                  {colleges.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={handleDisplay}
                disabled={loading}
                className="min-w-[130px] h-9 px-6 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                <span>Display</span>
              </button>
            </div>
          </div>

          {/* Right: Export To Excel, Close, and Total Publisher */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={handleExportToExcel}
                disabled={loading}
                className="w-full h-9 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition flex items-center justify-center cursor-pointer"
              >
                Export To Excel
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="w-full h-9 px-4 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-xs sm:text-sm rounded-lg transition flex items-center justify-center cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="sm:col-span-7 flex flex-col items-start sm:items-center justify-center">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Total Publisher
              </span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
                {hasSearched && rows.length > 0 ? rows.length.toLocaleString() : "-"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Publisher Detail Grid Card (Clean Spreadsheet / DataGridView style) */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-200 dark:border-[#1f2f55] flex items-center justify-between bg-gray-50/70 dark:bg-[#0a1226]/70">
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
            Publisher Detail
          </span>
          {rows.length > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              {savingIdx !== null
                ? "Saving changes..."
                : "Click any cell to edit inline (Enter or click outside saves)."}
            </span>
          )}
        </div>

        <div className="overflow-auto max-h-[520px] min-h-[300px]">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px] whitespace-nowrap">
            {rows.length > 0 && (
              <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-[#0a1226] text-gray-800 dark:text-gray-200 border-b border-gray-300 dark:border-[#1f2f55] font-semibold">
                <tr>
                  <th className="w-8 py-2 px-2 border-r border-gray-300 dark:border-[#1f2f55] text-center" />
                  <th className="py-2 px-3 min-w-[260px] border-r border-gray-300 dark:border-[#1f2f55]">
                    CollegeName
                  </th>
                  <th className="py-2 px-3 min-w-[240px] border-r border-gray-300 dark:border-[#1f2f55]">
                    Publisher
                  </th>
                  <th className="py-2 px-3 min-w-[190px] border-r border-gray-300 dark:border-[#1f2f55]">
                    Address
                  </th>
                  <th className="py-2 px-3 min-w-[160px]">Contact</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading Publishers...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-20 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "_No Record Found_"
                      : "Select College Name and click Display to view publishers."}
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const baseline = savedRows[idx];
                  const isSelected = selectedRowIdx === idx;
                  const fields: (keyof PublisherRow)[] = [
                    "CollegeName",
                    "Publisher",
                    "Address",
                    "Contact",
                  ];

                  return (
                    <tr
                      key={`${normalizeVal(baseline?.Publisher)}-${idx}`}
                      onClick={() => setSelectedRowIdx(idx)}
                      className={
                        isSelected
                          ? "bg-[#1a73e8] text-white"
                          : "bg-white dark:bg-[#111c38] text-gray-800 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                      }
                    >
                      <td
                        className={`w-8 py-1.5 px-2 text-center text-[10px] border-r select-none ${
                          isSelected
                            ? "bg-gray-200 text-gray-900 border-gray-300"
                            : "bg-gray-50 dark:bg-[#0a1226] text-gray-400 border-gray-200 dark:border-[#1f2f55]"
                        }`}
                      >
                        {isSelected ? "▶" : ""}
                      </td>

                      {fields.map((field, fIdx) => {
                        const isEditing =
                          editingCell?.idx === idx && editingCell?.field === field;
                        const val = normalizeVal(row[field]);
                        const borderCls =
                          fIdx < fields.length - 1
                            ? isSelected
                              ? "border-r border-blue-400/50"
                              : "border-r border-gray-200 dark:border-[#1f2f55]"
                            : "";

                        return (
                          <td
                            key={field}
                            onClick={() => {
                              setSelectedRowIdx(idx);
                              setEditingCell({ idx, field });
                            }}
                            className={`py-1.5 px-3 cursor-text ${borderCls}`}
                          >
                            {isEditing ? (
                              <input
                                type="text"
                                autoFocus
                                value={val}
                                onChange={(e) => handleFieldChange(idx, field, e.target.value)}
                                onBlur={() => {
                                  setEditingCell(null);
                                  void saveRowIfChanged(idx);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.currentTarget.blur();
                                  } else if (e.key === "Escape") {
                                    if (baseline) {
                                      handleFieldChange(idx, field, normalizeVal(baseline[field]));
                                    }
                                    setEditingCell(null);
                                  }
                                }}
                                className="w-full h-6 px-1.5 bg-white text-gray-900 border border-blue-400 rounded text-xs sm:text-[13px] outline-none"
                              />
                            ) : (
                              <span className="block min-h-[20px] leading-5">
                                {val || "\u00A0"}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
