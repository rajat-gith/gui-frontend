import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AutoAwesome from "@mui/icons-material/AutoAwesome";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import EditNoteIcon from "@mui/icons-material/EditNote";
import CloseIcon from "@mui/icons-material/Close";
import TableChartOutlined from "@mui/icons-material/TableChartOutlined";
import { useDispatch, useSelector } from "react-redux";
import { clearSuggestion, generateSuggestion, selectActiveConnection } from "../store/dbSlice";
import { monoFont } from "../theme";

const EXAMPLES = ["show the latest 10 rows", "how many rows are there", "top 5 sorted by id desc"];

/** Natural-language → SQL helper for the table selected in the sidebar. */
const QueryAssistant = ({ onUseQuery, onCopy }) => {
  const dispatch = useDispatch();
  const connection = useSelector(selectActiveConnection);
  const { selectedTable, suggestion } = useSelector((state) => state.db);
  const [prompt, setPrompt] = useState("");

  const canAsk = Boolean(connection && selectedTable && prompt.trim() && !suggestion.loading);

  const ask = (event) => {
    event?.preventDefault();
    if (!canAsk) return;
    dispatch(
      generateSuggestion({
        connId: connection.id,
        naturalQuery: prompt.trim(),
        database: selectedTable.database,
        table: selectedTable.table,
      })
    );
  };

  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, flexWrap: "wrap" }}>
        <AutoAwesome fontSize="small" color="secondary" />
        <Typography variant="subtitle1" fontWeight={600} sx={{ flex: 1 }}>
          Ask in plain English
        </Typography>
        {selectedTable ? (
          <Chip
            size="small"
            icon={<TableChartOutlined />}
            label={`${selectedTable.database}.${selectedTable.table}`}
            color="primary"
            variant="outlined"
          />
        ) : (
          <Typography variant="caption" color="text.secondary">
            Select a table in the sidebar first
          </Typography>
        )}
      </Box>

      <Box component="form" onSubmit={ask} sx={{ display: "flex", gap: 1, flexDirection: { xs: "column", sm: "row" } }}>
        <TextField
          fullWidth
          size="small"
          placeholder={selectedTable ? `e.g. "${EXAMPLES[0]}"` : "Pick a table to get suggestions for it"}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          disabled={!selectedTable || suggestion.loading}
          inputProps={{ maxLength: 2000, "aria-label": "Question about the selected table" }}
        />
        <Button
          type="submit"
          variant="contained"
          color="secondary"
          disabled={!canAsk}
          sx={{ whiteSpace: "nowrap", minWidth: 150 }}
          startIcon={suggestion.loading ? <CircularProgress size={16} color="inherit" /> : <AutoAwesome />}
        >
          {suggestion.loading ? "Thinking…" : "Suggest query"}
        </Button>
      </Box>

      {selectedTable && !prompt && !suggestion.query && (
        <Box sx={{ display: "flex", gap: 1, mt: 1.5, flexWrap: "wrap" }}>
          {EXAMPLES.map((ex) => (
            <Chip key={ex} size="small" label={ex} onClick={() => setPrompt(ex)} variant="outlined" />
          ))}
        </Box>
      )}

      {suggestion.error && (
        <Alert severity="error" sx={{ mt: 1.5 }} onClose={() => dispatch(clearSuggestion())}>
          {suggestion.error}
        </Alert>
      )}

      {suggestion.query && (
        <Box sx={{ mt: 1.5, border: 1, borderColor: "divider", borderRadius: 1, overflow: "hidden" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 1.5, py: 0.5, bgcolor: "background.default" }}>
            <Chip
              size="small"
              label={suggestion.source === "ai" ? "AI" : "Rule-based"}
              color={suggestion.source === "ai" ? "secondary" : "default"}
              variant="outlined"
            />
            <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }} noWrap title={suggestion.explanation || ""}>
              {suggestion.explanation}
            </Typography>
            <Tooltip title="Copy">
              <IconButton size="small" onClick={() => onCopy(suggestion.query)}>
                <ContentCopyIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Dismiss">
              <IconButton size="small" onClick={() => dispatch(clearSuggestion())}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
          <Box component="pre" sx={{ m: 0, p: 1.5, fontFamily: monoFont, fontSize: 14, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            {suggestion.query}
          </Box>
          <Box sx={{ px: 1.5, pb: 1.5 }}>
            <Button size="small" variant="outlined" startIcon={<EditNoteIcon />} onClick={() => onUseQuery(suggestion.query, selectedTable?.database)}>
              Use in editor
            </Button>
          </Box>
        </Box>
      )}
    </Paper>
  );
};

export default QueryAssistant;
