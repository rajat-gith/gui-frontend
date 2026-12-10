import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import client, { getErrorMessage } from "../api/client";
import { isTokenExpired } from "../utils/sql";

const STORAGE_KEY = "auth";

const loadAuth = () => {
  // Data from the old version of the app (token stored with no user info).
  localStorage.removeItem("userInfo");
  localStorage.removeItem("conn");
  localStorage.removeItem("isDbConnected");
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.token && !isTokenExpired(saved.token)) return saved;
  } catch {
    /* ignore corrupt storage */
  }
  localStorage.removeItem(STORAGE_KEY);
  return { token: null, user: null };
};

const persist = ({ token, user }) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));

export const login = createAsyncThunk("auth/login", async ({ email, password }, { rejectWithValue }) => {
  try {
    const { data } = await client.post("/auth/login", { email, password });
    persist(data);
    return data;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err, "Login failed"));
  }
});

export const register = createAsyncThunk(
  "auth/register",
  async ({ name, email, password }, { rejectWithValue }) => {
    try {
      const { data } = await client.post("/auth/register", { name, email, password });
      persist(data);
      return data;
    } catch (err) {
      return rejectWithValue(getErrorMessage(err, "Registration failed"));
    }
  }
);

/** Closes the user's DB connections on the server, then clears the session. */
export const logout = createAsyncThunk("auth/logout", async () => {
  try {
    await client.post("/auth/logout");
  } catch {
    /* the session is cleared locally regardless */
  }
  localStorage.removeItem(STORAGE_KEY);
});

const saved = loadAuth();

const authSlice = createSlice({
  name: "auth",
  initialState: { token: saved.token, user: saved.user, loading: false, error: null },
  reducers: {
    sessionExpired(state) {
      localStorage.removeItem(STORAGE_KEY);
      state.token = null;
      state.user = null;
      state.error = "Your session has expired, please log in again.";
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    const pending = (state) => {
      state.loading = true;
      state.error = null;
    };
    const fulfilled = (state, { payload }) => {
      state.loading = false;
      state.token = payload.token;
      state.user = payload.user;
    };
    const rejected = (state, { payload }) => {
      state.loading = false;
      state.error = payload;
    };
    builder
      .addCase(login.pending, pending)
      .addCase(login.fulfilled, fulfilled)
      .addCase(login.rejected, rejected)
      .addCase(register.pending, pending)
      .addCase(register.fulfilled, fulfilled)
      .addCase(register.rejected, rejected)
      .addCase(logout.fulfilled, (state) => {
        state.token = null;
        state.user = null;
        state.error = null;
      });
  },
});

export const { sessionExpired, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
