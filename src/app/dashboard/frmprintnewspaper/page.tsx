"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_INITIALS = ["S", "M", "T", "W", "T", "F", "S"];

interface NewsPaperRow {
  serialNo: number;
  title: string;
  copiesToReceive: number;
  days: Record<number, number>;
  total: number;
  bill: number;
}

interface NewsPaperReportData {
  collegeName: string;
  monthIndex: number;
  monthName: string;
  year: number;
  daysInMonth: number;
  address1: string;
  address2: string;
  grandTotal: number;
  grandBill: number;
  rows: NewsPaperRow[];
}

function getPrintDateTime(): { dateStr: string; timeStr: string } {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  const hours24 = now.getHours();
  const ampm = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const hh = String(hours12);
  const min = String(now.getMinutes()).padStart(2, "0");
  const sec = String(now.getSeconds()).padStart(2, "0");
  return {
    dateStr: `${dd}/${mm}/${yyyy}`,
    timeStr: `${hh}:${min}:${sec}${ampm}`,
  };
}

function formatTwoDecimals(n: number): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const printCss = `
.pnp-report {
  background: #ffffff;
  color: #000000;
  max-width: 1180px;
  margin: 0 auto;
  padding: 20px 22px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.pnp-report .pnp-header-grid {
  display: grid;
  grid-template-columns: 100px 1fr 100px;
  align-items: start;
  gap: 8px;
  margin-bottom: 4px;
}
.pnp-report .pnp-dt-left {
  font-size: 10.5px;
  text-align: left;
  padding-top: 2px;
}
.pnp-report .pnp-dt-right {
  font-size: 10.5px;
  text-align: right;
  padding-top: 2px;
}
.pnp-report .pnp-head {
  text-align: center;
}
.pnp-report .pnp-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.pnp-report .pnp-head p {
  margin: 1px 0 0;
  font-size: 10.5px;
  font-weight: 700;
  color: #000000;
}
.pnp-report .pnp-sub-wrap {
  border-top: 1.5px solid #000000;
  padding: 4px 0 3px;
  margin-top: 4px;
}
.pnp-report .pnp-sub-title {
  text-align: center;
  font-size: 13px;
  font-weight: 700;
  margin-bottom: 2px;
}
.pnp-report .pnp-sub-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 10.5px;
  padding: 0 18% 0 2px;
}
.pnp-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9px;
  line-height: 1.25;
}
.pnp-report th,
.pnp-report td {
  border: 1px solid #000000;
  padding: 2px 2px;
  vertical-align: middle;
  overflow: hidden;
}
.pnp-report thead th {
  font-weight: 700;
  text-align: center;
  background: transparent;
}
.pnp-report thead th.title-col {
  text-align: left;
  padding-left: 4px;
}
.pnp-report tbody td.title-col {
  text-align: left;
  padding-left: 4px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.pnp-report tbody td.day-col {
  text-align: center;
}
.pnp-report tbody td.num-col {
  text-align: right;
  font-weight: 700;
  padding-right: 4px;
}
.pnp-report .pnp-footer-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 4px;
}
.pnp-report .pnp-footer-table {
  width: 24%;
  border-collapse: collapse;
  font-size: 9.5px;
  font-weight: 700;
}
.pnp-report .pnp-footer-table td {
  border: 1px solid #000000;
  padding: 3px 5px;
}
.pnp-report .pnp-footer-table td.num {
  text-align: right;
}

@media print {
  @page {
    size: A4 landscape;
    margin: 8mm;
  }
  body * {
    visibility: hidden !important;
  }
  .pnp-no-print {
    display: none !important;
  }
  .pnp-report,
  .pnp-report * {
    visibility: visible !important;
  }
  .pnp-report {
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
  .pnp-report thead {
    display: table-header-group;
  }
  .pnp-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintNewsPaper() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const currentYear = new Date().getFullYear();
  const currentMonthName = MONTHS[new Date().getMonth()];

  const years = useMemo(() => {
    const list: string[] = [];
    for (let y = 1991; y <= currentYear; y++) {
      list.push(String(y));
    }
    return list;
  }, [currentYear]);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonthName);
  const [selectedYear, setSelectedYear] = useState<string>(String(currentYear));

  const [gridData, setGridData] = useState<NewsPaperReportData | null>(null);
  const [printReport, setPrintReport] = useState<NewsPaperReportData | null>(null);
  const [printStamp, setPrintStamp] = useState<{ dateStr: string; timeStr: string }>({
    dateStr: "",
    timeStr: "",
  });
  const [loading, setLoading] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "" }>({
    text: "",
    type: "",
  });

  // Modal equivalent to dlgNewsPaperMonthlyBill on row double-click
  const [billModalRow, setBillModalRow] = useState<NewsPaperRow | null>(null);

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

  useEffect(() => {
    let cancelled = false;

    async function displayGrid() {
      setPrintReport(null);
      setBillModalRow(null);

      if (
        !selectedCollege ||
        selectedCollege === "Select" ||
        !selectedMonth ||
        selectedMonth === "Select" ||
        !selectedYear ||
        selectedYear === "Select"
      ) {
        setGridData(null);
        setMsg({ text: "", type: "" });
        return;
      }

      setLoading(true);
      setMsg({ text: "", type: "" });
      try {
        const res = await reduxApiClient.get("print-newspaper", {
          collegeName: selectedCollege,
          month: selectedMonth,
          year: selectedYear,
        });

        if (cancelled) return;

        if (!res.success) {
          setGridData(null);
          setMsg({
            text:
              res.error?.message ||
              res.data?.message ||
              "Failed to load newspaper details",
            type: "error",
          });
          return;
        }

        const payload = res.data?.data as NewsPaperReportData | undefined;
        if (!payload || !Array.isArray(payload.rows)) {
          setGridData(null);
          setMsg({ text: "Invalid response from server", type: "error" });
          return;
        }

        if (payload.rows.length === 0) {
          setGridData(null);
          setMsg({
            text: "There is not any Newspaper in this Month",
            type: "info",
          });
          return;
        }

        setGridData(payload);
      } catch (err: any) {
        if (!cancelled) {
          console.error("Error loading newspaper details:", err);
          setGridData(null);
          setMsg({
            text: err?.message || "Network error loading newspaper details",
            type: "error",
          });
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    displayGrid();

    return () => {
      cancelled = true;
    };
  }, [selectedCollege, selectedMonth, selectedYear]);

  const handlePrint = () => {
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!selectedMonth || selectedMonth === "Select") {
      setMsg({ text: "Select Month", type: "error" });
      return;
    }
    if (!selectedYear || selectedYear === "Select") {
      setMsg({ text: "Select Year", type: "error" });
      return;
    }
    if (!gridData || gridData.rows.length === 0) {
      setMsg({ text: "There is not any Newspaper in this Month", type: "info" });
      return;
    }

    setPrintStamp(getPrintDateTime());
    setPrintReport(gridData);
    setTimeout(() => window.print(), 300);
  };

  const canPrint = Boolean(gridData && gridData.rows.length > 0 && !loading);

  const dayColumns31 = useMemo(
    () => Array.from({ length: 31 }, (_, idx) => idx + 1),
    []
  );

  const gridDays = useMemo(() => {
    if (!gridData) return [];
    return Array.from({ length: gridData.daysInMonth }, (_, idx) => {
      const day = idx + 1;
      const dow = new Date(gridData.year, gridData.monthIndex - 1, day).getDay();
      return { day, weekdayInitial: WEEKDAY_INITIALS[dow] };
    });
  }, [gridData]);

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="pnp-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Show News Paper</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            News Paper Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            View monthly newspaper receipt register, inspect row bill on double-click, and print landscape report.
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

      {/* Controls Card matching screenshot */}
      <div className="pnp-no-print max-w-4xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <div className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pnp-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-9">
                <select
                  id="pnp-college"
                  value={selectedCollege}
                  onChange={(e) => setSelectedCollege(e.target.value)}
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
                htmlFor="pnp-month"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Month
              </label>
              <div className="sm:col-span-4">
                <select
                  id="pnp-month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Select">Select</option>
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <label
                htmlFor="pnp-year"
                className="sm:col-span-2 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider sm:text-right"
              >
                Year
              </label>
              <div className="sm:col-span-3">
                <select
                  id="pnp-year"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Select">Select</option>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="w-full md:w-32 flex flex-row md:flex-col gap-3">
            <button
              type="button"
              onClick={handlePrint}
              disabled={!canPrint}
              className="flex-1 md:flex-none h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer disabled:cursor-not-allowed"
            >
              {loading ? "Loading..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="flex-1 md:flex-none h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* DataGridView Preview Matrix (DgvShow equivalent) */}
      {gridData && gridData.rows.length > 0 && (
        <div className="pnp-no-print bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-[#dfe6f2] dark:border-[#1f2f55] flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-gray-800 dark:text-gray-100">
              NEWS PAPER — {gridData.monthName.toUpperCase()} {gridData.year}
            </span>
            <span className="text-xs text-gray-500 dark:text-gray-400">
              Double-click a row to view monthly bill summary
            </span>
          </div>

          <div className="overflow-x-auto max-h-[460px]">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-gray-50 dark:bg-[#0a1226] sticky top-0 z-10 text-gray-800 dark:text-gray-200">
                <tr>
                  <th
                    colSpan={2}
                    className="border border-gray-300 dark:border-[#1f2f55] px-2 py-1.5 text-center font-bold"
                  >
                    NEWS PAPER
                  </th>
                  <th
                    colSpan={gridData.daysInMonth}
                    className="border border-gray-300 dark:border-[#1f2f55] px-2 py-1.5 text-center font-bold"
                  >
                    {gridData.monthName.toUpperCase()}
                  </th>
                </tr>
                <tr>
                  <th className="border border-gray-300 dark:border-[#1f2f55] px-2 py-1 text-left w-14">
                    Sr.No.
                  </th>
                  <th className="border border-gray-300 dark:border-[#1f2f55] px-2 py-1 text-left min-w-[170px]">
                    Title
                  </th>
                  {gridDays.map((d) => (
                    <th
                      key={`d-${d.day}`}
                      className="border border-gray-300 dark:border-[#1f2f55] px-1 py-1 text-center min-w-[24px]"
                    >
                      {d.day}
                    </th>
                  ))}
                </tr>
                <tr className="bg-gray-100/70 dark:bg-[#0e1832]">
                  <th className="border border-gray-300 dark:border-[#1f2f55] px-2 py-1" />
                  <th className="border border-gray-300 dark:border-[#1f2f55] px-2 py-1" />
                  {gridDays.map((d) => (
                    <th
                      key={`w-${d.day}`}
                      className="border border-gray-300 dark:border-[#1f2f55] px-1 py-1 text-center font-semibold"
                    >
                      {d.weekdayInitial}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-gray-800 dark:text-gray-200">
                {gridData.rows.map((row) => (
                  <tr
                    key={row.serialNo}
                    onDoubleClick={() => setBillModalRow(row)}
                    className="hover:bg-blue-50/50 dark:hover:bg-[#1a294d]/50 cursor-pointer"
                  >
                    <td className="border border-gray-200 dark:border-[#1f2f55] px-2 py-1 text-center">
                      {row.serialNo}
                    </td>
                    <td className="border border-gray-200 dark:border-[#1f2f55] px-2 py-1 whitespace-nowrap">
                      {row.title}
                    </td>
                    {gridDays.map((d) => (
                      <td
                        key={`${row.serialNo}-${d.day}`}
                        className="border border-gray-200 dark:border-[#1f2f55] px-1 py-1 text-center"
                      >
                        {row.days[d.day] !== undefined ? row.days[d.day] : ""}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Monthly Bill Modal (dlgNewsPaperMonthlyBill equivalent) */}
      {billModalRow && gridData && (
        <div
          className="pnp-no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setBillModalRow(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-[#1f2f55] pb-3">
              <h3 className="text-base font-bold text-gray-900 dark:text-white">
                News Paper Monthly Bill
              </h3>
              <button
                type="button"
                onClick={() => setBillModalRow(null)}
                className="text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 text-sm font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-gray-500 dark:text-gray-400 font-semibold">
                  News Paper
                </span>
                <span className="font-bold text-gray-900 dark:text-white text-right">
                  {billModalRow.title}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500 dark:text-gray-400 font-semibold">
                  Received Copies
                </span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {billModalRow.total}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-gray-500 dark:text-gray-400 font-semibold">
                  Copies To Receive
                </span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {gridData.daysInMonth}
                </span>
              </div>
              <div className="flex justify-between gap-4 pt-2 border-t border-gray-200 dark:border-[#1f2f55]">
                <span className="text-gray-700 dark:text-gray-200 font-bold">
                  Bill
                </span>
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {formatTwoDecimals(billModalRow.bill)}
                </span>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setBillModalRow(null)}
                className="h-9 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl transition cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Report Sheet (rptNewsPaperReport equivalent) */}
      {printReport && printReport.rows.length > 0 && (
        <div className="pnp-report">
          <div className="pnp-header-grid">
            <div className="pnp-dt-left">{printStamp.dateStr}</div>
            <div className="pnp-head">
              <h2>{printReport.collegeName}</h2>
              {printReport.address1 && <p>{printReport.address1}</p>}
              {printReport.address2 && <p>{printReport.address2}</p>}
            </div>
            <div className="pnp-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="pnp-sub-wrap">
            <div className="pnp-sub-title">newspapers details</div>
            <div className="pnp-sub-meta">
              <span>month : &nbsp;&nbsp;{printReport.monthName}</span>
              <span>year : &nbsp;&nbsp;&nbsp;{printReport.year}</span>
            </div>
          </div>

          <table>
            <colgroup>
              <col style={{ width: "16%" }} />
              {dayColumns31.map((d) => (
                <col key={`col-${d}`} style={{ width: "2.3%" }} />
              ))}
              <col style={{ width: "5.7%" }} />
              <col style={{ width: "7%" }} />
            </colgroup>
            <thead>
              <tr>
                <th className="title-col">title</th>
                {dayColumns31.map((d) => (
                  <th key={`th-${d}`}>{d}</th>
                ))}
                <th>total</th>
                <th>bill</th>
              </tr>
            </thead>
            <tbody>
              {printReport.rows.map((r) => (
                <tr key={`pr-${r.serialNo}`}>
                  <td className="title-col">{r.title}</td>
                  {dayColumns31.map((d) => (
                    <td key={`td-${r.serialNo}-${d}`} className="day-col">
                      {r.days[d] !== undefined ? r.days[d] : ""}
                    </td>
                  ))}
                  <td className="num-col">{r.total}</td>
                  <td className="num-col">{r.bill}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pnp-footer-wrap">
            <table className="pnp-footer-table">
              <tbody>
                <tr>
                  <td style={{ width: "47%" }}>total</td>
                  <td className="num" style={{ width: "24%" }}>
                    {formatTwoDecimals(printReport.grandTotal)}
                  </td>
                  <td className="num" style={{ width: "29%" }}>
                    {formatTwoDecimals(printReport.grandBill)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
