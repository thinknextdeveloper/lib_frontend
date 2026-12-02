import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

export const fetchFineColleges = createAsyncThunk(
  "fine/colleges",
  async (_: void, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/settings/fine/colleges");
      const data = res?.data ?? res;
      return (Array.isArray(data) ? data : data?.data ?? []) as string[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchFine = createAsyncThunk(
  "fine/fetch",
  async (college: string, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/settings/fine", { college });
      const body = res?.data ?? res;
      return (body?.data ?? body) as { exists: boolean; finePerDay: string };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const saveFine = createAsyncThunk(
  "fine/save",
  async (p: { college: string; finePerDay: string }, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/settings/fine", p);
      const body = res?.data ?? res;
      return {
        message: body?.message as string,
        action: (body?.data?.action ?? "added") as "added" | "updated",
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  colleges: string[];
  exists: boolean; // true => button shows "Update"
  loading: boolean;
  saving: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = {
  colleges: [],
  exists: false,
  loading: false,
  saving: false,
  message: null,
  error: null,
};

const slice = createSlice({
  name: "fine",
  initialState,
  reducers: {
    resetForm(s) {
      s.exists = false;
      s.message = null;
      s.error = null;
    },
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchFineColleges.fulfilled, (s, a) => {
      s.colleges = a.payload;
    });
    b.addCase(fetchFineColleges.rejected, (s, a) => {
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(fetchFine.pending, (s) => {
      s.loading = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(fetchFine.fulfilled, (s, a) => {
      s.loading = false;
      s.exists = a.payload.exists;
    });
    b.addCase(fetchFine.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(saveFine.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(saveFine.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload.message;
    });
    b.addCase(saveFine.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { resetForm, clearMessages } = slice.actions;
export default slice.reducer;