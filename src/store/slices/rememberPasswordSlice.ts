import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

export const fetchRememberPassword = createAsyncThunk(
  "rememberPassword/fetch",
  async (_: void, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/user/remember-password");
      const body = res?.data ?? res;
      return String((body?.data ?? body)?.value ?? "");
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const saveRememberPassword = createAsyncThunk(
  "rememberPassword/save",
  async (value: string, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/user/remember-password", { value });
      const body = res?.data ?? res;
      return { message: (body?.message as string) || "Saved Successfully", value };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  value: string; // "", "Yes" or "No"
  loading: boolean;
  saving: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = { value: "", loading: false, saving: false, message: null, error: null };

const slice = createSlice({
  name: "rememberPassword",
  initialState,
  reducers: {
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchRememberPassword.pending, (s) => {
      s.loading = true;
      s.error = null;
    });
    b.addCase(fetchRememberPassword.fulfilled, (s, a) => {
      s.loading = false;
      s.value = a.payload;
    });
    b.addCase(fetchRememberPassword.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(saveRememberPassword.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(saveRememberPassword.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload.message;
      s.value = a.payload.value;
    });
    b.addCase(saveRememberPassword.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { clearMessages } = slice.actions;
export default slice.reducer;