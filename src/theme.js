import { createTheme } from "@mui/material/styles";

// Shared tokens for public pages and the operator workspace.
const theme = createTheme({
  palette: {
    primary: { main: "#183d36", light: "#315d52", dark: "#102d27", contrastText: "#ffffff" },
    secondary: { main: "#176b59", light: "#3c8875", dark: "#105343", contrastText: "#ffffff" },
    maroon: { main: "#7a1f2b" },
    background: { default: "#f3f7f5", paper: "#ffffff", hero: "#f0f5f1" },
    text: { primary: "#203d35", secondary: "#53675f" },
    divider: "#dce6e0",
    success: { main: "#24734b" },
    error: { main: "#b33232" },
  },
  typography: {
    fontFamily: '"Noto Sans Devanagari", "Nirmala UI", "Mangal", "Segoe UI", sans-serif',
    h1: { fontWeight: 800, lineHeight: 1.4 },
    h2: { fontWeight: 800, lineHeight: 1.4 },
    h3: { fontWeight: 700, lineHeight: 1.5 },
    h4: { fontWeight: 700, lineHeight: 1.5 },
    h5: { fontWeight: 700, lineHeight: 1.5 },
    h6: { fontWeight: 700, lineHeight: 1.5 },
    body1: { lineHeight: 1.75 },
    body2: { lineHeight: 1.7 },
    button: { textTransform: "none", fontWeight: 600, lineHeight: 1.6 },
  },
  shape: { borderRadius: 10 },
  components: {
    MuiCssBaseline: { styleOverrides: {
      html: { scrollPaddingTop: "var(--site-header-height, 88px)" },
      body: { overflowWrap: "break-word" },
      '*, *::before, *::after': { boxSizing: "border-box" },
      ':focus-visible': { outline: "3px solid #3974bd", outlineOffset: 3 },
      '[id]': { scrollMarginTop: 16 },
      '@media (prefers-reduced-motion: reduce)': { '*, *::before, *::after': { animation: "none !important", transition: "none !important", scrollBehavior: "auto !important" } },
    } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 8, minHeight: 44, padding: "10px 20px", transition: "background-color 160ms ease, box-shadow 160ms ease", '&.Mui-focusVisible': { outline: "3px solid #3974bd", outlineOffset: 3 }, '&.Mui-disabled': { backgroundColor: "#e3e9e5", color: "#63746c" } } },
    },
    MuiIconButton: { styleOverrides: { root: { minWidth: 44, minHeight: 44 } } },
    MuiOutlinedInput: { styleOverrides: { root: { backgroundColor: "#fbfdfc", borderRadius: 8, '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: "#7d9b8e" }, '&.Mui-focused': { backgroundColor: "#fff", boxShadow: "0 0 0 3px rgba(23,107,89,.12)" } }, notchedOutline: { borderColor: "#bdcec4" } } },
    MuiInputLabel: { styleOverrides: { root: { color: "#53675f" } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: "none" }, elevation1: { boxShadow: "0 3px 16px rgba(24,61,54,.04)" } } },
    MuiMenu: { styleOverrides: { paper: { border: "1px solid #dce6e0", boxShadow: "0 12px 32px rgba(24,61,54,.12)" } } },
    MuiMenuItem: { styleOverrides: { root: { minHeight: 44, whiteSpace: "normal" } } },
    MuiListItemButton: { styleOverrides: { root: { minHeight: 44, '&.Mui-focusVisible': { outline: "3px solid #3974bd", outlineOffset: -3 } } } },
    MuiTableCell: { styleOverrides: { root: { borderColor: "#dce6e0", padding: "16px 20px" }, head: { backgroundColor: "#edf3ef", color: "#183d36", fontWeight: 700 } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 16 } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 8, alignItems: "center" } } },
    MuiTab: { styleOverrides: { root: { minHeight: 48, textTransform: "none", fontWeight: 600 } } },
  },
});

export default theme;
