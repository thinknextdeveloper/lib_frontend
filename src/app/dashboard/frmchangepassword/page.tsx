"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../../store/index";
import {
  fetchCurrentUser,
  changePassword,
  clearMessages,
} from "@/store/slices/changePasswordSlice";

const inputCls =
  "w-full rounded border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 read-only:opacity-70";

export default function ChangePasswordPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { me, loading, saving, message, error } = useSelector(
    (s: RootState) => s.changePassword
  );

  const [userId, setUserId] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [localErr, setLocalErr] = useState("");

  const isAdmin = (me?.loginType ?? "").trim().toLowerCase() === "admin";

  useEffect(() => {
    dispatch(fetchCurrentUser());
  }, [dispatch]);

  // legacy Load: User ID starts as the logged-in user
  useEffect(() => {
    if (me?.userName) setUserId(me.userName);
  }, [me]);

  const handleSubmit = async () => {
    setLocalErr("");
    dispatch(clearMessages());

    if (!userId.trim()) return setLocalErr("Invalid User ID");
    if (!isAdmin && !oldPassword) return setLocalErr("Please specify Old Password");
    if (!newPassword) return setLocalErr("Please specify New Password");
    if (!confirmPassword) return setLocalErr("Please specify Confirm Password");
    if (newPassword !== confirmPassword) {
      return setLocalErr("'New Password' and 'Confirm New Password' does not match.");
    }

    const r = await dispatch(
      changePassword({ userId: userId.trim(), oldPassword, newPassword, confirmPassword })
    );
    if (changePassword.fulfilled.match(r)) {
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  // legacy New Entry (Admin only): clear everything, including User ID
  const handleNewEntry = () => {
    setUserId("");
    setOldPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setLocalErr("");
    dispatch(clearMessages());
  };

  const shownError = localErr || error;

  return (
    <div className="p-6">
      <fieldset className="max-w-3xl rounded-lg border border-slate-700 bg-slate-900/60 p-6">
        <legend className="px-2 text-sm font-medium text-slate-300">Change Password</legend>

        <div className="flex flex-col gap-6 md:flex-row md:items-start">
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-4">
              <label className="w-44 text-sm text-slate-300">User ID :</label>
              <input
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                readOnly={!isAdmin}
                disabled={loading}
                className={inputCls}
              />
            </div>

            <div className="flex items-center gap-4">
              <label className={`w-44 text-sm ${isAdmin ? "text-slate-500" : "text-slate-300"}`}>
                Old Password :
              </label>
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                disabled={isAdmin}
                autoComplete="current-password"
                className={inputCls}
              />
            </div>

            <div className="flex items-center gap-4">
              <label className="w-44 text-sm text-slate-300">New Password :</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                className={inputCls}
              />
            </div>

            <div className="flex items-center gap-4">
              <label className="w-44 text-sm text-slate-300">Confirm New Password :</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                autoComplete="new-password"
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex gap-3 md:flex-col">
            <button
              onClick={handleSubmit}
              disabled={saving || loading}
              className="w-28 rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-500 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Submit"}
            </button>
            {isAdmin && (
              <button
                onClick={handleNewEntry}
                className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
              >
                New Entry
              </button>
            )}
            <button
              onClick={() => router.back()}
              className="w-28 rounded bg-slate-700 px-4 py-2 text-sm text-white hover:bg-slate-600"
            >
              Close
            </button>
          </div>
        </div>

        {shownError && <p className="mt-4 text-sm text-red-400">{shownError}</p>}
        {message && !shownError && <p className="mt-4 text-sm text-green-400">{message}</p>}
      </fieldset>
    </div>
  );
}