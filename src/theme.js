import { createTheme } from "@mui/material/styles";

// Mirrors the CSS variables in index.css so MUI components match the custom styles.
const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: "#5C6BC0", dark: "#3F51B5", contrastText: "#FFFFFF" },
    secondary: { main: "#64B5F6" },
    success: { main: "#43A047" },
    error: { main: "#EF5350" },
    warning: { main: "#FFA726" },
    background: { default: "#121212", paper: "#1E1E1E" },
    text: { primary: "#E0E0E0", secondary: "#B0B0B0" },
    divider: "#333333",
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: "'Inter', 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" } } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiTooltip: { defaultProps: { arrow: true } },
  },
});

export const monoFont = "'JetBrains Mono', 'Fira Code', Consolas, Menlo, monospace";

export default theme;
