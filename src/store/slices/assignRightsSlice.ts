import { createAsyncThunk, createSlice, PayloadAction } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";
import type { StaffInfo } from "./userManagementSlice";

export interface MenuItem {
  id: number;
  text: string;
}

interface FindResult {
  staff: StaffInfo;
  photo: string | null;
  hasPassword: boolean;
  menu: MenuItem[];
  assigned: MenuItem[];
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

export const findRights = createAsyncThunk(
  "assignRights/find",
  async (p: { idNo: string; loginType: string }, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get(`/assign-rights/find/${p.idNo}`, {
        loginType: p.loginType,
      });
      const body = res?.data ?? res;
      const data = body?.data ?? body;
      if (!data?.staff) return rejectWithValue(body?.message || "Request failed");
      return data as FindResult;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const removeRights = createAsyncThunk(
  "assignRights/remove",
  async (
    p: { idNo: string; loginType: string; itemIds?: number[]; all?: boolean },
    { rejectWithValue }
  ) => {
    try {
      const res: any = await reduxApiClient.post("/assign-rights/remove", p);
      const body = res?.data ?? res;
      return ((body?.data ?? body)?.assigned ?? []) as MenuItem[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const submitRights = createAsyncThunk(
  "assignRights/submit",
  async (
    p: { idNo: string; loginType: string; itemIds: number[] },
    { rejectWithValue }
  ) => {
    try {
      const res: any = await reduxApiClient.post("/assign-rights/submit", p);
      const body = res?.data ?? res;
      return {
        message: (body?.message as string) || "Rights has been assigned successfully",
        assigned: ((body?.data ?? body)?.assigned ?? []) as MenuItem[],
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  staff: StaffInfo | null;
  photo: string | null;
  hasPassword: boolean;
  menu: MenuItem[]; // left list
  assigned: MenuItem[]; // right list
  submitted: boolean;
  finding: boolean;
  saving: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = {
  staff: null,
  photo: null,
  hasPassword: false,
  menu: [],
  assigned: [],
  submitted: false,
  finding: false,
  saving: false,
  message: null,
  error: null,
};

const slice = createSlice({
  name: "assignRights",
  initialState,
  reducers: {
    // ">" : move selected items to the right list (skip ones already there)
    addSelected(s, a: PayloadAction<number[]>) {
      for (const id of a.payload) {
        if (s.assigned.some((x) => x.id === id)) continue;
        const item = s.menu.find((x) => x.id === id);
        if (item) s.assigned.push(item);
      }
      s.message = null;
      s.error = null;
    },
    // ">>" : copy the whole menu to the right list
    addAll(s) {
      s.assigned = [...s.menu];
      s.message = null;
      s.error = null;
    },
    resetRights(s) {
      Object.assign(s, initialState);
    },
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(findRights.pending, (s) => {
      s.finding = true;
      s.message = null;
      s.error = null;
      s.staff = null;
      s.photo = null;
      s.hasPassword = false;
      s.menu = [];
      s.assigned = [];
      s.submitted = false;
    });
    b.addCase(findRights.fulfilled, (s, a) => {
      s.finding = false;
      s.staff = a.payload.staff;
      s.photo = a.payload.photo;
      s.hasPassword = a.payload.hasPassword;
      s.menu = a.payload.menu;
      s.assigned = a.payload.assigned;
      if (!a.payload.hasPassword) {
        s.error = "Password is not assigned to this 'ID No.' and 'Login Type'";
      }
    });
    b.addCase(findRights.rejected, (s, a) => {
      s.finding = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(removeRights.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(removeRights.fulfilled, (s, a) => {
      s.saving = false;
      s.assigned = a.payload; // legacy reloads the right list from the DB
    });
    b.addCase(removeRights.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(submitRights.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(submitRights.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload.message;
      s.assigned = a.payload.assigned;
      s.submitted = true; // legacy disables Submit until the next Find
    });
    b.addCase(submitRights.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { addSelected, addAll, resetRights, clearMessages } = slice.actions;
export default slice.reducer;