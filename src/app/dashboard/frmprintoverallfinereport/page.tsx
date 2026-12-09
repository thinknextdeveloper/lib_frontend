"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface OverallFineRow {
  IDNo: string | number;
  ClassRollNo: string | null;
  UniRollNo: string | null;
  StudentName: string | null;
  Course: string | null;
  Batch: string | number | null;
  Fine: number | string | null;
  UserID: string | null;
}

interface OverallFineReportData {
  collegeName: string;
  address1: string;
  address2: string;
  totalRecords: number;
  totalFine: number;
  rows: OverallFineRow[];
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
.oaf-report {
  background: #ffffff;
  color: #000000;
  max-width: 820px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.oaf-report .oaf-header-grid {
  display: grid;
  grid-template-columns: 95px 1fr 95px;
  align-items: start;
  gap: 8px;
  margin-bottom: 6px;
}
.oaf-report .oaf-dt-left {
  font-size: 11px;
  text-align: left;
  padding-top: 2px;
}
.oaf-report .oaf-dt-right {
  font-size: 11px;
  text-align: right;
  padding-top: 2px;
}
.oaf-report .oaf-head {
  text-align: center;
}
.oaf-report .oaf-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.oaf-report .oaf-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.oaf-report .oaf-sub {
  display: grid;
  grid-template-columns: 160px 1fr 160px;
  align-items: center;
  padding: 5px 0 6px;
  margin-top: 4px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.oaf-report .oaf-sub-left {
  font-size: 10.5px;
  font-weight: 700;
  text-align: left;
}
.oaf-report .oaf-sub-center {
  font-size: 13.5px;
  font-weight: 700;
  text-align: center;
}
.oaf-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
}
.oaf-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 4px 4px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.oaf-report tbody td {
  border: none;
  padding: 3px 4px;
  text-align: left;
  vertical-align: top;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.oaf-report tbody td.bold {
  font-weight: 700;
}
.oaf-report .oaf-total-row {
  display: grid;
  grid-template-columns: 11% 9% 11% 21% 22% 7% 8% 11%;
  border-top: 1px solid #000000;
  padding: 6px 0;
  font-size: 10.5px;
  font-weight: 700;
  break-inside: avoid;
  page-break-inside: avoid;
}
.oaf-report .oaf-total-label {
  grid-column: 1 / 7;
  text-align: right;
  padding: 0 12px 0 4px;
}
.oaf-report .oaf-total-val {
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
  .oaf-no-print {
    display: none !important;
  }
  .oaf-report,
  .oaf-report * {
    visibility: visible !important;
  }
  .oaf-report {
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
  .oaf-report thead {
    display: table-header-group;
  }
  .oaf-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintOverallFineReport() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [courses, setCourses] = useState<string[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const [batches, setBatches] = useState<string[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<string>("");

  const [betweenDates, setBetweenDates] = useState<boolean>(false);
  const [dateFrom, setDateFrom] = useState<string>(getTodayIso);
  const [dateTo, setDateTo] = useState<string>(getTodayIso);

  const [report, setReport] = useState<OverallFineReportData | null>(null);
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

  const loadBatches = async (college: string, course: string) => {
    if (!college || college === "Select" || !course) {
      setBatches([]);
      setSelectedBatch("");
      return;
    }

    try {
      const res = await reduxApiClient.get("print-overall-fine-report/batches", {
        collegeName: college,
        course,
      });
      const list: string[] =
        res.success && Array.isArray(res.data?.data) ? res.data.data : [];
      setBatches([...list, "All"]);
      setSelectedBatch("All");
    } catch (err) {
      console.error("Failed to load batches", err);
      setBatches(["All"]);
      setSelectedBatch("All");
    }
  };

  const handleCollegeChange = async (college: string) => {
    setSelectedCollege(college);
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!college || college === "Select") {
      setCourses([]);
      setSelectedCourse("");
      setBatches([]);
      setSelectedBatch("");
      return;
    }

    try {
      const res = await reduxApiClient.get("print-overall-fine-report/courses", {
        collegeName: college,
      });
      const list: string[] =
        res.success && Array.isArray(res.data?.data) ? res.data.data : [];
      setCourses([...list, "All"]);
      setSelectedCourse("All");
      await loadBatches(college, "All");
    } catch (err) {
      console.error("Failed to load courses", err);
      setCourses(["All"]);
      setSelectedCourse("All");
      await loadBatches(college, "All");
    }
  };

  const handleCourseChange = async (course: string) => {
    setSelectedCourse(course);
    setReport(null);
    setMsg({ text: "", type: "" });
    if (selectedCollege !== "Select" && course) {
      await loadBatches(selectedCollege, course);
    }
  };

  const handlePrint = async () => {
    setReport(null);
    setMsg({ text: "", type: "" });

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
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
        course: selectedCourse || "All",
        batch: selectedBatch || "All",
        betweenDates: String(betweenDates),
      };
      if (betweenDates) {
        params.from = dateFrom;
        params.to = dateTo;
      }

      const res = await reduxApiClient.get("print-overall-fine-report", params);
      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as OverallFineReportData | undefined;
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
      console.error("Error loading overall fine report:", err);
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
      <div className="oaf-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Over All Fine Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Over All Fine Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Print student-wise overall fine summary by College, Course, Batch, and optional Date range.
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
      <div className="oaf-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Over All Fine Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="oaf-college"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-9">
                <select
                  id="oaf-college"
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
                htmlFor="oaf-course"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Course
              </label>
              <div className="sm:col-span-9">
                <select
                  id="oaf-course"
                  value={selectedCourse}
                  onChange={(e) => handleCourseChange(e.target.value)}
                  disabled={courses.length === 0}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                >
                  {courses.length === 0 ? (
                    <option value=""></option>
                  ) : (
                    courses.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="oaf-batch"
                className="sm:col-span-3 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Batch
              </label>
              <div className="sm:col-span-9">
                <select
                  id="oaf-batch"
                  value={selectedBatch}
                  onChange={(e) => {
                    setSelectedBatch(e.target.value);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  disabled={batches.length === 0}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                >
                  {batches.length === 0 ? (
                    <option value=""></option>
                  ) : (
                    batches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <input
                id="oaf-between-dates"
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
                htmlFor="oaf-between-dates"
                className="text-sm font-semibold text-gray-800 dark:text-gray-200 cursor-pointer select-none"
              >
                Between Dates
              </label>
            </div>

            {betweenDates && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="grid grid-cols-12 gap-2 items-center">
                  <label
                    htmlFor="oaf-from"
                    className="col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300"
                  >
                    From
                  </label>
                  <div className="col-span-9">
                    <input
                      id="oaf-from"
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
                    htmlFor="oaf-to"
                    className="col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300"
                  >
                    To
                  </label>
                  <div className="col-span-9">
                    <input
                      id="oaf-to"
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

      {/* Printable Report Sheet (rptOverAllFineReport equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="oaf-report">
          <div className="oaf-header-grid">
            <div className="oaf-dt-left">{printStamp.dateStr}</div>
            <div className="oaf-head">
              <h2>{report.collegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="oaf-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="oaf-sub">
            <div className="oaf-sub-left">
              Total Record &nbsp;&nbsp;&nbsp;{report.totalRecords}
            </div>
            <div className="oaf-sub-center">Over All Fine Detail</div>
            <div />
          </div>

          <table>
            <colgroup>
              <col style={{ width: "11%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "21%" }} />
              <col style={{ width: "22%" }} />
              <col style={{ width: "7%" }} />
              <col style={{ width: "8%" }} />
              <col style={{ width: "11%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>IDNo</th>
                <th>ClassRollNo</th>
                <th>UniRollNo</th>
                <th>StudentName</th>
                <th>Course</th>
                <th>Batch</th>
                <th>Fine</th>
                <th>UserName</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.IDNo}-${r.UserID ?? ""}-${i}`}>
                  <td className="bold">{r.IDNo}</td>
                  <td>{r.ClassRollNo || ""}</td>
                  <td>{r.UniRollNo || ""}</td>
                  <td>{r.StudentName || ""}</td>
                  <td>{r.Course || ""}</td>
                  <td>{r.Batch ?? ""}</td>
                  <td>{r.Fine ?? 0}</td>
                  <td className="bold">{r.UserID || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="oaf-total-row">
            <div className="oaf-total-label">Total Fine :</div>
            <div className="oaf-total-val">{report.totalFine}</div>
          </div>
        </div>
      )}
    </div>
  );
}
