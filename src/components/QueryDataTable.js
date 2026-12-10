import React, { useEffect, useState } from "react";
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from "@mui/material";
import { monoFont } from "../theme";

const renderCell = (value) => {
  if (value === null || value === undefined) {
    return (
      <Typography component="span" variant="inherit" color="text.disabled" fontStyle="italic">
        NULL
      </Typography>
    );
  }
  if (typeof value === "object") return JSON.stringify(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
};

/** Paginated grid for a `{ columns, rows }` result set (rows are arrays). */
const QueryDataTable = ({ columns, rows }) => {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  // New result → back to the first page.
  useEffect(() => setPage(0), [rows]);

  if (!columns.length) return null;

  const start = page * rowsPerPage;
  const pageRows = rows.slice(start, start + rowsPerPage);

  return (
    <Box>
      <TableContainer sx={{ maxHeight: 520, border: 1, borderColor: "divider", borderRadius: 1 }}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell sx={{ bgcolor: "background.default", color: "text.secondary", width: 48 }}>#</TableCell>
              {columns.map((col, i) => (
                <TableCell
                  key={`${col}-${i}`}
                  sx={{ bgcolor: "background.default", fontWeight: 600, whiteSpace: "nowrap" }}
                >
                  {col}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length + 1} align="center" sx={{ color: "text.secondary", py: 3 }}>
                  No rows returned
                </TableCell>
              </TableRow>
            )}
            {pageRows.map((row, r) => (
              <TableRow hover key={start + r}>
                <TableCell sx={{ color: "text.secondary", fontFamily: monoFont, fontSize: 12 }}>{start + r + 1}</TableCell>
                {row.map((value, c) => {
                  const text = value === null || value === undefined ? "" : String(typeof value === "object" ? JSON.stringify(value) : value);
                  return (
                    <TableCell
                      key={c}
                      title={text.length > 60 ? text : undefined}
                      sx={{ fontFamily: monoFont, fontSize: 13, maxWidth: 360, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    >
                      {renderCell(value)}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
      {rows.length > 10 && (
        <TablePagination
          component="div"
          rowsPerPageOptions={[10, 25, 50, 100]}
          count={rows.length}
          rowsPerPage={rowsPerPage}
          page={Math.min(page, Math.max(0, Math.ceil(rows.length / rowsPerPage) - 1))}
          onPageChange={(_, p) => setPage(p)}
          onRowsPerPageChange={(e) => {
            setRowsPerPage(parseInt(e.target.value, 10));
            setPage(0);
          }}
        />
      )}
    </Box>
  );
};

export default QueryDataTable;
