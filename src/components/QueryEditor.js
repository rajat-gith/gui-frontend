import React, { forwardRef, useImperativeHandle, useRef, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  IconButton,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import HistoryIcon from "@mui/icons-material/History";
import ClearIcon from "@mui/icons-material/ClearAll";
import WarningAmberRounded from "@mui/icons-material/WarningAmberRounded";
import { useDispatch, useSelector } from "react-redux";
import { clearHistory, selectActiveConnection, selectDatabase } from "../store/dbSlice";
import { getDestructiveReason } from "../utils/sql";
import { monoFont } from "../theme";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Controlled SQL editor. Ctrl/Cmd+Enter runs the selection (or everything),
 * Tab indents. Exposes `focus()` via ref.
 */
const QueryEditor = forwardRef(({ value, onChange, onRun, loading }, ref) => {
  const dispatch = useDispatch();
  const connection = useSelector(selectActiveConnection);
  const { databases, selectedDb, history } = useSelector((state) => state.db);
  const inputRef = useRef(null);
  const [historyAnchor, setHistoryAnchor] = useState(null);
  const [pending, setPending] = useState(null); // { sql, reason } awaiting confirmation

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus() }));

  const dbNames = (connection && databases[connection.id]?.items) || [];
  const isPg = connection?.dbType === "postgresql";

  const getSqlToRun = () => {
    const el = inputRef.current;
    if (el && el.selectionStart !== el.selectionEnd) {
      return el.value.substring(el.selectionStart, el.selectionEnd).trim();
    }
    return value.trim();
  };

  const execute = () => {
    const sql = getSqlToRun();
    if (!sql || !connection || loading) return;
    const reason = getDestructiveReason(sql);
    if (reason) setPending({ sql, reason });
    else onRun(sql);
  };

  const handleKeyDown = (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      execute();
    } else if (event.key === "Tab" && !event.shiftKey) {
      event.preventDefault();
      const el = event.target;
      const { selectionStart: start, selectionEnd: end } = el;
      onChange(`${value.slice(0, start)}  ${value.slice(end)}`);
      requestAnimationFrame(() => el.setSelectionRange(start + 2, start + 2));
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, flexWrap: "wrap" }}>
        <Typography variant="subtitle1" fontWeight={600} sx={{ flex: 1 }}>
          Query editor
        </Typography>
        <TextField
          select
          size="small"
          label={isPg ? "Schema" : "Database"}
          value={dbNames.includes(selectedDb) ? selectedDb : ""}
          onChange={(e) => dispatch(selectDatabase(e.target.value || null))}
          sx={{ minWidth: 180 }}
          disabled={!connection}
          SelectProps={{ displayEmpty: true }}
          InputLabelProps={{ shrink: true }}
        >
          <MenuItem value="">
            <em>{isPg ? "Default search path" : "None"}</em>
          </MenuItem>
          {dbNames.map((name) => (
            <MenuItem key={name} value={name}>
              {name}
            </MenuItem>
          ))}
        </TextField>
        <Tooltip title="Query history">
          <span>
            <IconButton onClick={(e) => setHistoryAnchor(e.currentTarget)} disabled={!history.length}>
              <HistoryIcon />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Clear editor">
          <span>
            <IconButton onClick={() => onChange("")} disabled={!value}>
              <ClearIcon />
            </IconButton>
          </span>
        </Tooltip>
      </Box>

      <TextField
        fullWidth
        multiline
        minRows={6}
        maxRows={20}
        placeholder={connection ? "SELECT * FROM my_table LIMIT 10;" : "Connect to a database to run queries"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        inputRef={inputRef}
        disabled={!connection}
        inputProps={{ spellCheck: false, "aria-label": "SQL query" }}
        sx={{ "& textarea": { fontFamily: monoFont, fontSize: 14, lineHeight: 1.6 } }}
      />

      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mt: 1.5, flexWrap: "wrap" }}>
        <Button
          variant="contained"
          onClick={execute}
          disabled={!connection || loading || !value.trim()}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : <PlayArrowRounded />}
        >
          {loading ? "Running…" : "Run"}
        </Button>
        <Typography variant="caption" color="text.secondary">
          {isMac ? "⌘" : "Ctrl"}+Enter to run · select text to run only part of it
        </Typography>
      </Box>

      <Menu
        anchorEl={historyAnchor}
        open={Boolean(historyAnchor)}
        onClose={() => setHistoryAnchor(null)}
        PaperProps={{ sx: { maxWidth: 520, maxHeight: 420 } }}
      >
        {history.map((q) => (
          <MenuItem
            key={q}
            onClick={() => {
              onChange(q);
              setHistoryAnchor(null);
              inputRef.current?.focus();
            }}
          >
            <ListItemText
              primary={q.replace(/\s+/g, " ")}
              primaryTypographyProps={{ noWrap: true, sx: { fontFamily: monoFont, fontSize: 13 } }}
            />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          onClick={() => {
            dispatch(clearHistory());
            setHistoryAnchor(null);
          }}
        >
          <Typography variant="body2" color="error">
            Clear history
          </Typography>
        </MenuItem>
      </Menu>

      <Dialog open={Boolean(pending)} onClose={() => setPending(null)}>
        <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <WarningAmberRounded color="warning" /> Run this query?
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 1.5 }}>{pending?.reason}. This can't be undone.</DialogContentText>
          <Box
            component="pre"
            sx={{ m: 0, p: 1.5, bgcolor: "background.default", borderRadius: 1, fontFamily: monoFont, fontSize: 13, whiteSpace: "pre-wrap", maxHeight: 240, overflow: "auto" }}
          >
            {pending?.sql}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPending(null)} color="inherit" autoFocus>
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              onRun(pending.sql);
              setPending(null);
            }}
          >
            Run anyway
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
});

export default QueryEditor;
