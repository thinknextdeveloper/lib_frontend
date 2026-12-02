import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { reduxApiClient } from "../../services/apiClient";

export interface PrevDetails {
  found: boolean;
  author?: string;
  publisher?: string;
  month?: string;
  year?: string;
  remarks?: string;
}

export interface AddCdPayload {
  college: string;
  type: string;
  title: string;
  author: string;
  publisher: string;
  volumeNo: string;
  month: string;
  year: string;
  remarks: string;
  quantity: string;
  signature: string;
  useRemembered: boolean;
}

const errMsg = (e: any) =>
  e?.response?.data?.message || e?.message || "Something went wrong";

const unwrap = (res: any) => {
  const body = res?.data ?? res;
  return body?.data ?? body;
};

export const fetchStockCdInit = createAsyncThunk(
  "stockCd/init",
  async (_: void, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/stock-cd/init"));
      return {
        colleges: (d?.colleges ?? []) as string[],
        rememberPassword: !!d?.rememberPassword,
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchNextCdId = createAsyncThunk(
  "stockCd/nextId",
  async (college: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/stock-cd/next-id", { college }));
      return Number(d?.nextId ?? 1);
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchPublishers = createAsyncThunk(
  "stockCd/publishers",
  async (college: string, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/stock-cd/publishers", { college }));
      return (Array.isArray(d) ? d : []) as string[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const addPublisher = createAsyncThunk(
  "stockCd/addPublisher",
  async (p: { college: string; publisher: string }, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.post("/stock-cd/publishers", p));
      return { publisher: String(d?.publisher ?? p.publisher), list: (d?.list ?? []) as string[] };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchTitles = createAsyncThunk(
  "stockCd/titles",
  async (p: { college: string; type: string; q: string }, { rejectWithValue }) => {
    try {
      const d: any = unwrap(await reduxApiClient.get("/stock-cd/titles", p));
      return (Array.isArray(d) ? d : []) as string[];
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const fetchPrevDetails = createAsyncThunk(
  "stockCd/details",
  async (p: { college: string; title: string }, { rejectWithValue }) => {
    try {
      return unwrap(await reduxApiClient.get("/stock-cd/details", p)) as PrevDetails;
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

export const addStockCd = createAsyncThunk(
  "stockCd/add",
  async (p: AddCdPayload, { rejectWithValue }) => {
    try {
      const res: any = await reduxApiClient.post("/stock-cd", p);
      const body = res?.data ?? res;
      return {
        message: (body?.message as string) || "Added Successfully",
        lastId: Number((body?.data ?? body)?.lastId ?? 0),
      };
    } catch (e: any) {
      return rejectWithValue(errMsg(e));
    }
  }
);

interface State {
  colleges: string[];
  rememberPassword: boolean;
  nextId: number | null;
  publishers: string[];
  titles: string[];
  saving: boolean;
  message: string | null;
  error: string | null;
}

const initialState: State = {
  colleges: [],
  rememberPassword: false,
  nextId: null,
  publishers: [],
  titles: [],
  saving: false,
  message: null,
  error: null,
};

const slice = createSlice({
  name: "stockCd",
  initialState,
  reducers: {
    clearMessages(s) {
      s.message = null;
      s.error = null;
    },
    clearTitles(s) {
      s.titles = [];
    },
    resetCollegeData(s) {
      s.nextId = null;
      s.publishers = [];
      s.titles = [];
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchStockCdInit.fulfilled, (s, a) => {
      s.colleges = a.payload.colleges;
      s.rememberPassword = a.payload.rememberPassword;
    });
    b.addCase(fetchStockCdInit.rejected, (s, a) => {
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(fetchNextCdId.fulfilled, (s, a) => {
      s.nextId = a.payload;
    });
    b.addCase(fetchNextCdId.rejected, (s, a) => {
      s.error = (a.payload as string) || "Request failed";
    });

    b.addCase(fetchPublishers.fulfilled, (s, a) => {
      s.publishers = a.payload;
    });

    b.addCase(addPublisher.fulfilled, (s, a) => {
      s.publishers = a.payload.list;
    });

    b.addCase(fetchTitles.fulfilled, (s, a) => {
      s.titles = a.payload;
    });

    b.addCase(addStockCd.pending, (s) => {
      s.saving = true;
      s.message = null;
      s.error = null;
    });
    b.addCase(addStockCd.fulfilled, (s, a) => {
      s.saving = false;
      s.message = a.payload.message;
      s.nextId = a.payload.lastId + 1;
    });
    b.addCase(addStockCd.rejected, (s, a) => {
      s.saving = false;
      s.error = (a.payload as string) || "Request failed";
    });
  },
});

export const { clearMessages, clearTitles, resetCollegeData } = slice.actions;
export default slice.reducer;