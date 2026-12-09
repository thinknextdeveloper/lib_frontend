"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface AuthorReportRow {
  Author: string | null;
  Title: string | null;
  Edition: string | null;
  Quantity: number;
}

interface AuthorReportData {
  collegeName: string;
  printCollegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  totalQuantity: number;
  rows: AuthorReportRow[];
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

const printCss = `
.par-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.par-report .par-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  margin-bottom: 6px;
}
.par-report .par-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.par-report .par-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.par-report .par-head {
  text-align: center;
}
.par-report .par-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.par-report .par-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.par-report .par-sub {
  display: grid;
  grid-template-columns: 180px 1fr 180px;
  align-items: center;
  padding: 5px 0 6px;
  margin-top: 4px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.par-report .par-sub-left {
  font-size: 10.5px;
  font-weight: 400;
  text-align: left;
}
.par-report .par-sub-center {
  font-size: 13.5px;
  font-weight: 700;
  text-align: center;
}
.par-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 10px;
  line-height: 1.3;
}
.par-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 5px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.par-report tbody td {
  border: none;
  padding: 2px 5px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.par-report .par-total-row {
  display: grid;
  grid-template-columns: 26% 46% 14% 14%;
  border-top: 1px solid #000000;
  padding: 6px 0;
  font-size: 10.5px;
  font-weight: 700;
  break-inside: avoid;
  page-break-inside: avoid;
}
.par-report .par-total-label {
  grid-column: 1 / 4;
  text-align: right;
  padding: 0 18px 0 5px;
}
.par-report .par-total-val {
  grid-column: 4 / 5;
  text-align: left;
  padding: 0 5px;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
  }
  body * {
    visibility: hidden !important;
  }
  .par-no-print {
    display: none !important;
  }
  .par-report,
  .par-report * {
    visibility: visible !important;
  }
  .par-report {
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
  .par-report thead {
    display: table-header-group;
  }
  .par-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintAuthor() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const printCollegeRef = useRef<HTMLInputElement>(null);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [printCollegeName, setPrintCollegeName] = useState<string>("");

  const [report, setReport] = useState<AuthorReportData | null>(null);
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
      const res = await reduxApiClient.get("print-author", {
        collegeName: selectedCollege,
        printCollegeName: printCollegeName.trim(),
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load Author Report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as AuthorReportData | undefined;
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
      console.error("Error loading Author Report:", err);
      setMsg({
        text: err?.message || "Network error loading Author Report",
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
      <div className="par-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Author Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Print Author Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print author-wise title, edition, and quantity summary from StockRegister.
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
      <div className="par-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <fieldset className="w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
          <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
            Author Report
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="par-college"
              className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              College Name
            </label>
            <div className="sm:col-span-8">
              <select
                id="par-college"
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
              htmlFor="par-print-college"
              className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              Print College Name
            </label>
            <div className="sm:col-span-8">
              <input
                ref={printCollegeRef}
                id="par-print-college"
                type="text"
                value={printCollegeName}
                onChange={(e) => setPrintCollegeName(e.target.value)}
                placeholder="College name to print on report header"
                className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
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

      {/* Printable Report Sheet (rptAuthor equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="par-report">
          <div className="par-header-grid">
            <div className="par-dt-left">{printStamp.dateStr}</div>
            <div className="par-head">
              <h2>{report.printCollegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="par-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="par-sub">
            <div className="par-sub-left">
              Total Record : &nbsp;&nbsp;&nbsp;&nbsp;{report.totalRecords}
            </div>
            <div className="par-sub-center">Author Report</div>
            <div />
          </div>

          <table>
            <colgroup>
              <col style={{ width: "26%" }} />
              <col style={{ width: "46%" }} />
              <col style={{ width: "14%" }} />
              <col style={{ width: "14%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Author</th>
                <th>Title</th>
                <th>Edition</th>
                <th>Quantity</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.Author ?? ""}-${r.Title ?? ""}-${r.Edition ?? ""}-${i}`}>
                  <td>{r.Author || ""}</td>
                  <td>{r.Title || ""}</td>
                  <td>{r.Edition || ""}</td>
                  <td>{r.Quantity ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="par-total-row">
            <div className="par-total-label">Total Quantity :</div>
            <div className="par-total-val">{report.totalQuantity}</div>
          </div>
        </div>
      )}
    </div>
  );
}
