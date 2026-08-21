import React from "react";
import { Box, Container, Grid, Paper, Typography, Avatar } from "@mui/material";
import GroupsIcon from "@mui/icons-material/Groups";
import ShieldIcon from "@mui/icons-material/Shield";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import HandshakeIcon from "@mui/icons-material/Handshake";

const features = [
  {
    icon: <GroupsIcon fontSize="large" />,
    title: "एकता",
    desc: "सर्व कर्मचारी बांधवांच्या एकतेतून सशक्त संघटना.",
    color: "#3d8b3d",
  },
  {
    icon: <ShieldIcon fontSize="large" />,
    title: "हक्क संरक्षण",
    desc: "कर्मचाऱ्यांच्या हक्कांसाठी सतत प्रयत्नशील.",
    color: "#0b1f4d",
  },
  {
    icon: <TrendingUpIcon fontSize="large" />,
    title: "कल्याण",
    desc: "कर्मचाऱ्यांच्या सर्वांगीण कल्याणासाठी कार्यरत.",
    color: "#3d8b3d",
  },
  {
    icon: <HandshakeIcon fontSize="large" />,
    title: "प्रगती",
    desc: "संघटित प्रयत्नांतून उज्ज्वल भविष्याकडे वाटचाल.",
    color: "#0b1f4d",
  },
];

export default function FeatureCards() {
  return (
    <Container
      maxWidth="lg"
      sx={{ mt: { xs: -3, md: -5 }, position: "relative", zIndex: 2 }}
    >
      <Grid container spacing={2}>
        {features.map((f) => (
          <Grid item xs={12} sm={6} md={3} key={f.title}>
            <Paper
              elevation={2}
              sx={{
                p: 3,
                display: "flex",
                alignItems: "center",
                gap: 2,
                height: "100%",
                borderRadius: 2,
              }}
            >
              <Avatar sx={{ bgcolor: f.color, width: 56, height: 56 }}>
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
