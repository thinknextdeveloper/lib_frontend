"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface TransactionReportRow {
  IDNo: string;
  TransactionName: string;
  Type: string;
  AccessionNo: string;
  Title: string;
  PersonName: string;
  PersonType: string;
  ClassRollNo: string;
  Course: string;
  Batch: string;
}

interface TransactionReportSummary {
  totalTransactions: number;
  totalBooksIssued: number;
  totalCdIssued: number;
  totalBooksRenewed: number;
  totalBooksReturned: number;
  totalCdReturned: number;
}

interface TransactionReportData {
  collegeName: string;
  address1: string;
  address2: string;
  from: string;
  to: string;
  sortBy: string;
  summary: TransactionReportSummary;
  rows: TransactionReportRow[];
}

const SORT_OPTIONS = [
  "Select",
  "Date Time",
  "Transaction",
  "Item",
  "Accession No.",
  "Title",
  "Person ID",
  "Person Name",
  "Person Type",
  "Transaction Name",
];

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
  const ampm = hours24 >= 12 ? "pm" : "am";
  const hours12 = hours24 % 12 || 12;
  const hh = String(hours12).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  return {
    dateStr: `${dd}/${mm}/${yyyy}`,
    timeStr: `${hh}:${min} ${ampm}`,
  };
}

const printCss = `
.ptr-report {
  background: #ffffff;
  color: #000000;
  max-width: 840px;
  margin: 0 auto;
  padding: 24px 26px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.ptr-report .ptr-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  margin-bottom: 6px;
}
.ptr-report .ptr-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.ptr-report .ptr-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.ptr-report .ptr-head {
  text-align: center;
}
.ptr-report .ptr-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.ptr-report .ptr-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.ptr-report .ptr-sub {
  display: grid;
  grid-template-columns: 195px 1fr 195px;
  align-items: center;
  padding: 6px 2px;
  margin-top: 6px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.ptr-report .ptr-stats {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 10px;
  line-height: 1.3;
}
.ptr-report .ptr-stat-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.ptr-report .ptr-stat-label {
  white-space: nowrap;
}
.ptr-report .ptr-stat-val {
  min-width: 34px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.ptr-report .ptr-sub-center {
  font-size: 14px;
  font-weight: 700;
  text-align: center;
}
.ptr-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
}
.ptr-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 3px;
  text-align: left;
  vertical-align: top;
  font-weight: 700;
  background: transparent;
}
.ptr-report tbody td {
  border: none;
  padding: 3px 3px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.ptr-report tbody td.ptr-srno {
  text-align: right;
  padding-right: 6px;
  font-variant-numeric: tabular-nums;
}
.ptr-report .ptr-subline {
  display: block;
  margin-top: 1px;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  body * {
    visibility: hidden !important;
  }
  .ptr-no-print {
    display: none !important;
  }
  .ptr-report,
  .ptr-report * {
    visibility: visible !important;
  }
  .ptr-report {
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
  .ptr-report thead {
    display: table-header-group;
  }
  .ptr-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintTransactionReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [dateFrom, setDateFrom] = useState<string>(getTodayIso);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);
  const [sortBy, setSortBy] = useState<string>("Select");

  const [report, setReport] = useState<TransactionReportData | null>(null);
  const [printStamp, setPrintStamp] = useState<{ dateStr: string; timeStr: string }>({
    dateStr: "",
    timeStr: "",
  });
  const [loading, setLoading] = useState<boolean>(false);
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

  const handlePrint = async () => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!sortBy || sortBy === "Select") {
      setMsg({ text: "Select Sort By Type", type: "error" });
      return;
    }

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (!dateFrom || !dateTo || dateFrom > dateTo) {
      setMsg({ text: "Select valid From and To dates", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const res = await reduxApiClient.get("print-transaction-report", {
        collegeName: selectedCollege,
        from: dateFrom,
        to: dateTo,
        sortBy,
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load transaction report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as TransactionReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        setMsg({ text: "No Record Found", type: "info" });
        return;
      }

      setPrintStamp(getPrintDateTime());
      setReport(payload);
      setTimeout(() => window.print(), 300);
    } catch (err: any) {
      console.error("Error loading transaction report:", err);
      setMsg({
        text: err?.message || "Network error loading transaction report",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="ptr-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Transaction Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Transaction Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print date-range book and CD transaction report with issue, renew, and return summary.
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

      {/* Form Card matching VB frmPrintTransactionReport */}
      <div className="ptr-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Transaction Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="ptr-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-9">
                <select
                  id="ptr-college"
                  value={selectedCollege}
                  onChange={(e) => {
                    setSelectedCollege(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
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

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="ptr-from"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                From
              </label>
              <div className="sm:col-span-9 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-5">
                  <input
                    id="ptr-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setReport(null);
                      setMsg({ text: "", type: "" });
                    }}
                    className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <label
                  htmlFor="ptr-to"
                  className="sm:col-span-2 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider sm:text-center"
                >
                  To
                </label>
                <div className="sm:col-span-5">
                  <input
                    id="ptr-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setReport(null);
                      setMsg({ text: "", type: "" });
                    }}
                    className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="ptr-sort"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Sort By
              </label>
              <div className="sm:col-span-9">
                <select
                  id="ptr-sort"
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          <div className="w-full md:w-32 flex flex-row md:flex-col gap-3">
            <button
              type="button"
              onClick={handlePrint}
              disabled={loading}
              className="flex-1 md:flex-none h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              {loading ? "Loading..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={loading}
              className="flex-1 md:flex-none h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* Printable Report Sheet (rptTransaction equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="ptr-report">
          <div className="ptr-header-grid">
            <div className="ptr-dt-left">{printStamp.dateStr}</div>
            <div className="ptr-head">
              <h2>{report.collegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="ptr-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="ptr-sub">
            <div className="ptr-stats">
              <div className="ptr-stat-row">
                <span className="ptr-stat-label">Total Transaction &nbsp;:</span>
                <span className="ptr-stat-val">{report.summary.totalTransactions}</span>
              </div>
              <div className="ptr-stat-row">
                <span className="ptr-stat-label">Total Books Issued :</span>
                <span className="ptr-stat-val">{report.summary.totalBooksIssued}</span>
              </div>
              <div className="ptr-stat-row">
                <span className="ptr-stat-label">Total CD&apos;s Issued &nbsp;:</span>
                <span className="ptr-stat-val">{report.summary.totalCdIssued}</span>
              </div>
            </div>

            <div className="ptr-sub-center">Transaction Report</div>

            <div className="ptr-stats">
              <div className="ptr-stat-row">
                <span className="ptr-stat-label">Total Books Renewed &nbsp;:</span>
                <span className="ptr-stat-val">{report.summary.totalBooksRenewed}</span>
              </div>
              <div className="ptr-stat-row">
                <span className="ptr-stat-label">Total Books Returned :</span>
                <span className="ptr-stat-val">{report.summary.totalBooksReturned}</span>
              </div>
              <div className="ptr-stat-row">
                <span className="ptr-stat-label">Total CD&apos;s Returned &nbsp;:</span>
                <span className="ptr-stat-val">{report.summary.totalCdReturned}</span>
              </div>
            </div>
          </div>

          <table>
            <colgroup>
              <col style={{ width: "5%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "17%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "6%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "21%" }} />
              <col style={{ width: "13%" }} />
              <col style={{ width: "9%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>SrNo</th>
                <th>
                  IDNo
                  <span className="ptr-subline">Roll No.</span>
                </th>
                <th>
                  Course
                  <span className="ptr-subline">Batch</span>
                </th>
                <th>Tr. Name</th>
                <th>Type</th>
                <th>Acc No.</th>
                <th>Title</th>
                <th>PersonName</th>
                <th>PersonType</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, idx) => (
                <tr key={`${r.IDNo}-${r.AccessionNo}-${r.TransactionName}-${idx}`}>
                  <td className="ptr-srno">{idx + 1}</td>
                  <td>
                    {r.IDNo}
                    {r.ClassRollNo ? <span className="ptr-subline">{r.ClassRollNo}</span> : null}
                  </td>
                  <td>
                    {r.Course}
                    {r.Batch ? <span className="ptr-subline">{r.Batch}</span> : null}
                  </td>
                  <td>{r.TransactionName}</td>
                  <td>{r.Type}</td>
                  <td>{r.AccessionNo}</td>
                  <td>{r.Title}</td>
                  <td>{r.PersonName}</td>
                  <td>{r.PersonType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
