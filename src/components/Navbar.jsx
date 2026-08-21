import React, { useMemo, useState } from "react";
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
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const [anchorEl, setAnchorEl] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { auth, isOperator, logout } = useAuth();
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
    if (auth && isOperator) {
      links.push({ label: "सदस्य नोंदणी", href: "/member-registration" });
      links.push({ label: "Payments", href: "/payment" });
    }
    return links;
  }, [auth, isOperator]);

  const handleOpenMenu = (e) => setAnchorEl(e.currentTarget);
  const handleCloseMenu = () => setAnchorEl(null);

  return (
    <>
      {/* Top brand bar */}
      <Box sx={{ bgcolor: "#ffffff", py: 2 }}>
        <Container maxWidth="lg">
          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <Box
              component="img"
              src={logo}
              alt="संघ लोगो"
              sx={{ width: { xs: 64, md: 84 }, height: { xs: 64, md: 84 } }}
            />
            <Box>
              <Typography
                variant="h4"
                sx={{
                  color: "primary.main",
                  fontSize: { xs: "1.3rem", md: "2rem" },
                  lineHeight: 1.2,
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
        position="sticky"
        sx={{ bgcolor: "primary.main", boxShadow: "none" }}
      >
        <Container maxWidth="lg" disableGutters>
          <Toolbar sx={{ minHeight: 56, px: { xs: 2, md: 0 } }}>
            {isMobile ? (
              <>
                <IconButton color="inherit" onClick={() => setMobileOpen(true)}>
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
                            px: 2.5,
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
                              component="a"
                              href={item.href}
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
                        {...(link.href.startsWith("/")
                          ? { component: RouterLink, to: link.href }
                          : { href: link.href })}
                        sx={{
                          color:
                            location.pathname === link.href
                              ? "primary.main"
                              : "#ffffff",
                          bgcolor:
                            location.pathname === link.href
                              ? "secondary.main"
                              : "transparent",
                          px: 2.5,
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
                      component="a"
                      href={item.href}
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
                  {...(link.href.startsWith("/")
                    ? { component: RouterLink, to: link.href }
                    : { component: "a", href: link.href })}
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
    </>
  );
}
