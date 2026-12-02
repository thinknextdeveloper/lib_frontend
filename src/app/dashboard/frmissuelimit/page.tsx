"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../../store/index";
import {
  fetchIssueLimitColleges,
  fetchIssueLimit,
  saveIssueLimit,
  resetForm,
  clearMessages,
} from "@/store/slices/issueLimitSlice";

const PERSON_TYPES = ["Student", "Staff"];

export default function AddIssueLimitPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { colleges, exists, loading, saving, message, error } = useSelector(
    (s: RootState) => s.issueLimit
  );

  const [college, setCollege] = useState("");
  const [personType, setPersonType] = useState("");
  const [limit, setLimit] = useState("");
  const [localMsg, setLocalMsg] = useState("");
  const [addDisabled, setAddDisabled] = useState(false); // legacy: Add disabled after insert
  const [canAddNew, setCanAddNew] = useState(false); // legacy: Add New enabled after insert

  useEffect(() => {
    dispatch(fetchIssueLimitColleges());
  }, [dispatch]);

  // legacy cmbcollegename_SelectedIndexChanged: reset person type + limit, button => Add
  const onCollegeChange = (value: string) => {
    setCollege(value);
    setPersonType("");
    setLimit("");
    setLocalMsg("");
    dispatch(resetForm());
  };

  // legacy CmbPersonType_SelectedIndexChanged: load the limit for college + person type
  const onPersonTypeChange = async (value: string) => {
    setPersonType(value);
    setLocalMsg("");
    dispatch(clearMessages());
    if (!value || !college) {
      setLimit("");
      dispatch(resetForm());
      return;
    }
    const r = await dispatch(fetchIssueLimit({ college, personType: value }));
    if (fetchIssueLimit.fulfilled.match(r)) setLimit(r.payload.issueLimit || "");
  };

  const onLimitChange = (v: string) => setLimit(v.replace(/\D/g, "")); // digits only

  const handleSave = async () => {
    setLocalMsg("");
    if (!college) return setLocalMsg("Select College");
    if (!personType) return setLocalMsg("Select Person Type");
    if (!limit) return setLocalMsg("Enter Issue Limit");

    const wasUpdate = exists;
    const r = await dispatch(saveIssueLimit({ college, personType, issueLimit: limit }));
    if (!saveIssueLimit.fulfilled.match(r)) return;

    if (wasUpdate) {
      setCollege("");
      setPersonType("");
      setLimit("");
      dispatch(resetForm());
      setLocalMsg(r.payload.message); // keep success message visible after the reset
    } else {
      setAddDisabled(true);
      setCanAddNew(true);
    }
  };

  const handleAddNew = () => {
    setCollege("");
    setPersonType("");
    setLimit("");
    setLocalMsg("");
    setAddDisabled(false);
    setCanAddNew(false);
    dispatch(resetForm());
  };

  const shownMsg = localMsg || error || message;
  const isError = !!(error || (localMsg && localMsg !== "Updated Successfully"));

  const selectCls =
    "rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500";

  return (
    <div className="p-6">
      <fieldset className="max-w-3xl rounded-lg border border-slate-700 bg-slate-900/60 p-6">
        <legend className="px-2 text-sm font-medium text-slate-300">Add Issue Limit</legend>

        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-4">
              <label className="w-28 text-sm text-slate-300">College Name</label>
              <select
                value={college}
                onChange={(e) => onCollegeChange(e.target.value)}
                className={`${selectCls} w-full`}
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
              <label className="w-28 text-sm text-slate-300">Person Type</label>
              <select
                value={personType}
                onChange={(e) => onPersonTypeChange(e.target.value)}
                disabled={!college}
                className={`${selectCls} w-40 disabled:opacity-50`}
              >
                <option value="">Select</option>
                {PERSON_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <label className="text-sm text-slate-300">Issue Limit</label>
              <input
                value={limit}
                onChange={(e) => onLimitChange(e.target.value)}
                inputMode="numeric"
                disabled={loading}
                className={`${selectCls} w-32`}
              />
            </div>
          </div>

          <div className="flex gap-3 md:flex-col">
            <button
              onClick={handleSave}
              disabled={saving || addDisabled}
              className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {exists ? "Update" : "Add"}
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

        {shownMsg && (
          <p className={`mt-4 text-sm ${isError ? "text-red-400" : "text-green-400"}`}>
            {shownMsg}
          </p>
        )}
      </fieldset>
    </div>
  );
}