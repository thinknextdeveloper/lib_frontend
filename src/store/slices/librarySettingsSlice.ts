import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface LibSetting {
  exists: boolean;
  fine?: string;
  issueLimit?: string;
  issuePrompt?: boolean | null;
  referencePrompt?: boolean | null;
}

export interface SavePayload {
  college: string;
  personType: string;
  fine: string;
  issueLimit: string;
  referencePrompt: boolean;
  issuePrompt: boolean;
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

export const fetchLibSettingColleges = createAsyncThunk(
  "libSettings/colleges",
  async (_: void, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/settings/library-settings/colleges");
      const body = res?.data ?? res;
      return (Array.isArray(body) ? body : body?.data ?? []) as string[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchLibSetting = createAsyncThunk(
  "libSettings/fetch",
  async (p: { college: string; personType: string }, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/settings/library-settings", p);
      const body = res?.data ?? res;
      return (body?.data ?? body) as LibSetting;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const saveLibSetting = createAsyncThunk(
  "libSettings/save",
  async (p: SavePayload, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/settings/library-settings", p);
      const body = res?.data ?? res;
      return (body?.message as string) || "Saved Successfully";
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  colleges: string[];
  loading: boolean;
  saving: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = {
  colleges: [],
  loading: false,
  saving: false,
  message: null,
  error: null,
};

const slice = createSlice({
  name: "libSettings",
  initialState,
  reducers: {
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchLibSettingColleges.fulfilled, (s, a) => {
      s.colleges = a.payload;
    });
    b.addCase(fetchLibSettingColleges.rejected, (s, a) => {
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(fetchLibSetting.pending, (s) => {
      s.loading = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(fetchLibSetting.fulfilled, (s) => {
      s.loading = false;
    });
    b.addCase(fetchLibSetting.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(saveLibSetting.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(saveLibSetting.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload;
    });
    b.addCase(saveLibSetting.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { clearMessages } = slice.actions;
export default slice.reducer;