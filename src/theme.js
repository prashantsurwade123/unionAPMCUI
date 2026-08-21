import { createTheme } from "@mui/material/styles";

// Palette derived from the reference design:
// Navy header/footer, green CTA buttons, maroon logo accent, cream hero background
const theme = createTheme({
  palette: {
    primary: {
      main: "#0b1f4d", // deep navy - header, footer, headings
      light: "#16306e",
      dark: "#071535",
    },
    secondary: {
      main: "#3d8b3d", // green - buttons, links, accents
      light: "#4caf50",
      dark: "#2e6b2e",
    },
    maroon: {
      main: "#7a1f2b",
    },
    background: {
      default: "#ffffff",
      paper: "#ffffff",
      hero: "#f4f7f2",
    },
    text: {
      primary: "#16306e",
      secondary: "#4a5568",
    },
  },
  typography: {
    fontFamily: `"Noto Sans Devanagari", "Noto Sans", "Segoe UI", Roboto, Arial, sans-serif`,
    h1: { fontWeight: 800 },
    h2: { fontWeight: 800 },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 700 },
    h5: { fontWeight: 700 },
    h6: { fontWeight: 700 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          paddingTop: 10,
          paddingBottom: 10,
        },
      },
    },
  },
});

export default theme;
