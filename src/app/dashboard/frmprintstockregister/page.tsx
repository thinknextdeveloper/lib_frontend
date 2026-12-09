"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface StockRegisterRow {
  DateEntry: string | null;
  AccessionNo: string | number;
  Title: string | null;
  Author: string | null;
  Edition: string | null;
  Publisher: string | null;
  Source: string | null;
  BookNo: string | null;
  ClassNo: string | null;
  Price: string | number | null;
  NetPrice: string | number | null;
  BillNo: string | null;
  BillDate: string | null;
}

interface StockRegisterReportData {
  collegeName: string;
  printCollegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  totalPrice: number;
  totalNetPrice: number;
  rows: StockRegisterRow[];
}

const ORDER_BY_OPTIONS = [
  "Select",
  "AccessionNo",
  "DateEntry",
  "Title",
  "Author",
  "Publisher",
  "ClassNo",
  "Price",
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

const printCss = `
.psr-report {
  background: #ffffff;
  color: #000000;
  max-width: 1080px;
  margin: 0 auto;
  padding: 22px 26px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.psr-report .psr-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  margin-bottom: 6px;
}
.psr-report .psr-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.psr-report .psr-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.psr-report .psr-head {
  text-align: center;
}
.psr-report .psr-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.psr-report .psr-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.psr-report .psr-sub {
  display: grid;
  grid-template-columns: 180px 1fr 180px;
  align-items: center;
  padding: 5px 0 6px;
  margin-top: 4px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.psr-report .psr-sub-left {
  font-size: 10.5px;
  font-weight: 700;
  text-align: left;
}
.psr-report .psr-sub-center {
  font-size: 13.5px;
  font-weight: 700;
  text-align: center;
}
.psr-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9px;
  line-height: 1.3;
}
.psr-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 4px 4px;
  text-align: left;
  font-weight: 700;
  vertical-align: top;
  background: transparent;
}
.psr-report thead th.num {
  text-align: right;
  padding-right: 8px;
}
.psr-report tbody tr {
  border-bottom: 1px dashed #666666;
}
.psr-report tbody td {
  padding: 3.5px 4px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.psr-report tbody td.num {
  text-align: right;
  padding-right: 8px;
}
.psr-report .psr-cell-stack {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.psr-report .psr-total-wrap {
  border-top: 1.5px solid #000000;
  padding-top: 6px;
  margin-top: 2px;
  font-size: 10px;
  font-weight: 700;
  break-inside: avoid;
  page-break-inside: avoid;
}
.psr-report .psr-total-line {
  display: grid;
  grid-template-columns: 8% 8% 23% 6% 18% 11% 9% 17%;
  padding: 1.5px 0;
}
.psr-report .psr-total-label {
  grid-column: 1 / 7;
  text-align: right;
  padding-right: 12px;
}
.psr-report .psr-total-val {
  grid-column: 7 / 8;
  text-align: right;
  padding-right: 8px;
}

@media print {
  @page {
    size: A4 landscape;
    margin: 9mm;
  }
  body * {
    visibility: hidden !important;
  }
  .psr-no-print {
    display: none !important;
  }
  .psr-report,
  .psr-report * {
    visibility: visible !important;
  }
  .psr-report {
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
  .psr-report thead {
    display: table-header-group;
  }
  .psr-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintStockRegister() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const printCollegeRef = useRef<HTMLInputElement>(null);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [printAll, setPrintAll] = useState<boolean>(false);
  const [dateFrom, setDateFrom] = useState<string>(getTodayIso);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);
  const [printCollegeName, setPrintCollegeName] = useState<string>("");
  const [orderBy, setOrderBy] = useState<string>("Select");

  const [report, setReport] = useState<StockRegisterReportData | null>(null);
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

    if (!printCollegeName.trim()) {
      setMsg({ text: "Enter College Name", type: "error" });
      printCollegeRef.current?.focus();
      return;
    }

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select CollegeName", type: "error" });
      return;
    }

    if (!printAll && (!dateFrom || !dateTo || dateFrom > dateTo)) {
      setMsg({ text: "Select valid From and To dates", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const params: Record<string, string> = {
        collegeName: selectedCollege,
        printCollegeName: printCollegeName.trim(),
        printAll: String(printAll),
        orderBy,
      };
      if (!printAll) {
        params.from = dateFrom;
        params.to = dateTo;
      }

      const res = await reduxApiClient.get("print-stock-register", params);
      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load Stock Register report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as StockRegisterReportData | undefined;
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
      console.error("Error loading Stock Register report:", err);
      setMsg({
        text: err?.message || "Network error loading Stock Register report",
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
      <div className="psr-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Stock Register</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Print Stock Register
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print detailed Stock Register report in Landscape layout by date range or all records.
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

      {/* Form Card matching screenshots */}
      <div className="psr-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Stock Register
            </legend>

            {/* College Name */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="psr-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-8">
                <select
                  id="psr-college"
                  value={selectedCollege}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedCollege(val);
                    if (val !== "Select" && val !== "") {
                      setPrintCollegeName(val);
                    }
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

            {/* Print All checkbox + Date From / To when unchecked */}
            <div className="space-y-3">
              <div className="sm:pl-[33.333%] flex items-center gap-2.5">
                <input
                  id="psr-print-all"
                  type="checkbox"
                  checked={printAll}
                  onChange={(e) => {
                    setPrintAll(e.target.checked);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
                <label
                  htmlFor="psr-print-all"
                  className="text-sm font-semibold text-gray-800 dark:text-gray-200 cursor-pointer select-none"
                >
                  Print All
                </label>
              </div>

              {!printAll && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                  <span className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    Date
                  </span>
                  <div className="sm:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="psr-from"
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 w-9"
                      >
                        From
                      </label>
                      <input
                        id="psr-from"
                        type="date"
                        value={dateFrom}
                        onChange={(e) => {
                          setDateFrom(e.target.value);
                          setReport(null);
                          setMsg({ text: "", type: "" });
                        }}
                        className="flex-1 min-w-0 h-10 px-2.5 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="psr-to"
                        className="text-xs font-semibold text-gray-600 dark:text-gray-300 w-6"
                      >
                        To
                      </label>
                      <input
                        id="psr-to"
                        type="date"
                        value={dateTo}
                        onChange={(e) => {
                          setDateTo(e.target.value);
                          setReport(null);
                          setMsg({ text: "", type: "" });
                        }}
                        className="flex-1 min-w-0 h-10 px-2.5 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Print College Name */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="psr-print-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Print College Name
              </label>
              <div className="sm:col-span-8">
                <input
                  ref={printCollegeRef}
                  id="psr-print-college"
                  type="text"
                  value={printCollegeName}
                  onChange={(e) => setPrintCollegeName(e.target.value)}
                  placeholder="College name to print on report header"
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Order By */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="psr-orderby"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Order By
              </label>
              <div className="sm:col-span-8">
                <select
                  id="psr-orderby"
                  value={orderBy}
                  onChange={(e) => {
                    setOrderBy(e.target.value);
                    setReport(null);
                  }}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {ORDER_BY_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          <div className="w-full md:w-32 flex flex-row md:flex-col gap-3 pt-1">
            <button
              type="button"
              onClick={handlePrint}
              disabled={loading}
              className="flex-1 md:flex-none h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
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

      {/* Printable Landscape Report Sheet (rptStockRegister equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="psr-report">
          <div className="psr-header-grid">
            <div className="psr-dt-left">{printStamp.dateStr}</div>
            <div className="psr-head">
              <h2>{report.printCollegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="psr-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="psr-sub">
            <div className="psr-sub-left">
              Total Records : &nbsp;&nbsp;{report.totalRecords}
            </div>
            <div className="psr-sub-center">Stock Register Report</div>
            <div />
          </div>

          <table>
            <colgroup>
              <col style={{ width: "8%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "23%" }} />
              <col style={{ width: "6%" }} />
              <col style={{ width: "18%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "17%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Date Entry</th>
                <th>Accession No.</th>
                <th>
                  <div className="psr-cell-stack">
                    <span>Title</span>
                    <span>Author</span>
                  </div>
                </th>
                <th>Edition</th>
                <th>
                  <div className="psr-cell-stack">
                    <span>Publisher</span>
                    <span>Source</span>
                  </div>
                </th>
                <th>
                  <div className="psr-cell-stack">
                    <span>Class No.</span>
                    <span>Book No.</span>
                  </div>
                </th>
                <th className="num">
                  <div className="psr-cell-stack">
                    <span>Price</span>
                    <span>Net Price</span>
                  </div>
                </th>
                <th>
                  <div className="psr-cell-stack">
                    <span>Bill No.</span>
                    <span>Bill Date</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.AccessionNo}-${i}`}>
                  <td>{r.DateEntry || ""}</td>
                  <td className="num">{r.AccessionNo}</td>
                  <td>
                    <div className="psr-cell-stack">
                      <span>{r.Title || ""}</span>
                      <span>{r.Author || ""}</span>
                    </div>
                  </td>
                  <td>{r.Edition || ""}</td>
                  <td>
                    <div className="psr-cell-stack">
                      <span>{r.Publisher || ""}</span>
                      <span>{r.Source || ""}</span>
                    </div>
                  </td>
                  <td>
                    <div className="psr-cell-stack">
                      <span>{r.ClassNo || ""}</span>
                      <span>{r.BookNo || ""}</span>
                    </div>
                  </td>
                  <td className="num">
                    <div className="psr-cell-stack">
                      <span>{r.Price ?? ""}</span>
                      <span>{r.NetPrice ?? ""}</span>
                    </div>
                  </td>
                  <td>
                    <div className="psr-cell-stack">
                      <span>{r.BillNo || ""}</span>
                      <span>{r.BillDate ? r.BillDate.trim() : ""}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="psr-total-wrap">
            <div className="psr-total-line">
              <div className="psr-total-label">Total Price :</div>
              <div className="psr-total-val">{report.totalPrice}</div>
            </div>
            <div className="psr-total-line">
              <div className="psr-total-label">Total Net Price :</div>
              <div className="psr-total-val">{report.totalNetPrice}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
