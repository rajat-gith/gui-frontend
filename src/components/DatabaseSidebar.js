import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  CircularProgress,
  IconButton,
  InputAdornment,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import ExpandMore from "@mui/icons-material/ExpandMore";
import ChevronRight from "@mui/icons-material/ChevronRight";
import StorageIcon from "@mui/icons-material/Storage";
import TableChartOutlined from "@mui/icons-material/TableChartOutlined";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import KeyIcon from "@mui/icons-material/Key";
import { useDispatch, useSelector } from "react-redux";
import {
  columnsKey,
  fetchColumns,
  fetchDatabases,
  fetchTables,
  selectActiveConnection,
  selectDatabase,
  selectTable,
  tablesKey,
} from "../store/dbSlice";
import { monoFont } from "../theme";

const MYSQL_SYSTEM_DBS = ["information_schema", "mysql", "performance_schema", "sys"];

const Loading = ({ pl }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 1, pl, py: 0.75 }}>
    <CircularProgress size={14} />
    <Typography variant="caption" color="text.secondary">
      Loading…
    </Typography>
  </Box>
);

const ColumnList = ({ entry }) => {
  if (!entry || (entry.loading && !entry.items)) return <Loading pl={7} />;
  if (entry.error) return <Alert severity="error" sx={{ ml: 5, my: 0.5, py: 0 }}>{entry.error}</Alert>;
  return (
    <Box sx={{ pl: 7, pr: 1, pb: 0.5 }}>
      {entry.items.map((col) => (
        <Box key={col.name} sx={{ display: "flex", alignItems: "center", gap: 0.5, py: 0.25, minWidth: 0 }}>
          {col.primaryKey ? (
            <KeyIcon sx={{ fontSize: 12, color: "warning.main" }} />
          ) : (
            <Box sx={{ width: 12, flexShrink: 0 }} />
          )}
          <Typography variant="caption" noWrap sx={{ fontFamily: monoFont, flex: 1, minWidth: 0 }} title={col.name}>
            {col.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ fontFamily: monoFont, maxWidth: 90 }} title={col.fullType}>
            {col.dataType}
          </Typography>
        </Box>
      ))}
    </Box>
  );
};

const DatabaseSidebar = ({ onPreviewTable }) => {
  const dispatch = useDispatch();
  const connection = useSelector(selectActiveConnection);
  const { databases, tables, columns, selectedDb, selectedTable } = useSelector((state) => state.db);
  const [filter, setFilter] = useState("");
  const [showSystem, setShowSystem] = useState(false);
  const [expandedDbs, setExpandedDbs] = useState({});
  const [expandedTables, setExpandedTables] = useState({});

  const connId = connection?.id;
  const isPg = connection?.dbType === "postgresql";
  const dbEntry = connId ? databases[connId] : null;

  useEffect(() => {
    setExpandedDbs({});
    setExpandedTables({});
    setFilter("");
    if (connId) dispatch(fetchDatabases(connId));
  }, [connId, dispatch]);

  const visibleDbs = useMemo(() => {
    const items = dbEntry?.items || [];
    const term = filter.trim().toLowerCase();
    return items.filter((name) => {
      if (!showSystem && !isPg && MYSQL_SYSTEM_DBS.includes(name)) return false;
      if (!term) return true;
      if (name.toLowerCase().includes(term)) return true;
      // Keep a database if one of its loaded tables matches.
      return (tables[tablesKey(connId, name)]?.items || []).some((t) => t.name.toLowerCase().includes(term));
    });
  }, [dbEntry, filter, showSystem, isPg, tables, connId]);

  if (!connection) return null;

  const toggleDb = (database) => {
    dispatch(selectDatabase(database));
    const open = !expandedDbs[database];
    setExpandedDbs((s) => ({ ...s, [database]: open }));
    if (open && !tables[tablesKey(connId, database)]?.items) {
      dispatch(fetchTables({ connId, database }));
    }
  };

  const toggleTable = (database, table) => {
    dispatch(selectTable({ database, table }));
    const key = columnsKey(connId, database, table);
    const open = !expandedTables[key];
    setExpandedTables((s) => ({ ...s, [key]: open }));
    if (open && !columns[key]?.items) dispatch(fetchColumns({ connId, database, table }));
  };

  const reload = () => {
    dispatch(fetchDatabases(connId));
    Object.entries(expandedDbs)
      .filter(([, open]) => open)
      .forEach(([database]) => dispatch(fetchTables({ connId, database })));
  };

  const term = filter.trim().toLowerCase();

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <Box sx={{ p: 1.5, pb: 1, display: "flex", alignItems: "center", gap: 1 }}>
        <Typography variant="overline" color="text.secondary" sx={{ flex: 1, lineHeight: 1.5 }}>
          {isPg ? "Schemas" : "Databases"}
        </Typography>
        {!isPg && (
          <Tooltip title={showSystem ? "Hide system databases" : "Show system databases"}>
            <Typography
              component="button"
              variant="caption"
              onClick={() => setShowSystem((s) => !s)}
              sx={{ background: "none", border: 0, color: "secondary.main", cursor: "pointer", p: 0 }}
            >
              {showSystem ? "Hide system" : "Show system"}
            </Typography>
          </Tooltip>
        )}
        <Tooltip title="Reload">
          <span>
            <IconButton size="small" onClick={reload} disabled={dbEntry?.loading}>
              <RefreshIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Box>
      <Box sx={{ px: 1.5, pb: 1 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Filter…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </Box>

      <Box sx={{ flex: 1, overflowY: "auto", minHeight: 0, pb: 2 }}>
        {dbEntry?.loading && !dbEntry.items && <Loading pl={2} />}
        {dbEntry?.error && (
          <Alert severity="error" sx={{ mx: 1.5 }}>
            {dbEntry.error}
          </Alert>
        )}
        {dbEntry?.items && visibleDbs.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1 }}>
            {term ? "No matches" : "Nothing to show"}
          </Typography>
        )}

        <List dense disablePadding>
          {visibleDbs.map((database) => {
            const open = Boolean(expandedDbs[database]);
            const tEntry = tables[tablesKey(connId, database)];
            const tableItems = (tEntry?.items || []).filter(
              (t) => !term || database.toLowerCase().includes(term) || t.name.toLowerCase().includes(term)
            );
            return (
              <React.Fragment key={database}>
                <ListItemButton
                  selected={selectedDb === database}
                  onClick={() => toggleDb(database)}
                  sx={{ pl: 1 }}
                >
                  {open ? <ExpandMore fontSize="small" /> : <ChevronRight fontSize="small" />}
                  <ListItemIcon sx={{ minWidth: 28, ml: 0.5 }}>
                    <StorageIcon fontSize="small" color={selectedDb === database ? "primary" : "inherit"} />
                  </ListItemIcon>
                  <ListItemText primary={database} primaryTypographyProps={{ noWrap: true, title: database }} />
                </ListItemButton>

                {open && (
                  <>
                    {tEntry?.loading && !tEntry.items && <Loading pl={5} />}
                    {tEntry?.error && <Alert severity="error" sx={{ ml: 4, mr: 1, my: 0.5 }}>{tEntry.error}</Alert>}
                    {tEntry?.items && tableItems.length === 0 && (
                      <Typography variant="caption" color="text.secondary" sx={{ pl: 6, py: 0.5, display: "block" }}>
                        No tables
                      </Typography>
                    )}
                    {tableItems.map((t) => {
                      const key = columnsKey(connId, database, t.name);
                      const tableOpen = Boolean(expandedTables[key]);
                      const isSelected =
                        selectedTable?.database === database && selectedTable?.table === t.name;
                      return (
                        <React.Fragment key={t.name}>
                          <ListItemButton
                            selected={isSelected}
                            onClick={() => toggleTable(database, t.name)}
                            sx={{ pl: 3.5, pr: 0.5, "&:hover .preview-btn": { opacity: 1 } }}
                          >
                            {tableOpen ? <ExpandMore sx={{ fontSize: 16 }} /> : <ChevronRight sx={{ fontSize: 16 }} />}
                            <ListItemIcon sx={{ minWidth: 26, ml: 0.5 }}>
                              {t.type === "view" ? (
                                <VisibilityOutlined sx={{ fontSize: 16 }} />
                              ) : (
                                <TableChartOutlined sx={{ fontSize: 16 }} color={isSelected ? "primary" : "inherit"} />
                              )}
                            </ListItemIcon>
                            <ListItemText
                              primary={t.name}
                              primaryTypographyProps={{ noWrap: true, variant: "body2", title: t.name }}
                            />
                            <Tooltip title="Preview first 100 rows">
                              <IconButton
                                className="preview-btn"
                                size="small"
                                sx={{ opacity: { xs: 1, md: isSelected ? 1 : 0 }, transition: "opacity .15s" }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  dispatch(selectTable({ database, table: t.name }));
                                  onPreviewTable(database, t.name);
                                }}
                              >
                                <PlayArrowRounded fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </ListItemButton>
                          {tableOpen && <ColumnList entry={columns[key]} />}
                        </React.Fragment>
                      );
                    })}
                  </>
                )}
              </React.Fragment>
            );
          })}
        </List>
      </Box>
    </Box>
  );
};

export default DatabaseSidebar;
