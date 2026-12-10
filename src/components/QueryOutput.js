import React, { useEffect, useState } from "react";
import { Alert, Box, Button, Chip, LinearProgress, Paper, Tab, Tabs, Typography } from "@mui/material";
import DownloadIcon from "@mui/icons-material/Download";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutline";
import { useSelector } from "react-redux";
import QueryDataTable from "./QueryDataTable";
import { downloadFile, toCsv } from "../utils/sql";

const describe = (rs) => {
  if (rs.type === "rows") return `${rs.rowCount.toLocaleString()} row${rs.rowCount === 1 ? "" : "s"}`;
  return `${rs.affectedRows.toLocaleString()} row${rs.affectedRows === 1 ? "" : "s"} affected`;
};

const ResultSet = ({ rs, maxRows }) => {
  if (rs.type === "command") {
    return (
      <Alert icon={<CheckCircleOutline />} severity="success" variant="outlined">
        {rs.command ? `${rs.command}: ` : "Statement executed: "}
        {describe(rs)}
        {rs.insertId ? ` · last insert id ${rs.insertId}` : ""}
        {rs.message ? ` · ${rs.message}` : ""}
      </Alert>
    );
  }

  return (
    <>
      {rs.truncated && (
        <Alert severity="warning" sx={{ mb: 1.5 }}>
          Showing the first {maxRows.toLocaleString()} of {rs.rowCount.toLocaleString()} rows. Add a LIMIT or a
          filter to narrow the results.
        </Alert>
      )}
      <QueryDataTable columns={rs.columns} rows={rs.rows} />
    </>
  );
};

const QueryOutput = () => {
  const { loading, result, error, lastQuery } = useSelector((state) => state.db.query);
  const [tab, setTab] = useState(0);

  const sets = result?.resultSets || [];
  // Default to the last statement that returned rows; that's usually the one wanted.
  useEffect(() => {
    const lastRows = sets.map((s) => s.type).lastIndexOf("rows");
    setTab(lastRows >= 0 ? lastRows : Math.max(0, sets.length - 1));
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  const current = sets[Math.min(tab, sets.length - 1)];
  const maxRows = current?.type === "rows" ? current.rows.length : 0;

  const exportCsv = () => {
    if (current?.type !== "rows") return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    downloadFile(`query-result-${stamp}.csv`, toCsv(current.columns, current.rows));
  };

  return (
    <Paper variant="outlined" sx={{ p: 2, position: "relative", overflow: "hidden" }}>
      {loading && <LinearProgress sx={{ position: "absolute", top: 0, left: 0, right: 0 }} />}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, flexWrap: "wrap" }}>
        <Typography variant="subtitle1" fontWeight={600} sx={{ flex: 1 }}>
          Results
        </Typography>
        {result && !loading && (
          <>
            {current && <Chip size="small" label={describe(current)} />}
            <Chip size="small" variant="outlined" label={`${result.durationMs} ms`} />
            {current?.type === "rows" && current.rows.length > 0 && (
              <Button size="small" startIcon={<DownloadIcon />} onClick={exportCsv}>
                CSV
              </Button>
            )}
          </>
        )}
      </Box>

      {error && (
        <Alert severity="error" sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
          {error}
        </Alert>
      )}

      {!error && !result && (
        <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
          {loading ? "Running query…" : "Run a query to see results here."}
        </Typography>
      )}

      {!error && result && sets.length > 1 && (
        <Tabs value={Math.min(tab, sets.length - 1)} onChange={(_, v) => setTab(v)} variant="scrollable" sx={{ mb: 1.5, minHeight: 36 }}>
          {sets.map((rs, i) => (
            <Tab key={i} label={`#${i + 1} · ${describe(rs)}`} sx={{ minHeight: 36, py: 0 }} />
          ))}
        </Tabs>
      )}

      {!error && current && <ResultSet rs={current} maxRows={maxRows} />}

      {lastQuery && (error || result) && !loading && (
        <Typography variant="caption" color="text.secondary" component="div" noWrap sx={{ mt: 1 }} title={lastQuery}>
          Last run: {lastQuery.replace(/\s+/g, " ")}
        </Typography>
      )}
    </Paper>
  );
};

export default QueryOutput;
