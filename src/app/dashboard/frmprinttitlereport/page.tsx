"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface TitleReportRow {
  Author: string | null;
  Title: string | null;
  Edition: string | null;
  SubTitle: string | null;
  Quantity: number;
}

interface TitleReportData {
  collegeName: string;
  printCollegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  totalQuantity: number;
  rows: TitleReportRow[];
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
.trp-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.trp-report .trp-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  margin-bottom: 8px;
}
.trp-report .trp-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.trp-report .trp-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.trp-report .trp-head {
  text-align: center;
}
.trp-report .trp-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.trp-report .trp-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.trp-report .trp-sub {
  display: grid;
  grid-template-columns: 180px 1fr 180px;
  align-items: center;
  padding: 5px 0 6px;
  margin-top: 4px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.trp-report .trp-sub-left {
  font-size: 10.5px;
  font-weight: 700;
  text-align: left;
}
.trp-report .trp-sub-center {
  font-size: 13.5px;
  font-weight: 700;
  text-align: center;
}
.trp-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 10px;
  line-height: 1.3;
}
.trp-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 5px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.trp-report tbody td {
  border: none;
  padding: 2px 5px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.trp-report .trp-total-row {
  display: grid;
  grid-template-columns: 32% 26% 20% 10% 12%;
  border-top: 1px solid #000000;
  padding: 6px 0;
  font-size: 10.5px;
  font-weight: 700;
  break-inside: avoid;
  page-break-inside: avoid;
}
.trp-report .trp-total-label {
  grid-column: 1 / 5;
  text-align: right;
  padding: 0 14px 0 5px;
}
.trp-report .trp-total-val {
  grid-column: 5 / 6;
  text-align: left;
  padding: 0 5px;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 10mm;
  }
  body * {
    visibility: hidden !important;
  }
  .trp-no-print {
    display: none !important;
  }
  .trp-report,
  .trp-report * {
    visibility: visible !important;
  }
  .trp-report {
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
  .trp-report thead {
    display: table-header-group;
  }
  .trp-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintTitleReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const printCollegeRef = useRef<HTMLInputElement>(null);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [printCollegeName, setPrintCollegeName] = useState<string>("");

  const [report, setReport] = useState<TitleReportData | null>(null);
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
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    if (!printCollegeName.trim()) {
      setMsg({ text: "Enter College Name", type: "error" });
      printCollegeRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await reduxApiClient.get("print-title-report", {
        collegeName: selectedCollege,
        printCollegeName: printCollegeName.trim(),
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load Title report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as TitleReportData | undefined;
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
      console.error("Error loading Title report:", err);
      setMsg({
        text: err?.message || "Network error loading Title report",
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
      <div className="trp-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Title Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Print Title Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print title-wise book summary (Title, Author, SubTitle, Edition, Quantity) from StockRegister.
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
      <div className="trp-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Print Title Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="trp-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-8">
                <select
                  id="trp-college"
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

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="trp-print-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Print College Name
              </label>
              <div className="sm:col-span-8">
                <input
                  ref={printCollegeRef}
                  id="trp-print-college"
                  type="text"
                  value={printCollegeName}
                  onChange={(e) => setPrintCollegeName(e.target.value)}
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

      {/* Printable Report Sheet (rptTitleReport equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="trp-report">
          <div className="trp-header-grid">
            <div className="trp-dt-left">{printStamp.dateStr}</div>
            <div className="trp-head">
              <h2>{report.printCollegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="trp-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="trp-sub">
            <div className="trp-sub-left">
              Total Record : &nbsp;&nbsp;&nbsp;{report.totalRecords}
            </div>
            <div className="trp-sub-center">Title Report</div>
            <div />
          </div>

          <table>
            <colgroup>
              <col style={{ width: "32%" }} />
              <col style={{ width: "26%" }} />
              <col style={{ width: "20%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "12%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>SubTitle</th>
                <th>Edition</th>
                <th>Quantity</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.Title ?? ""}-${r.Author ?? ""}-${i}`}>
                  <td>{r.Title || ""}</td>
                  <td>{r.Author || ""}</td>
                  <td>{r.SubTitle || ""}</td>
                  <td>{r.Edition || ""}</td>
                  <td>{r.Quantity ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="trp-total-row">
            <div className="trp-total-label">Total Quantity:</div>
            <div className="trp-total-val">{report.totalQuantity}</div>
          </div>
        </div>
      )}
    </div>
  );
}
