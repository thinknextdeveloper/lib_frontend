"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface StockCdRow {
  CollegeName: string | null;
  Date: string | null;
  DateDisplay?: string | null;
  CDID: number | string;
  CDType: string | null;
  Title: string | null;
  Author: string | null;
  Publisher: string | null;
  Month: string | null;
  Year: string | null;
  Remarks: string | null;
  UserID: string | null;
}

const PAGE_SIZE = 100;

function normalizeVal(val: unknown): string {
  return val === null || val === undefined ? "" : String(val);
}

function rowsEqual(a: StockCdRow, b: StockCdRow): boolean {
  return (
    normalizeVal(a.Date) === normalizeVal(b.Date) &&
    normalizeVal(a.CDType) === normalizeVal(b.CDType) &&
    normalizeVal(a.Title) === normalizeVal(b.Title) &&
    normalizeVal(a.Author) === normalizeVal(b.Author) &&
    normalizeVal(a.Publisher) === normalizeVal(b.Publisher) &&
    normalizeVal(a.Month) === normalizeVal(b.Month) &&
    normalizeVal(a.Year) === normalizeVal(b.Year) &&
    normalizeVal(a.Remarks) === normalizeVal(b.Remarks) &&
    normalizeVal(a.UserID) === normalizeVal(b.UserID)
  );
}

function csvEscape(val: unknown): string {
  const s = val === null || val === undefined ? "" : String(val);
  return `"${s.replace(/"/g, '""')}"`;
}

export default function FrmCdStockUpdate() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  // College filter
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  // Grid & baseline data for dirty comparison (mirrors CellValueChanged)
  const [rows, setRows] = useState<StockCdRow[]>([]);
  const [savedRows, setSavedRows] = useState<StockCdRow[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // Status & busy indicators
  const [loading, setLoading] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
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

  const fetchCdStock = async (college: string, pageNum: number) => {
    setLoading(true);
    setHasSearched(true);

    try {
      const params = new URLSearchParams({
        collegeName: college,
        page: String(pageNum),
        pageSize: String(PAGE_SIZE),
      });
      const res = await reduxApiClient.get(`cd-stock-update?${params.toString()}`);

      if (res.success) {
        const data: StockCdRow[] = res.data?.data || [];
        const total = Number(res.data?.totalRecords ?? data.length);
        setRows(data);
        setSavedRows(data.map((r) => ({ ...r })));
        setTotalRecords(total);
        setCurrentPage(pageNum);
        if (total === 0) {
          setMsg({ text: res.data?.message || "_No Record Found_", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRows([]);
        setSavedRows([]);
        setTotalRecords(0);
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load CD stock records",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Failed to load CD stock", err);
      setMsg({ text: "Network error loading CD stock records", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    setMsg({ text: "", type: "" });
    await fetchCdStock(selectedCollege, 1);
  };

  const handleFieldChange = (idx: number, field: keyof StockCdRow, value: string) => {
    setRows((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r))
    );
  };

  const saveRowIfChanged = async (idx: number) => {
    const row = rows[idx];
    const baseline = savedRows[idx];
    if (!row || !baseline || rowsEqual(row, baseline)) return;

    const title = normalizeVal(row.Title).trim();
    const author = normalizeVal(row.Author).trim();
    if (!title) {
      setMsg({ text: "Enter Title", type: "error" });
      return;
    }
    if (!author) {
      setMsg({ text: "Enter Author", type: "error" });
      return;
    }

    setSavingIdx(idx);
    try {
      const res = await reduxApiClient.put("cd-stock-update", {
        collegeName: row.CollegeName || selectedCollege,
        cdId: row.CDID,
        date: normalizeVal(row.Date).trim() || null,
        cdType: normalizeVal(row.CDType).trim() || null,
        title,
        author,
        publisher: normalizeVal(row.Publisher).trim() || null,
        month: normalizeVal(row.Month).trim() || null,
        year: normalizeVal(row.Year).trim() || null,
        remarks: normalizeVal(row.Remarks).trim() || null,
        userId: normalizeVal(row.UserID).trim() || null,
      });

      if (res.success) {
        setSavedRows((prev) =>
          prev.map((s, i) => (i === idx ? { ...row, Title: title, Author: author } : s))
        );
        setMsg({
          text: res.data?.message || `CD ID ${row.CDID} updated successfully`,
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to update CD record",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Failed to update CD record", err);
      setMsg({ text: "Network error updating CD record", type: "error" });
    } finally {
      setSavingIdx(null);
    }
  };

  const handleExportToExcel = async () => {
    if (rows.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    setExporting(true);
    try {
      const params = new URLSearchParams({ collegeName: selectedCollege });
      const res = await reduxApiClient.get(`cd-stock-update/export?${params.toString()}`);

      const exportRows: StockCdRow[] =
        res.success && Array.isArray(res.data?.data) ? res.data.data : rows;

      if (exportRows.length === 0) {
        setMsg({ text: "No Record to Print", type: "error" });
        return;
      }

      const headers = [
        "CollegeName",
        "Date",
        "CD ID",
        "CD Type",
        "Title",
        "Author",
        "Publisher",
        "Month",
        "Year",
        "Remarks",
        "UserID",
      ];

      const csvLines = exportRows.map((r) =>
        [
          csvEscape(r.CollegeName),
          csvEscape(r.DateDisplay || r.Date || ""),
          csvEscape(r.CDID),
          csvEscape(r.CDType),
          csvEscape(r.Title),
          csvEscape(r.Author),
          csvEscape(r.Publisher),
          csvEscape(r.Month),
          csvEscape(r.Year),
          csvEscape(r.Remarks),
          csvEscape(r.UserID),
        ].join(",")
      );

      const csvContent = "\uFEFF" + [headers.join(","), ...csvLines].join("\n");
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeCollege = selectedCollege.replace(/[^a-zA-Z0-9_-]+/g, "_");
      a.download = `CD_Stock_Update_${safeCollege}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setMsg({
        text: `Exported ${exportRows.length.toLocaleString()} CD record(s)`,
        type: "success",
      });
    } catch (err) {
      console.error("Failed to export CD stock", err);
      setMsg({ text: "Failed to export CD stock records", type: "error" });
    } finally {
      setExporting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE));

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Stocks Management</span>
            <span>/</span>
            <span>CD&apos;s Stock Update</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            CD&apos;s Stock Update
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search CD stock records by College Name, edit details inline, and export to Excel/CSV.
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

      {/* CD's Detail Filter Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="border-b border-gray-100 dark:border-gray-800 pb-3 mb-4">
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-100">
            CD&apos;s Detail
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-6">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              College Name <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedCollege}
              onChange={(e) => {
                setSelectedCollege(e.target.value);
                setRows([]);
                setSavedRows([]);
                setTotalRecords(0);
                setHasSearched(false);
                setCurrentPage(1);
                setMsg({ text: "", type: "" });
              }}
              className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
            >
              <option value="Select">Select</option>
              {colleges.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSearch}
              disabled={loading}
              className="flex-1 min-w-[110px] h-11 px-5 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              <span>Search</span>
            </button>

            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={exporting || loading}
              className="flex-1 min-w-[140px] h-11 px-5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{exporting ? "Exporting..." : "Export To Excel"}</span>
            </button>

            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 min-w-[100px] h-11 px-5 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Editable Grid Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              StockCD Records
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              Total CDs : {hasSearched ? totalRecords.toLocaleString() : 0}
            </h3>
          </div>
          {rows.length > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              CollegeName &amp; CD ID are read-only. Edit any other field and click away or press Enter to save.
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-[500px] min-h-[260px]">
          <table className="w-full text-left text-xs whitespace-nowrap">
            {rows.length > 0 && (
              <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] font-bold">
                <tr>
                  <th className="py-3 px-3 min-w-[180px]">CollegeName</th>
                  <th className="py-3 px-3 min-w-[130px]">Date</th>
                  <th className="py-3 px-3 min-w-[90px]">CD ID</th>
                  <th className="py-3 px-3 min-w-[130px]">CD Type</th>
                  <th className="py-3 px-3 min-w-[200px]">Title</th>
                  <th className="py-3 px-3 min-w-[150px]">Author</th>
                  <th className="py-3 px-3 min-w-[150px]">Publisher</th>
                  <th className="py-3 px-3 min-w-[100px]">Month</th>
                  <th className="py-3 px-3 min-w-[90px]">Year</th>
                  <th className="py-3 px-3 min-w-[130px]">Remarks</th>
                  <th className="py-3 px-3 min-w-[100px]">UserID</th>
                  <th className="py-3 px-3 min-w-[80px] text-center">Action</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading CD Stock Records...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "_No Record Found_"
                      : "Select College Name and click Search to view and update CD stock."}
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const baseline = savedRows[idx];
                  const isDirty = baseline ? !rowsEqual(row, baseline) : false;
                  const isSaving = savingIdx === idx;
                  const cellInputCls =
                    "w-full h-8 px-2 bg-white dark:bg-[#0a1226] border border-gray-200 dark:border-[#1f2f55] rounded text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none";

                  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur();
                    }
                  };

                  return (
                    <tr
                      key={`${row.CDID}-${idx}`}
                      className={
                        isDirty
                          ? "bg-amber-50/50 dark:bg-amber-950/20"
                          : "hover:bg-blue-50/30 dark:hover:bg-blue-950/20"
                      }
                    >
                      <td className="py-2 px-3 text-gray-500 dark:text-gray-400">
                        {row.CollegeName || "-"}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="date"
                          value={normalizeVal(row.Date)}
                          onChange={(e) => handleFieldChange(idx, "Date", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3 font-bold text-blue-600 dark:text-blue-400">
                        {row.CDID}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={normalizeVal(row.CDType)}
                          onChange={(e) => handleFieldChange(idx, "CDType", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={normalizeVal(row.Title)}
                          onChange={(e) => handleFieldChange(idx, "Title", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={normalizeVal(row.Author)}
                          onChange={(e) => handleFieldChange(idx, "Author", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={normalizeVal(row.Publisher)}
                          onChange={(e) => handleFieldChange(idx, "Publisher", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={normalizeVal(row.Month)}
                          onChange={(e) => handleFieldChange(idx, "Month", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={normalizeVal(row.Year)}
                          onChange={(e) => handleFieldChange(idx, "Year", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={normalizeVal(row.Remarks)}
                          onChange={(e) => handleFieldChange(idx, "Remarks", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={normalizeVal(row.UserID)}
                          onChange={(e) => handleFieldChange(idx, "UserID", e.target.value)}
                          onBlur={() => saveRowIfChanged(idx)}
                          onKeyDown={handleKeyDown}
                          className={cellInputCls}
                        />
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          disabled={!isDirty || isSaving}
                          onClick={() => saveRowIfChanged(idx)}
                          className={`px-2.5 py-1 rounded text-xs font-semibold transition ${
                            isDirty && !isSaving
                              ? "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                              : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed"
                          }`}
                        >
                          {isSaving ? "Saving..." : "Save"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Server-side Pagination Footer */}
        {totalRecords > PAGE_SIZE && (
          <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Showing {((currentPage - 1) * PAGE_SIZE + 1).toLocaleString()}–
              {Math.min(currentPage * PAGE_SIZE, totalRecords).toLocaleString()} of{" "}
              {totalRecords.toLocaleString()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1 || loading}
                onClick={() => fetchCdStock(selectedCollege, currentPage - 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-semibold px-2">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages || loading}
                onClick={() => fetchCdStock(selectedCollege, currentPage + 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
