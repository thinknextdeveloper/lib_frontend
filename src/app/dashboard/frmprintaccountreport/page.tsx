"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface AccountIssueRow {
  WhomIssued: string | null;
  Discipline: string | null;
  Author: string | null;
  Title: string | null;
  IDNo: string | number;
  IssueDate: string | null;
  AccessionNo: string | number;
  LastReturnDate: string | null;
}

interface AccountReportData {
  collegeName: string;
  idNo: string;
  name: string;
  discipline: string;
  address1: string;
  address2: string;
  totalRecords: number;
  rows: AccountIssueRow[];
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
  margin-bottom: 8px;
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
.par-report .par-meta-bar {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 12px;
  padding: 6px 0;
  margin-top: 4px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
  font-size: 11px;
}
.par-report .par-meta-left {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.par-report .par-meta-pair {
  display: grid;
  grid-template-columns: 78px 1fr;
  gap: 6px;
}
.par-report .par-meta-label {
  font-weight: 700;
}
.par-report .par-meta-center {
  font-size: 14px;
  font-weight: 700;
  text-align: center;
}
.par-report .par-meta-right {
  display: flex;
  justify-content: flex-end;
  align-self: end;
  gap: 10px;
}
.par-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 10.5px;
  line-height: 1.3;
}
.par-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 6px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.par-report tbody td {
  border: none;
  padding: 4px 6px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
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

export default function FrmPrintAccountReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [idNo, setIdNo] = useState<string>("");

  const [report, setReport] = useState<AccountReportData | null>(null);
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

  const handleDisplayReport = async () => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoading(true);
    try {
      const res = await reduxApiClient.get("print-account-report", {
        collegeName: selectedCollege,
        idNo: idNo.trim(),
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load account report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as AccountReportData | undefined;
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
      console.error("Error loading account report:", err);
      setMsg({
        text: err?.message || "Network error loading account report",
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
            <span>Account Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Account Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Display and print issued books account details by College Name and ID No.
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
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Account Report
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
                htmlFor="par-idno"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Enter ID No.
              </label>
              <div className="sm:col-span-8">
                <input
                  id="par-idno"
                  type="text"
                  value={idNo}
                  onChange={(e) => {
                    setIdNo(e.target.value);
                    setMsg({ text: "", type: "" });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (selectedCollege !== "Select") {
                        handleDisplayReport();
                      }
                    }
                  }}
                  placeholder="Enter ID No. and press Enter"
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </fieldset>

          <div className="w-full md:w-36 flex flex-row md:flex-col gap-3">
            <button
              type="button"
              onClick={handleDisplayReport}
              disabled={loading}
              className="flex-1 md:flex-none h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              {loading ? "Loading..." : "Display Report"}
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

      {/* Printable Report Sheet (rptAccountReport equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="par-report">
          <div className="par-header-grid">
            <div className="par-dt-left">{printStamp.dateStr}</div>
            <div className="par-head">
              <h2>{report.collegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="par-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="par-meta-bar">
            <div className="par-meta-left">
              <div className="par-meta-pair">
                <span className="par-meta-label">ID No</span>
                <span>{report.idNo}</span>
              </div>
              <div className="par-meta-pair">
                <span className="par-meta-label">Discipline</span>
                <span>{report.discipline}</span>
              </div>
            </div>

            <div className="par-meta-center">Account Details</div>

            <div className="par-meta-right">
              <span className="par-meta-label">Name</span>
              <span>{report.name}</span>
            </div>
          </div>

          <table>
            <colgroup>
              <col style={{ width: "13%" }} />
              <col style={{ width: "15%" }} />
              <col style={{ width: "34%" }} />
              <col style={{ width: "22%" }} />
              <col style={{ width: "16%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>IssueDate</th>
                <th>Accession No.</th>
                <th>Title</th>
                <th>Author</th>
                <th>Last Return Date</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.AccessionNo}-${i}`}>
                  <td>{r.IssueDate || ""}</td>
                  <td>{r.AccessionNo}</td>
                  <td>{r.Title || ""}</td>
                  <td>{r.Author || ""}</td>
                  <td>{r.LastReturnDate || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
