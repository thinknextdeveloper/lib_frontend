import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface CurrentUser {
  userName: string;
  loginType: string;
  collegeName?: string;
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

export const fetchCurrentUser = createAsyncThunk(
  "changePassword/me",
  async (_: void, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/user/me");
      const body = res?.data ?? res;
      const u = body?.data ?? body;
      if (!u?.userName) return rejectWithValue("Unable to load user");
      return { userName: String(u.userName), loginType: String(u.loginType ?? "") } as CurrentUser;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const changePassword = createAsyncThunk(
  "changePassword/submit",
  async (
    p: { userId: string; oldPassword: string; newPassword: string; confirmPassword: string },
    { rejectWithValue }
  ) => {
    try {
      const res: any = await reduxApiClient.post("/user/change-password", p);
      const body = res?.data ?? res;
      return (body?.message as string) || "Password has been changed successfully";
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  me: CurrentUser | null;
  loading: boolean;
  saving: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = { me: null, loading: false, saving: false, message: null, error: null };

const slice = createSlice({
  name: "changePassword",
  initialState,
  reducers: {
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchCurrentUser.pending, (s) => {
      s.loading = true;
      s.error = null;
    });
    b.addCase(fetchCurrentUser.fulfilled, (s, a) => {
      s.loading = false;
      s.me = a.payload;
    });
    b.addCase(fetchCurrentUser.rejected, (s, a) => {
      s.loading = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(changePassword.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(changePassword.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload;
    });
    b.addCase(changePassword.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { clearMessages } = slice.actions;
export default slice.reducer;