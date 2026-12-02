import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;
export type Day = (typeof DAYS)[number];
export type Prices = Record<Day, string>;

export interface NewspaperDetails {
  found: boolean;
  title?: string;
  remarks?: string;
  copies?: string;
  source?: string;
  publishingPlace?: string;
  prices?: Prices;
}

export interface NewspaperPayload {
  college: string;
  date: string; // yyyy-mm-dd
  srNo: string;
  title: string;
  remarks: string;
  copies: string;
  signature: string;
  useRemembered: boolean;
  source: string;
  publishingPlace: string;
  prices: Prices;
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

const unwrap = (res: any) => {
  const body = res?.data ?? res;
  return body?.data ?? body;
};

export const fetchNewspaperInit = createAsyncThunk(
  "stockNewspaper/init",
  async (_: void, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/stock-newspaper/init"));
      return {
        colleges: (d?.colleges ?? []) as string[],
        rememberPassword: !!d?.rememberPassword,
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchNextSr = createAsyncThunk(
  "stockNewspaper/nextSr",
  async (college: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/stock-newspaper/next-sr", { college }));
      return Number(d?.nextSr ?? 1);
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchSources = createAsyncThunk(
  "stockNewspaper/sources",
  async (college: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/stock-newspaper/sources", { college }));
      return (Array.isArray(d) ? d : []) as string[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const addSource = createAsyncThunk(
  "stockNewspaper/addSource",
  async (p: { college: string; source: string }, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.post("/stock-newspaper/sources", p));
      return { source: String(d?.source ?? p.source), list: (d?.list ?? []) as string[] };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchTitles = createAsyncThunk(
  "stockNewspaper/titles",
  async (p: { college: string; q: string }, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/stock-newspaper/titles", p));
      return (Array.isArray(d) ? d : []) as string[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchPrevDetails = createAsyncThunk(
  "stockNewspaper/details",
  async (p: { college: string; title: string }, { rejectWithValue }) => {
    try {
      return unwrap(await reduxApiClient.get("/stock-newspaper/details", p)) as NewspaperDetails;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchBySrNo = createAsyncThunk(
  "stockNewspaper/bySr",
  async (p: { college: string; srNo: string }, { rejectWithValue }) => {
    try {
      return unwrap(await reduxApiClient.get("/stock-newspaper/by-sr", p)) as NewspaperDetails;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const addNewspaper = createAsyncThunk(
  "stockNewspaper/add",
  async (p: NewspaperPayload, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/stock-newspaper", p);
      const body = res?.data ?? res;
      return {
        message: (body?.message as string) || "Added Successfully",
        serialNo: Number((body?.data ?? body)?.serialNo ?? 0),
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const updateNewspaper = createAsyncThunk(
  "stockNewspaper/update",
  async (p: NewspaperPayload, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/stock-newspaper/update", p);
      const body = res?.data ?? res;
      return { message: (body?.message as string) || "Update Successfully" };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  colleges: string[];
  rememberPassword: boolean;
  sources: string[];
  titles: string[];
  saving: boolean;
}

const initialState: State = {
  colleges: [],
  rememberPassword: false,
  sources: [],
  titles: [],
  saving: false,
};

const slice = createSlice({
  name: "stockNewspaper",
  initialState,
  reducers: {
    clearTitles(s) {
      s.titles = [];
    },
    resetCollegeData(s) {
      s.sources = [];
      s.titles = [];
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchNewspaperInit.fulfilled, (s, a) => {
      s.colleges = a.payload.colleges;
      s.rememberPassword = a.payload.rememberPassword;
    });
    b.addCase(fetchSources.fulfilled, (s, a) => {
      s.sources = a.payload;
    });
    b.addCase(addSource.fulfilled, (s, a) => {
      s.sources = a.payload.list;
    });
    b.addCase(fetchTitles.fulfilled, (s, a) => {
      s.titles = a.payload;
    });

    for (const t of [addNewspaper, updateNewspaper]) {
      b.addCase(t.pending, (s) => {
        s.saving = true;
      });
      b.addCase(t.fulfilled, (s) => {
        s.saving = false;
      });
      b.addCase(t.rejected, (s) => {
        s.saving = false;
      });
    }
  },
});

export const { clearTitles, resetCollegeData } = slice.actions;
export default slice.reducer;