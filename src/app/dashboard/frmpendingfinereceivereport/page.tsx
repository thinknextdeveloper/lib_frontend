"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface PendingFineRow {
  CollegeName: string | null;
  IDNo: string | number;
  Name: string | null;
  AccessionNo: string | number;
  Title: string | null;
  Fine: number | string | null;
  Discipline: string | null;
  Total_PendingFine: number | string | null;
}

interface PendingFineReportData {
  collegeName: string;
  dateFrom: string;
  dateTo: string;
  totalRecords: number;
  totalPendingFine: number;
  filteredFineTotal: number;
  rows: PendingFineRow[];
}

const PAGE_SIZE = 100;

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getPrintDateTime(): { dateStr: string; timeStr: string } {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  const hours24 = now.getHours();
  const ampm = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const hh = String(hours12).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  const sec = String(now.getSeconds()).padStart(2, "0");
  return {
    dateStr: `${dd}/${mm}/${yyyy}`,
    timeStr: `${hh}:${min}:${sec}${ampm}`,
  };
}

const printCss = `
.pfr-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.pfr-report .pfr-top-dt {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  margin-bottom: 12px;
}
.pfr-report .pfr-head {
  text-align: center;
  margin-bottom: 10px;
}
.pfr-report .pfr-head h2 {
  margin: 0 0 6px;
  font-size: 19px;
  font-weight: 700;
  text-decoration: underline;
}
.pfr-report .pfr-head p {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  text-decoration: underline;
}
.pfr-report .pfr-rule {
  border-top: 1.5px solid #000000;
  margin: 8px 0;
}
.pfr-report .pfr-box-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin: 8px 0;
  font-size: 11px;
  font-weight: 700;
}
.pfr-report .pfr-box-left {
  border: 1px solid #000000;
  padding: 5px 14px;
  min-width: 170px;
}
.pfr-report .pfr-box-right {
  border: 1px solid #000000;
  padding: 5px 18px;
  min-width: 340px;
  display: flex;
  justify-content: space-between;
  gap: 24px;
}
.pfr-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
  margin-top: 4px;
}
.pfr-report th {
  border-bottom: 1.5px solid #000000;
  padding: 4px 4px 6px;
  text-align: left;
  font-weight: 700;
  vertical-align: bottom;
}
.pfr-report td {
  border: none;
  padding: 4px 4px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.pfr-report th.num,
.pfr-report td.num {
  text-align: right;
  padding-right: 8px;
}
.pfr-report th.ctr,
.pfr-report td.ctr {
  text-align: center;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  body * {
    visibility: hidden !important;
  }
  .pfr-no-print {
    display: none !important;
  }
  .pfr-report,
  .pfr-report * {
    visibility: visible !important;
  }
  .pfr-report {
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
  .pfr-report thead {
    display: table-header-group;
  }
  .pfr-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPendingFineReceiveReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [betweenDates, setBetweenDates] = useState<boolean>(false);
  const [dateFrom, setDateFrom] = useState<string>(getTodayIso);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);

  const [rows, setRows] = useState<PendingFineRow[]>([]);
  const [hasDisplayed, setHasDisplayed] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [printReport, setPrintReport] = useState<PendingFineReportData | null>(null);
  const [printStamp, setPrintStamp] = useState<{ dateStr: string; timeStr: string }>({
    dateStr: "",
    timeStr: "",
  });
  const [loadingAction, setLoadingAction] = useState<"display" | "print" | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "" }>({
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

  const fetchReportData = async (
    action: "display" | "print"
  ): Promise<PendingFineReportData | null> => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return null;
    }

    if (betweenDates && (!dateFrom || !dateTo || dateFrom > dateTo)) {
      setMsg({ text: "Select valid From and To dates", type: "error" });
      return null;
    }

    setLoadingAction(action);
    setMsg({ text: "", type: "" });

    try {
      const params: Record<string, string> = {
        collegeName: selectedCollege,
        betweenDates: String(betweenDates),
      };
      if (betweenDates) {
        params.from = dateFrom;
        params.to = dateTo;
      }

      const res = await reduxApiClient.get("pending-fine-report", params);
      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load pending fine report",
          type: "error",
        });
        return null;
      }

      const payload = res.data?.data as PendingFineReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return null;
      }

      return payload;
    } catch (err: any) {
      console.error("Error fetching pending fine report:", err);
      setMsg({
        text: err?.message || "Network error loading pending fine report",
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
    const data = await fetchReportData("display");
    if (!data) return;

    setHasDisplayed(true);
    setCurrentPage(1);
    setRows(data.rows);

    if (data.rows.length === 0) {
      setMsg({ text: "No Record Found", type: "info" });
    }
  };

  // Print button (Button1_Click in VB)
  const handlePrint = async () => {
    const data = await fetchReportData("print");
    if (!data) return;

    if (data.rows.length === 0) {
      setPrintReport(null);
      setMsg({ text: "No Record Found", type: "info" });
      return;
    }

    setPrintStamp(getPrintDateTime());
    setPrintReport(data);
    setTimeout(() => window.print(), 300);
  };

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = useMemo(
    () => rows.slice(pageStart, pageStart + PAGE_SIZE),
    [rows, pageStart]
  );

  const isBusy = loadingAction !== null;

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="pfr-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Fine Receive Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Pending Fine Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Display and print pending fine records from Fine Register where FineStatus is pending.
          </p>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
              msg.type === "error"
                ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
            }`}
          >
            <span>{msg.type === "error" ? "⚠️" : "ℹ️"}</span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Filter & Actions Card */}
      <div className="pfr-no-print bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Pending Fine Report GroupBox */}
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Pending Fine Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pfr-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-9">
                <select
                  id="pfr-college"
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

            <div className="flex items-center gap-2.5 pt-1">
              <input
                id="pfr-between-dates"
                type="checkbox"
                checked={betweenDates}
                onChange={(e) => {
                  setBetweenDates(e.target.checked);
                  setMsg({ text: "", type: "" });
                  setPrintReport(null);
                }}
                className="w-4 h-4 accent-blue-600 cursor-pointer"
              />
              <label
                htmlFor="pfr-between-dates"
                className="text-sm font-semibold text-gray-800 dark:text-gray-200 cursor-pointer select-none"
              >
                Between Dates
              </label>
            </div>

            {betweenDates && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="grid grid-cols-12 gap-2 items-center">
                  <label
                    htmlFor="pfr-from"
                    className="col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300"
                  >
                    From
                  </label>
                  <div className="col-span-9">
                    <input
                      id="pfr-from"
                      type="date"
                      value={dateFrom}
                      onChange={(e) => {
                        setDateFrom(e.target.value);
                        setMsg({ text: "", type: "" });
                        setPrintReport(null);
                      }}
                      className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-12 gap-2 items-center">
                  <label
                    htmlFor="pfr-to"
                    className="col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300"
                  >
                    To
                  </label>
                  <div className="col-span-9">
                    <input
                      id="pfr-to"
                      type="date"
                      value={dateTo}
                      onChange={(e) => {
                        setDateTo(e.target.value);
                        setMsg({ text: "", type: "" });
                        setPrintReport(null);
                      }}
                      className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </fieldset>

          {/* Right-side Action Buttons: Display, Print, Close */}
          <div className="w-full lg:w-36 flex flex-row lg:flex-col gap-3 pt-1">
            <button
              type="button"
              onClick={handleDisplay}
              disabled={isBusy}
              className="flex-1 lg:flex-none h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loadingAction === "display" ? "Loading..." : "Display"}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={isBusy}
              className="flex-1 lg:flex-none h-10 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loadingAction === "print" ? "Preparing..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={isBusy}
              className="flex-1 lg:flex-none h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* DataGridView Table Card (shown on Display) */}
      <div className="pfr-no-print bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
                Pending Fine Records ({hasDisplayed ? rows.length.toLocaleString() : 0})
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[480px] min-h-[240px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
              <tr>
                <th className="py-3.5 px-4 font-bold">CollegeName</th>
                <th className="py-3.5 px-4 font-bold">IDNo</th>
                <th className="py-3.5 px-4 font-bold">Name</th>
                <th className="py-3.5 px-4 font-bold">AccessionNo</th>
                <th className="py-3.5 px-4 font-bold">Title</th>
                <th className="py-3.5 px-4 font-bold text-right">Fine</th>
                <th className="py-3.5 px-4 font-bold">Discipline</th>
                <th className="py-3.5 px-4 font-bold text-right">Total_PendingFine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loadingAction === "display" ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading Pending Fine Report...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasDisplayed
                      ? "No Record Found."
                      : "Select College Name and click Display to view pending fines, or Print to generate the report."}
                  </td>
                </tr>
              ) : (
                visibleRows.map((row, idx) => (
                  <tr
                    key={`${row.IDNo}-${row.AccessionNo}-${pageStart + idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                  >
                    <td className="py-3 px-4">{row.CollegeName || "-"}</td>
                    <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                      {row.IDNo}
                    </td>
                    <td className="py-3 px-4">{row.Name || "-"}</td>
                    <td className="py-3 px-4">{row.AccessionNo}</td>
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white max-w-xs truncate">
                      {row.Title || "-"}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-amber-700 dark:text-amber-300">
                      {row.Fine ?? 0}
                    </td>
                    <td className="py-3 px-4">{row.Discipline || "-"}</td>
                    <td className="py-3 px-4 text-right font-semibold">
                      {row.Total_PendingFine ?? 0}
                    </td>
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

      {/* Printable Report Sheet (cryPendingFineReport equivalent) */}
      {printReport && printReport.rows.length > 0 && (
        <div className="pfr-report">
          <div className="pfr-top-dt">
            <span>Date: &nbsp;{printStamp.dateStr}</span>
            <span>Time: &nbsp;{printStamp.timeStr}</span>
          </div>

          <div className="pfr-head">
            <h2>{printReport.collegeName}</h2>
            <p>Pending Fine Report</p>
          </div>

          <div className="pfr-rule" />

          <div className="pfr-box-row">
            <div className="pfr-box-left">
              Total Records: &nbsp;&nbsp;{printReport.totalRecords}
            </div>
            <div className="pfr-box-right">
              <span>Date From: &nbsp;&nbsp;&nbsp;{printReport.dateFrom}</span>
              <span>Date To: &nbsp;&nbsp;&nbsp;{printReport.dateTo}</span>
            </div>
          </div>

          <div className="pfr-rule" />

          <table>
            <colgroup>
              <col style={{ width: "19%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "13%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "19%" }} />
              <col style={{ width: "6%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "14%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>CollegeName</th>
                <th>IDNO</th>
                <th>Name</th>
                <th>AccessionNo</th>
                <th>Title</th>
                <th className="num">Fine</th>
                <th className="ctr">Discipline</th>
                <th className="ctr">Total_PendingFine</th>
              </tr>
            </thead>
            <tbody>
              {printReport.rows.map((r, i) => (
                <tr key={`${r.IDNo}-${r.AccessionNo}-${i}`}>
                  <td>{r.CollegeName || ""}</td>
                  <td>{r.IDNo}</td>
                  <td>{r.Name || ""}</td>
                  <td>{r.AccessionNo}</td>
                  <td>{r.Title || ""}</td>
                  <td className="num">{r.Fine ?? 0}</td>
                  <td className="ctr">{r.Discipline || ""}</td>
                  <td className="ctr">{r.Total_PendingFine ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
