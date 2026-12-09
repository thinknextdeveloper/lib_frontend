"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface AllUsersFineRow {
  Userid: string;
  Fine: number;
}

interface AllUsersFineReportData {
  collegeName: string;
  address1: string;
  address2: string;
  dateFrom: string;
  dateTo: string;
  totalRecords: number;
  totalFine: number;
  rows: AllUsersFineRow[];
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

const printCss = `
.aufr-report {
  background: #ffffff;
  color: #000000;
  max-width: 780px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.aufr-report .aufr-header-grid {
  display: grid;
  grid-template-columns: 100px 1fr 100px;
  align-items: start;
  gap: 8px;
  margin-bottom: 8px;
}
.aufr-report .aufr-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.aufr-report .aufr-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.aufr-report .aufr-head {
  text-align: center;
}
.aufr-report .aufr-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.aufr-report .aufr-head p {
  margin: 1px 0 0;
  font-size: 11.5px;
  font-weight: 700;
  color: #000000;
}
.aufr-report .aufr-sub {
  display: grid;
  grid-template-columns: 160px 1fr 160px;
  align-items: center;
  padding: 6px 0;
  margin: 6px 0 4px;
  border-top: 1px solid #000000;
  border-bottom: 1px solid #000000;
}
.aufr-report .aufr-sub-left {
  font-size: 11px;
  font-weight: 700;
  text-align: left;
  padding-left: 24px;
}
.aufr-report .aufr-sub-center {
  font-size: 14px;
  font-weight: 700;
  text-align: center;
}
.aufr-report .aufr-sub-right {
  font-size: 10.5px;
  font-weight: 600;
  text-align: right;
}
.aufr-report .aufr-table-wrap {
  width: 310px;
  margin: 2px auto 0;
}
.aufr-report table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
  line-height: 1.35;
}
.aufr-report thead th {
  border-bottom: 1px solid #000000;
  padding: 4px 6px 4px 0;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.aufr-report tbody td {
  border: none;
  padding: 1.5px 6px 1.5px 0;
  text-align: left;
}
.aufr-report th.num,
.aufr-report td.num {
  text-align: right;
  padding-right: 12px;
}
.aufr-report tfoot td {
  border: none;
  padding: 4px 6px 2px 0;
  font-weight: 700;
  font-size: 11.5px;
  background: transparent;
}
.aufr-report tfoot td.num {
  padding-right: 12px;
  text-align: right;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }
  body * {
    visibility: hidden !important;
  }
  .aufr-no-print {
    display: none !important;
  }
  .aufr-report,
  .aufr-report * {
    visibility: visible !important;
  }
  .aufr-report {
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
  .aufr-report thead {
    display: table-header-group;
  }
  .aufr-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmAllUsersFineReceiveReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [betweenDates, setBetweenDates] = useState<boolean>(false);
  const [dateFrom, setDateFrom] = useState<string>(getTodayIso);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);

  const [report, setReport] = useState<AllUsersFineReportData | null>(null);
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

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select the College Name", type: "error" });
      return;
    }

    if (betweenDates && (!dateFrom || !dateTo || dateFrom > dateTo)) {
      setMsg({ text: "Select valid From and To dates", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const params: Record<string, string> = {
        collegeName: selectedCollege,
        betweenDates: String(betweenDates),
      };
      if (betweenDates) {
        params.from = dateFrom;
        params.to = dateTo;
      }

      const res = await reduxApiClient.get("all-users-fine-receive-report", params);
      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as AllUsersFineReportData | undefined;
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
      console.error("Error loading all users fine receive report:", err);
      setMsg({
        text: err?.message || "Network error loading report",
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
      <div className="aufr-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>All User&apos;s Fine Receive Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            All User&apos;s Fine Receive Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            View and print total fine received grouped by User ID from FineReceived.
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
      <div className="aufr-no-print max-w-xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <fieldset className="rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
          <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
            All User&apos;s Fine Receive Report
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="aufr-college"
              className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              College Name
            </label>
            <div className="sm:col-span-8">
              <select
                id="aufr-college"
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

          <div className="flex items-center gap-2.5 pt-1">
            <input
              id="aufr-between-dates"
              type="checkbox"
              checked={betweenDates}
              onChange={(e) => {
                setBetweenDates(e.target.checked);
                setReport(null);
                setMsg({ text: "", type: "" });
              }}
              className="w-4 h-4 accent-blue-600 cursor-pointer"
            />
            <label
              htmlFor="aufr-between-dates"
              className="text-sm font-semibold text-gray-800 dark:text-gray-200 cursor-pointer select-none"
            >
              Between Dates
            </label>
          </div>

          {betweenDates && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="grid grid-cols-12 gap-2 items-center">
                <label
                  htmlFor="aufr-from"
                  className="col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  From
                </label>
                <div className="col-span-9">
                  <input
                    id="aufr-from"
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
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <label
                  htmlFor="aufr-to"
                  className="col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300"
                >
                  To
                </label>
                <div className="col-span-9">
                  <input
                    id="aufr-to"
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
          )}

          <div className="flex items-center justify-center gap-4 pt-3">
            <button
              type="button"
              onClick={handlePrint}
              disabled={loading}
              className="w-32 h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loading ? "Loading..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={loading}
              className="w-32 h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </fieldset>
      </div>

      {/* Printable Report Sheet (CryAllUsersFineReceiveReport equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="aufr-report">
          <div className="aufr-header-grid">
            <div className="aufr-dt-left">{printStamp.dateStr}</div>
            <div className="aufr-head">
              <h2>{report.collegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="aufr-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="aufr-sub">
            <div className="aufr-sub-left">
              Total Record &nbsp;&nbsp;{report.totalRecords}
            </div>
            <div className="aufr-sub-center">
              All User&apos;s Fine Receive Detail
            </div>
            <div className="aufr-sub-right" />
          </div>

          <div className="aufr-table-wrap">
            <table>
              <colgroup>
                <col style={{ width: "45%" }} />
                <col style={{ width: "55%" }} />
              </colgroup>
              <thead>
                <tr>
                  <th>Userid</th>
                  <th className="num">Fine Receive</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.map((r, i) => (
                  <tr key={`${r.Userid}-${i}`}>
                    <td>{r.Userid}</td>
                    <td className="num">{r.Fine.toLocaleString("en-US")}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td style={{ textAlign: "right", paddingRight: "10px" }}>
                    Total:
                  </td>
                  <td className="num">{report.totalFine}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
