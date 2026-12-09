"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface MagStockRow {
  Periodicity: string | null;
  Title: string | null;
  Source: string | null;
  Publisher: string | null;
  SubscriptionFrom: string | null;
  SubscriptionTo: string | null;
  Received: number | string | null;
}

interface MagStockReportData {
  collegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  totalReceived?: number;
  rows: MagStockRow[];
}

interface NumberedMagStockRow extends MagStockRow {
  rowNum: number;
}

interface PeriodicityStockGroup {
  periodicity: string;
  rows: NumberedMagStockRow[];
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
.pms-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.pms-report .pms-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  padding-bottom: 6px;
  border-bottom: 1.5px solid #000000;
}
.pms-report .pms-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.pms-report .pms-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.pms-report .pms-head {
  text-align: center;
}
.pms-report .pms-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.pms-report .pms-head p {
  margin: 1px 0 0;
  font-size: 10.5px;
  font-weight: 700;
  color: #000000;
}
.pms-report .pms-title {
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  padding: 6px 0 4px;
}
.pms-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
}
.pms-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 4px 4px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.pms-report tbody td {
  border: none;
  padding: 2.5px 4px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.pms-report tbody td.pms-num {
  text-align: left;
  padding-left: 4px;
}
.pms-report tbody td.pms-book-title {
  font-weight: 700;
  font-style: italic;
}
.pms-report tbody tr.pms-grp-hdr td {
  font-weight: 700;
  font-size: 10px;
  padding-top: 6px;
  padding-bottom: 2px;
}
.pms-report .pms-total-row {
  display: grid;
  grid-template-columns: 4.5% 22.5% 20% 20% 12.5% 11.5% 9%;
  border-top: 1px solid #000000;
  padding: 5px 0 2px;
  margin-top: 6px;
  font-size: 10.5px;
  font-weight: 700;
  break-inside: avoid;
  page-break-inside: avoid;
}
.pms-report .pms-total-label {
  grid-column: 1 / 7;
  text-align: right;
  padding: 0 10px 0 4px;
}
.pms-report .pms-total-val {
  grid-column: 7 / 8;
  text-align: left;
  padding: 0 4px;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  body * {
    visibility: hidden !important;
  }
  .pms-no-print {
    display: none !important;
  }
  .pms-report,
  .pms-report * {
    visibility: visible !important;
  }
  .pms-report {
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
  .pms-report thead {
    display: table-header-group;
  }
  .pms-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintPeriodicalMagStock() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  const [gridRows, setGridRows] = useState<MagStockRow[] | null>(null);
  const [report, setReport] = useState<MagStockReportData | null>(null);
  const [printStamp, setPrintStamp] = useState<{ dateStr: string; timeStr: string }>({
    dateStr: "",
    timeStr: "",
  });
  const [loadingMode, setLoadingMode] = useState<"show" | "print" | null>(null);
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

  const handleShow = async () => {
    setGridRows(null);
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoadingMode("show");
    try {
      const res = await reduxApiClient.get("print-periodical-mag-stock", {
        collegeName: selectedCollege,
        mode: "show",
      });

      if (!res.success) {
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load periodical stock",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as MagStockReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        setGridRows([]);
        setMsg({ text: "No Record Found", type: "info" });
        return;
      }

      setGridRows(payload.rows);
    } catch (err: unknown) {
      console.error("Error loading periodical stock:", err);
      const errMsg =
        err instanceof Error ? err.message : "Network error loading periodical stock";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setLoadingMode(null);
    }
  };

  const handlePrint = async () => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoadingMode("print");
    try {
      const res = await reduxApiClient.get("print-periodical-mag-stock", {
        collegeName: selectedCollege,
        mode: "print",
      });

      if (!res.success) {
        setMsg({
          text:
            res.error?.message ||
            res.data?.message ||
            "Failed to load periodical stock report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as MagStockReportData | undefined;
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
      console.error("Error loading periodical stock report:", err);
      const errMsg =
        err instanceof Error
          ? err.message
          : "Network error loading periodical stock report";
      setMsg({ text: errMsg, type: "error" });
    } finally {
      setLoadingMode(null);
    }
  };

  const grouped = useMemo<PeriodicityStockGroup[]>(() => {
    if (!report || !Array.isArray(report.rows) || report.rows.length === 0) {
      return [];
    }

    const map = new Map<string, MagStockRow[]>();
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

  const busy = loadingMode !== null;

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="pms-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Periodicals Summary</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Print Magazine Detail
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            View and print periodical stock and received issue summary from StockMagazine.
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
      <div className="pms-no-print max-w-4xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Periodicals Summary
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pms-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                CollegeName
              </label>
              <div className="sm:col-span-9">
                <select
                  id="pms-college"
                  value={selectedCollege}
                  onChange={(e) => {
                    setSelectedCollege(e.target.value);
                    setGridRows(null);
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
          </fieldset>

          <div className="w-full md:w-32 flex flex-row md:flex-col gap-2.5">
            <button
              type="button"
              onClick={handleShow}
              disabled={busy}
              className="flex-1 md:flex-none h-9 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loadingMode === "show" ? "Loading..." : "Show"}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              disabled={busy}
              className="flex-1 md:flex-none h-9 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loadingMode === "print" ? "Loading..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={busy}
              className="flex-1 md:flex-none h-9 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>

        {/* DataGridView Preview (dgvdetail equivalent) */}
        {gridRows !== null && (
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-[#1f2f55]">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-gray-100 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55]">
                  <th className="py-2.5 px-3 font-bold">Periodicity</th>
                  <th className="py-2.5 px-3 font-bold min-w-[150px]">Title</th>
                  <th className="py-2.5 px-3 font-bold min-w-[150px]">Source</th>
                  <th className="py-2.5 px-3 font-bold min-w-[150px]">Publisher</th>
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                    SubscriptionFrom
                  </th>
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">
                    SubscriptionTo
                  </th>
                  <th className="py-2.5 px-3 font-bold text-right">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1f2f55]">
                {gridRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-6 text-center text-gray-500 dark:text-gray-400"
                    >
                      No Record Found
                    </td>
                  </tr>
                ) : (
                  gridRows.map((r, i) => (
                    <tr
                      key={`${r.Periodicity ?? ""}-${r.Title ?? ""}-${i}`}
                      className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                    >
                      <td className="py-2 px-3 whitespace-nowrap">{r.Periodicity || ""}</td>
                      <td className="py-2 px-3 font-medium">{r.Title || ""}</td>
                      <td className="py-2 px-3">{r.Source || ""}</td>
                      <td className="py-2 px-3">{r.Publisher || ""}</td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {r.SubscriptionFrom || ""}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        {r.SubscriptionTo || ""}
                      </td>
                      <td className="py-2 px-3 text-right">{r.Received ?? ""}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Report Sheet (rptMagStocks equivalent) */}
      {report && grouped.length > 0 && (
        <div className="pms-report">
          <div className="pms-header-grid">
            <div className="pms-dt-left">{printStamp.dateStr}</div>
            <div className="pms-head">
              <h2>{report.collegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="pms-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="pms-title">Journal Summary</div>

          <table>
            <colgroup>
              <col style={{ width: "4.5%" }} />
              <col style={{ width: "22.5%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "12.5%" }} />
              <col style={{ width: "11.5%" }} />
              <col style={{ width: "9%" }} />
            </colgroup>
            <thead>
              <tr>
                <th />
                <th>Title</th>
                <th>Source</th>
                <th>Publisher</th>
                <th>Subscription From</th>
                <th>Subscription To</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {grouped.map((grp) => (
                <React.Fragment key={grp.periodicity || "__none__"}>
                  <tr className="pms-grp-hdr">
                    <td />
                    <td colSpan={6}>{grp.periodicity}</td>
                  </tr>

                  {grp.rows.map((r) => (
                    <tr key={`${grp.periodicity}-${r.rowNum}`}>
                      <td className="pms-num">{r.rowNum}</td>
                      <td className="pms-book-title">{r.Title || ""}</td>
                      <td>{r.Source || ""}</td>
                      <td>{r.Publisher || ""}</td>
                      <td>{r.SubscriptionFrom || ""}</td>
                      <td>{r.SubscriptionTo || ""}</td>
                      <td>{r.Received ?? ""}</td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>

          <div className="pms-total-row">
            <div className="pms-total-label">Total Received :</div>
            <div className="pms-total-val">
              {report.totalReceived ??
                report.rows.reduce((sum, r) => sum + (Number(r.Received) || 0), 0)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
