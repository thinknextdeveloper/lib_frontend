"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface CategoryReportRow {
  Category: string | null;
  No_of_Books: number;
  No_of_Magazines: number;
  NationalJournals: number;
  InternationalJournals: number;
}

interface CategoryReportData {
  collegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  rows: CategoryReportRow[];
}

const PAGE_SIZE = 100;

function csvEscape(val: unknown): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

const printCss = `
.cra-report {
  background: #ffffff;
  color: #111827;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.cra-report .cra-head {
  text-align: center;
  margin-bottom: 12px;
}
.cra-report .cra-head h2 {
  margin: 0 0 4px;
  font-size: 18px;
  font-weight: 700;
}
.cra-report .cra-head p {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: #374151;
}
.cra-report .cra-sub {
  display: flex;
  justify-content: space-between;
  font-size: 12.5px;
  font-weight: 700;
  margin: 12px 0 8px;
  padding-bottom: 6px;
  border-bottom: 1.5px solid #111827;
}
.cra-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 11px;
}
.cra-report th,
.cra-report td {
  border: 1px solid #9ca3af;
  padding: 5px 7px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.cra-report th {
  background: #f3f4f6;
  font-weight: 700;
}
.cra-report th.num,
.cra-report td.num {
  text-align: right;
}
.cra-report tfoot td {
  font-weight: 700;
  background: #f9fafb;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }
  body * {
    visibility: hidden !important;
  }
  .cra-no-print {
    display: none !important;
  }
  .cra-report,
  .cra-report * {
    visibility: visible !important;
  }
  .cra-report {
    display: block !important;
    position: absolute;
    left: 0;
    top: 0;
    width: 100%;
    max-width: none;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: 0;
    box-shadow: none;
  }
  .cra-report thead {
    display: table-header-group;
  }
  .cra-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintCategoryReportAll() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [rows, setRows] = useState<CategoryReportRow[]>([]);
  const [hasDisplayed, setHasDisplayed] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [printReport, setPrintReport] = useState<CategoryReportData | null>(null);
  const [loadingAction, setLoadingAction] = useState<"display" | "print" | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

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
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
        }
      }
    }
    fetchColleges();
  }, [user]);

  const clearResults = () => {
    setRows([]);
    setHasDisplayed(false);
    setCurrentPage(1);
    setPrintReport(null);
    setMsg({ text: "", type: "" });
  };

  const fetchCategoryData = async (
    action: "display" | "print"
  ): Promise<CategoryReportData | null> => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return null;
    }

    setLoadingAction(action);
    setMsg({ text: "", type: "" });

    try {
      const res = await reduxApiClient.get("category-report-all", {
        collegeName: selectedCollege,
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load category report",
          type: "error",
        });
        return null;
      }

      const payload = res.data?.data as CategoryReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return null;
      }

      return payload;
    } catch (err: any) {
      console.error("Error loading category report:", err);
      setMsg({
        text: err?.message || "Network error loading category report",
        type: "error",
      });
      return null;
    } finally {
      setLoadingAction(null);
    }
  };

  // Display button (btnPrint_Click in VB)
  const handleDisplay = async () => {
    setPrintReport(null);
    const data = await fetchCategoryData("display");
    if (!data) return;

    setHasDisplayed(true);
    setCurrentPage(1);
    setRows(data.rows);

    if (data.rows.length === 0) {
      setMsg({ text: "No Record Found !", type: "info" });
    }
  };

  // Export To Excel button (btnexporttoExcel_Click in VB)
  const handleExportToExcel = () => {
    if (rows.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const headers = [
      "Category",
      "No_of_Books",
      "No_of_Magazines",
      "NationalJournals",
      "InternationalJournals",
    ];

    const csvLines = rows.map((r) =>
      [
        csvEscape(r.Category ?? ""),
        csvEscape(r.No_of_Books ?? 0),
        csvEscape(r.No_of_Magazines ?? 0),
        csvEscape(r.NationalJournals ?? 0),
        csvEscape(r.InternationalJournals ?? 0),
      ].join(",")
    );

    const csvContent = "\uFEFF" + [headers.join(","), ...csvLines].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const safeCollege = selectedCollege.replace(/[^a-zA-Z0-9_-]+/g, "_");
    link.download = `Category_Report_${safeCollege}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setMsg({
      text: `Exported ${rows.length.toLocaleString()} category record(s)`,
      type: "success",
    });
  };

  // Print button (btnPrintAll_Click in VB)
  const handlePrint = async () => {
    const data = await fetchCategoryData("print");
    if (!data) return;

    if (data.rows.length === 0) {
      setPrintReport(null);
      setMsg({ text: "No Record Found", type: "info" });
      return;
    }

    setPrintReport(data);
    setTimeout(() => window.print(), 300);
  };

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = useMemo(
    () => rows.slice(pageStart, pageStart + PAGE_SIZE),
    [rows, pageStart]
  );

  const printTotals = useMemo(() => {
    const list = printReport?.rows || [];
    return list.reduce(
      (acc, r) => ({
        books: acc.books + (Number(r.No_of_Books) || 0),
        magazines: acc.magazines + (Number(r.No_of_Magazines) || 0),
        national: acc.national + (Number(r.NationalJournals) || 0),
        international: acc.international + (Number(r.InternationalJournals) || 0),
      }),
      { books: 0, magazines: 0, national: 0, international: 0 }
    );
  }, [printReport]);

  const isBusy = loadingAction !== null;

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="cra-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>All Category Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Category Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Category-wise summary of books, magazines, and national/international journals by College.
          </p>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
              msg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : msg.type === "error"
                ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
            }`}
          >
            <span>{msg.type === "success" ? "✓" : msg.type === "error" ? "⚠️" : "ℹ️"}</span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Filter & 2x2 Action Buttons Card */}
      <div className="cra-no-print bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center">
          {/* Category Report GroupBox */}
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Category Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="cra-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-9">
                <select
                  id="cra-college"
                  value={selectedCollege}
                  onChange={(e) => {
                    setSelectedCollege(e.target.value);
                    clearResults();
                  }}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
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
          </fieldset>

          {/* 2x2 Action Buttons matching WinForms layout */}
          <div className="w-full lg:w-72 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDisplay}
              disabled={isBusy}
              className="h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loadingAction === "display" ? "Loading..." : "Display"}
            </button>
            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={isBusy}
              className="h-10 px-3 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              Export To Excel
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={isBusy}
              className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loadingAction === "print" ? "Preparing..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={isBusy}
              className="h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* DataGridView Table Card */}
      <div className="cra-no-print bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            Category Records ({hasDisplayed ? rows.length.toLocaleString() : 0})
          </span>
        </div>

        <div className="overflow-x-auto max-h-[480px] min-h-[240px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
              <tr>
                <th className="py-3.5 px-4 font-bold">Category</th>
                <th className="py-3.5 px-4 font-bold text-right">No_of_Books</th>
                <th className="py-3.5 px-4 font-bold text-right">No_of_Magazines</th>
                <th className="py-3.5 px-4 font-bold text-right">NationalJournals</th>
                <th className="py-3.5 px-4 font-bold text-right">InternationalJournals</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loadingAction === "display" ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading Category Report...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasDisplayed
                      ? "No Record Found !"
                      : "Select College Name and click Display to view category counts, or Print to generate the report."}
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, idx) => (
                  <tr
                    key={`${row.Category ?? "null"}-${pageStart + idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                      {row.Category || "-"}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-blue-600 dark:text-blue-400">
                      {row.No_of_Books ?? 0}
                    </td>
                    <td className="py-3 px-4 text-right">{row.No_of_Magazines ?? 0}</td>
                    <td className="py-3 px-4 text-right">{row.NationalJournals ?? 0}</td>
                    <td className="py-3 px-4 text-right">{row.InternationalJournals ?? 0}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {rows.length > PAGE_SIZE && (
          <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Showing {(pageStart + 1).toLocaleString()}–
              {Math.min(pageStart + PAGE_SIZE, rows.length).toLocaleString()} of{" "}
              {rows.length.toLocaleString()}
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
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Printable Report Sheet (CryAllCategoryReport equivalent) */}
      {printReport && printReport.rows.length > 0 && (
        <div className="cra-report">
          <div className="cra-head">
            <h2>{printReport.collegeName}</h2>
            {printReport.address1 && <p>{printReport.address1}</p>}
            {printReport.address2 && <p>{printReport.address2}</p>}
          </div>

          <div className="cra-sub">
            <span>All Category Report</span>
            <span>Total Records : {printReport.totalRecords}</span>
          </div>

          <table>
            <colgroup>
              <col style={{ width: "36%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "16%" }} />
              <col style={{ width: "16%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Category</th>
                <th className="num">No_of_Books</th>
                <th className="num">No_of_Magazines</th>
                <th className="num">NationalJournals</th>
                <th className="num">InternationalJournals</th>
              </tr>
            </thead>
            <tbody>
              {printReport.rows.map((r, i) => (
                <tr key={`${r.Category ?? "null"}-${i}`}>
                  <td>{r.Category || ""}</td>
                  <td className="num">{r.No_of_Books ?? 0}</td>
                  <td className="num">{r.No_of_Magazines ?? 0}</td>
                  <td className="num">{r.NationalJournals ?? 0}</td>
                  <td className="num">{r.InternationalJournals ?? 0}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td>Total</td>
                <td className="num">{printTotals.books}</td>
                <td className="num">{printTotals.magazines}</td>
                <td className="num">{printTotals.national}</td>
                <td className="num">{printTotals.international}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
