import React, { useState } from "react";
import { Box, Link as MuiLink, Paper, Tab, Tabs, Typography } from "@mui/material";
import StorageIcon from "@mui/icons-material/Storage";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import AuthForm from "../components/AuthForm";
import { clearAuthError } from "../store/authSlice";

const AuthScreen = () => {
  const dispatch = useDispatch();
  const loading = useSelector((state) => state.auth.loading);
  const [tab, setTab] = useState(0);

  const handleTabChange = (_, value) => {
    setTab(value);
    dispatch(clearAuthError());
  };

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100vh",
        p: 2,
        bgcolor: "background.default",
      }}
    >
      <Paper variant="outlined" sx={{ width: "100%", maxWidth: 420, p: { xs: 3, md: 4 } }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, mb: 1 }}>
          <StorageIcon color="primary" />
          <Typography variant="h5" component="h1" fontWeight={700}>
            DB Dashboard
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 2 }}>
          {tab === 0 ? "Welcome back, log in to continue" : "Create an account to get started"}
        </Typography>
        <Tabs value={tab} onChange={handleTabChange} variant="fullWidth" sx={{ mb: 1 }}>
          <Tab label="Log in" disabled={loading} />
          <Tab label="Register" disabled={loading} />
        </Tabs>
        <AuthForm key={tab} mode={tab === 0 ? "login" : "register"} />
        <Typography variant="body2" align="center" sx={{ mt: 2 }}>
          <MuiLink component={Link} to="/" color="text.secondary">
            Back to home
          </MuiLink>
        </Typography>
      </Paper>
    </Box>
  );
};

export default AuthScreen;
