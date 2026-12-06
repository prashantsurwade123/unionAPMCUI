import React from "react";
import {
  //   Box,
  Container,
  Grid,
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  Button,
  IconButton,
  Divider,
} from "@mui/material";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import FileDownloadIcon from "@mui/icons-material/FileDownload";

const newsItems = [
  { title: "राज्यस्तरीय अधिवेशन यशस्वीरीत्या संपन्न", date: "15 मे 2024" },
  { title: "सातवा वेतन आयोग संदर्भातील बैठक संपन्न", date: "06 मे 2024" },
  {
    title: "कर्मचाऱ्यांच्या विविध मागण्यांबाबत शासनाला निवेदन",
    date: "28 एप्रिल 2024",
  },
];

const circulars = [
  { title: "परिपत्रक क्र. 12 / 2024 – वेतनविषयक बाबी" },
  { title: "परिपत्रक क्र. 11 / 2024 – रजा नियमांबाबत सूचना" },
  { title: "परिपत्रक क्र. 10 / 2024 – निवडणूक कार्यक्रम जाहीर" },
];

export default function NewsCirculars() {
  return (
    <Container id="news" maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
      <Grid container spacing={3}>
        {/* News */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper elevation={1} sx={{ p: { xs: 2.5, md: 3.5 }, height: "100%", borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
            <Typography
              variant="h6"
              sx={{
                color: "secondary.dark",
                mb: 2,
                borderBottom: "2px solid #176b59",
                pb: 1,
                display: "inline-block",
              }}
            >
              महत्वाच्या बातम्या
            </Typography>
            <List disablePadding>
              {newsItems.map((item, idx) => (
                <React.Fragment key={item.title}>
                  <ListItem
                    disableGutters
                  >
                    <ListItemText
                      primary={item.title}
                      secondary={item.date}
                      primaryTypographyProps={{ sx: { color: "primary.main" } }}
                    />
                  </ListItem>
                  {idx < newsItems.length - 1 && (
                    <Divider component="li" sx={{ borderStyle: "dashed" }} />
                  )}
                </React.Fragment>
              ))}
            </List>
            <Button variant="contained" sx={{ mt: 2, bgcolor: "primary.main" }}>
              अधिक बातम्या पहा
            </Button>
          </Paper>
        </Grid>

        {/* Circulars */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper
            elevation={1}
            id="circulars"
            sx={{ p: { xs: 2.5, md: 3.5 }, height: "100%", borderRadius: 2, border: "1px solid", borderColor: "divider" }}
          >
            <Typography
              variant="h6"
              sx={{
                color: "secondary.dark",
                mb: 2,
                borderBottom: "2px solid #176b59",
                pb: 1,
                display: "inline-block",
              }}
            >
              परिपत्रके
            </Typography>
            <List disablePadding>
              {circulars.map((item, idx) => (
                <React.Fragment key={item.title}>
                  <ListItem
                    disableGutters sx={{ gap: 1, flexWrap: { xs: "wrap", sm: "nowrap" }, "& .MuiListItemText-root": { minWidth: 0, flex: "1 1 160px" } }}
                  >
                    <IconButton
                      aria-label={item.title}
                      size="small"
                      sx={{ mr: 1, color: "error.main" }}
                      disableRipple
                    >
                      <PictureAsPdfIcon fontSize="small" />
                    </IconButton>
                    <ListItemText
                      primary={`• ${item.title}`}
                      primaryTypographyProps={{ sx: { color: "primary.main" } }}
                    />
                  <Button
                        size="small"
                        style={{ flexShrink: 0 }}
                        startIcon={<FileDownloadIcon />}
                        sx={{ color: "secondary.dark" }}
                      >
                        डाऊनलोड
                      </Button></ListItem>
                  {idx < circulars.length - 1 && (
                    <Divider component="li" sx={{ borderStyle: "dashed" }} />
                  )}
                </React.Fragment>
              ))}
            </List>
            <Button variant="contained" sx={{ mt: 2, bgcolor: "primary.main" }}>
              सर्व परिपत्रके पहा
            </Button>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}
