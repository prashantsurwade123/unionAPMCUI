import React from "react";
import { Box, Container, Grid, Typography, Button } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import heroMeeting from "../assets/apmc-committee-meeting.png";

export default function Hero() {
  return (
    <Box id="home" sx={{ bgcolor: "background.hero", py: { xs: 6, md: 8 } }}>
      <Container maxWidth="lg">
        <Grid container spacing={4} alignItems="center">
          <Grid item xs={12} md={5}>
            <Typography
              variant="h2"
              sx={{
                color: "secondary.dark",
                fontSize: { xs: "2rem", md: "2.6rem" },
                mb: 1,
              }}
            >
              कर्मचारी एकता
            </Typography>
            {/* hell0 */}
            <Typography
              variant="h3"
              fasd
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
          <Grid
            item
            xs={12}
            md={7}
            sx={{ overflow: "hidden", borderRadius: 2, boxShadow: 3 }}
          >
            <Box
              component="img"
              src={heroMeeting}
              alt="बाजार समिती इमारत"
              sx={{
                width: "100%",
                height: { xs: 260, md: 400 },
                objectFit: "cover",
                objectPosition: "right center",
                display: "block",
                transform: { xs: "scale(1.18)", md: "scale(1.35)" },
                transformOrigin: "right center",
              }}
            />
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
