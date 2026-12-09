"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface MagDetailRow {
  Periodicity: string | null;
  Title: string | null;
  Source: string | null;
  Publisher: string | null;
  SubscriptionFrom: string | null;
  SubscriptionTo: string | null;
  SubscriptionNo: string | null;
  NumberofCopies: number | string | null;
  PricePerCopy: number | string | null;
}

interface MagDetailReportData {
  collegeName: string;
  printCollegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  rows: MagDetailRow[];
}

interface NumberedMagDetailRow extends MagDetailRow {
  rowNum: number;
}

interface PeriodicityDetailGroup {
  periodicity: string;
  rows: NumberedMagDetailRow[];
}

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

function formatPrice(val: number | string | null | undefined): string {
  if (val == null || String(val).trim() === "") return "";
  const num = Number(val);
  if (Number.isNaN(num)) return String(val).trim();
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const printCss = `
.pmd-report {
  background: #ffffff;
  color: #000000;
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.pmd-report .pmd-header-grid {
  display: grid;
  grid-template-columns: 100px 1fr 100px;
  align-items: start;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1.5px solid #000000;
}
.pmd-report .pmd-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.pmd-report .pmd-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.pmd-report .pmd-head {
  text-align: center;
}
.pmd-report .pmd-head h2 {
  margin: 0 0 2px;
  font-size: 19px;
  font-weight: 700;
}
.pmd-report .pmd-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.pmd-report .pmd-title {
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  padding: 6px 0 4px;
}
.pmd-report .pmd-grp-section {
  margin-bottom: 8px;
}
.pmd-report .pmd-grp-name {
  font-size: 11px;
  font-weight: 700;
  padding: 4px 2px 3px;
}
.pmd-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
}
.pmd-report thead th {
  border: none;
  padding: 3px 4px 5px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.pmd-report thead th.num,
.pmd-report tbody td.num {
  text-align: right;
  padding-right: 8px;
}
.pmd-report thead th.ctr,
.pmd-report tbody td.ctr {
  text-align: center;
}
.pmd-report tbody td {
  border: none;
  padding: 2.5px 4px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}

@media print {
  @page {
    size: A4 landscape;
    margin: 10mm;
  }
  body * {
    visibility: hidden !important;
  }
  .pmd-no-print {
    display: none !important;
  }
  .pmd-report,
  .pmd-report * {
    visibility: visible !important;
  }
  .pmd-report {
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
  .pmd-report thead {
    display: table-header-group;
  }
  .pmd-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintMagDetail() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const printCollegeRef = useRef<HTMLInputElement>(null);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [dateFrom, setDateFrom] = useState<string>(getTodayIso);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);
  const [printCollegeName, setPrintCollegeName] = useState<string>("");

  const [report, setReport] = useState<MagDetailReportData | null>(null);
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

  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    setReport(null);
    setMsg({ text: "", type: "" });

    if (college !== "Select" && college !== "") {
      setPrintCollegeName(college);
    }
  };

  const handlePrint = async () => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (!printCollegeName.trim()) {
      setMsg({ text: "Enter College Name", type: "error" });
      printCollegeRef.current?.focus();
      return;
    }

    if (!dateFrom || !dateTo || dateFrom > dateTo) {
      setMsg({ text: "Select valid From and To dates", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const res = await reduxApiClient.get("print-mag-detail", {
        collegeName: selectedCollege,
        printCollegeName: printCollegeName.trim(),
        from: dateFrom,
        to: dateTo,
      });

      if (!res.success) {
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load periodicals detail report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as MagDetailReportData | undefined;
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
      console.error("Error loading periodicals detail report:", err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Network error loading periodicals detail report";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const grouped = useMemo<PeriodicityDetailGroup[]>(() => {
    if (!report || !Array.isArray(report.rows) || report.rows.length === 0) {
      return [];
    }

    const map = new Map<string, MagDetailRow[]>();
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
      .map(([periodicity, rows]) => ({
        periodicity,
        rows: rows.map((r) => ({ ...r, rowNum: counter++ })),
      }));
  }, [report]);

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="pmd-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Print Periodicals Detail</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Print Periodicals Detail
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print periodical subscription details by College Name and Subscription date range.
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
      <div className="pmd-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pmd-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                CollegeName
              </label>
              <div className="sm:col-span-9">
                <select
                  id="pmd-college"
                  value={selectedCollege}
                  onChange={(e) => handleCollegeChange(e.target.value)}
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
                htmlFor="pmd-from"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                From
              </label>
              <div className="sm:col-span-9 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-5">
                  <input
                    id="pmd-from"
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
                  htmlFor="pmd-to"
                  className="sm:col-span-2 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider sm:text-center"
                >
                  To
                </label>
                <div className="sm:col-span-5">
                  <input
                    id="pmd-to"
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
                htmlFor="pmd-print-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Print College Name
              </label>
              <div className="sm:col-span-9">
                <input
                  ref={printCollegeRef}
                  id="pmd-print-college"
                  type="text"
                  value={printCollegeName}
                  onChange={(e) => {
                    setPrintCollegeName(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  placeholder="College name to print on report header"
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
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

      {/* Printable Report Sheet (rptJouDetails equivalent) */}
      {report && grouped.length > 0 && (
        <div className="pmd-report">
          <div className="pmd-header-grid">
            <div className="pmd-dt-left">{printStamp.dateStr}</div>
            <div className="pmd-head">
              <h2>{report.printCollegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="pmd-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="pmd-title">Periodicals Detail</div>

          {grouped.map((grp) => (
            <div key={grp.periodicity || "__none__"} className="pmd-grp-section">
              <div className="pmd-grp-name">{grp.periodicity}</div>

              <table>
                <colgroup>
                  <col style={{ width: "6.5%" }} />
                  <col style={{ width: "21%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "9.5%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "10.5%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "7.5%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Frequency</th>
                    <th>Title</th>
                    <th>Source</th>
                    <th>Publisher</th>
                    <th>SubscriptionFrom</th>
                    <th>SubscriptionTo</th>
                    <th>SubscriptionNo</th>
                    <th className="ctr">NumberofCopies</th>
                    <th className="num">PricePerCopy</th>
                  </tr>
                </thead>
                <tbody>
                  {grp.rows.map((r) => (
                    <tr key={`${grp.periodicity}-${r.rowNum}`}>
                      <td className="num">{r.rowNum}</td>
                      <td>{r.Title || ""}</td>
                      <td>{r.Source || ""}</td>
                      <td>{r.Publisher || ""}</td>
                      <td>{r.SubscriptionFrom || ""}</td>
                      <td>{r.SubscriptionTo || ""}</td>
                      <td>{r.SubscriptionNo || ""}</td>
                      <td className="ctr">{r.NumberofCopies ?? ""}</td>
                      <td className="num">{formatPrice(r.PricePerCopy)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
