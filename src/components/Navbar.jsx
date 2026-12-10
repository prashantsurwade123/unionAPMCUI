import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  AppBar,
  Toolbar,
  Box,
  Container,
  Typography,
  Button,
  Menu,
  MenuItem,
  IconButton,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import MenuIcon from "@mui/icons-material/Menu";
import PersonIcon from "@mui/icons-material/Person";
import logo from "../assets/logo.svg";
import { useAuth } from "../auth/AuthContext";

// href starting with "/" is an internal route (React Router); anything else
// (e.g. "#news") is an in-page anchor link on the home page.
const baseNavLinks = [
  { label: "मुख्य पान", href: "/" },
  {
    label: "आमच्या विषयी",
    dropdown: [
      { label: "स्थापना / इतिहास", href: "#history" },
      { label: "ध्येय", href: "#mission" },
    ],
  },
  { label: "बातम्या", href: "#news" },
  { label: "परिपत्रके", href: "#circulars" },
];

export default function Navbar() {
  const headerRef = useRef(null);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("lg"));
  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { auth, isOperator, isAdmin, isCommitteeAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const roleLabel = auth?.roles?.includes("APMC_Admin")
    ? "Admin"
    : auth?.roles?.includes("APMC_Operator")
    ? "Operator"
    : auth?.roles && auth.roles.length > 0
    ? auth.roles[0]
    : "";

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navLinks = useMemo(() => {
    const links = [...baseNavLinks];
    if (isCommitteeAdmin) links.push({ label: "सदस्य नोंदणी", href: "/committee/register" }, { label: "वर्गणी नोंद", href: "/committee/payment" });
    if (auth && (isAdmin || isOperator)) {
      links.push({ label: "डॅशबोर्ड", href: isAdmin ? "/admin/dashboard" : "/operator/dashboard" });
    }
    if (auth && isOperator) {
      links.push({ label: "सदस्य नोंदणी", href: "/member-registration" });
      links.push({ label: "Payments", href: "/payment" });
    }
    return links;
  }, [auth, isOperator, isAdmin, isCommitteeAdmin]);

  // Keep anchor scrolling below the entire responsive header, including the brand.
  useLayoutEffect(() => {
    const header = headerRef.current;
    const updateHeight = () => {
      document.documentElement.style.setProperty(
        "--site-header-height",
        header.getBoundingClientRect().height + "px",
      );
    };
    updateHeight();
    const observer = typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(updateHeight)
      : null;
    observer?.observe(header);
    window.addEventListener("resize", updateHeight);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateHeight);
      document.documentElement.style.removeProperty("--site-header-height");
    };
  }, []);

  useLayoutEffect(() => {
    if (!location.hash) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash, location.key]);

  const handleOpenMenu = (e) => setAnchorEl(e.currentTarget);
  const handleCloseMenu = () => setAnchorEl(null);

  return (
    <Box
      component="header"
      ref={headerRef}
      sx={{ position: "sticky", top: 0, zIndex: theme.zIndex.appBar, flexShrink: 0, bgcolor: "background.paper" }}
    >
      {/* Top brand bar */}
      <Box sx={{ bgcolor: "#ffffff", py: 2 }}>
        <Container maxWidth="lg">
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box
              component="img"
              src={logo}
              alt="संघ लोगो"
              sx={{ width: { xs: 56, md: 72 }, height: { xs: 56, md: 72 }, flexShrink: 0 }}
            />
            <Box>
              <Typography
                variant="h4"
                sx={{
                  color: "primary.main",
                  fontSize: { xs: "1.1rem", md: "1.7rem" },
                  lineHeight: 1.5,
                }}
              >
                महाराष्ट्र राज्य बाजार समिती कर्मचारी संघ
              </Typography>
              <Typography
                sx={{
                  color: "secondary.dark",
                  fontWeight: 600,
                  fontSize: { xs: "0.9rem", md: "1.1rem" },
                  mt: 0.5,
                }}
              >
                एकता • सेवा • प्रगती
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Navigation bar */}
      <AppBar
        component="nav"
        aria-label="Main navigation"
        position="static"
        sx={{ bgcolor: "primary.main", boxShadow: "none" }}
      >
        <Container maxWidth="lg" disableGutters>
          <Toolbar sx={{ minHeight: 56, px: { xs: 2, md: 0 } }}>
            {isMobile ? (
              <>
                <IconButton aria-label="Open navigation" color="inherit" onClick={() => setMobileOpen(true)}>
                  <MenuIcon />
                </IconButton>
                <Box sx={{ flexGrow: 1 }} />
                {auth ? (
                  <Button
                    variant="contained"
                    color="secondary"
                    startIcon={<PersonIcon />}
                    size="small"
                    onClick={handleLogout}
                  >
                    लॉग आउट
                  </Button>
                ) : (
                  <Button
                    component={RouterLink}
                    to="/login"
                    variant="contained"
                    color="secondary"
                    startIcon={<PersonIcon />}
                    size="small"
                  >
                    लॉगिन
                  </Button>
                )}
              </>
            ) : (
              <>
                <Box sx={{ display: "flex", alignItems: "stretch" }}>
                  {navLinks.map((link) =>
                    link.dropdown ? (
                      <Box key={link.label} sx={{ display: "flex" }}>
                        <Button
                          onClick={handleOpenMenu}
                          endIcon={<KeyboardArrowDownIcon />}
                          sx={{
                            color: "#ffffff",
                            px: 2,
                            borderRadius: 0,
                            "&:hover": { bgcolor: "rgba(255,255,255,0.08)" },
                          }}
                        >
                          {link.label}
                        </Button>
                        <Menu
                          anchorEl={anchorEl}
                          open={Boolean(anchorEl)}
                          onClose={handleCloseMenu}
                          PaperProps={{
                            sx: {
                              bgcolor: "primary.main",
                              mt: 0.5,
                              minWidth: 200,
                            },
                          }}
                        >
                          {link.dropdown.map((item) => (
                            <MenuItem
                              key={item.label}
                              onClick={handleCloseMenu}
                              component={RouterLink}
                              to={"/" + item.href}
                              sx={{
                                color: "#ffffff",
                                py: 1.3,
                                "&:hover": { bgcolor: "rgba(255,255,255,0.1)" },
                              }}
                            >
                              {item.label}
                            </MenuItem>
                          ))}
                        </Menu>
                      </Box>
                    ) : (
                      <Button
                        key={link.label}
                        aria-current={location.pathname === link.href ? "page" : undefined}
                        {...(link.href.startsWith("/")
                          ? { component: RouterLink, to: link.href }
                          : { component: RouterLink, to: "/" + link.href })}
                        sx={{
                          color: "#ffffff",
                          bgcolor:
                            location.pathname === link.href
                              ? "secondary.main"
                              : "transparent",
                          px: 2,
                          borderRadius: 0,
                          "&:hover": {
                            bgcolor:
                              location.pathname === link.href
                                ? "secondary.dark"
                                : "rgba(255,255,255,0.08)",
                            color: "#ffffff",
                          },
                        }}
                      >
                        {link.label}
                      </Button>
                    ),
                  )}
                </Box>
                <Box sx={{ flexGrow: 1 }} />
                {auth ? (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                    <Box sx={{ textAlign: "right", mr: 1 }}>
                      <Typography sx={{ color: "#fff", fontWeight: 700 }}>
                        स्वागत {auth.username}
                      </Typography>
                      <Typography sx={{ color: "#fff", fontSize: 12 }}>
                        {roleLabel}
                      </Typography>
                    </Box>
                    <Button
                      variant="contained"
                      color="secondary"
                      startIcon={<PersonIcon />}
                      sx={{ mr: { md: 0 } }}
                      onClick={handleLogout}
                    >
                      लॉग आउट
                    </Button>
                  </Box>
                ) : (
                  <Button
                    component={RouterLink}
                    to="/login"
                    variant="contained"
                    color="secondary"
                    startIcon={<PersonIcon />}
                    sx={{ mr: { md: 0 } }}
                  >
                    लॉगिन
                  </Button>
                )}
              </>
            )}
          </Toolbar>
        </Container>
      </AppBar>

      {/* Mobile drawer */}
      <Drawer
        anchor="left"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      >
        <Box
          sx={{ width: 260, bgcolor: "primary.main", height: "100%", pt: 2 }}
        >
          <List>
            {navLinks.map((link) =>
              link.dropdown ? (
                <Box key={link.label}>
                  <ListItemButton disableRipple sx={{ opacity: 0.8 }}>
                    <ListItemText
                      primary={link.label}
                      primaryTypographyProps={{
                        sx: { color: "#fff", fontWeight: 700 },
                      }}
                    />
                  </ListItemButton>
                  {link.dropdown.map((item) => (
                    <ListItemButton
                      key={item.label}
                      component={RouterLink}
                      to={"/" + item.href}
                      sx={{ pl: 4 }}
                      onClick={() => setMobileOpen(false)}
                    >
                      <ListItemText
                        primary={item.label}
                        primaryTypographyProps={{ sx: { color: "#fff" } }}
                      />
                    </ListItemButton>
                  ))}
                </Box>
              ) : (
                <ListItemButton
                  key={link.label}
                  selected={location.pathname === link.href}
                  {...(link.href.startsWith("/")
                    ? { component: RouterLink, to: link.href }
                    : { component: RouterLink, to: "/" + link.href })}
                  onClick={() => setMobileOpen(false)}
                >
                  <ListItemText
                    primary={link.label}
                    primaryTypographyProps={{
                      sx: { color: "#fff", fontWeight: 700 },
                    }}
                  />
                </ListItemButton>
              ),
            )}
          </List>
        </Box>
      </Drawer>
    </Box>
  );
}
