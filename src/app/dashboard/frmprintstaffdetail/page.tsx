"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface StaffDetailRow {
  CollegeName: string | null;
  IDNo: string | number | null;
  Name: string | null;
  Designation: string | null;
  Department: string | null;
  PermanentAddress: string | null;
  ContactNo: string | null;
  MobileNo: string | null;
}

interface StaffDetailReportData {
  collegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  rows: StaffDetailRow[];
}

const printCss = `
.psd-report {
  background: #ffffff;
  color: #000000;
  max-width: 1080px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.psd-report .psd-head {
  text-align: center;
  margin-bottom: 6px;
}
.psd-report .psd-head h2 {
  margin: 0 0 2px;
  font-size: 19px;
  font-weight: 700;
}
.psd-report .psd-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.psd-report .psd-sub {
  display: grid;
  grid-template-columns: 180px 1fr 180px;
  align-items: center;
  padding: 5px 4px;
  margin-top: 6px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.psd-report .psd-sub-left {
  font-size: 10.5px;
  font-weight: 400;
  text-align: left;
  padding-left: 14px;
}
.psd-report .psd-sub-center {
  font-size: 13px;
  font-weight: 700;
  text-align: center;
}
.psd-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 10px;
  line-height: 1.3;
}
.psd-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 5px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.psd-report tbody td {
  border: none;
  padding: 2.5px 5px;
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
  .psd-no-print {
    display: none !important;
  }
  .psd-report,
  .psd-report * {
    visibility: visible !important;
  }
  .psd-report {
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
  .psd-report thead {
    display: table-header-group;
  }
  .psd-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintStaffDetail() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [report, setReport] = useState<StaffDetailReportData | null>(null);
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

    setLoading(true);
    try {
      const res = await reduxApiClient.get("print-staff-detail", {
        collegeName: selectedCollege,
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load staff detail report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as StaffDetailReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        setMsg({ text: "No record found for Print", type: "info" });
        return;
      }

      setReport(payload);
      setTimeout(() => window.print(), 300);
    } catch (err: any) {
      console.error("Error loading staff detail report:", err);
      setMsg({
        text: err?.message || "Network error loading staff detail report",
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
      <div className="psd-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Staff Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Staff Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print college-wise faculty and staff detail report in Landscape layout.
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
      <div className="psd-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Faculty Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="psd-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-8">
                <select
                  id="psd-college"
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
          </fieldset>

          <div className="w-full md:w-36 flex flex-row md:flex-col gap-3">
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

      {/* Printable Report Sheet (rptStaffDetail equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="psd-report">
          <div className="psd-head">
            <h2>{report.collegeName}</h2>
            {report.address1 && <p>{report.address1}</p>}
            {report.address2 && <p>{report.address2}</p>}
          </div>

          <div className="psd-sub">
            <div className="psd-sub-left">Total Records :{report.totalRecords}</div>
            <div className="psd-sub-center">Staff Report</div>
            <div />
          </div>

          <table>
            <colgroup>
              <col style={{ width: "8%" }} />
              <col style={{ width: "15%" }} />
              <col style={{ width: "14%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "32%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "10%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>ID No.</th>
                <th>Name</th>
                <th>Designation</th>
                <th>Department</th>
                <th>Permanent Address</th>
                <th>Contact No.</th>
                <th>Mobile No.</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.IDNo ?? ""}-${i}`}>
                  <td>{r.IDNo ?? ""}</td>
                  <td>{r.Name ?? ""}</td>
                  <td>{r.Designation ?? ""}</td>
                  <td>{r.Department ?? ""}</td>
                  <td>{r.PermanentAddress ?? ""}</td>
                  <td>{r.ContactNo ?? ""}</td>
                  <td>{r.MobileNo ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
