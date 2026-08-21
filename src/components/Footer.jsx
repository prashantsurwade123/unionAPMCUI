import React from "react";
import { Box, Container, Typography, Stack } from "@mui/material";

export default function Footer() {
  return (
    <Box id="contact" sx={{ bgcolor: "primary.main", py: 2.5, mt: 2 }}>
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
          spacing={1}
        >
          <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.85)" }}>
            © 2024 महाराष्ट्र राज्य बाजार समिती कर्मचारी संघ. सर्व हक्क राखीव.
          </Typography>
          <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.85)" }}>
            Designed &amp; Developed for महाराष्ट्र राज्य बाजार समिती कर्मचारी
            संघ
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
