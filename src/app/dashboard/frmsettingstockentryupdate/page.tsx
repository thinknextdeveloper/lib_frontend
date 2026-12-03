"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface StockEntryRow {
  CollegeName: string | null;
  DateEntry: string | null;
  DateEntryDisplay?: string | null;
  AccessionNo: string | number;
  Author: string | null;
  Title: string | null;
  Edition: string | null;
  Publisher: string | null;
  Year: string | null;
  Pages: string | null;
  Volume: string | null;
  Source: string | null;
  Price: string | null;
  Discount: number | string | null;
  NetPrice: number | string | null;
  Type: string | null;
  Category: string | null;
  BillNo: string | null;
  BillDate: string | null;
  ClassNo: string | null;
  BookNo: string | null;
  Remarks: string | null;
  Location: string | null;
  FirstName: string | null;
  SirName: string | null;
  FirstAuthorForeName: string | null;
  FirstAuthorSirName: string | null;
  SecondAuthorForeName: string | null;
  SecondAuthorSirName: string | null;
  ThirdAuthorForeName: string | null;
  ThirdAuthorSirName: string | null;
  MoreThanThreeAuthors: string | null;
  SubTitle: string | null;
  ISBN: string | null;
  Place: string | null;
  Series: string | null;
  BookSize: string | null;
  Subject1: string | null;
  Subject2: string | null;
  BindingBook: string | null;
}

const COLUMNS: {
  key: keyof StockEntryRow;
  header: string;
  width: string;
  readOnly?: boolean;
  type?: "date" | "number" | "text";
}[] = [
  { key: "CollegeName", header: "CollegeName", width: "min-w-[180px]", readOnly: true },
  { key: "DateEntry", header: "DateEntry", width: "min-w-[135px]", type: "date" },
  { key: "AccessionNo", header: "Accession No.", width: "min-w-[120px]", readOnly: true },
  { key: "Author", header: "Author", width: "min-w-[180px]" },
  { key: "Title", header: "Title", width: "min-w-[200px]" },
  { key: "Edition", header: "Edition", width: "min-w-[100px]" },
  { key: "Publisher", header: "Publisher", width: "min-w-[150px]" },
  { key: "Year", header: "Year", width: "min-w-[100px]" },
  { key: "Pages", header: "Pages", width: "min-w-[100px]" },
  { key: "Volume", header: "Volume", width: "min-w-[90px]" },
  { key: "Source", header: "Source", width: "min-w-[110px]" },
  { key: "Price", header: "Price", width: "min-w-[100px]" },
  { key: "Discount", header: "Discount", width: "min-w-[100px]", type: "number" },
  { key: "NetPrice", header: "Net Price", width: "min-w-[100px]", type: "number" },
  { key: "Type", header: "Type", width: "min-w-[100px]" },
  { key: "Category", header: "Category", width: "min-w-[120px]" },
  { key: "BillNo", header: "Bill No.", width: "min-w-[110px]" },
  { key: "BillDate", header: "Bill Date", width: "min-w-[105px]" },
  { key: "ClassNo", header: "Class No.", width: "min-w-[100px]" },
  { key: "BookNo", header: "Book No.", width: "min-w-[100px]" },
  { key: "Remarks", header: "Remarks", width: "min-w-[110px]" },
  { key: "Location", header: "Location", width: "min-w-[140px]" },
  { key: "FirstName", header: "FirstName", width: "min-w-[120px]" },
  { key: "SirName", header: "SirName", width: "min-w-[140px]" },
  { key: "FirstAuthorForeName", header: "First Author ForeName", width: "min-w-[170px]" },
  { key: "FirstAuthorSirName", header: "First Author SirName", width: "min-w-[170px]" },
  { key: "SecondAuthorForeName", header: "Second Author ForeName", width: "min-w-[170px]" },
  { key: "SecondAuthorSirName", header: "Second Author SirName", width: "min-w-[170px]" },
  { key: "ThirdAuthorForeName", header: "Third Author ForeName", width: "min-w-[170px]" },
  { key: "ThirdAuthorSirName", header: "Third Author SirName", width: "min-w-[170px]" },
  { key: "MoreThanThreeAuthors", header: "More Than Three Authors", width: "min-w-[170px]" },
  { key: "SubTitle", header: "SubTitle", width: "min-w-[140px]" },
  { key: "ISBN", header: "ISBN", width: "min-w-[140px]" },
  { key: "Place", header: "Place", width: "min-w-[105px]" },
  { key: "Series", header: "Series", width: "min-w-[105px]" },
  { key: "BookSize", header: "Book Size", width: "min-w-[105px]" },
  { key: "Subject1", header: "Subject 1", width: "min-w-[110px]" },
  { key: "Subject2", header: "Subject 2", width: "min-w-[120px]" },
  { key: "BindingBook", header: "Binding Book", width: "min-w-[120px]" },
];

function normalizeVal(val: unknown): string {
  return val === null || val === undefined ? "" : String(val);
}

function rowsEqual(a: StockEntryRow, b: StockEntryRow): boolean {
  for (const col of COLUMNS) {
    if (col.readOnly) continue;
    if (normalizeVal(a[col.key]) !== normalizeVal(b[col.key])) return false;
  }
  return true;
}

function csvEscape(val: unknown): string {
  if (val === null || val === undefined) return '""';
  return `"${String(val).replace(/"/g, '""')}"`;
}

export default function FrmSettingStockEntryUpdate() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  // Inputs
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [accessionNo, setAccessionNo] = useState<string>("");

  // Grid & baseline for CellValueChanged comparison
  const [rows, setRows] = useState<StockEntryRow[]>([]);
  const [savedRows, setSavedRows] = useState<StockEntryRow[]>([]);
  const [hasSearched, setHasSearched] = useState<boolean>(false);

  // Busy & modal state
  const [loading, setLoading] = useState<boolean>(false);
  const [savingIdx, setSavingIdx] = useState<number | null>(null);
  const [deletingAcc, setDeletingAcc] = useState<string | null>(null);
  const [confirmDeleteAcc, setConfirmDeleteAcc] = useState<string | null>(null);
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

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!accessionNo.trim()) {
      setMsg({ text: "Enter Accession No.", type: "error" });
      return;
    }

    setLoading(true);
    setHasSearched(true);
    setMsg({ text: "", type: "" });

    try {
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        accessionNo: accessionNo.trim(),
      });
      const res = await reduxApiClient.get(`setting-stock-entry-update?${params.toString()}`);

      if (res.success) {
        const data: StockEntryRow[] = res.data?.data || [];
        setRows(data);
        setSavedRows(data.map((r) => ({ ...r })));
        if (data.length === 0) {
          setMsg({ text: res.data?.message || "_No Record Found_", type: "error" });
        } else {
          setMsg({ text: "", type: "" });
        }
      } else {
        setRows([]);
        setSavedRows([]);
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to load stock entry",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error searching stock entry", err);
      setMsg({ text: "Network error searching stock entry", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (
    idx: number,
    field: keyof StockEntryRow,
    value: string
  ) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const saveRowIfChanged = async (idx: number) => {
    const row = rows[idx];
    const baseline = savedRows[idx];
    if (!row || !baseline || rowsEqual(row, baseline)) return;

    const author = normalizeVal(row.Author).trim();
    const title = normalizeVal(row.Title).trim();
    if (!author) {
      setMsg({ text: "Enter Author", type: "error" });
      return;
    }
    if (!title) {
      setMsg({ text: "Enter Title", type: "error" });
      return;
    }

    setSavingIdx(idx);
    try {
      const res = await reduxApiClient.put("setting-stock-entry-update", {
        collegeName: row.CollegeName || selectedCollege,
        accessionNo: row.AccessionNo,
        dateEntry: normalizeVal(row.DateEntry).trim() || null,
        author,
        title,
        edition: normalizeVal(row.Edition).trim() || null,
        publisher: normalizeVal(row.Publisher).trim() || null,
        year: normalizeVal(row.Year).trim() || null,
        pages: normalizeVal(row.Pages).trim() || null,
        volume: normalizeVal(row.Volume).trim() || null,
        source: normalizeVal(row.Source).trim() || null,
        price: normalizeVal(row.Price).trim() || null,
        discount: normalizeVal(row.Discount).trim() || null,
        netPrice: normalizeVal(row.NetPrice).trim() || null,
        type: normalizeVal(row.Type).trim() || null,
        category: normalizeVal(row.Category).trim() || null,
        billNo: normalizeVal(row.BillNo).trim() || null,
        billDate: normalizeVal(row.BillDate).trim() || null,
        classNo: normalizeVal(row.ClassNo).trim() || null,
        bookNo: normalizeVal(row.BookNo).trim() || null,
        remarks: normalizeVal(row.Remarks).trim() || null,
        location: normalizeVal(row.Location).trim() || null,
        firstName: normalizeVal(row.FirstName).trim() || null,
        sirName: normalizeVal(row.SirName).trim() || null,
        firstAuthorForeName: normalizeVal(row.FirstAuthorForeName).trim() || null,
        firstAuthorSirName: normalizeVal(row.FirstAuthorSirName).trim() || null,
        secondAuthorForeName: normalizeVal(row.SecondAuthorForeName).trim() || null,
        secondAuthorSirName: normalizeVal(row.SecondAuthorSirName).trim() || null,
        thirdAuthorForeName: normalizeVal(row.ThirdAuthorForeName).trim() || null,
        thirdAuthorSirName: normalizeVal(row.ThirdAuthorSirName).trim() || null,
        moreThanThreeAuthors: normalizeVal(row.MoreThanThreeAuthors).trim() || null,
        subTitle: normalizeVal(row.SubTitle).trim() || null,
        isbn: normalizeVal(row.ISBN).trim() || null,
        place: normalizeVal(row.Place).trim() || null,
        series: normalizeVal(row.Series).trim() || null,
        bookSize: normalizeVal(row.BookSize).trim() || null,
        subject1: normalizeVal(row.Subject1).trim() || null,
        subject2: normalizeVal(row.Subject2).trim() || null,
        bindingBook: normalizeVal(row.BindingBook).trim() || null,
      });

      if (res.success) {
        setSavedRows((prev) =>
          prev.map((s, i) => (i === idx ? { ...row, Author: author, Title: title } : s))
        );
        setMsg({
          text: res.data?.message || `Accession No. ${row.AccessionNo} updated successfully`,
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to update stock entry",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error updating stock entry", err);
      setMsg({ text: "Network error updating stock entry", type: "error" });
    } finally {
      setSavingIdx(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteAcc) return;
    const accNo = confirmDeleteAcc;
    setConfirmDeleteAcc(null);
    setDeletingAcc(accNo);

    try {
      const targetRow = rows.find((r) => String(r.AccessionNo) === accNo);
      const res = await reduxApiClient.request("DELETE", "setting-stock-entry-update", {
        collegeName: targetRow?.CollegeName || selectedCollege,
        accessionNo: accNo,
      });

      if (res.success) {
        setRows((prev) => prev.filter((r) => String(r.AccessionNo) !== accNo));
        setSavedRows((prev) => prev.filter((r) => String(r.AccessionNo) !== accNo));
        setMsg({
          text: res.data?.message || `Accession No. ${accNo} deleted successfully`,
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to delete stock entry",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error deleting stock entry", err);
      setMsg({ text: "Network error deleting stock entry", type: "error" });
    } finally {
      setDeletingAcc(null);
    }
  };

  const handleExportToExcel = () => {
    if (rows.length === 0) {
      setMsg({ text: "No Record to Print", type: "error" });
      return;
    }

    const headers = COLUMNS.map((c) => c.header);
    const lines = [headers.join(",")];
    for (const row of rows) {
      lines.push(
        COLUMNS.map((c) =>
          csvEscape(c.key === "DateEntry" ? row.DateEntryDisplay || row.DateEntry : row[c.key])
        ).join(",")
      );
    }

    const csvContent = "\uFEFF" + lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Update_Stock_Entry_${accessionNo.trim() || "export"}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setMsg({ text: `Exported ${rows.length} record(s)`, type: "success" });
  };

  return (
    <div className="w-full space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Settings</span>
            <span>/</span>
            <span>Update Stock Entry</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Update Stock Entry
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search a book by College Name and Accession No., edit Stock Register details inline, or export to Excel/CSV.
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

      {/* Enter Accession No Filter Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 sm:p-6 shadow-sm">
        <div className="border-b border-gray-100 dark:border-gray-800 pb-3 mb-4">
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-100">
            Enter Accession No
          </h2>
        </div>

        <form onSubmit={handleSearch} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-4">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              College Name <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedCollege}
              onChange={(e) => {
                setSelectedCollege(e.target.value);
                setRows([]);
                setSavedRows([]);
                setHasSearched(false);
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

          <div className="lg:col-span-3">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Enter Accession No. <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={accessionNo}
              onChange={(e) => setAccessionNo(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter Accession No."
              className="w-full h-11 px-3.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
            />
          </div>

          <div className="lg:col-span-5 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 min-w-[100px] h-11 px-4 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              <span>Search</span>
            </button>

            <button
              type="button"
              onClick={handleExportToExcel}
              disabled={loading}
              className="flex-1 min-w-[135px] h-11 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Export To Excel</span>
            </button>

            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 min-w-[90px] h-11 px-4 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition flex items-center justify-center cursor-pointer"
            >
              Close
            </button>
          </div>
        </form>
      </div>

      {/* Accession No. Details Grid Card */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Accession No. Details
            </span>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
              Records Found : {hasSearched ? rows.length : 0}
            </h3>
          </div>
          {rows.length > 0 && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              CollegeName &amp; Accession No. are read-only. Edit fields and press Enter or click away to save automatically.
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-[500px] min-h-[250px]">
          <table className="w-full text-left text-xs whitespace-nowrap">
            {rows.length > 0 && (
              <thead className="sticky top-0 z-10 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] font-bold">
                <tr>
                  {COLUMNS.map((col) => (
                    <th key={col.key} className={`py-3 px-3 ${col.width}`}>
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    <div className="inline-flex items-center gap-2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                      <span>Searching Stock Register...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="py-16 text-center text-gray-400 dark:text-gray-500">
                    {hasSearched
                      ? "_No Record Found_"
                      : "Select College Name, enter Accession No., and click Search."}
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => {
                  const baseline = savedRows[idx];
                  const isDirty = baseline ? !rowsEqual(row, baseline) : false;
                  const accStr = String(row.AccessionNo);

                  const cellInputCls =
                    "w-full h-8 px-2 bg-white dark:bg-[#0a1226] border border-gray-200 dark:border-[#1f2f55] rounded text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none";

                  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur();
                    }
                  };

                  return (
                    <tr
                      key={`${accStr}-${idx}`}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (
                          e.key === "Delete" &&
                          e.target === e.currentTarget &&
                          deletingAcc !== accStr &&
                          savingIdx !== idx
                        ) {
                          setConfirmDeleteAcc(accStr);
                        }
                      }}
                      className={
                        isDirty
                          ? "bg-amber-50/50 dark:bg-amber-950/20"
                          : "hover:bg-blue-50/30 dark:hover:bg-blue-950/20"
                      }
                    >
                      {COLUMNS.map((col) => {
                        if (col.readOnly) {
                          return (
                            <td
                              key={col.key}
                              className={`py-2 px-3 ${
                                col.key === "AccessionNo"
                                  ? "font-bold text-blue-600 dark:text-blue-400"
                                  : "text-gray-500 dark:text-gray-400"
                              }`}
                            >
                              {row[col.key] || "-"}
                            </td>
                          );
                        }
                        return (
                          <td key={col.key} className="py-2 px-3">
                            <input
                              type={col.type || "text"}
                              step={col.type === "number" ? "any" : undefined}
                              value={normalizeVal(row[col.key])}
                              onChange={(e) => handleFieldChange(idx, col.key, e.target.value)}
                              onBlur={() => saveRowIfChanged(idx)}
                              onKeyDown={handleKeyDown}
                              className={cellInputCls}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteAcc && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Confirm Delete
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Are you sure that you want to permanently delete the selected item (Accession No.{" "}
              <span className="font-bold">{confirmDeleteAcc}</span>)?
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAcc(null)}
                className="px-4 py-2 rounded-xl border border-gray-300 dark:border-[#1f2f55] text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
