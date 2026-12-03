"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface StudentRow {
  CollegeName: string | null;
  IDNo: string | number | null;
  ClassRollNo: string | null;
  UniRollNo: string | null;
  StudentName: string | null;
  Course: string | null;
  Batch: string | number | null;
  FatherName: string | null;
  PermanentAddress: string | null;
  PhoneNo: string | null;
  StudentMobileNo: string | null;
  FatherMobileNo: string | null;
  EMailID: string | null;
}

const PAGE_SIZE = 100;

const COLUMNS: {
  key: keyof StudentRow;
  header: string;
  width: string;
  readOnlyOnEdit?: boolean;
  numericOnly?: boolean;
}[] = [
  { key: "CollegeName", header: "College Name", width: "min-w-[240px]", readOnlyOnEdit: true },
  { key: "IDNo", header: "ID No.", width: "min-w-[115px]", numericOnly: true },
  { key: "ClassRollNo", header: "Class Roll No.", width: "min-w-[140px]" },
  { key: "UniRollNo", header: "University Roll No.", width: "min-w-[150px]" },
  { key: "StudentName", header: "StudentName", width: "min-w-[160px]" },
  { key: "Course", header: "Course", width: "min-w-[120px]" },
  { key: "Batch", header: "Batch", width: "min-w-[90px]", numericOnly: true },
  { key: "FatherName", header: "Father Name", width: "min-w-[160px]" },
  { key: "PermanentAddress", header: "Permanent Address", width: "min-w-[230px]" },
  { key: "PhoneNo", header: "Phone No.", width: "min-w-[120px]" },
  { key: "StudentMobileNo", header: "Student Mobile No.", width: "min-w-[135px]" },
  { key: "FatherMobileNo", header: "Father Mobile No.", width: "min-w-[135px]" },
  { key: "EMailID", header: "E-Mail ID", width: "min-w-[180px]" },
];

function emptyStudentRow(college: string): StudentRow {
  return {
    CollegeName: college !== "Select" ? college : "",
    IDNo: "",
    ClassRollNo: "",
    UniRollNo: "",
    StudentName: "",
    Course: "",
    Batch: "",
    FatherName: "",
    PermanentAddress: "",
    PhoneNo: "",
    StudentMobileNo: "",
    FatherMobileNo: "",
    EMailID: "",
  };
}

function normalizeVal(val: unknown): string {
  return val === null || val === undefined ? "" : String(val);
}

function rowsEqual(a: StudentRow, b: StudentRow): boolean {
  for (const col of COLUMNS) {
    if (col.readOnlyOnEdit) continue;
    if (normalizeVal(a[col.key]) !== normalizeVal(b[col.key])) return false;
  }
  return true;
}

export default function FrmSettingStudent() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  // Filter
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  // Grid & pagination state
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [savedRows, setSavedRows] = useState<StudentRow[]>([]);
  const [newRow, setNewRow] = useState<StudentRow>(() => emptyStudentRow("Select"));
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [selectedRowIdx, setSelectedRowIdx] = useState<number>(0);
  const [editingCell, setEditingCell] = useState<{
    idx: number; // -1 represents trailing newRow
    field: keyof StudentRow;
  } | null>(null);

  // Busy & status
  const [loading, setLoading] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [savingIdx, setSavingIdx] = useState<number | null>(null);
  const [adding, setAdding] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "success" | "" }>({
    text: "",
    type: "",
  });

  // Load assigned colleges on mount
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
        const initialCollege = list.length === 1 ? list[0] : "Select";
        setSelectedCollege(initialCollege);
        setNewRow(emptyStudentRow(initialCollege));
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
          setSelectedCollege(user.collegeName);
          setNewRow(emptyStudentRow(user.collegeName));
        } else {
          setSelectedCollege("Select");
        }
      }
    }
    fetchColleges();
  }, [user]);

  const loadStudents = async (
    college: string,
    pageNum: number,
    preserveSuccessMsg?: string
  ) => {
    setLoading(true);
    setHasSearched(true);
    if (!preserveSuccessMsg) setMsg({ text: "", type: "" });

    try {
      const params = new URLSearchParams({
        collegeName: college,
        page: String(pageNum),
        pageSize: String(PAGE_SIZE),
      });
      const res = await reduxApiClient.get(`setting-student?${params.toString()}`);

      if (res.success) {
        const data: StudentRow[] = res.data?.data || [];
        const total = Number(res.data?.totalRecords ?? data.length);
        setRows(data);
        setSavedRows(data.map((r) => ({ ...r })));
        setTotalRecords(total);
        setCurrentPage(pageNum);
        setNewRow(emptyStudentRow(college));
        setSelectedRowIdx(0);
        setEditingCell(null);

        if (preserveSuccessMsg) {
          setMsg({ text: preserveSuccessMsg, type: "success" });
        } else if (total === 0) {
          setMsg({ text: res.data?.message || "_No Record Found_", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRows([]);
        setSavedRows([]);
        setTotalRecords(0);
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load students",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error loading students", err);
      setMsg({ text: "Network error loading students", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleDisplay = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    await loadStudents(selectedCollege, 1);
  };

  const handleFieldChange = (idx: number, field: keyof StudentRow, value: string) => {
    if (idx === -1) {
      setNewRow((prev) => ({ ...prev, [field]: value }));
    } else {
      setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
    }
  };

  const saveRowIfChanged = async (idx: number) => {
    if (idx === -1) return;
    const row = rows[idx];
    const baseline = savedRows[idx];
    if (!row || !baseline || rowsEqual(row, baseline)) return;

    const origCollegeName = normalizeVal(baseline.CollegeName);
    const origIdNo = normalizeVal(baseline.IDNo).trim();
    if (!origCollegeName || !origIdNo) return;

    const idNo = normalizeVal(row.IDNo).trim();
    const studentName = normalizeVal(row.StudentName).trim();
    const batch = normalizeVal(row.Batch).trim();

    if (!idNo) {
      setMsg({ text: "Enter ID", type: "error" });
      return;
    }
    if (!/^\d+$/.test(idNo)) {
      setMsg({ text: "ID No. must be numeric", type: "error" });
      return;
    }
    if (!studentName) {
      setMsg({ text: "Specify Student Name", type: "error" });
      return;
    }
    if (batch && !/^-?\d+$/.test(batch)) {
      setMsg({ text: "Batch must be numeric", type: "error" });
      return;
    }

    setSavingIdx(idx);
    try {
      const res = await reduxApiClient.put("setting-student", {
        origCollegeName,
        origIdNo,
        idNo,
        classRollNo: normalizeVal(row.ClassRollNo),
        uniRollNo: normalizeVal(row.UniRollNo),
        studentName,
        course: normalizeVal(row.Course),
        batch,
        fatherName: normalizeVal(row.FatherName),
        permanentAddress: normalizeVal(row.PermanentAddress),
        phoneNo: normalizeVal(row.PhoneNo),
        studentMobileNo: normalizeVal(row.StudentMobileNo),
        fatherMobileNo: normalizeVal(row.FatherMobileNo),
        emailId: normalizeVal(row.EMailID),
      });

      if (res.success) {
        setSavedRows((prev) =>
          prev.map((s, i) => (i === idx ? { ...row, IDNo: idNo, StudentName: studentName } : s))
        );
        setMsg({
          text: res.data?.message || `Student "${studentName}" updated successfully`,
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to update student",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error updating student", err);
      setMsg({ text: "Network error updating student", type: "error" });
    } finally {
      setSavingIdx(null);
    }
  };

  const handleAddStudent = async () => {
    const collegeName = normalizeVal(newRow.CollegeName).trim();
    const idNo = normalizeVal(newRow.IDNo).trim();
    const studentName = normalizeVal(newRow.StudentName).trim();
    const batch = normalizeVal(newRow.Batch).trim();
    const course = normalizeVal(newRow.Course).trim();
    const fatherName = normalizeVal(newRow.FatherName).trim();

    if (!collegeName || collegeName === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      setEditingCell({ idx: -1, field: "CollegeName" });
      return;
    }
    if (!idNo || !/^\d+$/.test(idNo)) {
      setMsg({ text: "Enter IDNo in the bottom row", type: "error" });
      setEditingCell({ idx: -1, field: "IDNo" });
      return;
    }
    if (!studentName) {
      setMsg({ text: "Enter StudentName", type: "error" });
      setEditingCell({ idx: -1, field: "StudentName" });
      return;
    }
    if (!course) {
      setMsg({ text: "Enter Course", type: "error" });
      setEditingCell({ idx: -1, field: "Course" });
      return;
    }
    if (!batch || !/^-?\d+$/.test(batch)) {
      setMsg({ text: "Enter numeric Batch", type: "error" });
      setEditingCell({ idx: -1, field: "Batch" });
      return;
    }
    if (!fatherName) {
      setMsg({ text: "Enter Father Name", type: "error" });
      setEditingCell({ idx: -1, field: "FatherName" });
      return;
    }

    setAdding(true);
    setMsg({ text: "", type: "" });
    try {
      const res = await reduxApiClient.post("setting-student", {
        collegeName,
        idNo,
        classRollNo: normalizeVal(newRow.ClassRollNo),
        uniRollNo: normalizeVal(newRow.UniRollNo),
        studentName,
        course,
        batch,
        fatherName,
        permanentAddress: normalizeVal(newRow.PermanentAddress),
        phoneNo: normalizeVal(newRow.PhoneNo),
        studentMobileNo: normalizeVal(newRow.StudentMobileNo),
        fatherMobileNo: normalizeVal(newRow.FatherMobileNo),
        emailId: normalizeVal(newRow.EMailID),
      });

      if (res.success) {
        const refreshCollege =
          selectedCollege && selectedCollege !== "Select" ? selectedCollege : collegeName;
        await loadStudents(refreshCollege, currentPage, res.data?.message || "Added Successfully");
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to add student",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error adding student", err);
      setMsg({ text: "Network error adding student", type: "error" });
    } finally {
      setAdding(false);
    }
  };

  const handleExportToExcel = async () => {
    if (rows.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    setExporting(true);
    try {
      const params = new URLSearchParams({ collegeName: selectedCollege });
      const res = await reduxApiClient.get(`setting-student/export?${params.toString()}`);

      if (res.success && typeof res.data?.csv === "string") {
        const blob = new Blob([res.data.csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const safeCollege = selectedCollege.replace(/[^a-zA-Z0-9_-]+/g, "_");
        a.download = `Students_${safeCollege}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setMsg({
          text: `Exported ${Number(res.data.totalRecords || rows.length).toLocaleString()} student(s)`,
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "No Record to Print",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Failed to export students", err);
      setMsg({ text: "Failed to export students", type: "error" });
    } finally {
      setExporting(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalRecords / PAGE_SIZE));

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Settings</span>
            <span>/</span>
            <span>Student</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Student
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Display students by College Name, edit records inline, add new students, and export to Excel/CSV.
          </p>
        </div>

        {msg.text && (
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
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

      {/* Top Panel matching VB Layout: Left Students GroupBox, Right ADD / Export / Close + Total Student */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Left: Students GroupBox */}
          <div className="lg:col-span-6 rounded-xl border border-gray-200 dark:border-[#1f2f55] p-4 space-y-3 bg-gray-50/50 dark:bg-[#0a1226]/50">
            <h2 className="text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
              Students
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <label className="sm:col-span-4 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
                College Name <span className="text-red-500">*</span>
              </label>
              <div className="sm:col-span-8">
                <select
                  value={selectedCollege}
                  onChange={(e) => {
                    const c = e.target.value;
                    setSelectedCollege(c);
                    setRows([]);
                    setSavedRows([]);
                    setTotalRecords(0);
                    setCurrentPage(1);
                    setNewRow(emptyStudentRow(c));
                    setHasSearched(false);
                    setEditingCell(null);
                    setMsg({ text: "", type: "" });
                  }}
                  className="w-full h-10 px-3 bg-white dark:bg-[#111c38] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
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
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={handleDisplay}
                disabled={loading}
                className="min-w-[130px] h-9 px-6 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {loading && (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                )}
                <span>Display</span>
              </button>
            </div>
          </div>

          {/* Right: ADD, Export To Excel, Close, and Total Student */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleAddStudent}
                disabled={adding || loading}
                className="w-full h-9 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition flex items-center justify-center cursor-pointer"
              >
                {adding ? "Adding..." : "ADD"}
              </button>
              <button
                type="button"
                onClick={handleExportToExcel}
                disabled={exporting || loading}
                className="w-full h-9 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition flex items-center justify-center cursor-pointer"
              >
                {exporting ? "Exporting..." : "Export To Excel"}
              </button>
              <button
                type="button"
                onClick={() => router.back()}
                className="w-full h-9 px-4 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-xs sm:text-sm rounded-lg transition flex items-center justify-center cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="sm:col-span-7 flex flex-col items-start sm:items-center justify-center">
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Total Student
              </span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
                {hasSearched && totalRecords > 0 ? totalRecords.toLocaleString() : ""}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Student Detail Spreadsheet Grid Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-200 dark:border-[#1f2f55] flex flex-wrap items-center justify-between gap-2 bg-gray-50/70 dark:bg-[#0a1226]/70">
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
            Student Detail
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {savingIdx !== null
              ? "Saving changes..."
              : "Click any cell to edit inline. Fill the bottom (*) row and click ADD to insert a new student."}
          </span>
        </div>

        <div className="overflow-auto max-h-[520px] min-h-[300px]">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px] whitespace-nowrap">
            {(rows.length > 0 || hasSearched) && (
              <thead className="sticky top-0 z-10 bg-gray-100 dark:bg-[#0a1226] text-gray-800 dark:text-gray-200 border-b border-gray-300 dark:border-[#1f2f55] font-semibold">
                <tr>
                  <th className="w-8 py-2 px-2 border-r border-gray-300 dark:border-[#1f2f55] text-center" />
                  {COLUMNS.map((col, cIdx) => (
                    <th
                      key={col.key}
                      className={`py-2 px-3 ${col.width} ${
                        cIdx < COLUMNS.length - 1
                          ? "border-r border-gray-300 dark:border-[#1f2f55]"
                          : ""
                      }`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading Student Detail...</span>
                    </div>
                  </td>
                </tr>
              ) : !hasSearched ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="py-20 text-center text-gray-400 dark:text-gray-500">
                    Select College Name and click Display to view, edit, or add students.
                  </td>
                </tr>
              ) : (
                <>
                  {rows.map((row, idx) => {
                    const baseline = savedRows[idx];
                    const isSelected = selectedRowIdx === idx;

                    return (
                      <tr
                        key={`${normalizeVal(baseline?.IDNo)}-${idx}`}
                        onClick={() => setSelectedRowIdx(idx)}
                        className={
                          isSelected
                            ? "bg-[#1a73e8] text-white"
                            : "bg-white dark:bg-[#111c38] text-gray-800 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                        }
                      >
                        <td
                          className={`w-8 py-1.5 px-2 text-center text-[10px] border-r select-none ${
                            isSelected
                              ? "bg-gray-200 text-gray-900 border-gray-300"
                              : "bg-gray-50 dark:bg-[#0a1226] text-gray-400 border-gray-200 dark:border-[#1f2f55]"
                          }`}
                        >
                          {isSelected ? "▶" : ""}
                        </td>

                        {COLUMNS.map((col, fIdx) => {
                          const canEdit = !col.readOnlyOnEdit;
                          const isEditing =
                            canEdit && editingCell?.idx === idx && editingCell?.field === col.key;
                          const val = normalizeVal(row[col.key]);
                          const borderCls =
                            fIdx < COLUMNS.length - 1
                              ? isSelected
                                ? "border-r border-blue-400/50"
                                : "border-r border-gray-200 dark:border-[#1f2f55]"
                              : "";

                          return (
                            <td
                              key={col.key}
                              onClick={() => {
                                setSelectedRowIdx(idx);
                                if (canEdit) setEditingCell({ idx, field: col.key });
                              }}
                              className={`py-1.5 px-3 ${canEdit ? "cursor-text" : ""} ${borderCls}`}
                            >
                              {isEditing ? (
                                <input
                                  type="text"
                                  autoFocus
                                  value={val}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      idx,
                                      col.key,
                                      col.numericOnly
                                        ? e.target.value.replace(/\D/g, "")
                                        : e.target.value
                                    )
                                  }
                                  onBlur={() => {
                                    setEditingCell(null);
                                    void saveRowIfChanged(idx);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      e.currentTarget.blur();
                                    } else if (e.key === "Escape") {
                                      if (baseline) {
                                        handleFieldChange(idx, col.key, normalizeVal(baseline[col.key]));
                                      }
                                      setEditingCell(null);
                                    }
                                  }}
                                  className="w-full h-6 px-1.5 bg-white text-gray-900 border border-blue-400 rounded text-xs sm:text-[13px] outline-none"
                                />
                              ) : (
                                <span className="block min-h-[20px] leading-5">
                                  {val || "\u00A0"}
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}

                  {/* Trailing Blank New-Entry Row (mirrors ds.Tables("Admissions").Rows.Add() in VB.NET) */}
                  <tr
                    onClick={() => setSelectedRowIdx(-1)}
                    className={
                      selectedRowIdx === -1
                        ? "bg-emerald-50 dark:bg-emerald-950/30 text-gray-900 dark:text-white"
                        : "bg-gray-50/70 dark:bg-[#0a1226]/60 text-gray-700 dark:text-gray-200 hover:bg-emerald-50/60"
                    }
                  >
                    <td className="w-8 py-1.5 px-2 text-center text-xs font-bold border-r border-gray-200 dark:border-[#1f2f55] text-emerald-600 select-none">
                      *
                    </td>
                    {COLUMNS.map((col, fIdx) => {
                      const isEditing = editingCell?.idx === -1 && editingCell?.field === col.key;
                      const val = normalizeVal(newRow[col.key]);
                      const borderCls =
                        fIdx < COLUMNS.length - 1
                          ? "border-r border-gray-200 dark:border-[#1f2f55]"
                          : "";
                      return (
                        <td
                          key={col.key}
                          onClick={() => {
                            setSelectedRowIdx(-1);
                            setEditingCell({ idx: -1, field: col.key });
                          }}
                          className={`py-1.5 px-3 cursor-text ${borderCls}`}
                        >
                          {isEditing ? (
                            <input
                              type="text"
                              autoFocus
                              value={val}
                              onChange={(e) =>
                                handleFieldChange(
                                  -1,
                                  col.key,
                                  col.numericOnly
                                    ? e.target.value.replace(/\D/g, "")
                                    : e.target.value
                                )
                              }
                              onBlur={() => setEditingCell(null)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === "Escape") {
                                  setEditingCell(null);
                                }
                              }}
                              className="w-full h-6 px-1.5 bg-white text-gray-900 border border-emerald-500 rounded text-xs sm:text-[13px] outline-none"
                            />
                          ) : (
                            <span className="block min-h-[20px] leading-5">
                              {val || (
                                <span className="text-gray-400 text-[11px] italic">
                                  New {col.header}
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                </>
              )}
            </tbody>
          </table>
        </div>

        {/* Server-side Pagination Footer */}
        {totalRecords > PAGE_SIZE && (
          <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs sm:text-sm">
            <span className="text-gray-500 dark:text-gray-400">
              Showing {((currentPage - 1) * PAGE_SIZE + 1).toLocaleString()}–
              {Math.min(currentPage * PAGE_SIZE, totalRecords).toLocaleString()} of{" "}
              {totalRecords.toLocaleString()}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1 || loading}
                onClick={() => loadStudents(selectedCollege, currentPage - 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Prev
              </button>
              <span className="font-semibold px-2">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages || loading}
                onClick={() => loadStudents(selectedCollege, currentPage + 1)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-[#1f2f55] disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
