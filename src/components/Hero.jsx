import React from "react";
import { Box, Container, Grid, Typography, Button } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import heroMeeting from "../assets/apmc-committee-meeting.png";

export default function Hero() {
  return (
    <Box id="home" sx={{ bgcolor: "background.hero", pt: { xs: 5, md: 8 }, pb: { xs: 6, md: 10 } }}>
      <Container maxWidth="lg">
        <Grid container spacing={4} alignItems="center">
          <Grid size={{ xs: 12, md: 5 }}>
            <Typography
              variant="h2" component="h1"
              sx={{
                color: "secondary.dark",
                fontSize: { xs: "2rem", md: "2.6rem" },
                mb: 1,
              }}
            >
              कर्मचारी एकता
            </Typography>

            <Typography
              variant="h3" component="h2"

              sx={{
                color: "primary.main",
                fontSize: { xs: "1.4rem", md: "1.9rem" },
                mb: 3,
              }}
            >
              संघटित शक्ती, सक्षम संघटना
            </Typography>
            <Typography
              sx={{
                color: "text.secondary",
                mb: 4,
                fontSize: "1.05rem",
                lineHeight: 1.8,
              }}
            >
              बाजार समिती कर्मचारी वर्गाच्या हक्कांसाठी कटिबद्ध, कल्याणासाठी
              तत्पर आणि प्रगतीसाठी समर्पित.
            </Typography>
            <Button
              variant="contained"
              color="secondary"
              size="large"
              endIcon={<ArrowForwardIcon />}
              sx={{ px: 3, py: 1.4 }}
            >
              आमच्याबद्दल अधिक जाणून घ्या
            </Button>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}
            sx={{ overflow: "hidden", borderRadius: 3, boxShadow: "0 16px 40px rgba(24,61,54,.12)" }}
          >
            <Box
              component="img"
              src={heroMeeting}
              alt="बाजार समिती इमारत"
              sx={{
                width: "100%",
                height: { xs: 240, sm: 340, md: 380 },
                objectFit: "cover",
                objectPosition: "right center",
                display: "block",
              }}
            />
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
