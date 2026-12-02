import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface StaffInfo {
  collegeName: string;
  idNo: string;
  name: string;
  fatherName: string;
  department: string;
  designation: string;
}

export interface UserRow {
  UserName: string | number;
  Password: string | null;
  LoginType: string | null;
  ApplicationType: string | null;
  ApplicationName: string | null;
  CollegeName: string | null;
}

interface FindResult {
  staff: StaffInfo;
  photo: string | null;
  colleges: string[];
  users: UserRow[];
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

export const fetchLoginTypes = createAsyncThunk(
  "userMgmt/loginTypes",
  async (_: void, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get("/user-management/login-types");
      const body = res?.data ?? res;
      return (Array.isArray(body) ? body : body?.data ?? []) as string[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const findStaff = createAsyncThunk(
  "userMgmt/find",
  async (idNo: string, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.get(`/user-management/staff/${idNo}`);
      const body = res?.data ?? res;
      const data = body?.data ?? body;
      if (!data?.staff) return rejectWithValue(body?.message || "Request failed");
      return data as FindResult;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const generatePassword = createAsyncThunk(
  "userMgmt/generate",
  async (
    p: { idNo: string; loginType: string; colleges: string[] },
    { rejectWithValue }
  ) => {
    try {
      const res: any = await reduxApiClient.post("/user-management/generate", p);
      const body = res?.data ?? res;
      return {
        message: (body?.message as string) || "Password generated successfully",
        users: (body?.data?.users ?? []) as UserRow[],
      };
    } catch (e: any) {
      const d = e?.response?.data;
      return rejectWithValue({
        message: d?.message || e?.message || "Something went wrong",
        users: (d?.data?.users ?? null) as UserRow[] | null,
      });
    }
  }
);

interface State {
  loginTypes: string[];
  staff: StaffInfo | null;
  photo: string | null;
  colleges: string[];
  users: UserRow[];
  finding: boolean;
  generating: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = {
  loginTypes: [],
  staff: null,
  photo: null,
  colleges: [],
  users: [],
  finding: false,
  generating: false,
  message: null,
  error: null,
};

const slice = createSlice({
  name: "userMgmt",
  initialState,
  reducers: {
    resetUserMgmt(s) {
      s.staff = null;
      s.photo = null;
      s.colleges = [];
      s.users = [];
      s.message = null;
      s.error = null;
    },
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchLoginTypes.fulfilled, (s, a) => {
      s.loginTypes = a.payload;
    });

    b.addCase(findStaff.pending, (s) => {
      s.finding = true;
      s.message = null;
      s.error = null;
      s.staff = null;
      s.photo = null;
      s.colleges = [];
      s.users = [];
    });
    b.addCase(findStaff.fulfilled, (s, a) => {
      s.finding = false;
      s.staff = a.payload.staff;
      s.photo = a.payload.photo;
      s.colleges = a.payload.colleges;
      s.users = a.payload.users;
    });
    b.addCase(findStaff.rejected, (s, a) => {
      s.finding = false;
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(generatePassword.pending, (s) => {
      s.generating = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(generatePassword.fulfilled, (s, a) => {
      s.generating = false;
      s.message = a.payload.message;
      s.users = a.payload.users;
    });
    b.addCase(generatePassword.rejected, (s, a) => {
      s.generating = false;
      const p = a.payload as { message: string; users: UserRow[] | null } | undefined;
      s.error = p?.message || "Request failed";
      if (p?.users) s.users = p.users; // legacy refreshed the grid even on "already generated"
    });
  },
});

export const { resetUserMgmt, clearMessages } = slice.actions;
export default slice.reducer;