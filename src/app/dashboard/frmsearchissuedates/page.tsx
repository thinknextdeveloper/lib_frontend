"use client";

import React, { useState, useEffect, useMemo, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface IssueDateRecord {
  IssueDate: string | null;
  IDNo: string | number | null;
  Title: string | null;
  AccessionNo: string | number | null;
  WhomIssued: string | null;
  LastDate: string | null;
  Condition: string | null;
  Discipline: string | null;
  Type: string | null;
  Remarks: string | null;
}

const PAGE_SIZE = 100;

function todayInputValue(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function FrmSearchIssueDates() {
  const { user } = useAppSelector((state) => state.auth);

  // College & date inputs
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [fromDate, setFromDate] = useState<string>(todayInputValue);
  const [toDate, setToDate] = useState<string>(todayInputValue);

  // Results & pagination
  const [records, setRecords] = useState<IssueDateRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Status message
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

  // Load Colleges on mount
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

  // Display issued detail (mirrors Btndisplay_Click + displayissueddetail())
  const handleDisplay = async (e?: FormEvent) => {
    if (e) e.preventDefault();

    if (!selectedCollege || selectedCollege === "Select") {
      setRecords([]);
      setHasSearched(false);
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (!fromDate || !toDate) {
      setRecords([]);
      setHasSearched(false);
      setMsg({ text: "Select From and To dates", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });
    setHasSearched(true);
    setCurrentPage(1);

    try {
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        fromDate,
        toDate,
      });

      const res = await reduxApiClient.get(`search-issue-dates?${params.toString()}`);

      if (res.success) {
        const data: IssueDateRecord[] = res.data?.data || [];
        setRecords(data);
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "No Record Found", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRecords([]);
        setMsg({ text: res.error?.message || "No Record Found", type: "error" });
      }
    } catch (err: any) {
      console.error("Error searching issue dates:", err);
      setRecords([]);
      setMsg({ text: err.message || "Server error searching issue dates", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Export To Excel (CSV)
  const handleExportToExcel = () => {
    if (records.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const escapeCsv = (val: string | number | null | undefined) => {
      const str = val != null ? String(val) : "";
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Issue Date",
      "IDNo",
      "Title",
      "Accession No.",
      "Whom Issued",
      "Last Return Date",
      "Condition",
      "Discipline",
      "Type",
      "Remarks",
    ];

    const rows = records.map((r) => [
      escapeCsv(r.IssueDate),
      escapeCsv(r.IDNo),
      escapeCsv(r.Title),
      escapeCsv(r.AccessionNo),
      escapeCsv(r.WhomIssued),
      escapeCsv(r.LastDate),
      escapeCsv(r.Condition),
      escapeCsv(r.Discipline),
      escapeCsv(r.Type),
      escapeCsv(r.Remarks),
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Issue_Dates_${fromDate}_to_${toDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Close / Reset
  const handleCloseReset = () => {
    const today = todayInputValue();
    setSelectedCollege("Select");
    setFromDate(today);
    setToDate(today);
    setRecords([]);
    setHasSearched(false);
    setCurrentPage(1);
    setMsg({ text: "", type: "" });
  };

  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return records.slice(start, start + PAGE_SIZE);
  }, [records, currentPage]);

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search Management</span>
            <span>/</span>
            <span>Issue Dates</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Issue Dates
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search issued book records by College Name and Issue Date range.
          </p>
        </div>

        {/* Live Status Message */}
        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm transition-all duration-200 ${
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

      {/* Select Issue Dates Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm">
        <div className="border-b border-gray-100 dark:border-gray-800 pb-3 mb-5 flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-100 flex items-center gap-2">
            <span className="p-1.5 bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-lg text-sm">
              📅
            </span>
            Select Issue Dates
          </h2>
        </div>

        <form onSubmit={handleDisplay} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Inputs */}
          <div className="lg:col-span-8 space-y-4">
            {/* College Name */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                College Name <span className="text-red-500">*</span>
              </label>
              <div className="sm:col-span-9">
                <select
                  value={selectedCollege}
                  onChange={(e) => {
                    setSelectedCollege(e.target.value);
                    setRecords([]);
                    setHasSearched(false);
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
            </div>

            {/* From & To Date Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <label className="sm:col-span-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                From / To <span className="text-red-500">*</span>
              </label>
              <div className="sm:col-span-9 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[150px]">
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    aria-label="From Date"
                    className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                  />
                </div>
                <span className="text-xs font-bold text-gray-500 dark:text-gray-400">to</span>
                <div className="flex-1 min-w-[150px]">
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    aria-label="To Date"
                    className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="h-11 px-6 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <span>👁️</span>
                  )}
                  <span>Display</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="lg:col-span-4 flex sm:flex-row lg:flex-col gap-3 justify-end lg:justify-start">
            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={records.length === 0}
              className={`w-full h-11 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-xs ${
                records.length > 0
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
        </form>
      </div>

      {/* Issue Detail Grid */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Issue Register
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              Issue Detail
            </h3>
          </div>
          {records.length > 0 && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Total Records : {records.length}
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-[480px] min-h-[250px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            {records.length > 0 && (
              <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4 font-bold">Issue Date</th>
                  <th className="py-3.5 px-4 font-bold">IDNo</th>
                  <th className="py-3.5 px-4 font-bold">Title</th>
                  <th className="py-3.5 px-4 font-bold">Accession No.</th>
                  <th className="py-3.5 px-4 font-bold">Whom Issued</th>
                  <th className="py-3.5 px-4 font-bold">Last Return Date</th>
                  <th className="py-3.5 px-4 font-bold">Condition</th>
                  <th className="py-3.5 px-4 font-bold">Discipline</th>
                  <th className="py-3.5 px-4 font-bold">Type</th>
                  <th className="py-3.5 px-4 font-bold">Remarks</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading issue details...</span>
                    </div>
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "No Record Found."
                      : "Select College Name, choose From/To dates, and click Display."}
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((item, idx) => (
                  <tr
                    key={`${item.AccessionNo ?? idx}-${idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-blue-600 dark:text-blue-400">
                      {item.IssueDate || "-"}
                    </td>
                    <td className="py-3 px-4">{item.IDNo ?? "-"}</td>
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                      {item.Title || "-"}
                    </td>
                    <td className="py-3 px-4 font-semibold">{item.AccessionNo ?? "-"}</td>
                    <td className="py-3 px-4">{item.WhomIssued || "-"}</td>
                    <td className="py-3 px-4">{item.LastDate || "-"}</td>
                    <td className="py-3 px-4">{item.Condition || "-"}</td>
                    <td className="py-3 px-4">{item.Discipline || "-"}</td>
                    <td className="py-3 px-4">{item.Type || "-"}</td>
                    <td className="py-3 px-4">{item.Remarks || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {records.length > PAGE_SIZE && (
          <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, records.length)} of {records.length}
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
    </div>
  );
}
