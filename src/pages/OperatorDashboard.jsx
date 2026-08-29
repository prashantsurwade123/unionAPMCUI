import React, { useEffect, useState } from "react";
import {
  Avatar, Badge, Box, Button, Chip, Drawer, IconButton, List,
  ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, Paper,
  Stack, Toolbar, Tooltip, Typography, useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useNavigate } from "react-router-dom";
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import Groups2RoundedIcon from "@mui/icons-material/Groups2Rounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import AccountBalanceWalletRoundedIcon from "@mui/icons-material/AccountBalanceWalletRounded";
import FolderCopyRoundedIcon from "@mui/icons-material/FolderCopyRounded";
import EventNoteRoundedIcon from "@mui/icons-material/EventNoteRounded";
import SupportAgentRoundedIcon from "@mui/icons-material/SupportAgentRounded";
import AssessmentRoundedIcon from "@mui/icons-material/AssessmentRounded";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import { useAuth } from "../auth/AuthContext";

const navigation = [
  { label: "डॅशबोर्ड", icon: DashboardRoundedIcon },
  /*{ label: "कर्मचारी माहिती व्यवस्थापन", icon: BadgeRoundedIcon, children: [
    { label: "कर्मचारी नोंदणी", href: "/member-registration" },
    { label: "वैयक्तिक माहिती" },
    { label: "पद, नियुक्ती दिनांक, सेवाकाल" },
    { label: "फोटो व कागदपत्रे संग्रह" },
  ] },*/
  { label: "सभासद व्यवस्थापन", icon: Groups2RoundedIcon, children: [
    { label: "सभासद नोंदणी", href: "/member-registration" }, /*{ label: "सदस्य क्रमांक निर्मिती" },*/
    { label: "वार्षिक वर्गणी नोंद", href : "/" }, { label: "सभासद स्थिती (सक्रिय/निष्क्रिय)" },
  ] },
  { label: "आर्थिक व्यवस्थापन", icon: AccountBalanceWalletRoundedIcon, children: [
    /*{ label: "वर्गणी संकलन" },*/ { label: "पावती निर्मिती" }, { label: "खर्च व उत्पन्न नोंद" },
    { label: "बँक व्यवहार" }, { label: "वार्षिक आर्थिक अहवाल" },
  ] },
  { label: "पत्रव्यवहार व दस्तऐवज व्यवस्थापन", icon: FolderCopyRoundedIcon, children: [
    { label: "पत्रे, आदेश, ठराव संग्रह" }, { label: "PDF/स्कॅन दस्तऐवज जतन" }, { label: "शोध सुविधा" },
  ] },
  { label: "बैठक व्यवस्थापन", icon: EventNoteRoundedIcon, children: [
    { label: "सभा नोटीस" }, { label: "अजेंडा" }, { label: "कार्यवृत्त (Minutes)" }, { label: "उपस्थिती नोंद" },
  ] },
  { label: "तक्रार व मागणी नोंदणी प्रणाली", icon: SupportAgentRoundedIcon, children: [
    { label: "कर्मचारी तक्रारी" }, { label: "प्रकरणांची स्थिती" }, { label: "निर्णय नोंद" },
  ] },
  { label: "अहवाल प्रणाली", icon: AssessmentRoundedIcon, children: [
    { label: "सदस्य संख्या" }, { label: "वर्गणी थकबाकी" }, { label: "आर्थिक अहवाल" }, { label: "जिल्हानिहाय माहिती" },
  ] },
];

const metrics = [
  ["एकूण कर्मचारी", "4356", "या महिन्यात +4", "#1d6b5b", BadgeRoundedIcon],
  ["एकूण सभासद", "2,486", "या महिन्यात +86", "#2366a2", Groups2RoundedIcon],
  ["सक्रिय सभासद", "2,231", "89.7% एकूण", "#487d23", Groups2RoundedIcon],
  ["प्रलंबित तक्रारी", "18", "6 प्रकरणे तातडीची", "#b45309", SupportAgentRoundedIcon],
];

function NavContent({ compact, active, onSelect, onChildSelect }) {
  return <List disablePadding sx={{ px: compact ? 0.75 : 1.25, pt: 1 }}>
    {navigation.map((item) => {
      const Icon = item.icon;
      const selected = active === item.label;
      return <Box key={item.label} sx={{ mb: 0.5 }}>
        <Tooltip title={compact ? item.label : ""} placement="right">
          <ListItemButton onClick={() => onSelect(item.label)} selected={selected} sx={{ minHeight: 46, borderRadius: 1.5, px: compact ? 1.35 : 1.5, "&.Mui-selected": { bgcolor: "#e6f2ed", color: "#135f50" }, "&.Mui-selected:hover": { bgcolor: "#dceee7" } }}>
            <ListItemIcon sx={{ minWidth: compact ? 0 : 35, color: selected ? "#135f50" : "#63706d", justifyContent: "center" }}><Icon fontSize="small" /></ListItemIcon>
            {!compact && <ListItemText primary={item.label} primaryTypographyProps={{ fontSize: 13.5, fontWeight: selected ? 750 : 600 }} />}
          </ListItemButton>
        </Tooltip>
        {!compact && selected && item.children && <Box sx={{ ml: 4.35, mt: 0.5, borderLeft: "1px solid #d8e4df" }}>
          {item.children.map((child) => <ListItemButton key={child.label} component="a" href={child.href || `#${child.label}`} onClick={(event) => { event.preventDefault(); onChildSelect(child); }} sx={{ minHeight: 30, py: 0.35, pl: 1.35, borderRadius: 0, color: "#62706c", "&:hover": { color: "#176b59", bgcolor: "#edf6f1" } }}><ListItemText primary={child.label} primaryTypographyProps={{ fontSize: 12.5, fontWeight: 550 }} /></ListItemButton>)}
        </Box>}
      </Box>;
    })}
  </List>;
}

export default function OperatorDashboard({ children, activeSection }) {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down("md"));
  const { auth, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [active, setActive] = useState(activeSection || "डॅशबोर्ड");
  const [anchor, setAnchor] = useState(null);
  const userName = auth?.username || "अमोल पाटील";
  const drawerWidth = collapsed ? 76 : 254;
  const select = (label) => {
    setActive(label);
    if (label === "डॅशबोर्ड") navigate("/operator/dashboard");
    setMobileOpen(false);
  };
  const selectChild = (child) => {
    if (child.href) navigate(child.href);
    setMobileOpen(false);
  };

  useEffect(() => {
    if (activeSection) setActive(activeSection);
  }, [activeSection]);

  const sidebar = <Box sx={{ height: "100%", display: "flex", flexDirection: "column", bgcolor: "#fbfdfc" }}>
    <Box sx={{ height: 68, px: collapsed ? 1 : 2, display: "flex", alignItems: "center", gap: 1.25, borderBottom: "1px solid #dbe6e1" }}>
      <Box sx={{ width: 34, height: 34, borderRadius: 1.5, bgcolor: "#176b59", color: "white", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800 }}>AP</Box>
      {!collapsed && <Box sx={{ minWidth: 0 }}><Typography noWrap sx={{ fontSize: 13, fontWeight: 800, color: "#183d36" }}>कृषी उत्पन्न बाजार समिती</Typography><Typography sx={{ fontSize: 10.5, color: "#6d7c77" }}>महाराष्ट्र शासन</Typography></Box>}
    </Box>
    <Box sx={{ px: collapsed ? 0 : 2.5, pt: 2.25, pb: 0.5 }}>{!collapsed && <Typography sx={{ color: "#84918d", fontSize: 10.5, fontWeight: 800, letterSpacing: 0.6 }}>मुख्य मेनू</Typography>}</Box>
    <Box sx={{ overflowY: "auto", flex: 1 }}><NavContent compact={collapsed} active={active} onSelect={select} onChildSelect={selectChild} /></Box>
    <Box sx={{ p: collapsed ? 1 : 1.5, borderTop: "1px solid #dbe6e1" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, p: collapsed ? 0.5 : 1, borderRadius: 1.5, bgcolor: "#eef6f2" }}>
        <Avatar sx={{ width: 30, height: 30, bgcolor: "#d0e5dc", color: "#166a57", fontSize: 12, fontWeight: 800 }}>{userName.slice(0, 1).toUpperCase()}</Avatar>
        {!collapsed && <Box sx={{ minWidth: 0 }}><Typography noWrap sx={{ color: "#27463e", fontSize: 12, fontWeight: 700 }}>{userName}</Typography><Typography sx={{ color: "#6d7c77", fontSize: 10.5 }}>APMC ऑपरेटर</Typography></Box>}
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
          <Box><Typography sx={{ fontSize: { xs: 15, sm: 17 }, fontWeight: 800, color: "#1a4037" }}>ऑपरेटर डॅशबोर्ड</Typography><Typography sx={{ color: "#70807b", fontSize: 11.5 }}>कृषी उत्पन्न बाजार समिती, पुणे</Typography></Box>
        </Stack>
        <Stack direction="row" alignItems="center" spacing={0.75}>
          <Tooltip title="सूचना"><IconButton aria-label="सूचना"><Badge badgeContent={3} color="error"><NotificationsNoneRoundedIcon /></Badge></IconButton></Tooltip>
          <Button onClick={(e) => setAnchor(e.currentTarget)} endIcon={<KeyboardArrowDownRoundedIcon />} sx={{ color: "#26453d", px: { xs: 0.5, sm: 1 } }}><Avatar sx={{ width: 29, height: 29, mr: 0.5, bgcolor: "#e2eee9", color: "#1a6b59", fontSize: 12 }}>{userName.slice(0, 1).toUpperCase()}</Avatar><Box sx={{ display: { xs: "none", sm: "block" }, textAlign: "left" }}><Typography sx={{ fontSize: 12, lineHeight: 1.1, fontWeight: 700 }}>{userName}</Typography><Typography sx={{ color: "#74817d", fontSize: 10 }}>ऑपरेटर</Typography></Box></Button>
          <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}><MenuItem onClick={() => setAnchor(null)}>माझे प्रोफाइल</MenuItem><MenuItem onClick={logout}>लॉग आउट</MenuItem></Menu>
        </Stack>
      </Toolbar>
      <Box component="main" sx={{ p: { xs: 2, sm: 3 }, maxWidth: 1480, mx: "auto" }}>
        {children ? children : <>
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ sm: "flex-end" }} justifyContent="space-between" spacing={1.5} sx={{ mb: 2.5 }}>
          <Box><Typography sx={{ color: "#6d7c77", fontSize: 12.5, mb: 0.4 }}>मुख्यपृष्ठ / {active}</Typography><Typography variant="h5" sx={{ fontSize: { xs: 22, sm: 26 }, fontWeight: 800, color: "#193f36" }}>नमस्कार, {userName}</Typography><Typography sx={{ color: "#667772", fontSize: 13.5 }}>आजचे कामकाज आणि समितीचा आढावा.</Typography></Box>
          {/*<Stack direction="row" spacing={1}><Button variant="outlined" size="small">आर्थिक वर्ष २०२५-२६</Button><Button variant="contained" color="secondary" startIcon={<AddRoundedIcon />} size="small">नवीन नोंद--</Button></Stack>*/}
        </Stack>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 1.5, mb: 2.25, "@media (max-width: 1050px)": { gridTemplateColumns: "repeat(2, 1fr)" }, "@media (max-width: 480px)": { gridTemplateColumns: "1fr" } }}>
          {metrics.map(([label, value, helper, color, Icon]) => <Paper key={label} elevation={0} sx={{ border: "1px solid #dce7e2", borderRadius: 2, p: 2, bgcolor: "#fff" }}><Stack direction="row" justifyContent="space-between"><Box><Typography sx={{ color: "#697974", fontSize: 12.5, fontWeight: 600 }}>{label}</Typography><Typography sx={{ color: "#203c34", fontSize: 25, fontWeight: 800, mt: 0.6 }}>{value}</Typography></Box><Box sx={{ bgcolor: `${color}15`, color, width: 38, height: 38, borderRadius: 1.5, display: "grid", placeItems: "center" }}><Icon fontSize="small" /></Box></Stack><Typography sx={{ color, fontSize: 11.5, fontWeight: 650, mt: 1.2 }}>{helper}</Typography></Paper>)}
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 1.65fr) minmax(300px, 1fr)", gap: 2.25, "@media (max-width: 930px)": { gridTemplateColumns: "1fr" } }}>
          <Paper elevation={0} sx={{ border: "1px solid #dce7e2", borderRadius: 2, p: { xs: 1.75, sm: 2.25 } }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between"><Box><Typography sx={{ fontSize: 15, fontWeight: 800 }}>वर्गणी संकलन</Typography><Typography sx={{ color: "#71817b", fontSize: 12 }}>महिन्यानुसार संकलनाची प्रगती</Typography></Box><Button size="small" endIcon={<KeyboardArrowDownRoundedIcon />}>२०२५-२६</Button></Stack>
            <Box sx={{ height: 220, mt: 2, display: "flex", alignItems: "flex-end", gap: { xs: 1, sm: 1.5 }, borderBottom: "1px solid #dce7e2", px: 0.5 }}>
              {[42, 58, 47, 73, 61, 83, 67, 91, 76, 89, 70, 96].map((height, i) => <Box key={i} sx={{ flex: 1, minWidth: 10, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%" }}><Box sx={{ width: "100%", maxWidth: 27, height: `${height}%`, bgcolor: i === 11 ? "#176b59" : "#b9d7ca", borderRadius: "4px 4px 0 0" }} /><Typography sx={{ mt: 0.75, color: "#778782", fontSize: 10 }}>{["ए", "फे", "मा", "ए", "मे", "जू", "जु", "ऑ", "स", "ऑ", "नो", "डि"][i]}</Typography></Box>)}
            </Box>
          </Paper>
          <Paper elevation={0} sx={{ border: "1px solid #dce7e2", borderRadius: 2, p: { xs: 1.75, sm: 2.25 } }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between"><Box><Typography sx={{ fontSize: 15, fontWeight: 800 }}>सभासद स्थिती</Typography><Typography sx={{ color: "#71817b", fontSize: 12 }}>एकूण २,४८६ सभासद</Typography></Box><IconButton size="small"><MoreHorizRoundedIcon /></IconButton></Stack>
            <Stack direction="row" alignItems="center" justifyContent="center" spacing={2.5} sx={{ py: 2.5 }}><Box sx={{ width: 126, height: 126, borderRadius: "50%", background: "conic-gradient(#1d725d 0 89.7%, #e9ad48 89.7% 100%)", display: "grid", placeItems: "center" }}><Box sx={{ width: 92, height: 92, borderRadius: "50%", bgcolor: "#fff", display: "grid", placeItems: "center", textAlign: "center" }}><Typography sx={{ fontSize: 20, fontWeight: 800 }}>89.7%</Typography><Typography sx={{ color: "#74817d", fontSize: 10.5 }}>सक्रिय</Typography></Box></Box><Stack spacing={1.25}><Box><Typography sx={{ color: "#1d725d", fontSize: 12, fontWeight: 700 }}>● सक्रिय</Typography><Typography sx={{ fontSize: 15, fontWeight: 800 }}>२,२३१</Typography></Box><Box><Typography sx={{ color: "#c78c2b", fontSize: 12, fontWeight: 700 }}>● निष्क्रिय</Typography><Typography sx={{ fontSize: 15, fontWeight: 800 }}>२५५</Typography></Box></Stack></Stack>
          </Paper>
          <Paper elevation={0} sx={{ border: "1px solid #dce7e2", borderRadius: 2, p: { xs: 1.75, sm: 2.25 } }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}><Box><Typography sx={{ fontSize: 15, fontWeight: 800 }}>अलीकडील आर्थिक व्यवहार</Typography><Typography sx={{ color: "#71817b", fontSize: 12 }}>आज नोंदविलेले व्यवहार</Typography></Box><Button size="small" endIcon={<ArrowForwardRoundedIcon />}>सर्व पहा</Button></Stack>
            {[ ["वार्षिक वर्गणी", "सभासद: विजय शिंदे", "+ ₹ 2,500", "सफल"], ["कार्यालयीन खर्च", "पावती क्र. EXP-3021", "- ₹ 1,800", "नोंदविले"], ["वर्गणी संकलन", "सभासद: शुभदा पाटील", "+ ₹ 5,000", "सफल"] ].map(([title, sub, amount, state]) => <Stack key={title+sub} direction="row" alignItems="center" justifyContent="space-between" sx={{ py: 1.35, borderTop: "1px solid #edf2ef" }}><Box><Typography sx={{ fontSize: 13, fontWeight: 700 }}>{title}</Typography><Typography sx={{ color: "#73817d", fontSize: 11.5 }}>{sub}</Typography></Box><Box sx={{ textAlign: "right" }}><Typography sx={{ fontSize: 13, color: amount.startsWith("+") ? "#17705d" : "#b45309", fontWeight: 800 }}>{amount}</Typography><Chip label={state} size="small" sx={{ height: 19, fontSize: 10.5, bgcolor: "#eaf5ef", color: "#237158" }} /></Box></Stack>)}
          </Paper>
          <Paper elevation={0} sx={{ border: "1px solid #dce7e2", borderRadius: 2, p: { xs: 1.75, sm: 2.25 } }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}><Box><Typography sx={{ fontSize: 15, fontWeight: 800 }}>आगामी बैठका</Typography><Typography sx={{ color: "#71817b", fontSize: 12 }}>पुढील ७ दिवसांचे नियोजन</Typography></Box><Button size="small">कॅलेंडर</Button></Stack>
            {[ ["२८", "ऑग", "मासिक आढावा बैठक", "सकाळी ११:०० · सभागृह १"], ["३०", "ऑग", "संचालक मंडळ बैठक", "दुपारी ३:३० · मुख्य सभागृह"], ["०२", "सप्टें", "बाजार समिती बैठक", "सकाळी १०:३० · ऑनलाइन" ] ].map(([day, month, title, desc]) => <Stack key={title} direction="row" spacing={1.25} sx={{ py: 1.1, borderTop: "1px solid #edf2ef" }}><Box sx={{ bgcolor: "#e7f2ed", color: "#146b58", width: 42, height: 42, flex: "0 0 auto", borderRadius: 1.25, display: "grid", placeItems: "center", lineHeight: 1, textAlign: "center" }}><Typography sx={{ fontSize: 15, fontWeight: 800 }}>{day}</Typography><Typography sx={{ fontSize: 9 }}>{month}</Typography></Box><Box><Typography sx={{ fontSize: 13, fontWeight: 700 }}>{title}</Typography><Typography sx={{ color: "#73817d", fontSize: 11.5 }}>{desc}</Typography></Box></Stack>)}
          </Paper>
        </Box>
        </>}
      </Box>
    </Box>
  </Box>;
}
