"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../../store/index";
import {
  fetchStockCdInit,
  fetchNextCdId,
  fetchPublishers,
  addPublisher,
  fetchTitles,
  fetchPrevDetails,
  addStockCd,
  clearMessages,
  clearTitles,
  resetCollegeData,
} from "@/store/slices/stockCdSlice";

const CD_TYPES = ["Book CD", "Magazine CD", "Miscellaneous CD"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const inputCls =
  "w-full rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 read-only:opacity-70";

const toTitleCase = (s: string) =>
  s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      <label className="w-28 shrink-0 text-sm text-slate-300">{label}</label>
      {children}
    </div>
  );
}

export default function AddStockCdPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { colleges, rememberPassword, nextId, publishers, titles, saving, message, error } =
    useSelector((s: RootState) => s.stockCd);

  const [college, setCollege] = useState("");
  const [type, setType] = useState("");
  const [title, setTitle] = useState("");
  const [titleCase, setTitleCase] = useState(false);
  const [showSug, setShowSug] = useState(false);
  const [author, setAuthor] = useState("");
  const [publisher, setPublisher] = useState("");
  const [volumeNo, setVolumeNo] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [remarks, setRemarks] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [signature, setSignature] = useState("");
  const [useRemembered, setUseRemembered] = useState(false);
  const [added, setAdded] = useState(false);
  const [cdId, setCdId] = useState("");
  const [localErr, setLocalErr] = useState("");

  const [pubOpen, setPubOpen] = useState(false);
  const [newPub, setNewPub] = useState("");
  const [pubErr, setPubErr] = useState("");

  const today = useMemo(() => {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
  }, []);

  // legacy cmbtype_SelectedIndexChanged
  const authorPubEnabled = type !== "Magazine CD" && type !== "Miscellaneous CD";
  const monthYearEnabled = type !== "Book CD" && type !== "Miscellaneous CD";

  useEffect(() => {
    dispatch(fetchStockCdInit());
  }, [dispatch]);

  // legacy: remembered password pre-fills the signature (the real value never reaches the browser)
  useEffect(() => {
    setUseRemembered(rememberPassword);
  }, [rememberPassword]);

  useEffect(() => {
    setCdId(nextId != null ? String(nextId) : "");
  }, [nextId]);

  // title suggestions (legacy listtitle)
  useEffect(() => {
    if (!showSug || !college || !type || !title.trim()) {
      dispatch(clearTitles());
      return;
    }
    const t = setTimeout(() => {
      dispatch(fetchTitles({ college, type, q: title.trim() }));
    }, 250);
    return () => clearTimeout(t);
  }, [title, college, type, showSug, dispatch]);

  const onCollegeChange = (value: string) => {
    setCollege(value);
    setPublisher("");
    setLocalErr("");
    dispatch(clearMessages());
    dispatch(resetCollegeData());
    if (!value) return;
    dispatch(fetchNextCdId(value));
    dispatch(fetchPublishers(value));
  };

  const onTypeChange = (value: string) => {
    setType(value);
    setRemarks("");
    if (value === "Book CD") {
      setMonth("");
      setYear("");
    } else if (value === "Magazine CD") {
      setAuthor("");
      setPublisher("");
    } else if (value === "Miscellaneous CD") {
      setAuthor("");
      setPublisher("");
      setMonth("");
      setYear("");
    }
  };

  const onTitleChange = (v: string) => {
    if (!college) {
      setTitle("");
      setLocalErr("Select College Name");
      return;
    }
    setLocalErr("");
    setTitle(v);
    setShowSug(true);
  };

  const onTitleCaseChange = (checked: boolean) => {
    setTitleCase(checked);
    if (checked) {
      setTitle(toTitleCase(title.trim()));
      setShowSug(false);
    }
  };

  // legacy AutoSearchPrevioesDetail(): fill empty fields from an earlier CD with the same title
  const prefillFromPrevious = async (t: string) => {
    if (!college || !t.trim()) return;
    const r = await dispatch(fetchPrevDetails({ college, title: t.trim() }));
    if (!fetchPrevDetails.fulfilled.match(r) || !r.payload?.found) return;
    const d = r.payload;
    if (authorPubEnabled && !author && d.author) setAuthor(d.author);
    if (authorPubEnabled && !publisher && d.publisher && publishers.includes(d.publisher)) {
      setPublisher(d.publisher);
    }
    if (monthYearEnabled && !month && d.month && MONTHS.includes(d.month)) setMonth(d.month);
    if (monthYearEnabled && !year && d.year) setYear(d.year);
    if (!remarks && d.remarks) setRemarks(d.remarks);
  };

  const pickSuggestion = (t: string) => {
    setTitle(t);
    setShowSug(false);
    prefillFromPrevious(t);
  };

  const handleAddPublisher = async () => {
    setPubErr("");
    if (!newPub.trim()) return setPubErr("Enter Publisher");
    const r = await dispatch(addPublisher({ college, publisher: newPub.trim() }));
    if (addPublisher.fulfilled.match(r)) {
      setPublisher(r.payload.publisher);
      setNewPub("");
      setPubOpen(false);
    } else {
      setPubErr((r.payload as string) || "Request failed");
    }
  };

  const handleAdd = () => {
    setLocalErr("");
    dispatch(clearMessages());

    if (!college) return setLocalErr("Select College");
    if (!type) return setLocalErr("Select CD Type");
    if (!title.trim()) return setLocalErr("Enter Title");
    if (type === "Book CD") {
      if (!author.trim()) return setLocalErr("Enter Author");
      if (!publisher) return setLocalErr("Select Publisher");
    }
    if (type === "Magazine CD") {
      if (!month) return setLocalErr("Select Month");
      if (!year) return setLocalErr("Enter Year");
    }
    if (!signature && !useRemembered) return setLocalErr("Enter Signature");
    if (!quantity || quantity === "0") return setLocalErr("Enter Quantity");

    dispatch(
      addStockCd({
        college,
        type,
        title: title.trim(),
        author: author.trim(),
        publisher,
        volumeNo: volumeNo.trim(),
        month,
        year,
        remarks: remarks.trim(),
        quantity,
        signature: useRemembered ? "" : signature,
        useRemembered,
      })
    ).then((r) => {
      if (addStockCd.fulfilled.match(r)) {
        setAdded(true);
      } else if ((r.payload as string)?.toLowerCase().includes("signature")) {
        // legacy: clear the signature when it does not match
        setSignature("");
        setUseRemembered(false);
      }
    });
  };

  // legacy clear() / Add New
  const handleAddNew = () => {
    setCollege("");
    setType("");
    setTitle("");
    setTitleCase(false);
    setAuthor("");
    setPublisher("");
    setVolumeNo("");
    setMonth("");
    setYear("");
    setRemarks("");
    setQuantity("1");
    setSignature("");
    setUseRemembered(rememberPassword);
    setAdded(false);
    setCdId("");
    setLocalErr("");
    dispatch(clearMessages());
    dispatch(resetCollegeData());
  };

  const shownError = localErr || error;

  return (
    <div className="p-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <fieldset className="w-full max-w-3xl rounded-lg border border-slate-700 bg-slate-900/60 p-6">
          <legend className="px-2 text-sm font-semibold text-slate-200">Add to Stock CD</legend>

          <div className="space-y-3">
            <Row label="College Name">
              <select
                value={college}
                onChange={(e) => onCollegeChange(e.target.value)}
                className={inputCls}
              >
                <option value="">Select</option>
                {colleges.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Row>

            <div className="grid gap-3 md:grid-cols-2">
              <Row label="Date">
                <input readOnly value={today} className={inputCls} />
              </Row>
              <Row label="CD ID">
                <input readOnly value={cdId} className={inputCls} />
              </Row>
            </div>

            <Row label="CD Type">
              <select value={type} onChange={(e) => onTypeChange(e.target.value)} className={inputCls}>
                <option value="">Select</option>
                {CD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Row>

            <Row label="Title">
              <div className="relative flex w-full items-center gap-3">
                <div className="relative w-full">
                  <input
                    value={title}
                    onChange={(e) => onTitleChange(e.target.value)}
                    onBlur={() => {
                      setShowSug(false);
                      if (title.trim()) prefillFromPrevious(title);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") setShowSug(false);
                    }}
                    autoComplete="off"
                    className={inputCls}
                  />
                  {showSug && titles.length > 0 && (
                    <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded border border-slate-600 bg-slate-800 text-sm text-slate-100 shadow-lg">
                      {titles.map((t) => (
                        <li
                          key={t}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            pickSuggestion(t);
                          }}
                          className="cursor-pointer px-3 py-1.5 hover:bg-slate-700"
                        >
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <label className="flex shrink-0 items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={titleCase}
                    onChange={(e) => onTitleCaseChange(e.target.checked)}
                  />
                  Title Case
                </label>
              </div>
            </Row>

            <Row label="Author">
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                disabled={!authorPubEnabled}
                className={inputCls}
              />
            </Row>

            <Row label="Publisher">
              <div className="flex w-full items-center gap-2">
                <select
                  value={publisher}
                  onChange={(e) => setPublisher(e.target.value)}
                  disabled={!authorPubEnabled}
                  className={inputCls}
                >
                  <option value="">Select</option>
                  {publishers.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setPubErr("");
                    if (!college) return setLocalErr("Select College Name");
                    setPubOpen(true);
                  }}
                  disabled={!authorPubEnabled}
                  className="rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600 disabled:opacity-50"
                  title="Add publisher"
                >
                  ...
                </button>
              </div>
            </Row>

            {pubOpen && (
              <div className="ml-32 rounded border border-slate-600 bg-slate-800/80 p-3">
                <p className="mb-2 text-xs text-slate-400">New publisher for {college}</p>
                <div className="flex gap-2">
                  <input
                    value={newPub}
                    onChange={(e) => setNewPub(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddPublisher()}
                    className={inputCls}
                    autoFocus
                  />
                  <button
                    onClick={handleAddPublisher}
                    className="rounded bg-blue-600 px-3 text-sm text-white hover:bg-blue-500"
                  >
                    Add
                  </button>
                  <button
                    onClick={() => {
                      setPubOpen(false);
                      setNewPub("");
                    }}
                    className="rounded bg-slate-700 px-3 text-sm text-white hover:bg-slate-600"
                  >
                    Cancel
                  </button>
                </div>
                {pubErr && <p className="mt-2 text-xs text-red-400">{pubErr}</p>}
              </div>
            )}

            <Row label="Volume No.">
              <input value={volumeNo} onChange={(e) => setVolumeNo(e.target.value)} className={inputCls} />
            </Row>

            <div className="grid gap-3 md:grid-cols-2">
              <Row label="Month">
                <select
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  disabled={!monthYearEnabled}
                  className={inputCls}
                >
                  <option value="">Select</option>
                  {MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </Row>
              <Row label="Year">
                <input
                  value={year}
                  onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  inputMode="numeric"
                  disabled={!monthYearEnabled}
                  className={inputCls}
                />
              </Row>
            </div>

            <Row label="Remarks">
              <input value={remarks} onChange={(e) => setRemarks(e.target.value)} className={inputCls} />
            </Row>

            <div className="grid gap-3 md:grid-cols-2">
              <Row label="Quantity">
                <input
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  className={inputCls}
                />
              </Row>
              <Row label="Signature">
                {useRemembered ? (
                  <div className="flex w-full items-center gap-2">
                    <input readOnly value="*********" type="password" className={inputCls} />
                    <button
                      type="button"
                      onClick={() => {
                        setUseRemembered(false);
                        setSignature("");
                      }}
                      className="shrink-0 text-xs text-blue-400 hover:underline"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <input
                    type="password"
                    value={signature}
                    onChange={(e) => setSignature(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !added && handleAdd()}
                    autoComplete="current-password"
                    className={inputCls}
                  />
                )}
              </Row>
            </div>
          </div>

          {shownError && <p className="mt-4 text-sm text-red-400">{shownError}</p>}
          {message && !shownError && <p className="mt-4 text-sm text-green-400">{message}</p>}
        </fieldset>

        <div className="flex gap-3 lg:flex-col">
          <button
            onClick={handleAdd}
            disabled={saving || added}
            className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add"}
          </button>
          <button
            onClick={handleAddNew}
            className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
          >
            Add New
          </button>
          <button
            onClick={() => router.back()}
            className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}