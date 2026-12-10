import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AppBar,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Drawer,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Snackbar,
  TextField,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import MenuIcon from "@mui/icons-material/Menu";
import AddIcon from "@mui/icons-material/Add";
import LinkOffIcon from "@mui/icons-material/LinkOff";
import LogoutIcon from "@mui/icons-material/Logout";
import StorageIcon from "@mui/icons-material/Storage";
import { useDispatch, useSelector } from "react-redux";

import ConnectDBForm from "../components/ConnectDBForm";
import DatabaseSidebar from "../components/DatabaseSidebar";
import QueryEditor from "../components/QueryEditor";
import QueryAssistant from "../components/QueryAssistant";
import QueryOutput from "../components/QueryOutput";
import useConnectionStatus from "../hooks/useConnectionStatus";
import { logout } from "../store/authSlice";
import {
  disconnectDatabase,
  fetchConnections,
  runQuery,
  selectActiveConnection,
  selectDatabase,
  setActiveConnection,
} from "../store/dbSlice";
import { quoteIdent } from "../utils/sql";

const SIDEBAR_WIDTH = 280;

const STATUS_COLORS = { connected: "success.main", error: "error.main", closed: "text.disabled" };

const StatusDot = ({ status, title }) => (
  <Tooltip title={title}>
    <Box
      component="span"
      sx={{
        width: 10,
        height: 10,
        borderRadius: "50%",
        flexShrink: 0,
        display: "inline-block",
        bgcolor: STATUS_COLORS[status] || "warning.main",
      }}
    />
  </Tooltip>
);

const statusTitle = (health, live) => {
  if (!live) return "Live status unavailable (reconnecting…)";
  if (!health) return "Checking…";
  if (health.status === "connected") return `Connected · ${health.latencyMs} ms`;
  if (health.status === "error") return `Connection problem: ${health.error}`;
  return "Closed";
};

const MainScreen = () => {
  const dispatch = useDispatch();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const live = useConnectionStatus();

  const user = useSelector((state) => state.auth.user);
  const { connections, connectionsLoaded, activeId, disconnecting, health, selectedDb, query } = useSelector(
    (state) => state.db
  );
  const connection = useSelector(selectActiveConnection);

  const [sql, setSql] = useState("");
  const [connectOpen, setConnectOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userMenu, setUserMenu] = useState(null);
  const [toast, setToast] = useState("");
  const editorRef = useRef(null);

  // Restore connections that are still open on the server (e.g. after a page reload).
  useEffect(() => {
    dispatch(fetchConnections());
  }, [dispatch]);

  const handleRun = useCallback(
    (text) => {
      if (!connection) return;
      dispatch(runQuery({ connId: connection.id, query: text, database: selectedDb }));
    },
    [connection, selectedDb, dispatch]
  );

  const handlePreview = (database, table) => {
    const text = `SELECT * FROM ${quoteIdent(connection.dbType, table)} LIMIT 100;`;
    setSql(text);
    dispatch(selectDatabase(database));
    dispatch(runQuery({ connId: connection.id, query: text, database }));
    if (isMobile) setDrawerOpen(false);
  };

  const handleUseQuery = (text, database) => {
    setSql(text);
    if (database) dispatch(selectDatabase(database));
    editorRef.current?.focus();
    setToast("Query copied to the editor");
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast("Copied to clipboard");
    } catch {
      setToast("Couldn't access the clipboard");
    }
  };

  const handleDisconnect = async () => {
    if (!connection) return;
    const result = await dispatch(disconnectDatabase(connection.id));
    setToast(disconnectDatabase.fulfilled.match(result) ? `Disconnected from ${connection.name}` : result.payload);
  };

  const sidebar = <DatabaseSidebar onPreviewTable={handlePreview} />;

  return (
    <Box sx={{ height: "100vh", display: "flex", flexDirection: "column", bgcolor: "background.default" }}>
      <AppBar position="static" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: "divider" }}>
        <Toolbar sx={{ gap: 1.5, flexWrap: { xs: "wrap", md: "nowrap" }, py: { xs: 1, md: 0 } }}>
          {isMobile && connection && (
            <IconButton edge="start" onClick={() => setDrawerOpen(true)} aria-label="Open schema browser">
              <MenuIcon />
            </IconButton>
          )}
          <StorageIcon color="primary" />
          <Typography variant="h6" fontWeight={700} sx={{ mr: 2, display: { xs: "none", sm: "block" } }}>
            DB Dashboard
          </Typography>

          {connections.length > 0 && (
            <TextField
              select
              size="small"
              label="Connection"
              value={activeId || ""}
              onChange={(e) => dispatch(setActiveConnection(e.target.value))}
              sx={{ minWidth: 220, maxWidth: 320 }}
            >
              {connections.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
                    <StatusDot status={live ? health[c.id]?.status : undefined} title={statusTitle(health[c.id], live)} />
                    <Typography noWrap variant="body2">
                      {c.name}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {c.dbType === "postgresql" ? "PG" : "MySQL"}
                    </Typography>
                  </Box>
                </MenuItem>
              ))}
            </TextField>
          )}

          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setConnectOpen(true)}>
            {connections.length ? "New connection" : "Connect"}
          </Button>
          {connection && (
            <Button
              color="inherit"
              startIcon={disconnecting ? <CircularProgress size={16} color="inherit" /> : <LinkOffIcon />}
              onClick={handleDisconnect}
              disabled={disconnecting}
            >
              Disconnect
            </Button>
          )}

          <Box sx={{ flex: 1 }} />
          <Tooltip title={user?.email || "Account"}>
            <IconButton onClick={(e) => setUserMenu(e.currentTarget)} aria-label="Account menu">
              <Avatar sx={{ width: 32, height: 32, bgcolor: "primary.main", fontSize: 15 }}>
                {(user?.name || user?.email || "?").charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>
          </Tooltip>
          <Menu anchorEl={userMenu} open={Boolean(userMenu)} onClose={() => setUserMenu(null)}>
            <Box sx={{ px: 2, py: 1 }}>
              <Typography variant="subtitle2">{user?.name}</Typography>
              <Typography variant="caption" color="text.secondary">
                {user?.email}
              </Typography>
            </Box>
            <MenuItem onClick={() => dispatch(logout())}>
              <ListItemIcon>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText>Log out</ListItemText>
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <Box sx={{ display: "flex", flex: 1, minHeight: 0 }}>
        {connection &&
          (isMobile ? (
            <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} PaperProps={{ sx: { width: SIDEBAR_WIDTH } }}>
              {sidebar}
            </Drawer>
          ) : (
            <Box
              component="aside"
              sx={{ width: SIDEBAR_WIDTH, flexShrink: 0, borderRight: 1, borderColor: "divider", bgcolor: "background.paper" }}
            >
              {sidebar}
            </Box>
          ))}

        <Box component="main" sx={{ flex: 1, minWidth: 0, overflowY: "auto", p: { xs: 1.5, md: 3 } }}>
          {!connectionsLoaded ? (
            <Box sx={{ display: "flex", justifyContent: "center", pt: 10 }}>
              <CircularProgress />
            </Box>
          ) : !connection ? (
            <Paper variant="outlined" sx={{ maxWidth: 560, mx: "auto", mt: { xs: 4, md: 10 }, p: 4, textAlign: "center" }}>
              <StorageIcon sx={{ fontSize: 48, color: "primary.main", mb: 1 }} />
              <Typography variant="h5" fontWeight={700} gutterBottom>
                Connect to a database
              </Typography>
              <Typography color="text.secondary" sx={{ mb: 3 }}>
                Connect to a MySQL or PostgreSQL server to browse its schema, run queries and get SQL suggestions
                from plain-English questions.
              </Typography>
              <Button variant="contained" size="large" startIcon={<AddIcon />} onClick={() => setConnectOpen(true)}>
                New connection
              </Button>
            </Paper>
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2, maxWidth: 1400, mx: "auto" }}>
              <QueryEditor ref={editorRef} value={sql} onChange={setSql} onRun={handleRun} loading={query.loading} />
              <QueryAssistant onUseQuery={handleUseQuery} onCopy={handleCopy} />
              <QueryOutput />
            </Box>
          )}
        </Box>
      </Box>

      <ConnectDBForm open={connectOpen} onClose={() => setConnectOpen(false)} />

      <Snackbar
        open={Boolean(toast)}
        autoHideDuration={3000}
        onClose={(_, reason) => reason !== "clickaway" && setToast("")}
        message={toast}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      />
    </Box>
  );
};

export default MainScreen;
