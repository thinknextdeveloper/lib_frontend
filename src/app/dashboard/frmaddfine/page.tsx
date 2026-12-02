"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../../store/index";
import {
  fetchFineColleges,
  fetchFine,
  saveFine,
  resetForm,
  clearMessages,
} from "@/store/slices/fineSlice";

export default function AddFinePage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { colleges, exists, loading, saving, message, error } = useSelector(
    (s: RootState) => s.fine
  );

  const [college, setCollege] = useState("");
  const [fine, setFine] = useState("");
  const [localMsg, setLocalMsg] = useState("");
  const [addDisabled, setAddDisabled] = useState(false); // legacy: Add disabled after insert
  const [canAddNew, setCanAddNew] = useState(false); // legacy: Add New enabled after insert

  useEffect(() => {
    dispatch(fetchFineColleges());
  }, [dispatch]);

  const onCollegeChange = async (value: string) => {
    setCollege(value);
    setLocalMsg("");
    dispatch(clearMessages());
    if (!value) {
      setFine("");
      dispatch(resetForm());
      return;
    }
    const r = await dispatch(fetchFine(value));
    if (fetchFine.fulfilled.match(r)) setFine(r.payload.finePerDay || "");
  };

  const onFineChange = (v: string) => {
    setFine(v.replace(/\D/g, "")); // digits only
  };

  const handleSave = async () => {
    setLocalMsg("");
    if (!college) return setLocalMsg("Select College");
    if (!fine) return setLocalMsg("Enter Fine");

    const wasUpdate = exists;
    const r = await dispatch(saveFine({ college, finePerDay: fine }));
    if (!saveFine.fulfilled.match(r)) return;

    if (wasUpdate) {
      setCollege("");
      setFine("");
      dispatch(resetForm());
      // keep the success message visible after the reset
      setLocalMsg(r.payload.message);
    } else {
      setAddDisabled(true);
      setCanAddNew(true);
    }
  };

  const handleAddNew = () => {
    setCollege("");
    setFine("");
    setLocalMsg("");
    setAddDisabled(false);
    setCanAddNew(false);
    dispatch(resetForm());
  };

  const shownMsg = localMsg || error || message;
  const isError = !!(error || (localMsg && localMsg !== "Updated Successfully"));

  return (
    <div className="p-6">
      <fieldset className="max-w-3xl rounded-lg border border-slate-700 bg-slate-900/60 p-6">
        <legend className="px-2 text-sm font-medium text-slate-300">Add Fine</legend>

        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-4">
              <label className="w-36 text-sm text-slate-300">College Name</label>
              <select
                value={college}
                onChange={(e) => onCollegeChange(e.target.value)}
                className="w-full rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
              >
                <option value="">Select</option>
                {colleges.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-4">
              <label className="w-36 text-sm text-slate-300">Fine Per Day (In Rs.)</label>
              <input
                value={fine}
                onChange={(e) => onFineChange(e.target.value)}
                inputMode="numeric"
                disabled={loading}
                className="w-40 rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500"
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