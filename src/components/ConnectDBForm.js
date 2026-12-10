import React, { useEffect, useState } from "react";
import {
  Alert,
  Button,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  TextField,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useDispatch, useSelector } from "react-redux";
import { clearConnectError, connectDatabase } from "../store/dbSlice";

const DEFAULT_PORTS = { mysql: "3306", postgresql: "5432" };
const LAST_FORM_KEY = "lastConnectionForm";

const emptyForm = {
  dbType: "mysql",
  host: "localhost",
  port: DEFAULT_PORTS.mysql,
  user: "",
  password: "",
  database: "",
  name: "",
  ssl: false,
};

/** Restores the last used connection settings, never the password. */
const loadLastForm = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(LAST_FORM_KEY));
    return saved ? { ...emptyForm, ...saved, password: "" } : emptyForm;
  } catch {
    return emptyForm;
  }
};

const ConnectDBForm = ({ open, onClose }) => {
  const dispatch = useDispatch();
  const { connecting, connectError } = useSelector((state) => state.db);
  const [form, setForm] = useState(loadLastForm);
  const [touched, setTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(loadLastForm());
      setTouched(false);
      dispatch(clearConnectError());
    }
  }, [open, dispatch]);

  const errors = {
    host: !form.host.trim() ? "Host is required" : "",
    user: !form.user.trim() ? "User is required" : "",
    port:
      form.port && !(Number(form.port) >= 1 && Number(form.port) <= 65535)
        ? "Port must be between 1 and 65535"
        : "",
  };
  const hasErrors = Object.values(errors).some(Boolean);
  const fieldError = (field) => (touched ? errors[field] : "");

  const set = (field) => (event) => {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      // Keep the port in sync with the DB type unless the user customised it.
      if (field === "dbType" && Object.values(DEFAULT_PORTS).includes(prev.port)) {
        next.port = DEFAULT_PORTS[value];
      }
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setTouched(true);
    if (hasErrors) return;

    const payload = {
      ...form,
      host: form.host.trim(),
      user: form.user.trim(),
      port: form.port ? Number(form.port) : undefined,
      database: form.database.trim() || undefined,
      name: form.name.trim() || undefined,
    };
    const result = await dispatch(connectDatabase(payload));
    if (connectDatabase.fulfilled.match(result)) {
      const { password, ...rest } = form;
      localStorage.setItem(LAST_FORM_KEY, JSON.stringify(rest));
      onClose();
    }
  };

  const isPg = form.dbType === "postgresql";

  return (
    <Dialog open={open} onClose={connecting ? undefined : onClose} fullWidth maxWidth="sm">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>Connect to a database</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth label="Database type" value={form.dbType} onChange={set("dbType")} disabled={connecting}>
                <MenuItem value="mysql">MySQL / MariaDB</MenuItem>
                <MenuItem value="postgresql">PostgreSQL</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Connection name"
                placeholder={form.user && form.host ? `${form.user}@${form.host}` : "Optional"}
                value={form.name}
                onChange={set("name")}
                disabled={connecting}
              />
            </Grid>
            <Grid item xs={12} sm={8}>
              <TextField
                fullWidth
                required
                label="Host"
                value={form.host}
                onChange={set("host")}
                disabled={connecting}
                error={Boolean(fieldError("host"))}
                helperText={fieldError("host")}
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Port"
                type="number"
                value={form.port}
                onChange={set("port")}
                disabled={connecting}
                error={Boolean(fieldError("port"))}
                helperText={fieldError("port")}
                inputProps={{ min: 1, max: 65535 }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="User"
                autoComplete="off"
                value={form.user}
                onChange={set("user")}
                disabled={connecting}
                error={Boolean(fieldError("user"))}
                helperText={fieldError("user")}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={form.password}
                onChange={set("password")}
                disabled={connecting}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        onClick={() => setShowPassword((s) => !s)}
                        edge="end"
                      >
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label={isPg ? "Database" : "Default database"}
                placeholder={isPg ? "postgres" : "Optional"}
                value={form.database}
                onChange={set("database")}
                disabled={connecting}
                helperText={isPg ? "Schemas of this database are listed" : " "}
              />
            </Grid>
            <Grid item xs={12} sm={6} sx={{ display: "flex", alignItems: "center" }}>
              <FormControlLabel
                control={<Checkbox checked={form.ssl} onChange={set("ssl")} disabled={connecting} />}
                label="Use SSL"
              />
            </Grid>
          </Grid>
          {connectError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {connectError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={connecting} color="inherit">
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={connecting} startIcon={connecting ? <CircularProgress size={16} color="inherit" /> : null}>
            {connecting ? "Connecting…" : "Connect"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ConnectDBForm;
