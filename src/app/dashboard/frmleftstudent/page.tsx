"use client";

import React, { useState, useEffect, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface LeftStudentRecord {
  IDNo: string | number | null;
  ClassRollNo: string | number | null;
  StudentName: string | null;
  FatherName: string | null;
  Session: string | null;
  Batch: string | number | null;
}

export default function FrmLeftStudent() {
  const { user } = useAppSelector((state) => state.auth);

  // Dropdown lists & selections
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  const [courses, setCourses] = useState<string[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string>("Select");

  const [batches, setBatches] = useState<string[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<string>("Select");

  // Results & loading states
  const [students, setStudents] = useState<LeftStudentRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingCourses, setLoadingCourses] = useState<boolean>(false);
  const [loadingBatches, setLoadingBatches] = useState<boolean>(false);

  // Status message
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

  // 1. Load Colleges on mount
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
        setSelectedCollege("Select");
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
        }
        setSelectedCollege("Select");
      }
    }
    fetchColleges();
  }, [user]);

  // 2. Load Courses when College changes
  useEffect(() => {
    async function fetchCourses() {
      if (!selectedCollege || selectedCollege === "Select") {
        setCourses([]);
        setSelectedCourse("Select");
        setBatches([]);
        setSelectedBatch("Select");
        return;
      }

      setLoadingCourses(true);
      try {
        const res = await reduxApiClient.get(
          `left-student/courses?collegeName=${encodeURIComponent(selectedCollege)}`
        );
        if (res.success && Array.isArray(res.data?.data)) {
          setCourses(res.data.data);
        } else {
          setCourses([]);
        }
      } catch (err) {
        console.error("Failed to load courses", err);
        setCourses([]);
      } finally {
        setSelectedCourse("Select");
        setBatches([]);
        setSelectedBatch("Select");
        setLoadingCourses(false);
      }
    }
    fetchCourses();
  }, [selectedCollege]);

  // 3. Load Batches when Course changes
  useEffect(() => {
    async function fetchBatches() {
      if (
        !selectedCollege ||
        selectedCollege === "Select" ||
        !selectedCourse ||
        selectedCourse === "Select"
      ) {
        setBatches([]);
        setSelectedBatch("Select");
        return;
      }

      setLoadingBatches(true);
      try {
        const params = new URLSearchParams({
          collegeName: selectedCollege,
          course: selectedCourse,
        });
        const res = await reduxApiClient.get(`left-student/batches?${params.toString()}`);
        if (res.success && Array.isArray(res.data?.data)) {
          setBatches(res.data.data);
        } else {
          setBatches([]);
        }
      } catch (err) {
        console.error("Failed to load batches", err);
        setBatches([]);
      } finally {
        setSelectedBatch("Select");
        setLoadingBatches(false);
      }
    }
    fetchBatches();
  }, [selectedCollege, selectedCourse]);

  // 4. Show Left Students
  const handleShow = async (e?: FormEvent) => {
    if (e) e.preventDefault();

    if (!selectedCollege || selectedCollege === "Select") {
      setStudents([]);
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!selectedCourse || selectedCourse === "Select") {
      setStudents([]);
      setMsg({ text: "Select Course", type: "error" });
      return;
    }
    if (!selectedBatch || selectedBatch === "Select") {
      setStudents([]);
      setMsg({ text: "Select Batch", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });

    try {
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        course: selectedCourse,
        batch: selectedBatch,
      });

      const res = await reduxApiClient.get(`left-student/search?${params.toString()}`);

      if (res.success) {
        const data: LeftStudentRecord[] = res.data?.data || [];
        setStudents(data);
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "No Record Found.", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setStudents([]);
        setMsg({ text: res.error?.message || "No Record Found.", type: "error" });
      }
    } catch (err: any) {
      console.error("Error loading left students:", err);
      setStudents([]);
      setMsg({ text: err.message || "An unexpected error occurred", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // 5. Export to Excel (CSV)
  const handleExportToExcel = () => {
    if (students.length === 0) return;

    const escapeCsv = (val: string | number | null | undefined) => {
      const str = val != null ? String(val) : "";
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = ["IDNo", "ClassRollNo", "StudentName", "FatherName", "Session", "Batch"];

    const rows = students.map((s) => [
      escapeCsv(s.IDNo),
      escapeCsv(s.ClassRollNo),
      escapeCsv(s.StudentName),
      escapeCsv(s.FatherName),
      escapeCsv(s.Session),
      escapeCsv(s.Batch),
    ]);

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Left_Students_${selectedCourse.replace(/[^a-zA-Z0-9_-]/g, "_")}_${selectedBatch}_${new Date()
        .toISOString()
        .slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Status / Reports</span>
            <span>/</span>
            <span>Left Student Details</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Left Student Details (Book Issue)
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            View cancelled admission / left student records filtered by College Name, Course, and Batch.
          </p>
        </div>

        {/* Live Status Message */}
        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm transition-all duration-200 ${
              msg.type === "success"
                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
            }`}
          >
            <span>{msg.type === "success" ? "✓" : "⚠️"}</span>
            <span>{msg.text}</span>
          </div>
        )}
      </div>

      {/* Filters Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-7 shadow-sm">
        <form onSubmit={handleShow} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* College Name */}
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                College Name <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedCollege}
                onChange={(e) => {
                  setSelectedCollege(e.target.value);
                  setStudents([]);
                  setMsg({ text: "", type: "" });
                }}
                className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
              >
                <option value="Select">Select</option>
                {colleges.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Course */}
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Course <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedCourse}
                disabled={loadingCourses || selectedCollege === "Select"}
                onChange={(e) => {
                  setSelectedCourse(e.target.value);
                  setStudents([]);
                  setMsg({ text: "", type: "" });
                }}
                className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition disabled:opacity-60"
              >
                <option value="Select">{loadingCourses ? "Loading..." : "Select"}</option>
                {courses.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Batch */}
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                Batch <span className="text-red-500">*</span>
              </label>
              <select
                value={selectedBatch}
                disabled={loadingBatches || selectedCourse === "Select"}
                onChange={(e) => {
                  setSelectedBatch(e.target.value);
                  setStudents([]);
                  setMsg({ text: "", type: "" });
                }}
                className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition disabled:opacity-60"
              >
                <option value="Select">{loadingBatches ? "Loading..." : "Select"}</option>
                {batches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="h-11 px-7 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span>👁️</span>
              )}
              <span>Show</span>
            </button>

            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={students.length === 0}
              className={`h-11 px-6 font-semibold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-xs ${
                students.length > 0
                  ? "bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 border border-gray-200 dark:border-gray-800 cursor-not-allowed opacity-60"
              }`}
            >
              <span>📊</span>
              <span>Export to Excel</span>
            </button>
          </div>
        </form>
      </div>

      {/* Results Grid */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Cancelled Admission Records
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              Left Student Details
            </h3>
          </div>
          {students.length > 0 && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Total Records : {students.length}
            </span>
          )}
        </div>

        <div className="overflow-x-auto min-h-[250px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            <thead className="bg-gray-50/80 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold tracking-wider">
              <tr>
                <th className="py-3.5 px-4 font-bold">IDNo</th>
                <th className="py-3.5 px-4 font-bold">ClassRollNo</th>
                <th className="py-3.5 px-4 font-bold">StudentName</th>
                <th className="py-3.5 px-4 font-bold">FatherName</th>
                <th className="py-3.5 px-4 font-bold">Session</th>
                <th className="py-3.5 px-4 font-bold">Batch</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading left students...</span>
                    </div>
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    No records to display. Select College Name, Course, and Batch, then click Show.
                  </td>
                </tr>
              ) : (
                students.map((s, idx) => (
                  <tr
                    key={`${s.IDNo ?? idx}-${idx}`}
                    className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20 transition-colors"
                  >
                    <td className="py-3 px-4 font-bold text-blue-600 dark:text-blue-400">
                      {s.IDNo ?? "-"}
                    </td>
                    <td className="py-3 px-4">{s.ClassRollNo ?? "-"}</td>
                    <td className="py-3 px-4 font-semibold text-gray-900 dark:text-white">
                      {s.StudentName || "-"}
                    </td>
                    <td className="py-3 px-4">{s.FatherName || "-"}</td>
                    <td className="py-3 px-4">{s.Session || "-"}</td>
                    <td className="py-3 px-4">{s.Batch ?? "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
