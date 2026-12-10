import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import client, { getErrorMessage } from "../api/client";
import { logout, sessionExpired } from "./authSlice";

const HISTORY_KEY = "queryHistory";
const HISTORY_LIMIT = 25;

const loadHistory = () => {
  try {
    const items = JSON.parse(localStorage.getItem(HISTORY_KEY));
    return Array.isArray(items) ? items.slice(0, HISTORY_LIMIT) : [];
  } catch {
    return [];
  }
};

export const tablesKey = (connId, database) => `${connId}|${database}`;
export const columnsKey = (connId, database, table) => `${connId}|${database}|${table}`;

const enc = encodeURIComponent;

/**
 * Thunk factory: calls the API and returns `data.data`; on a 404 for an unknown
 * connection (e.g. the server restarted) it refreshes the connection list.
 */
const apiThunk = (type, request, fallback) =>
  createAsyncThunk(type, async (arg, { dispatch, rejectWithValue }) => {
    try {
      const { data } = await request(arg);
      return data.data;
    } catch (err) {
      if (err.response?.status === 404 && /connection not found/i.test(err.response.data?.message || "")) {
        // eslint-disable-next-line no-use-before-define
        dispatch(fetchConnections());
      }
      return rejectWithValue(getErrorMessage(err, fallback));
    }
  });

export const fetchConnections = apiThunk(
  "db/fetchConnections",
  () => client.get("/connections"),
  "Failed to load connections"
);

export const connectDatabase = apiThunk(
  "db/connect",
  (form) => client.post("/connections", form),
  "Connection failed"
);

export const disconnectDatabase = apiThunk(
  "db/disconnect",
  (connId) => client.delete(`/connections/${enc(connId)}`),
  "Failed to disconnect"
);

export const fetchDatabases = apiThunk(
  "db/fetchDatabases",
  (connId) => client.get(`/connections/${enc(connId)}/databases`),
  "Failed to load databases"
);

export const fetchTables = apiThunk(
  "db/fetchTables",
  ({ connId, database }) => client.get(`/connections/${enc(connId)}/databases/${enc(database)}/tables`),
  "Failed to load tables"
);

export const fetchColumns = apiThunk(
  "db/fetchColumns",
  ({ connId, database, table }) =>
    client.get(`/connections/${enc(connId)}/databases/${enc(database)}/tables/${enc(table)}/columns`),
  "Failed to load columns"
);

export const runQuery = apiThunk(
  "db/runQuery",
  ({ connId, query, database }) =>
    client.post(`/connections/${enc(connId)}/query`, { query, database: database || undefined }),
  "Query failed"
);

export const generateSuggestion = apiThunk(
  "db/generateSuggestion",
  ({ connId, naturalQuery, database, table }) =>
    client.post(`/connections/${enc(connId)}/generate-query`, { naturalQuery, database, table }),
  "Failed to generate a query"
);

const emptyQuery = { loading: false, result: null, error: null, lastQuery: null };
const emptySuggestion = { loading: false, query: null, source: null, explanation: null, error: null };

const initialState = {
  connections: [],
  connectionsLoaded: false,
  activeId: null,
  connecting: false,
  connectError: null,
  disconnecting: false,
  databases: {}, // connId -> { loading, items, error }
  tables: {}, // tablesKey -> { loading, items, error }
  columns: {}, // columnsKey -> { loading, items, error }
  selectedDb: null,
  selectedTable: null, // { database, table }
  query: emptyQuery,
  suggestion: emptySuggestion,
  health: {}, // connId -> { status, latencyMs, error }
  healthCheckedAt: null,
  history: loadHistory(),
};

const resetWorkspace = (state) => {
  state.selectedDb = null;
  state.selectedTable = null;
  state.query = emptyQuery;
  state.suggestion = emptySuggestion;
};

/** Reducers for a keyed { loading, items, error } cache. */
const keyedCache = (builder, thunk, stateKey, keyOf) =>
  builder
    .addCase(thunk.pending, (state, { meta }) => {
      const key = keyOf(meta.arg);
      state[stateKey][key] = { ...state[stateKey][key], loading: true, error: null };
    })
    .addCase(thunk.fulfilled, (state, { meta, payload }) => {
      state[stateKey][keyOf(meta.arg)] = { loading: false, items: payload, error: null };
    })
    .addCase(thunk.rejected, (state, { meta, payload }) => {
      const key = keyOf(meta.arg);
      state[stateKey][key] = { ...state[stateKey][key], loading: false, error: payload };
    });

const dbSlice = createSlice({
  name: "db",
  initialState,
  reducers: {
    setActiveConnection(state, { payload }) {
      if (state.activeId !== payload) {
        state.activeId = payload;
        resetWorkspace(state);
      }
    },
    selectDatabase(state, { payload }) {
      state.selectedDb = payload;
    },
    selectTable(state, { payload }) {
      state.selectedTable = payload;
      if (payload) state.selectedDb = payload.database;
    },
    clearConnectError(state) {
      state.connectError = null;
    },
    clearSuggestion(state) {
      state.suggestion = emptySuggestion;
    },
    healthUpdated(state, { payload }) {
      state.healthCheckedAt = payload.checkedAt;
      const next = {};
      for (const c of payload.connections || []) next[c.id] = c;
      state.health = next;
    },
    clearHistory(state) {
      state.history = [];
      localStorage.removeItem(HISTORY_KEY);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConnections.fulfilled, (state, { payload }) => {
        state.connections = payload;
        state.connectionsLoaded = true;
        const ids = new Set(payload.map((c) => c.id));
        if (!ids.has(state.activeId)) {
          state.activeId = payload[0]?.id || null;
          resetWorkspace(state);
        }
      })
      .addCase(fetchConnections.rejected, (state) => {
        state.connectionsLoaded = true;
      })
      .addCase(connectDatabase.pending, (state) => {
        state.connecting = true;
        state.connectError = null;
      })
      .addCase(connectDatabase.fulfilled, (state, { payload }) => {
        state.connecting = false;
        state.connections.push(payload);
        state.activeId = payload.id;
        resetWorkspace(state);
      })
      .addCase(connectDatabase.rejected, (state, { payload }) => {
        state.connecting = false;
        state.connectError = payload;
      })
      .addCase(disconnectDatabase.pending, (state) => {
        state.disconnecting = true;
      })
      .addCase(disconnectDatabase.rejected, (state) => {
        state.disconnecting = false;
      })
      .addCase(disconnectDatabase.fulfilled, (state, { meta }) => {
        const id = meta.arg;
        state.disconnecting = false;
        state.connections = state.connections.filter((c) => c.id !== id);
        delete state.databases[id];
        for (const cache of [state.tables, state.columns]) {
          for (const key of Object.keys(cache)) if (key.startsWith(`${id}|`)) delete cache[key];
        }
        if (state.activeId === id) {
          state.activeId = state.connections[0]?.id || null;
          resetWorkspace(state);
        }
      })
      .addCase(runQuery.pending, (state, { meta }) => {
        state.query = { ...state.query, loading: true, error: null, lastQuery: meta.arg.query };
        const entry = meta.arg.query.trim();
        state.history = [entry, ...state.history.filter((q) => q !== entry)].slice(0, HISTORY_LIMIT);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
      })
      .addCase(runQuery.fulfilled, (state, { payload }) => {
        state.query = { ...state.query, loading: false, result: payload, error: null };
      })
      .addCase(runQuery.rejected, (state, { payload }) => {
        state.query = { ...state.query, loading: false, result: null, error: payload };
      })
      .addCase(generateSuggestion.pending, (state) => {
        state.suggestion = { ...emptySuggestion, loading: true };
      })
      .addCase(generateSuggestion.fulfilled, (state, { payload }) => {
        state.suggestion = { ...emptySuggestion, ...payload };
      })
      .addCase(generateSuggestion.rejected, (state, { payload }) => {
        state.suggestion = { ...emptySuggestion, error: payload };
      })
      .addCase(logout.fulfilled, (state) => ({ ...initialState, history: state.history }))
      .addCase(sessionExpired, (state) => ({ ...initialState, history: state.history }));

    keyedCache(builder, fetchDatabases, "databases", (connId) => connId);
    keyedCache(builder, fetchTables, "tables", ({ connId, database }) => tablesKey(connId, database));
    keyedCache(builder, fetchColumns, "columns", ({ connId, database, table }) =>
      columnsKey(connId, database, table)
    );
  },
});

export const {
  setActiveConnection,
  selectDatabase,
  selectTable,
  clearConnectError,
  clearSuggestion,
  healthUpdated,
  clearHistory,
} = dbSlice.actions;

export const selectActiveConnection = (state) =>
  state.db.connections.find((c) => c.id === state.db.activeId) || null;

export default dbSlice.reducer;
