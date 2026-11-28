"use client";

import React, { useState, useEffect, useMemo } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface MissingAccessionRow {
  AccessionNo: number;
}

const PAGE_SIZE = 100;

export default function FrmSearchMissingAccessionNo() {
  const { user } = useAppSelector((state) => state.auth);

  // College & mode selection
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [rangeMode, setRangeMode] = useState<"fromOne" | "fromMin">("fromOne");

  // Results & stats
  const [missingList, setMissingList] = useState<MissingAccessionRow[]>([]);
  const [stats, setStats] = useState<{
    maxAccessionNo: number;
    minAccessionNo: number;
    totalStockBooks: number;
    totalMissing: number;
    truncated: boolean;
  } | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Status message
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

  // 1. Load Colleges on mount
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
        setSelectedCollege("Select");
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
        }
        setSelectedCollege("Select");
      }
    }
    fetchColleges();
  }, [user]);

  // 2. Load missing accession numbers whenever College or Range Mode changes (mirrors cmbcollegename_SelectedIndexChanged)
  const loadMissingAccessions = async (college: string, mode: "fromOne" | "fromMin") => {
    if (!college || college === "Select") {
      setMissingList([]);
      setStats(null);
      setMsg({ text: "", type: "" });
      return;
    }

    setLoading(true);
    setProgress(25);
    setCurrentPage(1);
    setMsg({ text: "Please wait...", type: "info" });

    try {
      const params = new URLSearchParams({
        collegeName: college,
        mode,
      });

      setProgress(65);
      const res = await reduxApiClient.get(`missing-accession?${params.toString()}`);
      setProgress(95);

      if (res.success) {
        const rows: MissingAccessionRow[] = res.data?.data || [];
        setMissingList(rows);
        setStats({
          maxAccessionNo: res.data?.maxAccessionNo ?? 0,
          minAccessionNo: res.data?.minAccessionNo ?? 0,
          totalStockBooks: res.data?.totalStockBooks ?? 0,
          totalMissing: res.data?.totalMissing ?? rows.length,
          truncated: Boolean(res.data?.truncated),
        });
        setProgress(100);
        if (rows.length === 0) {
          setMsg({
            text: res.data?.message || "No missing accession numbers found.",
            type: "success",
          });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setMissingList([]);
        setStats(null);
        setMsg({
          text: res.error?.message || "Error loading missing accession numbers",
          type: "error",
        });
      }
    } catch (err: any) {
      console.error("Error finding missing accession numbers:", err);
      setMissingList([]);
      setStats(null);
      setMsg({ text: err.message || "Server error loading missing accession numbers", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    loadMissingAccessions(college, rangeMode);
  };

  const handleModeChange = (mode: "fromOne" | "fromMin") => {
    setRangeMode(mode);
    if (selectedCollege && selectedCollege !== "Select") {
      loadMissingAccessions(selectedCollege, mode);
    }
  };

  // 3. Export To Excel (mirrors btnExportToExcel_Click)
  const handleExportToExcel = () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select the College Name", type: "error" });
      return;
    }
    if (missingList.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const headers = ["CollegeName", "AccessionNo"];
    const collegeEsc = `"${selectedCollege.replace(/"/g, '""')}"`;
    const rows = missingList.map((r) => `${collegeEsc},${r.AccessionNo}`);
    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Missing_AccessionNo_${selectedCollege.replace(/[^a-zA-Z0-9_-]/g, "_")}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // 4. Print (mirrors btnprint_Click)
  const handlePrint = () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select the College Name", type: "error" });
      return;
    }
    if (missingList.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const printRows = missingList.slice(0, 5000);
    const win = window.open("", "_blank", "width=850,height=700");
    if (!win) {
      window.print();
      return;
    }

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Missing Accession No. - ${selectedCollege}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
            h1 { font-size: 18px; margin: 0 0 4px; text-align: center; }
            h2 { font-size: 14px; margin: 0 0 12px; text-align: center; font-weight: normal; color: #444; }
            .meta { font-size: 12px; margin-bottom: 12px; display: flex; justify-content: space-between; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th, td { border: 1px solid #ccc; padding: 6px 10px; text-align: left; }
            th { background: #f3f4f6; }
          </style>
        </head>
        <body>
          <h1>${selectedCollege.replace(/</g, "&lt;")}</h1>
          <h2>Missing Accession No. Report</h2>
          <div class="meta">
            <span>Total Missing: ${stats?.totalMissing ?? missingList.length}${
      missingList.length > 5000 ? " (printing first 5,000)" : ""
    }</span>
            <span>Date: ${new Date().toLocaleDateString("en-GB")}</span>
          </div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>CollegeName</th>
                <th>AccessionNo</th>
              </tr>
            </thead>
            <tbody>
              ${printRows
                .map(
                  (r, i) =>
                    `<tr><td>${i + 1}</td><td>${selectedCollege.replace(/</g, "&lt;")}</td><td>${
                      r.AccessionNo
                    }</td></tr>`
                )
                .join("")}
            </tbody>
          </table>
          <script>window.onload = function() { window.print(); };</script>
        </body>
      </html>
    `;
    win.document.open();
    win.document.write(html);
    win.document.close();
  };

  // 5. Close / Reset
  const handleCloseReset = () => {
    setSelectedCollege("Select");
    setMissingList([]);
    setStats(null);
    setProgress(0);
    setCurrentPage(1);
    setMsg({ text: "", type: "" });
  };

  const totalPages = Math.max(1, Math.ceil(missingList.length / PAGE_SIZE));
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return missingList.slice(start, start + PAGE_SIZE);
  }, [missingList, currentPage]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search Management</span>
            <span>/</span>
            <span>Missing Accession No.</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Missing Accession No.
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Select a College Name to detect missing Accession Numbers in Stock Register.
          </p>
        </div>

        {/* Live Status Message */}
        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm transition-all duration-200 ${
              msg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : msg.type === "info"
                ? "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
            }`}
          >
            <span>{msg.type === "success" ? "✓" : msg.type === "info" ? "⏳" : "⚠️"}</span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* College Selection Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <label className="lg:col-span-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
            College Name <span className="text-red-500">*</span>
          </label>
          <div className="lg:col-span-6">
            <select
              value={selectedCollege}
              disabled={loading}
              onChange={(e) => handleCollegeChange(e.target.value)}
              className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition disabled:opacity-60"
            >
              <option value="Select">Select</option>
              {colleges.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4 flex flex-wrap items-center gap-3 lg:justify-end text-xs font-semibold">
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-700 dark:text-gray-300">
              <input
                type="radio"
                name="rangeMode"
                checked={rangeMode === "fromOne"}
                onChange={() => handleModeChange("fromOne")}
                className="accent-blue-600 cursor-pointer"
              />
              <span>1 to Max</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-700 dark:text-gray-300">
              <input
                type="radio"
                name="rangeMode"
                checked={rangeMode === "fromMin"}
                onChange={() => handleModeChange("fromMin")}
                className="accent-blue-600 cursor-pointer"
              />
              <span>Min to Max (Gaps Only)</span>
            </label>
          </div>
        </div>

        {/* Progress Bar while loading (mirrors ProgressBar1) */}
        {loading && (
          <div className="w-full bg-gray-200 dark:bg-gray-800 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-blue-600 h-2.5 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}

        {/* Stats Summary */}
        {stats && !loading && (
          <div className="flex flex-wrap gap-3 text-xs font-semibold pt-1">
            <span className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-[#0a1226] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#1f2f55]">
              Min AccessionNo: {stats.minAccessionNo}
            </span>
            <span className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-[#0a1226] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#1f2f55]">
              Max AccessionNo: {stats.maxAccessionNo}
            </span>
            <span className="px-3 py-1 rounded-lg bg-gray-100 dark:bg-[#0a1226] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#1f2f55]">
              Stock Books: {stats.totalStockBooks}
            </span>
            <span className="px-3 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Total Missing: {stats.totalMissing.toLocaleString()}
              {stats.truncated ? ` (showing first ${missingList.length.toLocaleString()})` : ""}
            </span>
          </div>
        )}
      </div>

      {/* Main Content: Missing Accession No. Grid + Right Action Buttons */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Missing Accession No. Table */}
        <div className="lg:col-span-6 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                Stock Register Gaps
              </span>
              <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                Missing Accession No.
              </h3>
            </div>
            {missingList.length > 0 && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                {missingList.length.toLocaleString()} Rows
              </span>
            )}
          </div>

          <div className="overflow-x-auto max-h-[450px] min-h-[260px]">
            <table className="w-full text-left text-xs sm:text-sm">
              {missingList.length > 0 && (
                <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4 w-20">#</th>
                    <th className="py-3.5 px-4 font-bold">AccessionNo</th>
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={2} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      <div className="inline-flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        <span>Please wait... calculating missing accession numbers</span>
                      </div>
                    </td>
                  </tr>
                ) : missingList.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="py-16 text-center text-gray-400 dark:text-gray-500">
                      {selectedCollege === "Select"
                        ? "Select a College Name to view missing accession numbers."
                        : "No missing accession numbers found."}
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row, idx) => (
                    <tr
                      key={row.AccessionNo}
                      className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                    >
                      <td className="py-2.5 px-4 text-gray-400">
                        {(currentPage - 1) * PAGE_SIZE + idx + 1}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-blue-600 dark:text-blue-400">
                        {row.AccessionNo}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {missingList.length > PAGE_SIZE && (
            <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
              <span className="text-gray-500 dark:text-gray-400">
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, missingList.length)} of {missingList.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <span className="font-semibold px-2">
                  Page {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Action Buttons (Print, Export To Excel, Close) */}
        <div className="lg:col-span-3 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-sm flex flex-col gap-3">
          <button
            type="button"
            onClick={handlePrint}
            disabled={loading || missingList.length === 0}
            className={`w-full h-11 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-xs ${
              missingList.length > 0 && !loading
                ? "bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 border border-gray-200 dark:border-gray-800 cursor-not-allowed opacity-60"
            }`}
          >
            <span>🖨️</span>
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={handleExportToExcel}
            disabled={loading || missingList.length === 0}
            className={`w-full h-11 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-xs ${
              missingList.length > 0 && !loading
                ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 border border-gray-200 dark:border-gray-800 cursor-not-allowed opacity-60"
            }`}
          >
            <span>📊</span>
            <span>Export To Excel</span>
          </button>

          <button
            type="button"
            onClick={handleCloseReset}
            className="w-full h-11 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <span>🔄</span>
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
}
