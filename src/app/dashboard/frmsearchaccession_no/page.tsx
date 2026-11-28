"use client";

import React, { useState, useEffect, FormEvent } from "react";
import { reduxApiClient } from "@/services/apiClient";
import { useAppSelector } from "@/store/hooks";

interface BookFormState {
  title: string;
  forename1: string;
  sirname1: string;
  forename2: string;
  sirname2: string;
  forename3: string;
  sirname3: string;
  moreThanThreeAuthors: boolean;
  author: string;
  publisher: string;
  edition: string;
  price: string;
  discount: string;
  netPrice: string;
  type: string;
  category: string;
  source: string;
  year: string;
  pages: string;
  billNo: string;
  billDate: string;
  location: string;
  classNo: string;
  bookNo: string;
  subtitle: string;
  isbn: string;
  place: string;
  bookSize: string;
  series: string;
  subject1: string;
  subject2: string;
  remarks: string;
  bindingBook: string;
}

interface IssueDetailState {
  issueDate: string;
  whomIssued: string;
  idNo: string;
  classRollNo: string;
  uniRollNo: string;
  discipline: string;
  returnDate: string;
  remarks: string;
  snap: string | null;
}

const EMPTY_BOOK: BookFormState = {
  title: "",
  forename1: "",
  sirname1: "",
  forename2: "",
  sirname2: "",
  forename3: "",
  sirname3: "",
  moreThanThreeAuthors: false,
  author: "",
  publisher: "Select",
  edition: "",
  price: "",
  discount: "",
  netPrice: "",
  type: "Select",
  category: "Select",
  source: "Select",
  year: "",
  pages: "",
  billNo: "",
  billDate: "",
  location: "",
  classNo: "",
  bookNo: "",
  subtitle: "",
  isbn: "",
  place: "",
  bookSize: "",
  series: "",
  subject1: "",
  subject2: "",
  remarks: "",
  bindingBook: "",
};

const EMPTY_ISSUE: IssueDetailState = {
  issueDate: "",
  whomIssued: "",
  idNo: "",
  classRollNo: "",
  uniRollNo: "",
  discipline: "",
  returnDate: "",
  remarks: "",
  snap: null,
};

function computeAuthorName(
  f1: string,
  s1: string,
  f2: string,
  s2: string,
  f3: string,
  s3: string,
  andOther: boolean
): string {
  if (andOther) {
    return `${s1} ${f1} and others`;
  }
  let res = `${s1} ${f1}`;
  if (s2.trim().length > 0 || f2.trim().length > 0) {
    res += `, ${s2} ${f2}`;
  }
  if (s3.trim().length > 0 || f3.trim().length > 0) {
    res += `, ${s3} ${f3}`;
  }
  return res;
}

function mergeOption(list: string[], current: string): string[] {
  if (!current || current === "Select" || list.includes(current)) return list;
  return [current, ...list];
}

export default function FrmSearchAccessionNo() {
  const { user } = useAppSelector((state) => state.auth);

  // College, Accession input & dropdown lookups
  const [colleges, setColleges] = useState<string[]>([]);
  const [selectedCollege, setSelectedCollege] = useState<string>("Select");
  const [accessionNo, setAccessionNo] = useState<string>("");

  const [publishers, setPublishers] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const types = ["General", "Reference"];

  // Form states
  const [book, setBook] = useState<BookFormState>(EMPTY_BOOK);
  const [issue, setIssue] = useState<IssueDetailState>(EMPTY_ISSUE);
  const [isIssued, setIsIssued] = useState<boolean | null>(null);

  // Loading & messages
  const [loading, setLoading] = useState<boolean>(false);
  const [savingBook, setSavingBook] = useState<boolean>(false);
  const [savingIssue, setSavingIssue] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ text: string; type: "error" | "info" | "success" | "" }>({
    text: "",
    type: "",
  });

  // Load Colleges on mount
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

  const loadLookups = async (college: string) => {
    if (!college || college === "Select") {
      setPublishers([]);
      setCategories([]);
      setSources([]);
      return;
    }
    try {
      const res = await reduxApiClient.get(
        `search-accession/lookups?collegeName=${encodeURIComponent(college)}`
      );
      if (res.success && res.data?.data) {
        setPublishers(res.data.data.publishers || []);
        setCategories(res.data.data.categories || []);
        setSources(res.data.data.sources || []);
      }
    } catch (err) {
      console.error("Failed to load lookups", err);
    }
  };

  // Search Accession No (mirrors btnsearch_Click & txtenteraccessionno_KeyPress)
  const handleSearch = async (e?: FormEvent) => {
    if (e) e.preventDefault();

    if (!accessionNo.trim()) {
      setMsg({ text: "Enter Accession Number", type: "error" });
      return;
    }
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }

    setLoading(true);
    setMsg({ text: "", type: "" });

    try {
      await loadLookups(selectedCollege);
      const params = new URLSearchParams({
        collegeName: selectedCollege,
        accessionNo: accessionNo.trim(),
      });
      const res = await reduxApiClient.get(`search-accession?${params.toString()}`);

      if (res.success && res.data?.data) {
        const { book: row, issue: iss, isIssued: issuedFlag } = res.data.data;

        if (row) {
          const todayDdMmYyyy = new Date().toLocaleDateString("en-GB");
          setBook({
            title: row.Title != null ? String(row.Title) : "",
            forename1: row.FirstAuthorForeName != null ? String(row.FirstAuthorForeName) : "",
            sirname1: row.FirstAuthorSirName != null ? String(row.FirstAuthorSirName) : "",
            forename2: row.SecondAuthorForeName != null ? String(row.SecondAuthorForeName) : "",
            sirname2: row.SecondAuthorSirName != null ? String(row.SecondAuthorSirName) : "",
            forename3: row.ThirdAuthorForeName != null ? String(row.ThirdAuthorForeName) : "",
            sirname3: row.ThirdAuthorSirName != null ? String(row.ThirdAuthorSirName) : "",
            moreThanThreeAuthors: String(row.MoreThanThreeAuthors || "").toLowerCase() === "true",
            author: row.Author != null ? String(row.Author) : "",
            publisher: row.Publisher != null && String(row.Publisher) !== "" ? String(row.Publisher) : "Select",
            edition: row.Edition != null ? String(row.Edition) : "",
            price: row.Price != null ? String(row.Price) : "",
            discount: row.Discount != null ? String(row.Discount) : "",
            netPrice: row.NetPrice != null ? String(row.NetPrice) : "",
            type: row.Type != null && String(row.Type) !== "" ? String(row.Type) : "Select",
            category: row.Category != null && String(row.Category) !== "" ? String(row.Category) : "Select",
            source: row.Source != null && String(row.Source) !== "" ? String(row.Source) : "Select",
            year: row.Year != null ? String(row.Year) : "",
            pages: row.Pages != null ? String(row.Pages) : "",
            billNo: row.BillNo != null ? String(row.BillNo) : "",
            billDate: row.BillDate != null && String(row.BillDate) !== "" ? String(row.BillDate) : todayDdMmYyyy,
            location: row.Location != null ? String(row.Location) : "",
            classNo: row.ClassNo != null ? String(row.ClassNo) : "",
            bookNo: row.BookNo != null ? String(row.BookNo) : "",
            subtitle: row.SubTitle != null ? String(row.SubTitle) : "",
            isbn: row.ISBN != null ? String(row.ISBN) : "",
            place: row.Place != null ? String(row.Place) : "",
            bookSize: row.BookSize != null ? String(row.BookSize) : "",
            series: row.Series != null ? String(row.Series) : "",
            subject1: row.Subject1 != null ? String(row.Subject1) : "",
            subject2: row.Subject2 != null ? String(row.Subject2) : "",
            remarks: row.Remarks != null ? String(row.Remarks) : "",
            bindingBook: row.BindingBook != null ? String(row.BindingBook) : "",
          });
          setMsg({ text: "", type: "" });
        } else {
          setBook({ ...EMPTY_BOOK, bindingBook: "Yes" });
          setMsg({ text: "_No Record Found_", type: "error" });
        }

        if (issuedFlag && iss) {
          setIsIssued(true);
          setIssue({
            issueDate: iss.IssueDate || "",
            whomIssued: iss.WhomIssued || "",
            idNo: iss.IDNo || "",
            classRollNo: iss.ClassRollNo || "",
            uniRollNo: iss.UniRollNo || "",
            discipline: iss.Discipline || "",
            returnDate: iss.LastReturnDate || "",
            remarks: iss.Remarks || "",
            snap: iss.Snap || null,
          });
        } else {
          setIsIssued(false);
          setIssue(EMPTY_ISSUE);
        }
      } else {
        setBook({ ...EMPTY_BOOK, bindingBook: "Yes" });
        setIssue(EMPTY_ISSUE);
        setIsIssued(false);
        setMsg({ text: res.error?.message || "_No Record Found_", type: "error" });
      }
    } catch (err: any) {
      console.error("Error searching accession:", err);
      setMsg({ text: err.message || "Server error searching accession number", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  // Author field updates (mirrors GenAuthorName + chkboxother_CheckedChanged)
  const updateAuthorPart = (field: keyof BookFormState, value: string) => {
    setBook((prev) => {
      const next = { ...prev, [field]: value };
      next.author = computeAuthorName(
        next.forename1,
        next.sirname1,
        next.forename2,
        next.sirname2,
        next.forename3,
        next.sirname3,
        next.moreThanThreeAuthors
      );
      return next;
    });
  };

  const toggleAndOther = (checked: boolean) => {
    setBook((prev) => {
      const next: BookFormState = {
        ...prev,
        moreThanThreeAuthors: checked,
        forename2: checked ? "" : prev.forename2,
        forename3: checked ? "" : prev.forename3,
        sirname2: checked ? "" : prev.sirname2,
        sirname3: checked ? "" : prev.sirname3,
      };
      next.author = computeAuthorName(
        next.forename1,
        next.sirname1,
        next.forename2,
        next.sirname2,
        next.forename3,
        next.sirname3,
        checked
      );
      return next;
    });
  };

  // Net Price calculation on discount blur (mirrors txtdiscount_Leave)
  const handleDiscountBlur = () => {
    const p = book.price.trim() === "" ? 0 : Number(book.price);
    const d = book.discount.trim() === "" ? 0 : Number(book.discount);
    if (!isNaN(p) && !isNaN(d)) {
      const net = p - p * (d / 100);
      setBook((prev) => ({
        ...prev,
        price: prev.price.trim() === "" ? "0" : prev.price,
        discount: prev.discount.trim() === "" ? "0" : prev.discount,
        netPrice: String(Math.round(net * 100) / 100),
      }));
    }
  };

  // Update StockRegister (mirrors btnupdate_Click)
  const handleUpdateBook = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!accessionNo.trim()) {
      setMsg({ text: "Enter Accession No.", type: "error" });
      return;
    }

    setSavingBook(true);
    setMsg({ text: "", type: "" });
    try {
      const res = await reduxApiClient.put("search-accession/book", {
        collegeName: selectedCollege,
        accessionNo: accessionNo.trim(),
        ...book,
      });
      if (res.success) {
        setMsg({ text: res.data?.message || "Updated Successfully", type: "success" });
      } else {
        setMsg({ text: res.error?.message || "Failed to update book", type: "error" });
      }
    } catch (err: any) {
      setMsg({ text: err.message || "Failed to update book", type: "error" });
    } finally {
      setSavingBook(false);
    }
  };

  // Update Issue Remarks (mirrors btnUpdateIssueDetail_Click)
  const handleUpdateIssueRemarks = async () => {
    if (!selectedCollege || selectedCollege === "Select") {
      setMsg({ text: "Select College Name", type: "error" });
      return;
    }
    if (!accessionNo.trim()) {
      setMsg({ text: "Enter Accession No", type: "error" });
      return;
    }
    if (!issue.idNo.trim()) {
      setMsg({ text: "Zero ID No. Length is not allowed.", type: "error" });
      return;
    }

    setSavingIssue(true);
    setMsg({ text: "", type: "" });
    try {
      const res = await reduxApiClient.put("search-accession/issue-remarks", {
        collegeName: selectedCollege,
        accessionNo: accessionNo.trim(),
        idNo: issue.idNo.trim(),
        remarks: issue.remarks,
      });
      if (res.success) {
        setMsg({ text: res.data?.message || "Issue Detail Update Successfully", type: "success" });
      } else {
        setMsg({ text: res.error?.message || "Failed to update issue detail", type: "error" });
      }
    } catch (err: any) {
      setMsg({ text: err.message || "Failed to update issue detail", type: "error" });
    } finally {
      setSavingIssue(false);
    }
  };

  // Clear / Close (mirrors BtnNewEntry_Click & clear())
  const handleClear = () => {
    setSelectedCollege("Select");
    setAccessionNo("");
    setBook(EMPTY_BOOK);
    setIssue(EMPTY_ISSUE);
    setIsIssued(null);
    setMsg({ text: "", type: "" });
  };

  const publisherOptions = mergeOption(publishers, book.publisher);
  const categoryOptions = mergeOption(categories, book.category);
  const sourceOptions = mergeOption(sources, book.source);
  const bindingOptions = mergeOption(["Yes", "No"], book.bindingBook);

  const inputCls =
    "w-full h-9 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition";
  const readonlyCls =
    "w-full h-9 px-3 bg-gray-100 dark:bg-[#080f20] border border-gray-200 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300 outline-none";

  return (
    <div className="w-full space-y-5">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-white dark:bg-[#111c38] p-4 sm:p-5 rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
            <span>Search Management</span>
            <span>/</span>
            <span>Accession Update</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900 dark:text-white mt-0.5">
            Search Accession No. (Accession Update)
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

      {/* Top Search Bar */}
      <div className="bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-4 sm:p-5 shadow-sm">
        <form onSubmit={handleSearch} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 flex items-center gap-3">
            <label className="w-32 shrink-0 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
              College Name <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedCollege}
              onChange={(e) => {
                setSelectedCollege(e.target.value);
                setMsg({ text: "", type: "" });
              }}
              className="flex-1 h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="Select">Select</option>
              {colleges.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4 flex items-center gap-3">
            <label className="w-36 shrink-0 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300">
              Enter Accession No. <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={accessionNo}
              onChange={(e) => setAccessionNo(e.target.value)}
              placeholder="Accession No."
              className="flex-1 h-10 px-3 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-xl text-sm font-medium outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="lg:col-span-3 flex items-center gap-2 lg:justify-end">
            <button
              type="submit"
              disabled={loading}
              className="h-10 px-5 bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 disabled:opacity-50 text-white font-semibold text-sm rounded-xl shadow-sm transition cursor-pointer"
            >
              {loading ? "Searching..." : "Search"}
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="h-10 px-4 bg-gray-50 hover:bg-gray-100 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] font-semibold text-sm rounded-xl transition cursor-pointer"
            >
              Close / Clear
            </button>
          </div>
        </form>
      </div>

      {/* Main Split: Left Accession No. Detail | Right Issue Detail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Accession No. Detail */}
        <div className="xl:col-span-7 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-sm space-y-3">
          <div className="border-b border-gray-100 dark:border-gray-800 pb-2.5 mb-2 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-800 dark:text-gray-100">
              Accession No. Detail
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUpdateBook}
                disabled={savingBook}
                className="h-9 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer"
              >
                {savingBook ? "Updating..." : "Update Book"}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="h-9 px-3 bg-gray-100 hover:bg-gray-200 dark:bg-[#0a1226] dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-[#1f2f55] text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer"
              >
                New Entry
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Title
            </label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={book.title}
                onChange={(e) => setBook((p) => ({ ...p, title: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Author 1 */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Author 1 Forename
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.forename1}
                onChange={(e) => updateAuthorPart("forename1", e.target.value)}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Sir Name
            </label>
            <div className="sm:col-span-2">
              <input
                type="text"
                value={book.sirname1}
                onChange={(e) => updateAuthorPart("sirname1", e.target.value)}
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2 flex items-center gap-1.5">
              <input
                id="chkAndOther"
                type="checkbox"
                checked={book.moreThanThreeAuthors}
                onChange={(e) => toggleAndOther(e.target.checked)}
                className="accent-blue-600 cursor-pointer"
              />
              <label htmlFor="chkAndOther" className="text-xs font-semibold cursor-pointer">
                And Other
              </label>
            </div>

            {/* Author 2 */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Author 2 Forename
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.forename2}
                disabled={book.moreThanThreeAuthors}
                onChange={(e) => updateAuthorPart("forename2", e.target.value)}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Sir Name
            </label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={book.sirname2}
                disabled={book.moreThanThreeAuthors}
                onChange={(e) => updateAuthorPart("sirname2", e.target.value)}
                className={inputCls}
              />
            </div>

            {/* Author 3 */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Author 3 Forename
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.forename3}
                disabled={book.moreThanThreeAuthors}
                onChange={(e) => updateAuthorPart("forename3", e.target.value)}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Sir Name
            </label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={book.sirname3}
                disabled={book.moreThanThreeAuthors}
                onChange={(e) => updateAuthorPart("sirname3", e.target.value)}
                className={inputCls}
              />
            </div>

            {/* Author */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Author
            </label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={book.author}
                onChange={(e) => setBook((p) => ({ ...p, author: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Publisher */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Publisher
            </label>
            <div className="sm:col-span-9">
              <select
                value={book.publisher}
                onChange={(e) => setBook((p) => ({ ...p, publisher: e.target.value }))}
                className={inputCls}
              >
                <option value="Select">Select</option>
                {publisherOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Edition */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Edition
            </label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={book.edition}
                onChange={(e) => setBook((p) => ({ ...p, edition: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Price / Discount / Net Price */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Price / Discount / Net
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.price}
                onChange={(e) => setBook((p) => ({ ...p, price: e.target.value }))}
                placeholder="Price"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.discount}
                onChange={(e) => setBook((p) => ({ ...p, discount: e.target.value }))}
                onBlur={handleDiscountBlur}
                placeholder="Discount %"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.netPrice}
                onChange={(e) => setBook((p) => ({ ...p, netPrice: e.target.value }))}
                placeholder="Net Price"
                className={inputCls}
              />
            </div>

            {/* Type / Category / Source */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Type
            </label>
            <div className="sm:col-span-9">
              <select
                value={book.type}
                onChange={(e) => setBook((p) => ({ ...p, type: e.target.value }))}
                className={inputCls}
              >
                <option value="Select">Select</option>
                {types.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Category
            </label>
            <div className="sm:col-span-9">
              <select
                value={book.category}
                onChange={(e) => setBook((p) => ({ ...p, category: e.target.value }))}
                className={inputCls}
              >
                <option value="Select">Select</option>
                {categoryOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Source
            </label>
            <div className="sm:col-span-9">
              <select
                value={book.source}
                onChange={(e) => setBook((p) => ({ ...p, source: e.target.value }))}
                className={inputCls}
              >
                <option value="Select">Select</option>
                {sourceOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Year & Pages */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Year
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.year}
                onChange={(e) => setBook((p) => ({ ...p, year: e.target.value }))}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Pages
            </label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={book.pages}
                onChange={(e) => setBook((p) => ({ ...p, pages: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Bill No & Bill Date */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Bill No.
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.billNo}
                onChange={(e) => setBook((p) => ({ ...p, billNo: e.target.value }))}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Bill Date
            </label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={book.billDate}
                onChange={(e) => setBook((p) => ({ ...p, billDate: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Location */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Location
            </label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={book.location}
                onChange={(e) => setBook((p) => ({ ...p, location: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Class No & Book No */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Class No.
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.classNo}
                onChange={(e) => setBook((p) => ({ ...p, classNo: e.target.value }))}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Book No.
            </label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={book.bookNo}
                onChange={(e) => setBook((p) => ({ ...p, bookNo: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Subtitle, ISBN, Place, Book Size */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Subtitle
            </label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={book.subtitle}
                onChange={(e) => setBook((p) => ({ ...p, subtitle: e.target.value }))}
                className={inputCls}
              />
            </div>

            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              ISBN
            </label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={book.isbn}
                onChange={(e) => setBook((p) => ({ ...p, isbn: e.target.value }))}
                className={inputCls}
              />
            </div>

            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Place
            </label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={book.place}
                onChange={(e) => setBook((p) => ({ ...p, place: e.target.value }))}
                className={inputCls}
              />
            </div>

            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Book Size
            </label>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={book.bookSize}
                onChange={(e) => setBook((p) => ({ ...p, bookSize: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Series & Subject Heading 1 */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Series
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.series}
                onChange={(e) => setBook((p) => ({ ...p, series: e.target.value }))}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Subject Heading 1
            </label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={book.subject1}
                onChange={(e) => setBook((p) => ({ ...p, subject1: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Subject Heading 2 & Remarks */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Subject Heading 2
            </label>
            <div className="sm:col-span-3">
              <input
                type="text"
                value={book.subject2}
                onChange={(e) => setBook((p) => ({ ...p, subject2: e.target.value }))}
                className={inputCls}
              />
            </div>
            <label className="sm:col-span-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Remarks
            </label>
            <div className="sm:col-span-4">
              <input
                type="text"
                value={book.remarks}
                onChange={(e) => setBook((p) => ({ ...p, remarks: e.target.value }))}
                className={inputCls}
              />
            </div>

            {/* Binding */}
            <label className="sm:col-span-3 text-xs font-semibold text-gray-600 dark:text-gray-300">
              Binding
            </label>
            <div className="sm:col-span-9">
              <select
                value={book.bindingBook}
                onChange={(e) => setBook((p) => ({ ...p, bindingBook: e.target.value }))}
                className={inputCls}
              >
                <option value="">Select</option>
                {bindingOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Right: Issue Detail */}
        <div className="xl:col-span-5 bg-white dark:bg-[#111c38] rounded-2xl border border-[#dfe6f2] dark:border-[#1f2f55] p-5 shadow-sm space-y-4">
          <div className="border-b border-gray-100 dark:border-gray-800 pb-2.5 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-800 dark:text-gray-100">
              Issue Detail
            </h2>
            {isIssued === false && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800">
                Not Issued
              </span>
            )}
            {isIssued === true && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                Issued
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-8 space-y-3">
              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Issue Date
                </label>
                <input type="text" readOnly value={issue.issueDate} className={`col-span-7 ${readonlyCls}`} />
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Whom Issued
                </label>
                <input type="text" readOnly value={issue.whomIssued} className={`col-span-7 ${readonlyCls}`} />
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  ID No.
                </label>
                <input type="text" readOnly value={issue.idNo} className={`col-span-7 ${readonlyCls}`} />
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Class Roll No.
                </label>
                <input type="text" readOnly value={issue.classRollNo} className={`col-span-7 ${readonlyCls}`} />
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Uni Roll No.
                </label>
                <input type="text" readOnly value={issue.uniRollNo} className={`col-span-7 ${readonlyCls}`} />
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Course
                </label>
                <input type="text" readOnly value={issue.discipline} className={`col-span-7 ${readonlyCls}`} />
              </div>

              <div className="grid grid-cols-12 gap-2 items-center">
                <label className="col-span-5 text-xs font-semibold text-gray-600 dark:text-gray-300">
                  Return Date
                </label>
                <input type="text" readOnly value={issue.returnDate} className={`col-span-7 ${readonlyCls}`} />
              </div>

              <div className="grid grid-cols-12 gap-2 items-start">
                <label className="col-span-5 text-xs font-semibold text-gray-600 dark:text-gray-300 pt-2">
                  Remarks
                </label>
                <textarea
                  rows={3}
                  value={issue.remarks}
                  onChange={(e) => setIssue((p) => ({ ...p, remarks: e.target.value }))}
                  className="col-span-7 p-2.5 bg-gray-50 dark:bg-[#0a1226] border border-gray-300 dark:border-[#1f2f55] rounded-lg text-xs sm:text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            {/* Student Photo */}
            <div className="sm:col-span-4 flex flex-col items-center">
              <div className="w-28 h-32 rounded-xl border border-gray-300 dark:border-[#1f2f55] bg-gray-100 dark:bg-[#0a1226] flex items-center justify-center overflow-hidden">
                {issue.snap ? (
                  <img
                    src={issue.snap}
                    alt="Student"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xs text-gray-400 text-center px-2">No Photo</span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleUpdateIssueRemarks}
              disabled={savingIssue || !isIssued}
              className="h-9 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold rounded-lg transition cursor-pointer"
            >
              {savingIssue ? "Updating..." : "Update Issue Detail"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
