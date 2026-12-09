"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface FineReportRow {
  Title: string | null;
  Author: string | null;
  AccessionNo: string | number | null;
  DateOfIssue: string | null;
  LastReturnDate: string | null;
  DateOfFine: string | null;
  Fine: number | string | null;
}

interface FineReportData {
  collegeName: string;
  printCollegeName: string;
  idNo: string;
  name: string;
  address1: string;
  address2: string;
  totalRecords: number;
  totalFine: number;
  rows: FineReportRow[];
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
.pfr-report .pfr-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  margin-bottom: 6px;
}
.pfr-report .pfr-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.pfr-report .pfr-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.pfr-report .pfr-head {
  text-align: center;
}
.pfr-report .pfr-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.pfr-report .pfr-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.pfr-report .pfr-sub {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 10px;
  padding: 5px 4px;
  margin-top: 4px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.pfr-report .pfr-sub-left {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  justify-content: flex-start;
}
.pfr-report .pfr-sub-center {
  font-size: 13.5px;
  font-weight: 700;
  text-align: center;
  white-space: nowrap;
}
.pfr-report .pfr-sub-right {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 700;
  justify-content: flex-end;
}
.pfr-report .pfr-box {
  border: 1px solid #000000;
  padding: 1px 6px;
  min-width: 120px;
  min-height: 18px;
  font-size: 11px;
  font-weight: 700;
  text-align: left;
  background: #ffffff;
}
.pfr-report .pfr-box-name {
  min-width: 165px;
}
.pfr-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 10px;
  line-height: 1.3;
}
.pfr-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 4px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.pfr-report tbody td {
  border: none;
  padding: 2.5px 4px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.pfr-report .pfr-total-wrap {
  border-top: 1px solid #000000;
  padding-top: 8px;
  margin-top: 4px;
  display: flex;
  justify-content: flex-end;
  break-inside: avoid;
  page-break-inside: avoid;
}
.pfr-report .pfr-total-box {
  display: grid;
  grid-template-columns: auto 70px;
  align-items: center;
  gap: 10px;
  border-bottom: 1px solid #000000;
  padding: 2px 6px 4px 12px;
  font-size: 11px;
  font-weight: 700;
}
.pfr-report .pfr-total-val {
  text-align: left;
}

@media print {
  @page {
    size: A4 portrait;
    margin: 12mm;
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

export default function FrmPrintFineReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);
  const printCollegeRef = useRef<HTMLInputElement>(null);
  const idNoRef = useRef<HTMLInputElement>(null);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [idNo, setIdNo] = useState<string>("");
  const [printCollegeName, setPrintCollegeName] = useState<string>("");

  const [report, setReport] = useState<FineReportData | null>(null);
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

  const handleIdNoChange = (value: string) => {
    const digitsOnly = value.replace(/\D/g, "");
    setIdNo(digitsOnly);
    setReport(null);
    setMsg({ text: "", type: "" });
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

    if (!idNo.trim()) {
      setMsg({ text: "Enter IDNo.", type: "error" });
      idNoRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await reduxApiClient.get("print-fine-report", {
        collegeName: selectedCollege,
        idNo: idNo.trim(),
        printCollegeName: printCollegeName.trim(),
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load fine report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as FineReportData | undefined;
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
      console.error("Error loading fine report:", err);
      const errMsg = err instanceof Error ? err.message : "Network error loading fine report";
      setMsg({
        text: errMsg,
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
      <div className="pfr-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Fine Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Fine Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print individual ID-wise fine detail report from FineRegister.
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

      {/* Form Card */}
      <div className="pfr-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Fine Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pfr-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-8">
                <select
                  id="pfr-college"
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
                htmlFor="pfr-id-no"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Enter ID No.
              </label>
              <div className="sm:col-span-8">
                <input
                  ref={idNoRef}
                  id="pfr-id-no"
                  type="text"
                  inputMode="numeric"
                  value={idNo}
                  onChange={(e) => handleIdNoChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handlePrint();
                    }
                  }}
                  placeholder="Enter numeric ID No."
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="pfr-print-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Print College Name
              </label>
              <div className="sm:col-span-8">
                <input
                  ref={printCollegeRef}
                  id="pfr-print-college"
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

      {/* Printable Report Sheet (rptFineDetail equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="pfr-report">
          <div className="pfr-header-grid">
            <div className="pfr-dt-left">{printStamp.dateStr}</div>
            <div className="pfr-head">
              <h2>{report.printCollegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="pfr-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="pfr-sub">
            <div className="pfr-sub-left">
              <span>ID No.</span>
              <span className="pfr-box">{report.idNo}</span>
            </div>
            <div className="pfr-sub-center">Fine Detail</div>
            <div className="pfr-sub-right">
              <span>Name</span>
              <span className="pfr-box pfr-box-name">{report.name}</span>
            </div>
          </div>

          <table>
            <colgroup>
              <col style={{ width: "26%" }} />
              <col style={{ width: "21%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "7%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>Acc. No.</th>
                <th>Issue Date</th>
                <th>Last Date</th>
                <th>Return Date</th>
                <th>Fine</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.AccessionNo ?? ""}-${r.DateOfFine ?? ""}-${i}`}>
                  <td>{r.Title || ""}</td>
                  <td>{r.Author || ""}</td>
                  <td>{r.AccessionNo ?? ""}</td>
                  <td>{r.DateOfIssue || ""}</td>
                  <td>{r.LastReturnDate || ""}</td>
                  <td>{r.DateOfFine || ""}</td>
                  <td>{r.Fine ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pfr-total-wrap">
            <div className="pfr-total-box">
              <span>Total Fine :</span>
              <span className="pfr-total-val">{report.totalFine}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
