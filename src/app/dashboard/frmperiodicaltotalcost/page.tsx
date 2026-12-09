"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface PeriodicalCostRow {
  Periodicity: string | null;
  Title: string | null;
  SubscriptionNo: string | null;
  Received: number | string | null;
  PriceperCopy: number | string | null;
  Amount: number | string | null;
  TotalAmount: number | string | null;
}

interface PeriodicalCostReportData {
  collegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  grandAmount: number;
  grandPaid: number;
  rows: PeriodicalCostRow[];
}

interface NumberedRow extends PeriodicalCostRow {
  rowNum: number;
}

interface PeriodicityCostGroup {
  periodicity: string;
  rows: NumberedRow[];
  subAmount: number;
  subPaid: number;
}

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

function formatWithComma2(val: number | string | null | undefined): string {
  if (val == null || String(val).trim() === "") return "";
  const num = Number(val);
  if (Number.isNaN(num)) return String(val).trim();
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatPlain2(val: number | string | null | undefined): string {
  if (val == null || String(val).trim() === "") return "";
  const num = Number(val);
  if (Number.isNaN(num)) return String(val).trim();
  return num.toFixed(2);
}

const printCss = `
.ptc-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.ptc-report .ptc-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1.5px solid #000000;
}
.ptc-report .ptc-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.ptc-report .ptc-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.ptc-report .ptc-head {
  text-align: center;
}
.ptc-report .ptc-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.ptc-report .ptc-head p {
  margin: 1px 0 0;
  font-size: 10.5px;
  font-weight: 700;
  color: #000000;
}
.ptc-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
  margin-top: 2px;
}
.ptc-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 4px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.ptc-report thead th.num,
.ptc-report tbody td.num {
  text-align: right;
}
.ptc-report thead th.ctr,
.ptc-report tbody td.ctr {
  text-align: center;
}
.ptc-report tbody td {
  border: none;
  padding: 2px 4px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.ptc-report tbody tr.ptc-grp-hdr td {
  font-weight: 700;
  font-size: 10.5px;
  padding-top: 6px;
  padding-bottom: 2px;
}
.ptc-report tbody tr.ptc-grp-ftr td {
  padding-top: 5px;
  padding-bottom: 6px;
}
.ptc-report tbody tr.ptc-grand-ftr td {
  padding-top: 4px;
  padding-bottom: 4px;
}
.ptc-report .ptc-sum-box {
  border: 1px solid #000000;
  padding: 2px 4px;
  font-weight: 700;
  font-size: 9.5px;
  text-align: right;
  white-space: nowrap;
}
.ptc-report .ptc-total-lbl {
  font-weight: 700;
  font-size: 10.5px;
  text-align: right;
  padding-right: 6px;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  body * {
    visibility: hidden !important;
  }
  .ptc-no-print {
    display: none !important;
  }
  .ptc-report,
  .ptc-report * {
    visibility: visible !important;
  }
  .ptc-report {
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
  .ptc-report thead {
    display: table-header-group;
  }
  .ptc-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPeriodicalTotalCost() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const currentYear = new Date().getFullYear();
  const years = useMemo(() => {
    const arr: string[] = [];
    for (let y = 1991; y <= currentYear; y++) {
      arr.push(String(y));
    }
    return arr;
  }, [currentYear]);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [filterMode, setFilterMode] = useState<"date" | "month" | "">("");

  const [dateFrom, setDateFrom] = useState<string>(getTodayIso);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);
  const [selectedMonth, setSelectedMonth] = useState<string>(
    () => MONTHS[new Date().getMonth()]
  );
  const [selectedYear, setSelectedYear] = useState<string>(() =>
    String(new Date().getFullYear())
  );

  const [report, setReport] = useState<PeriodicalCostReportData | null>(null);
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

  const runReport = async (modeToRun: "date" | "month" | "all") => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    const params: Record<string, string> = {
      collegeName: selectedCollege,
      mode: modeToRun,
    };

    if (modeToRun === "date") {
      if (!dateFrom || !dateTo) {
        setMsg({ text: "Select valid From and To dates", type: "error" });
        return;
      }
      params.from = dateFrom;
      params.to = dateTo;
    } else if (modeToRun === "month") {
      const monthIdx = MONTHS.indexOf(selectedMonth) + 1;
      if (monthIdx <= 0 || !selectedYear || selectedYear === "Select") {
        setMsg({ text: "Please specify month and year", type: "error" });
        return;
      }
      params.month = String(monthIdx);
      params.year = selectedYear;
    }

    setLoading(true);
    try {
      const res = await reduxApiClient.get("print-periodical-total-cost", params);

      if (!res.success) {
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load periodical total cost report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as PeriodicalCostReportData | undefined;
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
    } catch (err: unknown) {
      console.error("Error loading periodical total cost report:", err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Network error loading periodical total cost report";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!filterMode) {
      setMsg({ text: "Select By Date or By Month", type: "error" });
      return;
    }
    runReport(filterMode);
  };

  const grouped = useMemo<PeriodicityCostGroup[]>(() => {
    if (!report || !Array.isArray(report.rows) || report.rows.length === 0) {
      return [];
    }

    const map = new Map<string, PeriodicalCostRow[]>();
    for (const row of report.rows) {
      const per = String(row.Periodicity ?? "").trim();
      let list = map.get(per);
      if (!list) {
        list = [];
        map.set(per, list);
      }
      list.push(row);
    }

    let counter = 1;
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([periodicity, rows]) => {
        const numbered: NumberedRow[] = rows.map((r) => ({
          ...r,
          rowNum: counter++,
        }));
        const subAmount = numbered.reduce((s, r) => s + (Number(r.Amount) || 0), 0);
        const subPaid = numbered.reduce((s, r) => s + (Number(r.TotalAmount) || 0), 0);
        return {
          periodicity,
          rows: numbered,
          subAmount,
          subPaid,
        };
      });
  }, [report]);

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="ptc-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Periodical Total Cost</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Periodical Total Cost
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print periodical cost summary grouped by Periodicity (By Date, By Month, or All).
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

      {/* Form Card matching screenshot */}
      <div className="ptc-no-print max-w-2xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-5">
        <fieldset className="w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="ptc-college"
              className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              CollegeName
            </label>
            <div className="sm:col-span-9">
              <select
                id="ptc-college"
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

          {/* By Date row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label className="sm:col-span-3 flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer select-none">
              <input
                type="radio"
                name="ptc-mode"
                checked={filterMode === "date"}
                onChange={() => {
                  setFilterMode("date");
                  setReport(null);
                  setMsg({ text: "", type: "" });
                }}
                className="w-4 h-4 accent-blue-600 cursor-pointer"
              />
              <span>By Date</span>
            </label>

            <div className="sm:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="ptc-from"
                  className="w-12 text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  From
                </label>
                <input
                  id="ptc-from"
                  type="date"
                  value={dateFrom}
                  onFocus={() => setFilterMode("date")}
                  onChange={(e) => {
                    setFilterMode("date");
                    setDateFrom(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  className="flex-1 h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="ptc-to"
                  className="w-12 text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  To
                </label>
                <input
                  id="ptc-to"
                  type="date"
                  value={dateTo}
                  onFocus={() => setFilterMode("date")}
                  onChange={(e) => {
                    setFilterMode("date");
                    setDateTo(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  className="flex-1 h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* By Month row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label className="sm:col-span-3 flex items-center gap-2 text-xs font-bold text-gray-700 dark:text-gray-200 cursor-pointer select-none">
              <input
                type="radio"
                name="ptc-mode"
                checked={filterMode === "month"}
                onChange={() => {
                  setFilterMode("month");
                  setReport(null);
                  setMsg({ text: "", type: "" });
                }}
                className="w-4 h-4 accent-blue-600 cursor-pointer"
              />
              <span>By Month</span>
            </label>

            <div className="sm:col-span-9 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="ptc-month"
                  className="w-12 text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  Month
                </label>
                <select
                  id="ptc-month"
                  value={selectedMonth}
                  onFocus={() => setFilterMode("month")}
                  onChange={(e) => {
                    setFilterMode("month");
                    setSelectedMonth(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  className="flex-1 h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="Select">Select</option>
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="ptc-year"
                  className="w-12 text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  Year
                </label>
                <select
                  id="ptc-year"
                  value={selectedYear}
                  onFocus={() => setFilterMode("month")}
                  onChange={(e) => {
                    setFilterMode("month");
                    setSelectedYear(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  className="flex-1 h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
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
        </fieldset>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handlePrint}
            disabled={loading}
            className="w-28 h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
          >
            {loading ? "Loading..." : "Print"}
          </button>
          <button
            type="button"
            onClick={() => runReport("all")}
            disabled={loading}
            className="w-28 h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
          >
            Print All
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            disabled={loading}
            className="w-28 h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>

      {/* Printable Report Sheet (rptPeriodicalMagCost equivalent) */}
      {report && grouped.length > 0 && (
        <div className="ptc-report">
          <div className="ptc-header-grid">
            <div className="ptc-dt-left">{printStamp.dateStr}</div>
            <div className="ptc-head">
              <h2>{report.collegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="ptc-dt-right">{printStamp.timeStr}</div>
          </div>

          <table>
            <colgroup>
              <col style={{ width: "4.5%" }} />
              <col style={{ width: "29.5%" }} />
              <col style={{ width: "17%" }} />
              <col style={{ width: "7.5%" }} />
              <col style={{ width: "12.5%" }} />
              <col style={{ width: "14.5%" }} />
              <col style={{ width: "14.5%" }} />
            </colgroup>
            <thead>
              <tr>
                <th />
                <th>Title</th>
                <th>Subscription No.</th>
                <th className="ctr">Received</th>
                <th className="num">Price per Copy</th>
                <th className="num">Amount</th>
                <th className="num">Amount Paid</th>
              </tr>
            </thead>
            <tbody>
              {grouped.map((grp) => (
                <React.Fragment key={grp.periodicity || "__none__"}>
                  <tr className="ptc-grp-hdr">
                    <td colSpan={7}>{grp.periodicity}</td>
                  </tr>

                  {grp.rows.map((r) => (
                    <tr key={`${grp.periodicity}-${r.rowNum}`}>
                      <td className="num">{r.rowNum}</td>
                      <td>{r.Title || ""}</td>
                      <td>{r.SubscriptionNo || ""}</td>
                      <td className="ctr">{r.Received ?? ""}</td>
                      <td className="num">{formatWithComma2(r.PriceperCopy)}</td>
                      <td className="num">{formatPlain2(r.Amount)}</td>
                      <td className="num">{formatPlain2(r.TotalAmount)}</td>
                    </tr>
                  ))}

                  <tr className="ptc-grp-ftr">
                    <td colSpan={5} />
                    <td>
                      <div className="ptc-sum-box">Rs. {grp.subAmount.toFixed(2)}</div>
                    </td>
                    <td>
                      <div className="ptc-sum-box">Rs. {grp.subPaid.toFixed(2)}</div>
                    </td>
                  </tr>
                </React.Fragment>
              ))}

              <tr className="ptc-grand-ftr">
                <td colSpan={4} />
                <td className="ptc-total-lbl">Total :</td>
                <td>
                  <div className="ptc-sum-box">Rs. {report.grandAmount.toFixed(2)}</div>
                </td>
                <td>
                  <div className="ptc-sum-box">Rs. {report.grandPaid.toFixed(2)}</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
