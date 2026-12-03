"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface TeacherRow {
  CollegeName: string | null;
  IDNo: string | number | null;
  Name: string | null;
  Designation: string | null;
  FatherName: string | null;
  PermanentAddress: string | null;
  ContactNo: string | null;
  MobileNo: string | null;
  EMailID: string | null;
}

const COLUMNS: { key: keyof TeacherRow; header: string; width: string }[] = [
  { key: "CollegeName", header: "CollegeName", width: "min-w-[240px]" },
  { key: "IDNo", header: "ID No.", width: "min-w-[110px]" },
  { key: "Name", header: "Name", width: "min-w-[160px]" },
  { key: "Designation", header: "Designation", width: "min-w-[140px]" },
  { key: "FatherName", header: "Father Name", width: "min-w-[160px]" },
  { key: "PermanentAddress", header: "Permanent Address", width: "min-w-[220px]" },
  { key: "ContactNo", header: "Contact No.", width: "min-w-[120px]" },
  { key: "MobileNo", header: "Mobile No.", width: "min-w-[120px]" },
  { key: "EMailID", header: "E-Mail ID", width: "min-w-[170px]" },
];

function emptyTeacherRow(college: string): TeacherRow {
  return {
    CollegeName: college !== "Select" ? college : "",
    IDNo: "",
    Name: "",
    Designation: "",
    FatherName: "",
    PermanentAddress: "",
    ContactNo: "",
    MobileNo: "",
    EMailID: "",
  };
}

function normalizeVal(val: unknown): string {
  return val === null || val === undefined ? "" : String(val);
}

function rowsEqual(a: TeacherRow, b: TeacherRow): boolean {
  for (const col of COLUMNS) {
    if (normalizeVal(a[col.key]) !== normalizeVal(b[col.key])) return false;
  }
  return true;
}

function csvEscape(val: unknown): string {
  if (val === null || val === undefined) return '""';
  return `"${String(val).replace(/"/g, '""')}"`;
}

export default function FrmSettingTeacher() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  // Filter
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");

  // Grid & baseline
  const [rows, setRows] = useState<TeacherRow[]>([]);
  const [savedRows, setSavedRows] = useState<TeacherRow[]>([]);
  const [newRow, setNewRow] = useState<TeacherRow>(() => emptyTeacherRow("Select"));
  const [hasSearched, setHasSearched] = useState<boolean>(false);
  const [selectedRowIdx, setSelectedRowIdx] = useState<number>(0);
  const [editingCell, setEditingCell] = useState<{
    idx: number; // -1 represents trailing newRow
    field: keyof TeacherRow;
  } | null>(null);

  // Busy & status
  const [loading, setLoading] = useState<boolean>(false);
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
        setNewRow(emptyTeacherRow(initialCollege));
      } catch (err) {
        console.error("Failed to load colleges", err);
        if (user?.collegeName) {
          setColleges([user.collegeName]);
          setSelectedCollege(user.collegeName);
          setNewRow(emptyTeacherRow(user.collegeName));
        } else {
          setSelectedCollege("Select");
        }
      }
    }
    fetchColleges();
  }, [user]);

  const loadTeachers = async (
    college: string,
    preserveSuccessMsg?: string
  ) => {
    setLoading(true);
    setHasSearched(true);
    if (!preserveSuccessMsg) setMsg({ text: "", type: "" });

    try {
      const params = new URLSearchParams({ collegeName: college });
      const res = await reduxApiClient.get(`setting-teacher?${params.toString()}`);

      if (res.success) {
        const data: TeacherRow[] = res.data?.data || [];
        setRows(data);
        setSavedRows(data.map((r) => ({ ...r })));
        setNewRow(emptyTeacherRow(college));
        setSelectedRowIdx(0);
        setEditingCell(null);

        if (preserveSuccessMsg) {
          setMsg({ text: preserveSuccessMsg, type: "success" });
        } else if (data.length === 0) {
          setMsg({ text: res.data?.message || "_No Record Found_", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRows([]);
        setSavedRows([]);
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load teachers",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error loading teachers", err);
      setMsg({ text: "Network error loading teachers", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleDisplay = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    await loadTeachers(selectedCollege);
  };

  const handleFieldChange = (idx: number, field: keyof TeacherRow, value: string) => {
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

    const collegeName = normalizeVal(row.CollegeName).trim();
    const idNo = normalizeVal(row.IDNo).trim();
    const name = normalizeVal(row.Name).trim();

    if (!collegeName || collegeName === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!idNo) {
      setMsg({ text: "Enter ID", type: "error" });
      return;
    }
    if (!/^\d+$/.test(idNo)) {
      setMsg({ text: "ID No. must be numeric", type: "error" });
      return;
    }
    if (!name) {
      setMsg({ text: "Specify Teacher Name", type: "error" });
      return;
    }

    setSavingIdx(idx);
    try {
      const res = await reduxApiClient.put("setting-teacher", {
        origCollegeName,
        origIdNo,
        collegeName,
        idNo,
        name,
        designation: normalizeVal(row.Designation),
        fatherName: normalizeVal(row.FatherName),
        permanentAddress: normalizeVal(row.PermanentAddress),
        contactNo: normalizeVal(row.ContactNo),
        mobileNo: normalizeVal(row.MobileNo),
        emailId: normalizeVal(row.EMailID),
      });

      if (res.success) {
        setSavedRows((prev) =>
          prev.map((s, i) => (i === idx ? { ...row, CollegeName: collegeName, IDNo: idNo, Name: name } : s))
        );
        setMsg({
          text: res.data?.message || `Teacher "${name}" updated successfully`,
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to update teacher",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error updating teacher", err);
      setMsg({ text: "Network error updating teacher", type: "error" });
    } finally {
      setSavingIdx(null);
    }
  };

  const handleAddTeacher = async () => {
    const collegeName = normalizeVal(newRow.CollegeName).trim();
    const idNo = normalizeVal(newRow.IDNo).trim();
    const name = normalizeVal(newRow.Name).trim();
    const designation = normalizeVal(newRow.Designation).trim();
    const mobileNo = normalizeVal(newRow.MobileNo).trim();

    if (!collegeName || collegeName === "Select") {
      setMsg({ text: "Enter CollegeName", type: "error" });
      setEditingCell({ idx: -1, field: "CollegeName" });
      return;
    }
    if (!idNo || !/^\d+$/.test(idNo)) {
      setMsg({ text: "Enter numeric ID No. in the bottom row", type: "error" });
      setEditingCell({ idx: -1, field: "IDNo" });
      return;
    }
    if (!name) {
      setMsg({ text: "Enter Teacher Name", type: "error" });
      setEditingCell({ idx: -1, field: "Name" });
      return;
    }
    if (!designation) {
      setMsg({ text: "Enter Designation", type: "error" });
      setEditingCell({ idx: -1, field: "Designation" });
      return;
    }
    if (!mobileNo) {
      setMsg({ text: "Enter Mobile No", type: "error" });
      setEditingCell({ idx: -1, field: "MobileNo" });
      return;
    }

    setAdding(true);
    setMsg({ text: "", type: "" });
    try {
      const res = await reduxApiClient.post("setting-teacher", {
        collegeName,
        idNo,
        name,
        designation,
        fatherName: normalizeVal(newRow.FatherName),
        permanentAddress: normalizeVal(newRow.PermanentAddress),
        contactNo: normalizeVal(newRow.ContactNo),
        mobileNo,
        emailId: normalizeVal(newRow.EMailID),
      });

      if (res.success) {
        const refreshCollege =
          selectedCollege && selectedCollege !== "Select" ? selectedCollege : collegeName;
        await loadTeachers(refreshCollege, res.data?.message || "Records Added Successfully");
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to add teacher",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error adding teacher", err);
      setMsg({ text: "Network error adding teacher", type: "error" });
    } finally {
      setAdding(false);
    }
  };

  const handleExportToExcel = () => {
    if (rows.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const headers = COLUMNS.map((c) => c.header);
    const lines = [headers.join(",")];
    for (const r of rows) {
      lines.push(COLUMNS.map((c) => csvEscape(r[c.key])).join(","));
    }

    const csvContent = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeCollege = selectedCollege.replace(/[^a-zA-Z0-9_-]+/g, "_");
    a.download = `Teachers_${safeCollege}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setMsg({ text: `Exported ${rows.length} teacher(s)`, type: "success" });
  };

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Settings</span>
            <span>/</span>
            <span>Teacher</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Teacher
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Display teachers by College Name, edit staff details inline, add new teachers, and export to Excel/CSV.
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

      {/* Top Panel matching VB Layout: Left Teachers GroupBox, Right ADD / Export / Close + Total Teacher */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          {/* Left: Teachers GroupBox */}
          <div className="lg:col-span-6 rounded-xl border border-gray-200 dark:border-[#1f2f55] p-4 space-y-3 bg-gray-50/50 dark:bg-[#0a1226]/50">
            <h2 className="text-xs font-bold text-gray-700 dark:text-gray-200 uppercase tracking-wider">
              Teachers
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
                    setNewRow(emptyTeacherRow(c));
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

          {/* Right: ADD, Export To Excel, Close, and Total Teacher */}
          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            <div className="sm:col-span-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleAddTeacher}
                disabled={adding || loading}
                className="w-full h-9 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition flex items-center justify-center cursor-pointer"
              >
                {adding ? "Adding..." : "ADD"}
              </button>
              <button
                type="button"
                onClick={handleExportToExcel}
                disabled={loading}
                className="w-full h-9 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-lg shadow-sm transition flex items-center justify-center cursor-pointer"
              >
                Export To Excel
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
                Total Teacher
              </span>
              <span className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
                {hasSearched ? rows.length.toLocaleString() : 0}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Employees Detail Spreadsheet Grid Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-200 dark:border-[#1f2f55] flex flex-wrap items-center justify-between gap-2 bg-gray-50/70 dark:bg-[#0a1226]/70">
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
            Employees Detail
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {savingIdx !== null
              ? "Saving changes..."
              : "Click any cell to edit inline. Fill the bottom (+) row and click ADD to insert a new teacher."}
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
                      <span>Loading Employees Detail...</span>
                    </div>
                  </td>
                </tr>
              ) : !hasSearched ? (
                <tr>
                  <td colSpan={COLUMNS.length + 1} className="py-20 text-center text-gray-400 dark:text-gray-500">
                    Select College Name and click Display to view, edit, or add teachers.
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
                          const isEditing =
                            editingCell?.idx === idx && editingCell?.field === col.key;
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
                                setEditingCell({ idx, field: col.key });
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
                                      idx,
                                      col.key,
                                      col.key === "IDNo"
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

                  {/* Trailing Blank New-Entry Row (mirrors ds.Tables("Staff").Rows.Add() in VB.NET) */}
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
                                  col.key === "IDNo"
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
      </div>
    </div>
  );
}
