"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../../store/index";
import {
  fetchRememberPassword,
  saveRememberPassword,
  clearMessages,
} from "@/store/slices/rememberPasswordSlice";

export default function SettingsMasterPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { value, loading, saving, message, error } = useSelector(
    (s: RootState) => s.rememberPassword
  );

  const [choice, setChoice] = useState("");
  const [localErr, setLocalErr] = useState("");

  useEffect(() => {
    dispatch(fetchRememberPassword());
  }, [dispatch]);

  // legacy LoadPSW(): show the saved value, or "Select" when empty
  useEffect(() => {
    setChoice(value);
  }, [value]);

  const handleSave = () => {
    setLocalErr("");
    dispatch(clearMessages());
    if (!choice) return setLocalErr("Select Remember Password");
    dispatch(saveRememberPassword(choice));
  };

  const shownError = localErr || error;

  return (
    <div className="p-6">
      <fieldset className="max-w-md rounded-lg border border-slate-700 bg-slate-900/60 p-6">
        <legend className="px-2 text-sm font-medium text-slate-300">Remember My Password</legend>

        <select
          value={choice}
          onChange={(e) => {
            setChoice(e.target.value);
            setLocalErr("");
          }}
          disabled={loading}
          className="w-full rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500 disabled:opacity-50"
        >
          <option value="">Select</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>

        {shownError && <p className="mt-4 text-sm text-red-400">{shownError}</p>}
        {message && !shownError && <p className="mt-4 text-sm text-green-400">{message}</p>}

        <div className="mt-6 flex justify-center gap-4">
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            onClick={() => router.back()}
            className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
          >
            Close
          </button>
        </div>
      </fieldset>
    </div>
  );
}