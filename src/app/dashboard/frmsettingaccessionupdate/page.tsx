"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface Lookups {
  publishers: string[];
  categories: string[];
  sources: string[];
  types: string[];
}

function getTodayDdMmYyyy(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function buildAuthorString(
  fn1: string,
  sn1: string,
  fn2: string,
  sn2: string,
  fn3: string,
  sn3: string,
  andOther: boolean
): string {
  if (andOther) {
    return `${sn1} ${fn1} and others`.trimStart();
  }
  let author = `${sn1} ${fn1}`;
  if (sn2.trim().length > 0 || fn2.trim().length > 0) {
    author += `, ${sn2} ${fn2}`;
  }
  if (sn3.trim().length > 0 || fn3.trim().length > 0) {
    author += `, ${sn3} ${fn3}`;
  }
  return author;
}

function mergeOption(list: string[], current: string): string[] {
  if (!current || current === "Select" || list.includes(current)) return list;
  return [current, ...list];
}

export default function FrmSettingAccessionUpdate() {
  const router = useRouter();
  const { user } = useAppSelector((state) => state.auth);

  // Header & lookups
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [accessionNo, setAccessionNo] = useState<string>("");
  const [lookups, setLookups] = useState<Lookups>({
    publishers: [],
    categories: [],
    sources: [],
    types: ["General", "Reference"],
  });

  // Book fields (Accession No. Detail)
  const [title, setTitle] = useState<string>("");
  const [forename1, setForename1] = useState<string>("");
  const [sirname1, setSirname1] = useState<string>("");
  const [forename2, setForename2] = useState<string>("");
  const [sirname2, setSirname2] = useState<string>("");
  const [forename3, setForename3] = useState<string>("");
  const [sirname3, setSirname3] = useState<string>("");
  const [andOther, setAndOther] = useState<boolean>(false);
  const [author, setAuthor] = useState<string>("");

  const [publisher, setPublisher] = useState<string>("Select");
  const [edition, setEdition] = useState<string>("");
  const [price, setPrice] = useState<string>("");
  const [discount, setDiscount] = useState<string>("");
  const [netPrice, setNetPrice] = useState<string>("");
  const [bookType, setBookType] = useState<string>("Select");
  const [category, setCategory] = useState<string>("Select");
  const [source, setSource] = useState<string>("Select");
  const [year, setYear] = useState<string>("");
  const [pages, setPages] = useState<string>("");
  const [billNo, setBillNo] = useState<string>("");
  const [billDate, setBillDate] = useState<string>(getTodayDdMmYyyy);
  const [location, setLocation] = useState<string>("");
  const [classNo, setClassNo] = useState<string>("");
  const [bookNo, setBookNo] = useState<string>("");
  const [subtitle, setSubtitle] = useState<string>("");
  const [isbn, setIsbn] = useState<string>("");
  const [place, setPlace] = useState<string>("");
  const [bookSize, setBookSize] = useState<string>("");
  const [series, setSeries] = useState<string>("");
  const [subject1, setSubject1] = useState<string>("");
  const [subject2, setSubject2] = useState<string>("");
  const [remarks, setRemarks] = useState<string>("");
  const [bindingBook, setBindingBook] = useState<string>("Yes");

  // Issue Detail fields
  const [issueDate, setIssueDate] = useState<string>("");
  const [whomIssued, setWhomIssued] = useState<string>("");
  const [idNo, setIdNo] = useState<string>("");
  const [discipline, setDiscipline] = useState<string>("");
  const [returnDate, setReturnDate] = useState<string>("");
  const [issueRemarks, setIssueRemarks] = useState<string>("");
  const [studentSnap, setStudentSnap] = useState<string | null>(null);
  const [issueStatusMsg, setIssueStatusMsg] = useState<string>("");

  // UI state
  const [searching, setSearching] = useState<boolean>(false);
  const [updatingBook, setUpdatingBook] = useState<boolean>(false);
  const [updatingIssue, setUpdatingIssue] = useState<boolean>(false);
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

  const loadLookups = async (college: string) => {
    if (!college || college === "Select") return;
    try {
      const params = new URLSearchParams({ collegeName: college });
      const res = await reduxApiClient.get(`setting-accession-update/lookups?${params.toString()}`);
      if (res.success && res.data?.data) {
        setLookups({
          publishers: res.data.data.publishers || [],
          categories: res.data.data.categories || [],
          sources: res.data.data.sources || [],
          types: res.data.data.types || ["General", "Reference"],
        });
      }
    } catch (err) {
      console.error("Failed to load accession lookups", err);
    }
  };

  useEffect(() => {
    if (selectedCollege && selectedCollege !== "Select") {
      loadLookups(selectedCollege);
    }
  }, [selectedCollege]);

  const clearBookFields = (resetTop = false) => {
    if (resetTop) {
      setSelectedCollege("Select");
      setAccessionNo("");
    }
    setTitle("");
    setForename1("");
    setSirname1("");
    setForename2("");
    setSirname2("");
    setForename3("");
    setSirname3("");
    setAndOther(false);
    setAuthor("");
    setPublisher(resetTop ? "Select" : "");
    setEdition("");
    setPrice("");
    setDiscount("");
    setNetPrice("");
    setBookType(resetTop ? "Select" : "");
    setCategory(resetTop ? "Select" : "");
    setSource(resetTop ? "Select" : "");
    setYear("");
    setPages("");
    setBillNo("");
    setBillDate("");
    setLocation("");
    setClassNo("");
    setBookNo("");
    setSubtitle("");
    setIsbn("");
    setPlace("");
    setBookSize("");
    setSeries("");
    setSubject1("");
    setSubject2("");
    setRemarks("");
    setBindingBook("Yes");

    setIssueDate("");
    setWhomIssued("");
    setIdNo("");
    setDiscipline("");
    setReturnDate("");
    setIssueRemarks("");
    setStudentSnap(null);
    setIssueStatusMsg("");
  };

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

    setSearching(true);
    setMsg({ text: "", type: "" });

    try {
      await loadLookups(selectedCollege);
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        accessionNo: accessionNo.trim(),
      });
      const res = await reduxApiClient.get(`setting-accession-update?${params.toString()}`);

      if (res.success && res.data?.data) {
        const { book, issue } = res.data.data;

        if (book) {
          setBindingBook(book.BindingBook != null ? String(book.BindingBook) : "");
          setTitle(book.Title ?? "");
          setForename1(book.FirstAuthorForeName ?? "");
          setSirname1(book.FirstAuthorSirName ?? "");
          setForename2(book.SecondAuthorForeName ?? "");
          setSirname2(book.SecondAuthorSirName ?? "");
          setForename3(book.ThirdAuthorForeName ?? "");
          setSirname3(book.ThirdAuthorSirName ?? "");
          setAndOther(String(book.MoreThanThreeAuthors || "").toLowerCase() === "true");
          setAuthor(book.Author ?? "");
          setEdition(book.Edition ?? "");
          setPrice(book.Price != null ? String(book.Price) : "");
          setDiscount(book.Discount != null ? String(book.Discount) : "");
          setNetPrice(book.NetPrice != null ? String(book.NetPrice) : "");
          setYear(book.Year != null ? String(book.Year) : "");
          setPages(book.Pages != null ? String(book.Pages) : "");
          setBillNo(book.BillNo ?? "");
          setBillDate(book.BillDate && String(book.BillDate).trim() ? String(book.BillDate) : getTodayDdMmYyyy());
          setLocation(book.Location ?? "");
          setClassNo(book.ClassNo ?? "");
          setBookNo(book.BookNo ?? "");
          setSubtitle(book.SubTitle ?? "");
          setIsbn(book.ISBN ?? "");
          setPlace(book.Place ?? "");
          setBookSize(book.BookSize ?? "");
          setSeries(book.Series ?? "");
          setSubject1(book.Subject1 ?? "");
          setSubject2(book.Subject2 ?? "");
          setRemarks(book.Remarks ?? "");
          setPublisher(book.Publisher ?? "Select");
          setBookType(book.Type ?? "Select");
          setCategory(book.Category ?? "Select");
          setSource(book.Source ?? "Select");
          setMsg({ text: "", type: "" });
        } else {
          clearBookFields(false);
          setMsg({ text: res.data?.message || "_No Record Found_", type: "error" });
        }

        if (issue) {
          setIssueDate(issue.IssueDate || "");
          setWhomIssued(issue.WhomIssued || "");
          setIdNo(issue.IDNo || "");
          setDiscipline(issue.Discipline || "");
          setReturnDate(issue.LastReturnDate || "");
          setIssueRemarks(issue.Remarks || "");
          setStudentSnap(issue.Snap || null);
          setIssueStatusMsg("");
        } else {
          setIssueDate("");
          setWhomIssued("");
          setIdNo("");
          setDiscipline("");
          setReturnDate("");
          setIssueRemarks("");
          setStudentSnap(null);
          setIssueStatusMsg("Not Issued");
        }
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to search Accession No.",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error searching accession no.", err);
      setMsg({ text: "Network error searching Accession No.", type: "error" });
    } finally {
      setSearching(false);
    }
  };

  const updateAuthorName = (
    fn1: string,
    sn1: string,
    fn2: string,
    sn2: string,
    fn3: string,
    sn3: string,
    otherChecked: boolean
  ) => {
    setAuthor(buildAuthorString(fn1, sn1, fn2, sn2, fn3, sn3, otherChecked));
  };

  const handleDiscountBlur = () => {
    const p = price.trim() === "" ? 0 : Number(price);
    const d = discount.trim() === "" ? 0 : Number(discount);
    if (price.trim() === "") setPrice("0");
    if (discount.trim() === "") setDiscount("0");
    if (!isNaN(p) && !isNaN(d)) {
      const calculated = Math.trunc(p) - Math.trunc(p) * (Math.trunc(d) / 100);
      setNetPrice(String(calculated));
    }
  };

  const handleUpdateBook = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!accessionNo.trim()) {
      setMsg({ text: "Enter Accession No.", type: "error" });
      return;
    }

    const quoteChecks: [string, string][] = [
      [title, "' is not allowed in Title"],
      [forename1, "' is not allowed in Author Forename"],
      [forename2, "' is not allowed in Author Forename"],
      [forename3, "' is not allowed in Author Forename"],
      [sirname1, "' is not allowed in Author Surname"],
      [sirname2, "' is not allowed in Author Surname"],
      [sirname3, "' is not allowed in Author Surname"],
      [edition, "Invalid Edition"],
      [location, "Invalid Location"],
      [subtitle, "Invalid Subtitle"],
      [subject1, "Invalid Subject1"],
      [subject2, "Invalid Subject2"],
      [remarks, "Invalid Remarks"],
      [series, "Invalid Series"],
    ];
    for (const [val, errMsg] of quoteChecks) {
      if (val.includes("'")) {
        setMsg({ text: errMsg, type: "error" });
        return;
      }
    }

    setUpdatingBook(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await reduxApiClient.put("setting-accession-update/book", {
        collegeName: selectedCollege,
        accessionNo: accessionNo.trim(),
        bindingBook,
        title,
        forename1,
        sirname1,
        forename2,
        sirname2,
        forename3,
        sirname3,
        moreThanThreeAuthors: andOther,
        author,
        publisher,
        edition,
        price,
        discount,
        netPrice,
        type: bookType,
        category,
        source,
        year,
        pages,
        billNo,
        billDate,
        location,
        classNo,
        bookNo,
        subtitle,
        isbn,
        place,
        bookSize,
        series,
        subject1,
        subject2,
        remarks,
      });

      if (res.success) {
        setMsg({ text: res.data?.message || "Updated Successfully", type: "success" });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to update book details",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error updating book details", err);
      setMsg({ text: "Network error updating book details", type: "error" });
    } finally {
      setUpdatingBook(false);
    }
  };

  const handleUpdateIssueRemarks = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!accessionNo.trim()) {
      setMsg({ text: "Enter Accession No", type: "error" });
      return;
    }
    if (!idNo.trim()) {
      setMsg({ text: "Zero ID No. Length is not allowed.", type: "error" });
      return;
    }

    setUpdatingIssue(true);
    setMsg({ text: "", type: "" });

    try {
      const res = await reduxApiClient.put("setting-accession-update/issue-remarks", {
        collegeName: selectedCollege,
        accessionNo: accessionNo.trim(),
        idNo: idNo.trim(),
        remarks: issueRemarks,
      });

      if (res.success) {
        setMsg({
          text: res.data?.message || "Issue Detail Update Successfully",
          type: "success",
        });
      } else {
        setMsg({
          text: res.error?.message || res.data?.message || "Failed to update issue remarks",
          type: "error",
        });
      }
    } catch (err) {
      console.error("Error updating issue remarks", err);
      setMsg({ text: "Network error updating issue detail", type: "error" });
    } finally {
      setUpdatingIssue(false);
    }
  };

  const sanitizeDecimal = (v: string) => v.replace(/[^0-9.]/g, "");
  const sanitizeIsbn = (v: string) => v.replace(/[^0-9.\-]/g, "");

  const inputCls =
    "w-full h-9 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500";
  const readonlyCls =
    "w-full h-9 px-3 bg-gray-100 dark:bg-[#0a1226]/70 border border-gray-200 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm text-gray-700 dark:text-gray-300";
  const labelCls = "text-xs font-semibold text-gray-700 dark:text-gray-300";

  return (
    <div className="w-full space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-6 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Settings</span>
            <span>/</span>
            <span>Accession Update</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900 dark:text-white mt-1">
            Accession Update
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Search by College Name and Accession No. to update book Stock Register details and Issue remarks.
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

      {/* Top Search & Action Bar */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-4 sm:p-5 shadow-sm">
        <form onSubmit={handleSearch} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-4">
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1">
              College Name <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedCollege}
              onChange={(e) => {
                setSelectedCollege(e.target.value);
                setMsg({ text: "", type: "" });
              }}
              className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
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
            <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 uppercase tracking-wider mb-1">
              Enter Accession No. <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={accessionNo}
              onChange={(e) => setAccessionNo(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter Accession No."
              className="w-full h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="lg:col-span-5 flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={searching}
              className="flex-1 min-w-[90px] h-10 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              {searching ? "Searching..." : "Search"}
            </button>
            <button
              type="button"
              onClick={handleUpdateBook}
              disabled={updatingBook || searching}
              className="flex-1 min-w-[90px] h-10 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              {updatingBook ? "Updating..." : "Update"}
            </button>
            <button
              type="button"
              onClick={() => {
                clearBookFields(true);
                setMsg({ text: "", type: "" });
              }}
              className="flex-1 min-w-[95px] h-10 px-4 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              New Entry
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 min-w-[80px] h-10 px-4 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </form>
      </div>

      {/* Main Split Panels: Accession No. Detail (left) + Issue Detail (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Accession No. Detail */}
        <div className="xl:col-span-7 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-gray-800 dark:text-gray-100 border-b border-gray-100 dark:border-gray-800 pb-2">
            Accession No. Detail
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <label className={`sm:col-span-3 ${labelCls}`}>Title</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Author 1 Forename</label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={forename1}
                onChange={(e) => {
                  const v = e.target.value;
                  setForename1(v);
                  updateAuthorName(v, sirname1, forename2, sirname2, forename3, sirname3, andOther);
                }}
                className={inputCls}
              />
            </div>
            <label className={`sm:col-span-2 sm:text-right ${labelCls}`}>Sir Name</label>
            <div className="sm:col-span-2">
              <input
                type="text"
                value={sirname1}
                onChange={(e) => {
                  const v = e.target.value;
                  setSirname1(v);
                  updateAuthorName(forename1, v, forename2, sirname2, forename3, sirname3, andOther);
                }}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 inline-flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={andOther}
                onChange={(e) => {
                  const chk = e.target.checked;
                  setAndOther(chk);
                  if (chk) {
                    setForename2("");
                    setForename3("");
                    setSirname2("");
                    setSirname3("");
                    updateAuthorName(forename1, sirname1, "", "", "", "", true);
                  } else {
                    updateAuthorName(forename1, sirname1, forename2, sirname2, forename3, sirname3, false);
                  }
                }}
                className="accent-blue-600 cursor-pointer"
              />
              <span>And Other</span>
            </label>

            <label className={`sm:col-span-3 ${labelCls}`}>Author 2 Forename</label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={forename2}
                onChange={(e) => {
                  const v = e.target.value;
                  setForename2(v);
                  updateAuthorName(forename1, sirname1, v, sirname2, forename3, sirname3, andOther);
                }}
                className={inputCls}
              />
            </div>
            <label className={`sm:col-span-2 sm:text-right ${labelCls}`}>Sir Name</label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={sirname2}
                onChange={(e) => {
                  const v = e.target.value;
                  setSirname2(v);
                  updateAuthorName(forename1, sirname1, forename2, v, forename3, sirname3, andOther);
                }}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Author 3 Forename</label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={forename3}
                onChange={(e) => {
                  const v = e.target.value;
                  setForename3(v);
                  updateAuthorName(forename1, sirname1, forename2, sirname2, v, sirname3, andOther);
                }}
                className={inputCls}
              />
            </div>
            <label className={`sm:col-span-2 sm:text-right ${labelCls}`}>Sir Name</label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={sirname3}
                onChange={(e) => {
                  const v = e.target.value;
                  setSirname3(v);
                  updateAuthorName(forename1, sirname1, forename2, sirname2, forename3, v, andOther);
                }}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Author</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Publisher</label>
            <div className="sm:col-span-9">
              <select
                value={publisher || "Select"}
                onChange={(e) => setPublisher(e.target.value)}
                className={inputCls}
              >
                <option value="Select">Select</option>
                {mergeOption(lookups.publishers, publisher).map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Edition</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={edition}
                onChange={(e) => setEdition(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Price</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={price}
                onChange={(e) => setPrice(sanitizeDecimal(e.target.value))}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Discount</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={discount}
                onChange={(e) => setDiscount(sanitizeDecimal(e.target.value))}
                onBlur={handleDiscountBlur}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Net Price</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={netPrice}
                onChange={(e) => setNetPrice(sanitizeDecimal(e.target.value))}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Type</label>
            <div className="sm:col-span-9">
              <select
                value={bookType || "Select"}
                onChange={(e) => setBookType(e.target.value)}
                className={inputCls}
              >
                <option value="Select">Select</option>
                {mergeOption(lookups.types, bookType).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Category</label>
            <div className="sm:col-span-9">
              <select
                value={category || "Select"}
                onChange={(e) => setCategory(e.target.value)}
                className={inputCls}
              >
                <option value="Select">Select</option>
                {mergeOption(lookups.categories, category).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Source</label>
            <div className="sm:col-span-9">
              <select
                value={source || "Select"}
                onChange={(e) => setSource(e.target.value)}
                className={inputCls}
              >
                <option value="Select">Select</option>
                {mergeOption(lookups.sources, source).map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Year</label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={year}
                onChange={(e) => setYear(sanitizeDecimal(e.target.value))}
                className={inputCls}
              />
            </div>
            <label className={`sm:col-span-2 sm:text-right ${labelCls}`}>Pages</label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={pages}
                onChange={(e) => setPages(sanitizeDecimal(e.target.value))}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Bill No.</label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={billNo}
                onChange={(e) => setBillNo(sanitizeDecimal(e.target.value))}
                className={inputCls}
              />
            </div>
            <label className={`sm:col-span-2 sm:text-right ${labelCls}`}>Bill Date</label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={billDate}
                onChange={(e) => setBillDate(e.target.value)}
                placeholder="dd/MM/yyyy"
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Location</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Class No.</label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={classNo}
                onChange={(e) => setClassNo(sanitizeDecimal(e.target.value))}
                className={inputCls}
              />
            </div>
            <label className={`sm:col-span-2 sm:text-right ${labelCls}`}>Book No.</label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={bookNo}
                onChange={(e) => setBookNo(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Subtitle</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>ISBN</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(sanitizeIsbn(e.target.value))}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Place</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Book Size</label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={bookSize}
                onChange={(e) => setBookSize(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Series</label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={series}
                onChange={(e) => setSeries(e.target.value)}
                className={inputCls}
              />
            </div>
            <label className={`sm:col-span-2 sm:text-right ${labelCls}`}>Subject Heading</label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={subject1}
                onChange={(e) => setSubject1(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Subject Heading</label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={subject2}
                onChange={(e) => setSubject2(e.target.value)}
                className={inputCls}
              />
            </div>
            <label className={`sm:col-span-2 sm:text-right ${labelCls}`}>Remarks</label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className={inputCls}
              />
            </div>

            <label className={`sm:col-span-3 ${labelCls}`}>Binding</label>
            <div className="sm:col-span-9">
              <select
                value={bindingBook}
                onChange={(e) => setBindingBook(e.target.value)}
                className={inputCls}
              >
                <option value="">Select</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right: Issue Detail */}
        <div className="xl:col-span-5 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-2">
            <h2 className="text-base font-bold text-gray-800 dark:text-gray-100">
              Issue Detail
            </h2>
            {issueStatusMsg && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
                {issueStatusMsg}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-8 space-y-2.5">
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className={`col-span-5 ${labelCls}`}>Issue Date</label>
                <input type="text" readOnly value={issueDate} className={`col-span-7 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className={`col-span-5 ${labelCls}`}>Whom Issued</label>
                <input type="text" readOnly value={whomIssued} className={`col-span-7 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className={`col-span-5 ${labelCls}`}>ID No.</label>
                <input type="text" readOnly value={idNo} className={`col-span-7 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className={`col-span-5 ${labelCls}`}>Course</label>
                <input type="text" readOnly value={discipline} className={`col-span-7 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className={`col-span-5 ${labelCls}`}>Return Date</label>
                <input type="text" readOnly value={returnDate} className={`col-span-7 ${readonlyCls}`} />
              </div>
              <div className="grid grid-cols-12 gap-2 items-start">
                <label className={`col-span-5 pt-2 ${labelCls}`}>Remarks</label>
                <textarea
                  rows={3}
                  value={issueRemarks}
                  onChange={(e) => setIssueRemarks(e.target.value)}
                  className="col-span-7 p-2.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={handleUpdateIssueRemarks}
                  disabled={updatingIssue || searching}
                  className="h-9 px-6 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer"
                >
                  {updatingIssue ? "Updating..." : "Update"}
                </button>
              </div>
            </div>

            {/* Student Photo */}
            <div className="sm:col-span-4 flex flex-col items-center">
              <div className="w-28 h-32 rounded-xl border border-gray-200 dark:border-[#1f2f55] bg-gray-50 dark:bg-[#0a1226] flex items-center justify-center overflow-hidden shadow-xs">
                {studentSnap ? (
                  <img
                    src={studentSnap}
                    alt="Borrower"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-gray-400 dark:text-gray-500 text-center px-2">
                    No Photo
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
