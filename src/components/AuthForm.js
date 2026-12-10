import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { useDispatch, useSelector } from "react-redux";
import { clearAuthError, login, register } from "../store/authSlice";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Shared login / register form. Navigation happens via the route guards. */
const AuthForm = ({ mode }) => {
  const isRegister = mode === "register";
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [touched, setTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const errors = {
    name: isRegister && !values.name.trim() ? "Name is required" : "",
    email: !EMAIL_RE.test(values.email.trim()) ? "Enter a valid email address" : "",
    password: !values.password
      ? "Password is required"
      : isRegister && values.password.length < 8
      ? "Use at least 8 characters"
      : "",
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const handleChange = (field) => (event) => {
    setValues((v) => ({ ...v, [field]: event.target.value }));
    if (error) dispatch(clearAuthError());
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setTouched(true);
    if (hasErrors) return;
    const payload = { email: values.email.trim(), password: values.password };
    dispatch(isRegister ? register({ ...payload, name: values.name.trim() }) : login(payload));
  };

  const fieldError = (field) => (touched && errors[field] ? errors[field] : "");

  return (
    <Box component="form" onSubmit={handleSubmit} noValidate>
      {isRegister && (
        <TextField
          fullWidth
          label="Name"
          margin="normal"
          autoComplete="name"
          value={values.name}
          onChange={handleChange("name")}
          disabled={loading}
          error={Boolean(fieldError("name"))}
          helperText={fieldError("name")}
          autoFocus
        />
      )}
      <TextField
        fullWidth
        label="Email"
        type="email"
        margin="normal"
        autoComplete="email"
        value={values.email}
        onChange={handleChange("email")}
        disabled={loading}
        error={Boolean(fieldError("email"))}
        helperText={fieldError("email")}
        autoFocus={!isRegister}
      />
      <TextField
        fullWidth
        label="Password"
        type={showPassword ? "text" : "password"}
        margin="normal"
        autoComplete={isRegister ? "new-password" : "current-password"}
        value={values.password}
        onChange={handleChange("password")}
        disabled={loading}
        error={Boolean(fieldError("password"))}
        helperText={fieldError("password") || (isRegister ? "At least 8 characters" : "")}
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
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
      <Button type="submit" fullWidth variant="contained" size="large" sx={{ mt: 2 }} disabled={loading}>
        {loading ? <CircularProgress size={24} color="inherit" /> : isRegister ? "Create account" : "Log in"}
      </Button>
    </Box>
  );
};

export default AuthForm;
