"use client";

import React, { useState, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";

interface IssuedBookRow {
  AccessionNo: string | number | null;
  Title: string | null;
  Author: string | null;
  IssueDate: string | null;
  LastReturnDate: string | null;
  Condition: string | null;
  Remarks: string | null;
  isOverdue: boolean;
}

interface IssuedCdRow {
  SerialNo: string | number | null;
  Title: string | null;
  IssueType: string | null;
  IssueDate: string | null;
  MagazineID: string | number | null;
  Remarks: string | null;
  isOverdue: boolean;
}

interface FineRow {
  AccessionNo: string | number | null;
  Title: string | null;
  Author: string | null;
  DateOfIssue: string | null;
  LastReturnDate: string | null;
  DateOfFine: string | null;
  Fine: number | string | null;
  FineStatus: string | null;
}

interface PersonProfile {
  personType: "student" | "staff";
  showFine: boolean;
  collegeName: string;
  name: string;
  batchOrDept: string;
  courseOrDesig: string;
  rollOrId: string;
  snap: string | null;
  booksIssued: IssuedBookRow[];
  cdsIssued: IssuedCdRow[];
  fineDetail: FineRow[];
  totalFine: number;
}

export default function FrmSearchPersonID() {
  const [searchBy, setSearchBy] = useState<"id" | "univ">("id");
  const [personId, setPersonId] = useState<string>("");
  const [profile, setProfile] = useState<PersonProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

  const runSearch = async (cancelled: boolean) => {
    const trimmed = personId.trim();
    if (!trimmed) {
      setProfile(null);
      setMsg({ text: "Enter Person ID", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });

    try {
      const params = new URLSearchParams({
        personId: trimmed,
        searchBy,
        cancelled: cancelled ? "true" : "false",
      });

      const res = await reduxApiClient.get(`search-person-id?${params.toString()}`);

      if (res.success && res.data?.data) {
        setProfile(res.data.data);
        setMsg({ text: "", type: "" });
      } else {
        setProfile(null);
        setMsg({ text: res.data?.message || res.error?.message || "Invalid ID No.", type: "error" });
      }
    } catch (err: any) {
      console.error("Error searching Person ID:", err);
      setProfile(null);
      setMsg({ text: err.message || "Server error searching Person ID", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleStatusSubmit = (e?: FormEvent) => {
    if (e) e.preventDefault();
    runSearch(false);
  };

  const handleCloseReset = () => {
    setPersonId("");
    setProfile(null);
    setMsg({ text: "", type: "" });
  };

  const isStaff = profile?.personType === "staff";
  const books = profile?.booksIssued || [];
  const cds = profile?.cdsIssued || [];
  const fines = profile?.fineDetail || [];
  const showFineSection = profile ? profile.showFine : true;

  const readonlyCls =
    "w-full h-9 px-3 bg-gray-100 dark:bg-[#080f20] border border-gray-200 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm font-medium text-gray-800 dark:text-gray-200 outline-none";

  return (
    <div className="w-full space-y-5">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-5 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search Management</span>
            <span>/</span>
            <span>Person ID</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 dark:text-white mt-0.5">
            Search Person ID
          </h1>
        </div>

        {/* Live Status Message */}
        {msg.text && (
          <div
            className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm ${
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

      {/* Top Split: Search By + Personal Detail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Search By & Buttons */}
        <form
          onSubmit={handleStatusSubmit}
          className="xl:col-span-5 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-sm space-y-4"
        >
          <div className="flex flex-wrap items-center gap-5">
            <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              Search By :
            </span>
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="searchBy"
                checked={searchBy === "id"}
                onChange={() => setSearchBy("id")}
                className="accent-blue-600 cursor-pointer"
              />
              <span>ID No.</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
              <input
                type="radio"
                name="searchBy"
                checked={searchBy === "univ"}
                onChange={() => setSearchBy("univ")}
                className="accent-blue-600 cursor-pointer"
              />
              <span>Univ. Roll No.</span>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <label className="w-24 shrink-0 text-sm font-semibold text-gray-700 dark:text-gray-300">
              Person ID <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={personId}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, "");
                setPersonId(digitsOnly);
              }}
              placeholder={searchBy === "univ" ? "Enter Univ. Roll No." : "Enter Person ID"}
              className="flex-1 h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="h-10 px-5 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loading ? "Loading..." : "Status"}
            </button>
            <button
              type="button"
              onClick={handleCloseReset}
              className="h-10 px-5 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => runSearch(true)}
              disabled={loading}
              className="h-10 px-4 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/30 dark:hover:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 disabled:opacity-50 font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Cancel Admission
            </button>
          </div>
        </form>

        {/* Right: Personal Detail + Photo */}
        <div className="xl:col-span-7 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-sm">
          <h2 className="text-sm font-bold text-gray-800 dark:text-gray-100 border-b border-gray-100 dark:border-gray-800 pb-2 mb-3">
            Personal Detail
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-9 space-y-2.5">
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-4 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  College Name
                </label>
                <input type="text" readOnly value={profile?.collegeName || ""} className={`col-span-8 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-4 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Name
                </label>
                <input type="text" readOnly value={profile?.name || ""} className={`col-span-8 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-4 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  {isStaff ? "Department" : "Batch"}
                </label>
                <input type="text" readOnly value={profile?.batchOrDept || ""} className={`col-span-8 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-4 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  {isStaff ? "Designation" : "Course"}
                </label>
                <input type="text" readOnly value={profile?.courseOrDesig || ""} className={`col-span-8 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-4 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  {isStaff ? "ID No." : "Roll No."}
                </label>
                <input type="text" readOnly value={profile?.rollOrId || ""} className={`col-span-8 ${readonlyCls}`} />
              </div>
            </div>

            <div className="sm:col-span-3 flex justify-center">
              <div className="w-28 h-32 rounded-xl border border-gray-300 dark:border-[#1f2f55] bg-gray-100 dark:bg-[#0a1226] flex items-center justify-center overflow-hidden">
                {profile?.snap ? (
                  <img src={profile.snap} alt="Person" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-xs text-gray-400">No Photo</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Book's Issued Detail */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Book&apos;s Issued Detail
            </h3>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
              <span className="w-3.5 h-2.5 bg-red-600 inline-block rounded-xs" />
              Book&apos;s Over Due
            </span>
          </div>
          {profile && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              Books Issued : {books.length}
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-[260px] min-h-[120px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            {books.length > 0 && (
              <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold">
                <tr>
                  <th className="py-3 px-4">Accession No</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Last Return Date</th>
                  <th className="py-3 px-4">Condition</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-medium">
              {books.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-gray-400 dark:text-gray-500">
                    {profile ? "No books issued." : "Enter Person ID and click Status."}
                  </td>
                </tr>
              ) : (
                books.map((b, i) => (
                  <tr
                    key={`${b.AccessionNo ?? i}-${i}`}
                    className={
                      b.isOverdue
                        ? "bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200"
                        : "hover:bg-blue-50/40 dark:hover:bg-blue-950/20 text-gray-700 dark:text-gray-200"
                    }
                  >
                    <td className="py-2.5 px-4 font-bold">{b.AccessionNo ?? "-"}</td>
                    <td className="py-2.5 px-4 font-semibold">{b.Title || "-"}</td>
                    <td className="py-2.5 px-4">{b.Author || "-"}</td>
                    <td className="py-2.5 px-4">{b.IssueDate || "-"}</td>
                    <td className="py-2.5 px-4">{b.LastReturnDate || "-"}</td>
                    <td className="py-2.5 px-4">{b.Condition || "-"}</td>
                    <td className="py-2.5 px-4">{b.Remarks || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 2: CD's Issued Detail */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              CD&apos;s Issued Detail
            </h3>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 dark:text-red-400">
              <span className="w-3.5 h-2.5 bg-red-600 inline-block rounded-xs" />
              CD&apos;s Over Due
            </span>
          </div>
          {profile && (
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-50 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
              CD&apos;s Issued : {cds.length}
            </span>
          )}
        </div>

        <div className="overflow-x-auto max-h-[240px] min-h-[110px]">
          <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
            {cds.length > 0 && (
              <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold">
                <tr>
                  <th className="py-3 px-4">Serial No.</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Issue Type</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Magazine ID</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 font-medium">
              {cds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400 dark:text-gray-500">
                    {profile ? "No CDs issued." : "Enter Person ID and click Status."}
                  </td>
                </tr>
              ) : (
                cds.map((c, i) => (
                  <tr
                    key={`${c.SerialNo ?? i}-${i}`}
                    className={
                      c.isOverdue
                        ? "bg-red-100 dark:bg-red-950/60 text-red-900 dark:text-red-200"
                        : "hover:bg-blue-50/40 dark:hover:bg-blue-950/20 text-gray-700 dark:text-gray-200"
                    }
                  >
                    <td className="py-2.5 px-4 font-bold">{c.SerialNo ?? "-"}</td>
                    <td className="py-2.5 px-4 font-semibold">{c.Title || "-"}</td>
                    <td className="py-2.5 px-4">{c.IssueType || "-"}</td>
                    <td className="py-2.5 px-4">{c.IssueDate || "-"}</td>
                    <td className="py-2.5 px-4">{c.MagazineID ?? "-"}</td>
                    <td className="py-2.5 px-4">{c.Remarks || "-"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 3: Fine Detail (hidden for Staff just like GroupBox5.Visible = False) */}
      {showFineSection && (
        <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Fine Detail
            </h3>
            {profile && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                Total Fine : {profile.totalFine}
              </span>
            )}
          </div>

          <div className="overflow-x-auto max-h-[240px] min-h-[110px]">
            <table className="w-full text-left text-xs sm:text-sm whitespace-nowrap">
              {fines.length > 0 && (
                <thead className="sticky top-0 bg-gray-50 dark:bg-[#0a1226] text-gray-700 dark:text-gray-200 border-b border-gray-200 dark:border-[#1f2f55] text-xs font-bold">
                  <tr>
                    <th className="py-3 px-4">Accession No.</th>
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-4">Author</th>
                    <th className="py-3 px-4">Date of Issue</th>
                    <th className="py-3 px-4">Last Return Date</th>
                    <th className="py-3 px-4">Date of Return</th>
                    <th className="py-3 px-4">Fine</th>
                    <th className="py-3 px-4">Fine Status</th>
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-200 font-medium">
                {fines.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-400 dark:text-gray-500">
                      {profile ? "No fine records." : "Enter Person ID and click Status."}
                    </td>
                  </tr>
                ) : (
                  fines.map((f, i) => (
                    <tr
                      key={`${f.AccessionNo ?? i}-${i}`}
                      className="hover:bg-blue-50/40 dark:hover:bg-blue-950/20"
                    >
                      <td className="py-2.5 px-4 font-bold">{f.AccessionNo ?? "-"}</td>
                      <td className="py-2.5 px-4 font-semibold">{f.Title || "-"}</td>
                      <td className="py-2.5 px-4">{f.Author || "-"}</td>
                      <td className="py-2.5 px-4">{f.DateOfIssue || "-"}</td>
                      <td className="py-2.5 px-4">{f.LastReturnDate || "-"}</td>
                      <td className="py-2.5 px-4">{f.DateOfFine || "-"}</td>
                      <td className="py-2.5 px-4 font-bold">{f.Fine ?? 0}</td>
                      <td className="py-2.5 px-4">{f.FineStatus || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
