import React, { useEffect, useState } from "react";
import {
  Avatar, Box, Button, Drawer, IconButton, List,
  ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem,
  Stack, Toolbar, Tooltip, Typography, useMediaQuery, Collapse,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import Groups2RoundedIcon from "@mui/icons-material/Groups2Rounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import FolderCopyRoundedIcon from "@mui/icons-material/FolderCopyRounded";
import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import { useAuth } from "../auth/AuthContext";
import DashboardOverview from "./DashboardOverview";

const adminMenuGroups = [
  { label: "Operator", icon: BadgeRoundedIcon, children: [
    { label: "Operator registration (Create operator)", href: "/admin/operator-registration" },
    { label: "Operator register (Edit/Delete)", href: "/admin/users" },
    { label: "भूमिका द्या / Assign Role", href: "/admin/committee-admins" },
  ] },
  { label: "Member", icon: Groups2RoundedIcon, children: [
    { label: "Member registration (Add Employee)", href: "/admin/member-registration" },
    { label: "Member Register (Edit/Delete)", href: "/admin/members" },
  ] },
  { label: "Payment", icon: AccountBalanceWalletRoundedIcon, children: [
    { label: "Payment Collection", href: "/admin/payment-collection" },
    { label: "Print payment receipt", href: "/admin/print-payment-receipt" },
  ] },
  { label: "Other", hidden: true, icon: FolderCopyRoundedIcon, children: [
    { label: "Post-wise monthly fees", href: "/admin/post-fees" },
    { label: "Meeting Data", href: "/admin/meetings" },
    { label: "Documents", href: "/admin/documents" },
    { label: "News/Events", href: "/admin/publications" },
    { label: "Photo Gallery", href: "/admin/photo-gallery" },
    { label: "Disable/Enable APMC/Employee logins", href: "/admin/account-status" },
    { label: "Reset passwords of APMC/Employee logins", href: "/admin/member-password" },
    { label: "Manage account roles", href: "/admin/account-role" },
  ] },
  { label: "Reports", hidden: true, icon: AssessmentRoundedIcon, children: [
    { label: "Active/Non-Active members Report", href: "/admin/membership-status" },
    { label: "Pending Payment Report", href: "/admin/pending-payments" },
    { label: "Post-wise members", href: "/admin/post-wise-members" },
  ] },
].filter((group) => !group.hidden);

const operatorMenuGroups = [
  { label: "Member", icon: Groups2RoundedIcon, children: [
    { label: "Member registration", href: "/member-registration" },
    { label: "Member Register", href: "/operator/members" },
  ] },
  { label: "Payment", icon: AccountBalanceWalletRoundedIcon, children: [
    { label: "Payment Collection", href: "/payment" },
    { label: "Print Payment Receipt", href: "/payment/receipts" },
  ] },
];

const committeePaths = {
  "/member-registration": "/committee/register",
  "/operator/members": "/committee/members",
  "/payment": "/committee/payment",
  "/payment/receipts": "/committee/receipts",
};
const committeeMenuGroups = operatorMenuGroups.map((group) => ({
  ...group, children: group.children.map((item) => ({ ...item, href: committeePaths[item.href] })),
}));

function NavContent({ compact, onDashboard, onChildSelect, adminView, menuGroups, locationPath, expandedGroup, onToggleGroup, onExpandSidebar }) {
    return <List disablePadding sx={{ px: compact ? 0.75 : 1.25, pt: 1 }}>
      {adminView && <ListItemButton onClick={onDashboard} selected={locationPath === "/admin/dashboard"} sx={{ minHeight: 46, borderRadius: 1.5, px: compact ? 1.35 : 1.5, "&.Mui-selected": { bgcolor: "#e6f2ed", color: "#135f50" } }}>
        <ListItemIcon sx={{ minWidth: compact ? 0 : 35, color: "#63706d", justifyContent: "center" }}><DashboardRoundedIcon fontSize="small" /></ListItemIcon>
        {!compact && <ListItemText primary="डॅशबोर्ड" primaryTypographyProps={{ fontSize: 13.5, fontWeight: 600 }} />}
      </ListItemButton>}
      {menuGroups.map((group) => {
        const Icon = group.icon;
        const open = expandedGroup === group.label;
        const groupActive = group.children.some((child) => child.href === locationPath);
        const groupId = `dashboard-menu-${group.label.toLowerCase()}`;
        return <Box key={group.label} sx={{ mt: 0.5 }}>
          <Tooltip title={compact ? group.label : ""} placement="right">
            <ListItemButton
              onClick={() => {
                if (compact) onExpandSidebar();
                onToggleGroup(group.label);
              }}
              selected={groupActive}
              aria-label={group.label}
              aria-expanded={open}
              aria-controls={groupId}
              sx={{ minHeight: 46, borderRadius: 1.5, px: compact ? 1.35 : 1.5, "&.Mui-selected": { bgcolor: "#e6f2ed", color: "#135f50" }, "&.Mui-selected:hover": { bgcolor: "#dceee7" } }}
            >
              <ListItemIcon sx={{ minWidth: compact ? 0 : 35, color: groupActive ? "#135f50" : "#63706d", justifyContent: "center" }}><Icon fontSize="small" /></ListItemIcon>
              {!compact && <><ListItemText primary={group.label} primaryTypographyProps={{ fontSize: 13.5, fontWeight: groupActive ? 750 : 600 }} /><ExpandMoreRoundedIcon sx={{ fontSize: 19, transform: open ? "rotate(180deg)" : "none", transition: "transform .2s" }} /></>}
            </ListItemButton>
          </Tooltip>
          <Collapse in={open && !compact} timeout="auto" unmountOnExit>
            <Box id={groupId} sx={{ ml: 4.35, mt: 0.5, borderLeft: "1px solid #d8e4df" }}>
              {group.children.map((child) => <ListItemButton
                key={child.href}
                component={RouterLink}
                to={child.href}
                onClick={onChildSelect}
                selected={locationPath === child.href}
                sx={{ minHeight: 34, py: 0.4, pl: 1.35, borderRadius: 0, color: "#62706c", "&.Mui-selected": { color: "#135f50", bgcolor: "#e6f2ed" }, "&:hover": { color: "#176b59", bgcolor: "#edf6f1" } }}
              ><ListItemText primary={child.label} primaryTypographyProps={{ fontSize: 12.5, fontWeight: locationPath === child.href ? 700 : 550 }} /></ListItemButton>)}
            </Box>
          </Collapse>
        </Box>;
      })}
    </List>;
}

export default function OperatorDashboard({ children, fullWidth = false }) {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down("md"));
  const { auth, logout } = useAuth();
  const location = useLocation();
  const locationPath = location.pathname;
  const adminView = locationPath.startsWith("/admin/");
  const committeeView = locationPath.startsWith("/committee/");
  const menuGroups = adminView ? adminMenuGroups : committeeView ? committeeMenuGroups : operatorMenuGroups;
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedGroup, setExpandedGroup] = useState(null);
  const [anchor, setAnchor] = useState(null);
  const [memberProfile, setMemberProfile] = useState(null);
  const username = auth?.username;
  const accessToken = auth?.accessToken;
  const memberName = memberProfile?.username === username ? memberProfile?.displayName : null;
  const userName = memberName || auth?.displayName || username || "वापरकर्ता";
  const roleLabel = adminView ? "अ‍ॅडमिन" : committeeView ? "समिती अ‍ॅडमिन" : "ऑपरेटर";
  const drawerWidth = collapsed ? 76 : 254;
  const openAdminDashboard = () => {
    navigate("/admin/dashboard");
    setMobileOpen(false);
  };
  const toggleGroup = (group) => setExpandedGroup((current) => current === group ? null : group);

  useEffect(() => {
    if (!username || !accessToken) return undefined;
    const controller = new AbortController();
    fetch("/api/v1/members/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: controller.signal,
    }).then(async (response) => {
      if (response.status !== 200) return;
      const profile = await response.json();
      if (!controller.signal.aborted && typeof profile.displayName === "string" && profile.displayName.trim()) {
        setMemberProfile({ username, displayName: profile.displayName.trim() });
      }
    }).catch(() => { /* The Keycloak name or username remains visible. */ });
    return () => controller.abort();
  }, [username, accessToken]);

  useEffect(() => {
    const currentGroup = menuGroups.find((group) => group.children.some((child) => child.href === locationPath));
    if (currentGroup) setExpandedGroup(currentGroup.label);
  }, [menuGroups, locationPath]);

  const sidebar = <Box sx={{ height: "100%", display: "flex", flexDirection: "column", bgcolor: "#fbfdfc" }}>
    <Box sx={{ height: 68, px: collapsed ? 1 : 2, display: "flex", alignItems: "center", gap: 1.25, borderBottom: "1px solid #dbe6e1" }}>
      <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: "#176b59", color: "white", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800 }}>AP</Box>
      {!collapsed && <Box sx={{ minWidth: 0 }}><Typography noWrap sx={{ fontSize: 13, fontWeight: 800, color: "#183d36" }}>कृषी उत्पन्न बाजार समिती</Typography><Typography sx={{ fontSize: 10.5, color: "#6d7c77" }}>महाराष्ट्र शासन</Typography></Box>}
    </Box>
    <Box sx={{ px: collapsed ? 0 : 2.5, pt: 2.25, pb: 0.5 }}>{!collapsed && <Typography sx={{ color: "#84918d", fontSize: 10.5, fontWeight: 800, letterSpacing: 0.6 }}>मुख्य मेनू</Typography>}</Box>
    <Box sx={{ overflowY: "auto", flex: 1 }}><NavContent compact={collapsed} onDashboard={openAdminDashboard} onChildSelect={() => setMobileOpen(false)} adminView={adminView} menuGroups={menuGroups} locationPath={locationPath} expandedGroup={expandedGroup} onToggleGroup={toggleGroup} onExpandSidebar={() => setCollapsed(false)} /></Box>
    <Box sx={{ p: collapsed ? 1 : 1.5, borderTop: "1px solid #dbe6e1" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, p: collapsed ? 0.5 : 1, borderRadius: 1.5, bgcolor: "#eef6f2" }}>
        <Avatar sx={{ width: 30, height: 30, bgcolor: "#d0e5dc", color: "#166a57", fontSize: 12, fontWeight: 800 }}>{userName.slice(0, 1).toUpperCase()}</Avatar>
        {!collapsed && <Box sx={{ minWidth: 0 }}><Typography noWrap sx={{ color: "#27463e", fontSize: 12, fontWeight: 700 }}>{userName}</Typography><Typography sx={{ color: "#6d7c77", fontSize: 10.5 }}>APMC {roleLabel}</Typography></Box>}
      </Box>
    </Box>
  </Box>;

  return <Box sx={{ minHeight: "100vh", bgcolor: "#f3f7f5", color: "#1c332d", display: "flex" }}>
    {!mobile && <Drawer variant="permanent" open sx={{ width: drawerWidth, flexShrink: 0, "& .MuiDrawer-paper": { width: drawerWidth, boxSizing: "border-box", borderRight: "1px solid #dbe6e1", transition: "width .2s ease" } }}>{sidebar}</Drawer>}
    {mobile && <Drawer open={mobileOpen} onClose={() => setMobileOpen(false)} sx={{ "& .MuiDrawer-paper": { width: 270 } }}>{sidebar}</Drawer>}
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Toolbar disableGutters sx={{ minHeight: "68px !important", px: { xs: 2, md: 3 }, bgcolor: "#fff", borderBottom: "1px solid #dbe6e1", justifyContent: "space-between" }}>
        <Stack direction="row" alignItems="center" spacing={1.25}>
          <IconButton onClick={() => mobile ? setMobileOpen(true) : setCollapsed(!collapsed)} aria-label="मेनू उघडा"><MenuRoundedIcon /></IconButton>
          <Box><Typography sx={{ fontSize: { xs: 15, sm: 17 }, fontWeight: 800, color: "#1a4037" }}>{roleLabel} डॅशबोर्ड</Typography><Typography sx={{ color: "#70807b", fontSize: 11.5 }}>महाराष्ट्र राज्य बाजार समिती कर्मचारी संघ</Typography></Box>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.75}>
          <Button onClick={(e) => setAnchor(e.currentTarget)} endIcon={<KeyboardArrowDownRoundedIcon />} sx={{ color: "#26453d", px: { xs: 0.5, sm: 1 } }}><Avatar sx={{ width: 29, height: 29, mr: 0.5, bgcolor: "#e2eee9", color: "#1a6b59", fontSize: 12 }}>{userName.slice(0, 1).toUpperCase()}</Avatar><Box sx={{ display: { xs: "none", sm: "block" }, textAlign: "left" }}><Typography sx={{ fontSize: 12, lineHeight: 1.1, fontWeight: 700 }}>{userName}</Typography><Typography sx={{ color: "#74817d", fontSize: 10 }}>{roleLabel}</Typography></Box></Button>
          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
            <MenuItem onClick={() => {
              setAnchor(null);
              navigate(adminView ? "/admin/profile" : committeeView ? "/committee/profile" : "/operator/profile");
            }}>माझे प्रोफाइल</MenuItem>
            <MenuItem onClick={logout}>लॉग आउट</MenuItem>
          </Menu>
        </Stack>
      </Toolbar>
      <Box component="main" sx={{ p: { xs: 2, sm: 3 }, maxWidth: fullWidth ? "none" : 1480, mx: "auto" }}>
        {children || <DashboardOverview adminView={adminView} userName={userName} />}
      </Box>
    </Box>
  </Box>;
}
