"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "@/store/index";
import {
  DAYS,
  type Day,
  type Prices,
  fetchNewspaperInit,
  fetchNextSr,
  fetchSources,
  addSource,
  fetchTitles,
  fetchPrevDetails,
  fetchBySrNo,
  addNewspaper,
  updateNewspaper,
  clearTitles,
  resetCollegeData,
} from "@/store/slices/stockNewspaperSlice";

const emptyPrices = (): Prices =>
  DAYS.reduce((a, d) => ({ ...a, [d]: "0" }), {} as Prices);

const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const inputCls =
  "w-full rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500 disabled:opacity-50";
const labelCls = "w-28 shrink-0 text-sm text-slate-300";

export default function AddNewspaperPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { colleges, rememberPassword, sources, titles, saving } = useSelector(
    (s: RootState) => (s as any).stockNewspaper
  ) as {
    colleges: string[];
    rememberPassword: boolean;
    sources: string[];
    titles: string[];
    saving: boolean;
  };

  const [college, setCollege] = useState("");
  const [date, setDate] = useState(todayStr());
  const [srNo, setSrNo] = useState("");
  const [title, setTitle] = useState("");
  const [remarks, setRemarks] = useState("");
  const [copies, setCopies] = useState("1");
  const [signature, setSignature] = useState("");
  const [source, setSource] = useState("");
  const [publishingPlace, setPublishingPlace] = useState("");
  const [prices, setPrices] = useState<Prices>(emptyPrices());

  const [showList, setShowList] = useState(false);
  const [editing, setEditing] = useState(false); // a saved record was loaded by Sr No
  const [addDisabled, setAddDisabled] = useState(false);
  const [canAddNew, setCanAddNew] = useState(false);
  const [showAddSource, setShowAddSource] = useState(false);
  const [newSource, setNewSource] = useState("");
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null);

  const say = (text: string, error = true) => setMsg({ text, error });

  useEffect(() => {
    dispatch(fetchNewspaperInit());
  }, [dispatch]);

  // title suggestions (legacy listtitle), debounced
  useEffect(() => {
    if (!showList || !college || !title.trim()) {
      dispatch(clearTitles());
      return;
    }
    const t = setTimeout(() => dispatch(fetchTitles({ college, q: title.trim() })), 250);
    return () => clearTimeout(t);
  }, [title, college, showList, dispatch]);

  // legacy clear1()
  const resetDetails = () => {
    setRemarks("");
    setCopies("1");
    setSignature("");
    setPrices(emptyPrices());
  };

  const onCollegeChange = async (value: string) => {
    setCollege(value);
    setMsg(null);
    setSource("");
    setShowAddSource(false);
    dispatch(resetCollegeData());
    if (!value) {
      setSrNo("");
      return;
    }
    const [sr] = await Promise.all([
      dispatch(fetchNextSr(value)),
      dispatch(fetchSources(value)),
    ]);
    if (fetchNextSr.fulfilled.match(sr)) setSrNo(String(sr.payload));
  };

  const applyDetails = (d: any) => {
    setTitle(d.title ?? "");
    setRemarks(d.remarks ?? "");
    setCopies(d.copies ?? "");
    setSource(d.source ?? "");
    setPublishingPlace(d.publishingPlace ?? "");
    setPrices({ ...emptyPrices(), ...(d.prices ?? {}) });
  };

  // legacy AutoSearchPrevioesDetail: picking an existing title pre-fills the rest
  const loadPrevious = async (t: string) => {
    if (!college || !t.trim()) return;
    const r = await dispatch(fetchPrevDetails({ college, title: t.trim() }));
    if (!fetchPrevDetails.fulfilled.match(r)) return;
    if (r.payload.found) {
      setRemarks(r.payload.remarks ?? "");
      setCopies(r.payload.copies ?? "1");
      setSource(r.payload.source ?? "");
      setPublishingPlace(r.payload.publishingPlace ?? "");
      setPrices({ ...emptyPrices(), ...(r.payload.prices ?? {}) });
    } else {
      resetDetails();
    }
  };

  const pickTitle = (t: string) => {
    setTitle(t);
    setShowList(false);
    dispatch(clearTitles());
    loadPrevious(t);
  };

  // legacy txtSrNo Enter -> fillData (load a saved record so it can be updated)
  const onSrNoKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    setMsg(null);
    if (!college) return say("Select College Name");
    const r = await dispatch(fetchBySrNo({ college, srNo }));
    if (!fetchBySrNo.fulfilled.match(r)) return say(String(r.payload || "Request failed"));
    setShowList(false);
    if (r.payload.found) {
      applyDetails(r.payload);
      setEditing(true);
    } else {
      resetDetails();
      setTitle("");
      setCopies("");
      setEditing(false);
    }
  };

  const validate = (): string | null => {
    if (!college) return "Select College Name";
    if (!srNo) return "Invalid Sr No.";
    if (!title.trim()) return "Enter Title";
    if (!signature && !rememberPassword) return "Enter Signature";
    if (!/^\d+$/.test(copies)) return "Enter Copies";
    return null;
  };

  const buildPayload = () => ({
    college,
    date,
    srNo,
    title: title.trim(),
    remarks: remarks.trim(),
    copies,
    signature,
    useRemembered: rememberPassword && !signature,
    source,
    publishingPlace: publishingPlace.trim(),
    prices,
  });

  const handleAdd = async () => {
    setMsg(null);
    const v = validate();
    if (v) return say(v);
    const r = await dispatch(addNewspaper(buildPayload()));
    if (!addNewspaper.fulfilled.match(r)) return say(String(r.payload || "Request failed"));
    setSrNo(String(r.payload.serialNo));
    say(r.payload.message, false);
    setAddDisabled(true);
    setCanAddNew(true);
  };

  const handleUpdate = async () => {
    setMsg(null);
    const v = validate();
    if (v) return say(v);
    const r = await dispatch(updateNewspaper(buildPayload()));
    if (!updateNewspaper.fulfilled.match(r)) return say(String(r.payload || "Request failed"));
    say(r.payload.message, false);
    setAddDisabled(true);
    setCanAddNew(true);
  };

  // legacy clear()
  const handleAddNew = () => {
    setCollege("");
    setSrNo("");
    setTitle("");
    setSource("");
    setRemarks("");
    setCopies("1");
    setSignature("");
    setPublishingPlace("");
    setPrices(emptyPrices());
    setDate(todayStr());
    setEditing(false);
    setShowList(false);
    setShowAddSource(false);
    setMsg(null);
    setAddDisabled(false);
    setCanAddNew(false);
    dispatch(resetCollegeData());
  };

  const handleSaveSource = async () => {
    if (!college) return say("Select College Name");
    if (!newSource.trim()) return say("Enter Source");
    const r = await dispatch(addSource({ college, source: newSource.trim() }));
    if (!addSource.fulfilled.match(r)) return say(String(r.payload || "Request failed"));
    setSource(r.payload.source);
    setNewSource("");
    setShowAddSource(false);
    say("Source added", false);
  };

  const setPrice = (d: Day, v: string) =>
    setPrices((p) => ({ ...p, [d]: v.replace(/[^\d.]/g, "") }));

  const priceField = (d: Day) => (
    <div key={d} className="flex items-center gap-3">
      <label className="w-24 text-sm text-slate-300">{d}</label>
      <input
        value={prices[d]}
        onChange={(e) => setPrice(d, e.target.value)}
        inputMode="decimal"
        className={`${inputCls} w-32`}
      />
    </div>
  );

  return (
    <div className="p-6">
      <div className="flex max-w-4xl flex-col gap-6 md:flex-row md:items-start">
        <div className="flex-1 space-y-6">
          <fieldset className="rounded-lg border border-slate-700 bg-slate-900/60 p-6">
            <legend className="px-2 text-sm font-medium text-slate-300">Add to Newspaper</legend>

            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <label className={labelCls}>College Name</label>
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
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className={labelCls}>Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`${inputCls} w-44`}
                />
                <label className="ml-auto text-sm text-slate-300">Sr No.</label>
                <input
                  value={srNo}
                  onChange={(e) => setSrNo(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={onSrNoKeyDown}
                  inputMode="numeric"
                  title="Press Enter to load an existing record"
                  className={`${inputCls} w-40`}
                />
              </div>

              <div className="relative flex items-center gap-4">
                <label className={labelCls}>Title</label>
                <div className="relative w-full">
                  <input
                    value={title}
                    onChange={(e) => {
                      if (!college) return say("Select College Name");
                      setTitle(e.target.value);
                      setShowList(true);
                    }}
                    onBlur={() => setTimeout(() => setShowList(false), 150)}
                    autoComplete="off"
                    className={inputCls}
                  />
                  {showList && titles.length > 0 && (
                    <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-auto rounded border border-slate-600 bg-slate-800 text-sm text-slate-100 shadow-lg">
                      {titles.map((t) => (
                        <li
                          key={t}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            pickTitle(t);
                          }}
                          className="cursor-pointer px-3 py-1.5 hover:bg-slate-700"
                        >
                          {t}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <label className={labelCls}>Remarks</label>
                <input
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  onFocus={() => {
                    setShowList(false);
                    if (!editing) loadPrevious(title);
                  }}
                  className={inputCls}
                />
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <label className={labelCls}>Copies</label>
                <input
                  value={copies}
                  onChange={(e) => setCopies(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  className={`${inputCls} w-40`}
                />
                <label className="ml-auto text-sm text-slate-300">Signature</label>
                <input
                  type="password"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder={rememberPassword ? "Remembered" : ""}
                  autoComplete="off"
                  className={`${inputCls} w-40`}
                />
              </div>

              <div className="flex items-center gap-4">
                <label className={labelCls}>Source</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  disabled={!college}
                  className={inputCls}
                >
                  <option value="">Select</option>
                  {sources.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => (college ? setShowAddSource((v) => !v) : say("Select College Name"))}
                  className="rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600"
                  title="Add new source"
                >
                  ...
                </button>
              </div>

              {showAddSource && (
                <div className="flex items-center gap-3 pl-32">
                  <input
                    value={newSource}
                    onChange={(e) => setNewSource(e.target.value)}
                    placeholder="New source name"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={handleSaveSource}
                    className="rounded bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-500"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddSource(false);
                      setNewSource("");
                    }}
                    className="rounded bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-600"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <div className="flex items-center gap-4">
                <label className={labelCls}>Publishing Place</label>
                <input
                  value={publishingPlace}
                  onChange={(e) => setPublishingPlace(e.target.value)}
                  className={inputCls}
                />
              </div>
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-slate-700 bg-slate-900/60 p-6">
            <legend className="px-2 text-sm font-medium text-slate-300">Price Per Copy</legend>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-4">{DAYS.slice(0, 4).map(priceField)}</div>
              <div className="space-y-4">{DAYS.slice(4).map(priceField)}</div>
            </div>
          </fieldset>

          {msg && (
            <p className={`text-sm ${msg.error ? "text-red-400" : "text-green-400"}`}>{msg.text}</p>
          )}
        </div>

        <div className="flex gap-3 md:flex-col">
          <button
            onClick={handleUpdate}
            disabled={saving || addDisabled}
            className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
          >
            Update
          </button>
          <button
            onClick={handleAdd}
            disabled={saving || addDisabled}
            className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
          >
            Add
          </button>
          <button
            onClick={handleAddNew}
            disabled={!canAddNew}
            className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600 disabled:opacity-50"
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