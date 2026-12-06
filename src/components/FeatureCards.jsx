import React from "react";
import { Box, Container, Grid, Paper, Typography, Avatar } from "@mui/material";
import GroupsIcon from "@mui/icons-material/Groups";
import ShieldIcon from "@mui/icons-material/Shield";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import HandshakeIcon from "@mui/icons-material/Handshake";

const features = [
  {
    icon: <GroupsIcon fontSize="medium" />,
    title: "एकता",
    desc: "सर्व कर्मचारी बांधवांच्या एकतेतून सशक्त संघटना.",
    color: "#176b59",
  },
  {
    icon: <ShieldIcon fontSize="medium" />,
    title: "हक्क संरक्षण",
    desc: "कर्मचाऱ्यांच्या हक्कांसाठी सतत प्रयत्नशील.",
    color: "#183d36",
  },
  {
    icon: <TrendingUpIcon fontSize="medium" />,
    title: "कल्याण",
    desc: "कर्मचाऱ्यांच्या सर्वांगीण कल्याणासाठी कार्यरत.",
    color: "#176b59",
  },
  {
    icon: <HandshakeIcon fontSize="medium" />,
    title: "प्रगती",
    desc: "संघटित प्रयत्नांतून उज्ज्वल भविष्याकडे वाटचाल.",
    color: "#183d36",
  },
];

export default function FeatureCards() {
  return (
    <Container
      maxWidth="lg"
      sx={{ mt: { xs: 0, md: -4 }, position: "relative", zIndex: 2 }}
    >
      <Grid container spacing={2}>
        {features.map((f) => (
          <Grid size={{ xs: 12, sm: 6, md: 3 }} key={f.title}>
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.5, md: 3 }, border: "1px solid", borderColor: "divider",
                display: "flex",
                alignItems: "center",
                gap: 2,
                height: "100%",
                borderRadius: 2,
              }}
            >
              <Avatar sx={{ bgcolor: "#eaf3ee", color: f.color, width: 44, height: 44 }}>
                {f.icon}
              </Avatar>
              <Box>
                <Typography
                  variant="h6"
                  sx={{ color: "primary.main", fontSize: "1.1rem" }}
                >
                  {f.title}
                </Typography>
                <Typography variant="body2" sx={{ color: "text.secondary" }}>
                  {f.desc}
                </Typography>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Container>
  );
}
