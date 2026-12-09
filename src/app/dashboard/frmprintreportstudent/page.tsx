"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface StudentDetailRow {
  CollegeName: string | null;
  IDNo: string | number | null;
  StudentName: string | null;
  Course: string | null;
  Batch: string | number | null;
  FatherName: string | null;
  PermanentAddress: string | null;
  PhoneNo: string | null;
  StudentMobileNo: string | null;
  FatherMobileNo: string | null;
  MotherMobileNo: string | null;
}

interface StudentDetailReportData {
  collegeName: string;
  course: string;
  batch: string;
  address1: string;
  address2: string;
  totalRecords: number;
  rows: StudentDetailRow[];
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
.prs-report {
  background: #ffffff;
  color: #000000;
  max-width: 1120px;
  margin: 0 auto;
  padding: 24px 28px;
  border-radius: 8px;
  border: 1px solid #d1d5db;
  font-family: Arial, Helvetica, sans-serif;
}
.prs-report .prs-header-grid {
  display: grid;
  grid-template-columns: 100px 1fr 100px;
  align-items: start;
  gap: 8px;
  margin-bottom: 6px;
}
.prs-report .prs-dt-left {
  font-size: 10.5px;
  text-align: left;
  padding-top: 2px;
}
.prs-report .prs-dt-right {
  font-size: 10.5px;
  text-align: right;
  padding-top: 2px;
}
.prs-report .prs-head {
  text-align: center;
}
.prs-report .prs-head h2 {
  margin: 0 0 2px;
  font-size: 18px;
  font-weight: 700;
}
.prs-report .prs-head p {
  margin: 1px 0 0;
  font-size: 11px;
  font-weight: 700;
  color: #000000;
}
.prs-report .prs-sub {
  display: grid;
  grid-template-columns: 180px 1fr 180px;
  align-items: center;
  padding: 5px 4px;
  margin-top: 6px;
  border-top: 1.5px solid #000000;
  border-bottom: 1.5px solid #000000;
}
.prs-report .prs-sub-left {
  font-size: 10.5px;
  font-weight: 400;
  text-align: left;
  padding-left: 8px;
}
.prs-report .prs-sub-center {
  font-size: 13px;
  font-weight: 700;
  text-align: center;
}
.prs-report table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 9.5px;
  line-height: 1.3;
}
.prs-report thead th {
  border-bottom: 1.5px solid #000000;
  padding: 5px 4px;
  text-align: left;
  font-weight: 700;
  background: transparent;
}
.prs-report tbody td {
  border: none;
  padding: 2.5px 4px;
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
  .prs-no-print {
    display: none !important;
  }
  .prs-report,
  .prs-report * {
    visibility: visible !important;
  }
  .prs-report {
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
  .prs-report thead {
    display: table-header-group;
  }
  .prs-report tr {
    page-break-inside: avoid;
  }
}
`;

export default function FrmPrintReportStudent() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  const [courses, setCourses] = useState<string[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("Select");
  const [loadingCourses, setLoadingCourses] = useState<boolean>(false);

  const [batches, setBatches] = useState<string[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<string>("Select");
  const [loadingBatches, setLoadingBatches] = useState<boolean>(false);

  const [gridRows, setGridRows] = useState<StudentDetailRow[] | null>(null);
  const [report, setReport] = useState<StudentDetailReportData | null>(null);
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

  const loadCoursesForCollege = async (college: string) => {
    if (!college || college === "Select") {
      setCourses([]);
      setSelectedCourse("Select");
      setBatches([]);
      setSelectedBatch("Select");
      return;
    }

    setLoadingCourses(true);
    try {
      const res = await reduxApiClient.get("print-report-student/courses", {
        collegeName: college,
      });
      if (res.success && Array.isArray(res.data?.data)) {
        setCourses(res.data.data);
      } else {
        setCourses([]);
      }
      setSelectedCourse("Select");
      setBatches([]);
      setSelectedBatch("Select");
    } catch (err) {
      console.error("Failed to load courses", err);
      setCourses([]);
      setSelectedCourse("Select");
      setBatches([]);
      setSelectedBatch("Select");
    } finally {
      setLoadingCourses(false);
    }
  };

  const loadBatchesForCourse = async (college: string, course: string) => {
    if (!college || college === "Select" || !course || course === "Select") {
      setBatches([]);
      setSelectedBatch("Select");
      return;
    }

    setLoadingBatches(true);
    try {
      const res = await reduxApiClient.get("print-report-student/batches", {
        collegeName: college,
        course,
      });
      if (res.success && Array.isArray(res.data?.data)) {
        setBatches(res.data.data);
      } else {
        setBatches([]);
      }
      setSelectedBatch("Select");
    } catch (err) {
      console.error("Failed to load batches", err);
      setBatches([]);
      setSelectedBatch("Select");
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleCollegeChange = (college: string) => {
    setSelectedCollege(college);
    setGridRows(null);
    setReport(null);
    setMsg({ text: "", type: "" });
    loadCoursesForCollege(college);
  };

  const handleCourseChange = (course: string) => {
    setSelectedCourse(course);
    setGridRows(null);
    setReport(null);
    setMsg({ text: "", type: "" });
    loadBatchesForCourse(selectedCollege, course);
  };

  const fetchStudentData = async (mode: "show" | "print") => {
    setMsg({ text: "", type: "" });
    if (mode === "show") {
      setGridRows(null);
      setReport(null);
    } else {
      setReport(null);
    }

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoadingMode(mode);
    try {
      const res = await reduxApiClient.get("print-report-student", {
        collegeName: selectedCollege,
        course: selectedCourse || "Select",
        batch: selectedBatch || "Select",
      });

      if (!res.success) {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load student report",
          type: "error",
        });
        return;
      }

      const payload = res.data?.data as StudentDetailReportData | undefined;
      if (!payload || !Array.isArray(payload.rows)) {
        setMsg({ text: "Invalid response from server", type: "error" });
        return;
      }

      if (payload.rows.length === 0) {
        if (mode === "show") {
          setGridRows(null);
          setMsg({ text: "Sorry ! No Record Found", type: "info" });
        } else {
          setMsg({ text: "No record found for Print.", type: "info" });
        }
        return;
      }

      if (mode === "show") {
        setGridRows(payload.rows);
      } else {
        setPrintStamp(getPrintDateTime());
        setReport(payload);
        setTimeout(() => window.print(), 300);
      }
    } catch (err: any) {
      console.error("Error loading student report:", err);
      setMsg({
        text: err?.message || "Network error loading student report",
        type: "error",
      });
    } finally {
      setLoadingMode(null);
    }
  };

  const isBusy = loadingMode !== null;

  return (
    <div className="w-full space-y-6">
      <style>{printCss}</style>

      {/* Top Banner */}
      <div className="prs-no-print flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Reports</span>
            <span>/</span>
            <span>Student Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Student Report
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            View or print college, course, and batch-wise student detail report from Admissions.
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
      <div className="prs-no-print max-w-3xl mx-auto bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row gap-5 items-start md:items-center">
          <fieldset className="flex-1 w-full rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50/50 dark:bg-[#0a1226]/50 p-4 sm:p-5 space-y-4">
            <legend className="px-2 text-sm font-bold text-blue-600 dark:text-blue-400">
              Student Report
            </legend>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="prs-college"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                College Name
              </label>
              <div className="sm:col-span-8">
                <select
                  id="prs-college"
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
                htmlFor="prs-course"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Course
              </label>
              <div className="sm:col-span-8">
                <select
                  id="prs-course"
                  value={selectedCourse}
                  onChange={(e) => handleCourseChange(e.target.value)}
                  disabled={loadingCourses}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                >
                  <option value="Select">
                    {loadingCourses ? "Loading..." : "Select"}
                  </option>
                  {courses.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label
                htmlFor="prs-batch"
                className="sm:col-span-4 text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider"
              >
                Batch
              </label>
              <div className="sm:col-span-8">
                <select
                  id="prs-batch"
                  value={selectedBatch}
                  onChange={(e) => {
                    setSelectedBatch(e.target.value);
                    setGridRows(null);
                    setReport(null);
                    setMsg({ text: "", type: "" });
                  }}
                  disabled={loadingBatches}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                >
                  <option value="Select">
                    {loadingBatches ? "Loading..." : "Select"}
                  </option>
                  {batches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          <div className="w-full md:w-36 flex flex-row md:flex-col gap-3">
            <button
              type="button"
              onClick={() => fetchStudentData("show")}
              disabled={isBusy}
              className="flex-1 md:flex-none h-10 px-4 bg-white hover:bg-gray-50 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-800 dark:text-gray-100 border border-gray-300 dark:border-[#1f2f55] disabled:opacity-50 font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              {loadingMode === "show" ? "Loading..." : "Show"}
            </button>
            <button
              type="button"
              onClick={() => fetchStudentData("print")}
              disabled={isBusy}
              className="flex-1 md:flex-none h-10 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer whitespace-nowrap"
            >
              {loadingMode === "print" ? "Loading..." : "Print"}
            </button>
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              disabled={isBusy}
              className="flex-1 md:flex-none h-10 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>

      {/* DataGridView Table (dgvStudent equivalent when Show is clicked) */}
      {gridRows && gridRows.length > 0 && (
        <div className="prs-no-print bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-[#dfe6f2] dark:border-[#1f2f55] flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-800 dark:text-gray-100">
              Student Report
            </h2>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400">
              Total Records: {gridRows.length}
            </span>
          </div>
          <div className="overflow-x-auto max-h-[520px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-gray-50 dark:bg-[#0a1226] sticky top-0 z-10 border-b border-[#dfe6f2] dark:border-[#1f2f55]">
                <tr className="text-gray-600 dark:text-gray-300 font-bold">
                  <th className="py-2.5 px-3 whitespace-nowrap">CollegeName</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">IDNo</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">StudentName</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Course</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Batch</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">FatherName</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">PermanentAddress</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">PhoneNo</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">StudentMobileNo</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">FatherMobileNo</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">MotherMobileNo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1f2f55] text-gray-800 dark:text-gray-200">
                {gridRows.map((r, idx) => (
                  <tr
                    key={`${r.IDNo ?? ""}-${idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-[#1a294d]/50"
                  >
                    <td className="py-2 px-3 whitespace-nowrap">{r.CollegeName ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.IDNo ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.StudentName ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.Course ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.Batch ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.FatherName ?? ""}</td>
                    <td className="py-2 px-3 min-w-[200px]">{r.PermanentAddress ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.PhoneNo ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.StudentMobileNo ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.FatherMobileNo ?? ""}</td>
                    <td className="py-2 px-3 whitespace-nowrap">{r.MotherMobileNo ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Printable Report Sheet (rptStudentDetail equivalent) */}
      {report && report.rows.length > 0 && (
        <div className="prs-report">
          <div className="prs-header-grid">
            <div className="prs-dt-left">{printStamp.dateStr}</div>
            <div className="prs-head">
              <h2>{report.collegeName}</h2>
              {report.address1 && <p>{report.address1}</p>}
              {report.address2 && <p>{report.address2}</p>}
            </div>
            <div className="prs-dt-right">{printStamp.timeStr}</div>
          </div>

          <div className="prs-sub">
            <div className="prs-sub-left">Total Records :{report.totalRecords}</div>
            <div className="prs-sub-center">Student Detail</div>
            <div />
          </div>

          <table>
            <colgroup>
              <col style={{ width: "9%" }} />
              <col style={{ width: "12%" }} />
              <col style={{ width: "10%" }} />
              <col style={{ width: "5%" }} />
              <col style={{ width: "11%" }} />
              <col style={{ width: "17%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "9%" }} />
              <col style={{ width: "9%" }} />
            </colgroup>
            <thead>
              <tr>
                <th>ID No.</th>
                <th>Student Name</th>
                <th>Course</th>
                <th>Batch</th>
                <th>FatherName</th>
                <th>Address</th>
                <th>Phone No.</th>
                <th>Student Mob. No.</th>
                <th>Father Mob No.</th>
                <th>Mother Mob No</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r, i) => (
                <tr key={`${r.IDNo ?? ""}-${i}`}>
                  <td>{r.IDNo ?? ""}</td>
                  <td>{r.StudentName ?? ""}</td>
                  <td>{r.Course ?? ""}</td>
                  <td>{r.Batch ?? ""}</td>
                  <td>{r.FatherName ?? ""}</td>
                  <td>{r.PermanentAddress ?? ""}</td>
                  <td>{r.PhoneNo ?? ""}</td>
                  <td>{r.StudentMobileNo ?? ""}</td>
                  <td>{r.FatherMobileNo ?? ""}</td>
                  <td>{r.MotherMobileNo ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
