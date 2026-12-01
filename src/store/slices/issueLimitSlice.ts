import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

export const fetchIssueLimitColleges = createAsyncThunk(
  "issueLimit/colleges",
  async (_: void, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/settings/issue-limit/colleges");
      const body = res?.data ?? res;
      return (Array.isArray(body) ? body : body?.data ?? []) as string[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchIssueLimit = createAsyncThunk(
  "issueLimit/fetch",
  async (p: { college: string; personType: string }, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/settings/issue-limit", p);
      const body = res?.data ?? res;
      return (body?.data ?? body) as { exists: boolean; issueLimit: string };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const saveIssueLimit = createAsyncThunk(
  "issueLimit/save",
  async (
    p: { college: string; personType: string; issueLimit: string },
    { rejectWithValue }
  ) => {
    try {
      const res: any = await reduxApiClient.post("/settings/issue-limit", p);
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
  name: "issueLimit",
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
    b.addCase(fetchIssueLimitColleges.fulfilled, (s, a) => {
      s.colleges = a.payload;
    });
    b.addCase(fetchIssueLimitColleges.rejected, (s, a) => {
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(fetchIssueLimit.pending, (s) => {
      s.loading = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(fetchIssueLimit.fulfilled, (s, a) => {
      s.loading = false;
      s.exists = a.payload.exists;
    });
    b.addCase(fetchIssueLimit.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(saveIssueLimit.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(saveIssueLimit.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload.message;
    });
    b.addCase(saveIssueLimit.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { resetForm, clearMessages } = slice.actions;
export default slice.reducer;