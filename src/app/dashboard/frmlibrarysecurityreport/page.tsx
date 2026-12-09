"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface SecurityRow {
  Date: string | null;
  IDNo: string | number;
  CollegeName: string | null;
  StudentName: string | null;
  Batch: string | number | null;
  Course: string | null;
  ClassRollNo: string | null;
  SecurityAmount: number | string | null;
  Status: string | null;
  UserName: string | number | null;
}

interface SecurityReportData {
  collegeName: string;
  status: "Received" | "Refund";
  address1: string;
  address2: string;
  totalRecords: number;
  totalAmount: number;
  rows: SecurityRow[];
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
.lsr-report {
  background: #ffffff;
  color: #000000;
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.lsr-report .lsr-top-dt {
  display: flex;
  justify-content: flex-start;
  gap: 24px;
  font-size: 11px;
  margin-bottom: 4px;
}
.lsr-report .lsr-head {
  text-align: center;
  margin-bottom: 10px;
}
.lsr-report .lsr-head h2 {
  margin: 0 0 3px;
  font-size: 19px;
  font-weight: 700;
}
.lsr-report .lsr-head p {
  margin: 2px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #111827;
}
.lsr-report .lsr-box {
  border: 1px solid #000000;
  padding: 6px 14px 8px;
  margin-bottom: 8px;
}
.lsr-report .lsr-box-title {
  text-align: center;
  font-size: 16px;
  font-weight: 700;
  margin-bottom: 4px;
}
.lsr-report .lsr-box-total {
  text-align: left;
  font-size: 11px;
  font-weight: 700;
}
.lsr-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
}
.lsr-report thead th {
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
  padding: 4px 4px;
  text-align: left;
  font-weight: 700;
  vertical-align: bottom;
}
.lsr-report tbody td {
  border: none;
  padding: 3.5px 4px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.lsr-report th.num,
.lsr-report td.num {
  text-align: right;
  padding-right: 8px;
}
.lsr-report th.ctr,
.lsr-report td.ctr {
  text-align: center;
}
.lsr-report tfoot td {
  padding-top: 8px;
  font-size: 10.5px;
  font-weight: 700;
}
.lsr-report tfoot td.amt-box {
  border-top: 1px solid #000000;
  border-bottom: 3px double #000000;
  padding: 3px 8px 3px 4px;
  text-align: right;
}

@media print {
  @page {
    size: A4 landscape;
    margin: 10mm;
  }
  body * {
    visibility: hidden !important;
  }
  .lsr-no-print {
    display: none !important;
  }
  .lsr-report,
  .lsr-report * {
    visibility: visible !important;
  }
  .lsr-report {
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
  .lsr-report thead {
    display: table-header-group;
  }
  .lsr-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmLibrarySecurityReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [report, setReport] = useState<SecurityReportData | null>(null);
  const [printStamp, setPrintStamp] = useState<{ dateStr: string; timeStr: string }>({
    dateStr: "",
    timeStr: "",
  });
  const [loadingStatus, setLoadingStatus] = useState<"Received" | "Refund" | null>(null);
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
        // Mirror FillCollege: auto-select if exactly 1 college, else "Select"
        setSelectedCollege(list.length === 1 ? list[0] : "Select");
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
          setSelectedCollege(user.collegeName);
        } else {
          setSelectedCollege("Select");
        }
      }
    }
    fetchColleges();
  }, [user]);

  const handleReport = async (status: "Received" | "Refund") => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Please select Collegename", type: "error" });
      return;
    }

    setLoadingStatus(status);
    try {
      const res = await reduxApiClient.get("library-security-report", {
        collegeName: selectedCollege,
        status,
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as SecurityReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        setMsg({ text: "No record found", type: "info" });
        return;
      }

      setPrintStamp(getPrintDateTime());
      setReport(payload);
      setTimeout(() => window.print(), 300);
    } catch (err: any) {
      console.error("Error loading library security report:", err);
      setMsg({
        text: err?.message || "Network error loading library security report",
        type: "error",
      });
    } finally {
      setLoadingStatus(null);
    }
  };

  const isBusy = loadingStatus !== null;

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="lsr-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Library Security Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Library Security Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print Received or Refund Library Security reports in Landscape format by College.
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

      {/* Display GroupBox Card */}
      <div className="lsr-no-print max-w-2xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <fieldset className="rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-5">
          <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
            Display
          </legend>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label
              htmlFor="lsr-college"
              className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
            >
              College Name
            </label>
            <div className="sm:col-span-9">
              <select
                id="lsr-college"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <button
              type="button"
              onClick={() => handleReport("Received")}
              disabled={isBusy}
              className="h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loadingStatus === "Received" ? "Loading..." : "Received Report"}
            </button>
            <button
              type="button"
              onClick={() => handleReport("Refund")}
              disabled={isBusy}
              className="h-10 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loadingStatus === "Refund" ? "Loading..." : "Refund Report"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={isBusy}
              className="h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </fieldset>
      </div>

      {/* Printable Landscape Report Sheet (cryLibrarySecurity equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="lsr-report">
          <div className="lsr-top-dt">
            <span>{printStamp.dateStr}</span>
            <span>{printStamp.timeStr}</span>
          </div>

          <div className="lsr-head">
            <h2>{report.collegeName}</h2>
            {report.address1 && <p>{report.address1}</p>}
            {report.address2 && <p>{report.address2}</p>}
          </div>

          <div className="lsr-box">
            <div className="lsr-box-title">Library Security Report</div>
            <div className="lsr-box-total">Total Records: &nbsp;{report.totalRecords}</div>
          </div>

          <table>
            <colgroup>
              <col style={{ width: "7.5%" }} />
              <col style={{ width: "9.5%" }} />
              <col style={{ width: "23%" }} />
              <col style={{ width: "13%" }} />
              <col style={{ width: "5.5%" }} />
              <col style={{ width: "8.5%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "7%" }} />
              <col style={{ width: "8%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>Date</th>
                <th>IDNo</th>
                <th>CollegeName</th>
                <th>StudentName</th>
                <th>Batch</th>
                <th>Course</th>
                <th>ClassRollNo</th>
                <th className="num">SecurityAmount</th>
                <th className="ctr">Status</th>
                <th>UserName</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.IDNo}-${r.Date}-${i}`}>
                  <td>{r.Date || ""}</td>
                  <td>{r.IDNo}</td>
                  <td>{r.CollegeName || ""}</td>
                  <td>{r.StudentName || ""}</td>
                  <td>{r.Batch ?? ""}</td>
                  <td>{r.Course || ""}</td>
                  <td>{r.ClassRollNo || ""}</td>
                  <td className="num">{r.SecurityAmount ?? 0}</td>
                  <td className="ctr">{r.Status || ""}</td>
                  <td>{r.UserName ?? ""}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={7} className="num">
                  Total Amount:
                </td>
                <td className="amt-box">{report.totalAmount}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
