import React, { useState } from "react";
import {
  Box,
  Container,
  Paper,
  Grid,
  Typography,
  TextField,
  MenuItem,
  Checkbox,
  FormControlLabel,
  Button,
  Avatar,
  Divider,
  Alert,
  InputAdornment,
} from "@mui/material";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import dayjs from "dayjs";
import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";

// ---- Dropdown option lists (edit these to match your real lookup tables) ----
const prefixOptions = ["श्री.", "श्रीमती", "कुमारी", "डॉ."];
const genderOptions = ["Male", "Female", "Other"];
const casteCategoryOptions = ["Open", "OBC", "SC", "ST", "NT", "SBC", "EWS"];
const roleOptions = [
  "Clerk",
  "Accountant",
  "Peon",
  "Manager",
  "Secretary",
  "Other",
];
// post_id / branch_id / pf_branch_id would normally come from separate lookup
// tables (posts, branches) via an API call. Replace these with real options.
const postOptions = [
  { id: 1, name: "Clerk" },
  { id: 2, name: "Senior Clerk" },
  { id: 3, name: "Accountant" },
  { id: 4, name: "Manager" },
];
const branchOptions = [
  { id: 1, name: "Nagpur" },
  { id: 2, name: "Pune" },
  { id: 3, name: "Nashik" },
  { id: 4, name: "Mumbai" },
];

// Fields exactly mirror the `members` table columns (except member_id / inserted_ts,
// which are set by the backend, not entered by the user).
const initialState = {
  username: "",
  password: "",
  prefix: "",
  member_name_english: "",
  member_name_marathi: "",
  role: "",
  address: "",
  qualification: "",
  doj: null,
  dob: null,
  gender: "",
  caste_name: "",
  caste_category: "",
  post_id: "",
  profile_photo: null,
  pan: "",
  aadhar_no: "",
  mobile_no2: "",
  retirement_age: "",
  apmc_id: "",
  pay_scale: "",
  basic_pay: "",
  grade_pay: "",
  acc_no: "",
  branch_id: "",
  uan: "",
  pf_no: "",
  pf_branch_id: "",
  email_id: "",
  handicap: false,
};

export default function RegistrationForm() {
  const [formData, setFormData] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitStatus, setSubmitStatus] = useState(null); // 'success' | 'error' | null

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData((prev) => ({ ...prev, profile_photo: file }));
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const validate = () => {
    const newErrors = {};

    // required fields
    if (!formData.username.trim()) newErrors.username = "युजरनेम आवश्यक आहे";
    else if (formData.username.length > 10)
      newErrors.username = "युजरनेम 10 अक्षरांपेक्षा जास्त नसावे";

    if (!formData.password) newErrors.password = "पासवर्ड आवश्यक आहे";
    else if (formData.password.length < 6)
      newErrors.password = "पासवर्ड किमान 6 अक्षरांचा असावा";

    if (!formData.member_name_english.trim())
      newErrors.member_name_english = "इंग्रजीत नाव आवश्यक आहे";

    if (!formData.member_name_marathi.trim())
      newErrors.member_name_marathi = "मराठीत नाव आवश्यक आहे";

    if (!formData.gender) newErrors.gender = "लिंग निवडा";
    if (!formData.dob || !dayjs(formData.dob).isValid())
      newErrors.dob = "जन्मतारीख आवश्यक आहे";
    if (!formData.doj || !dayjs(formData.doj).isValid())
      newErrors.doj = "नियुक्ती दिनांक आवश्यक आहे";

    if (!formData.email_id.trim()) newErrors.email_id = "ईमेल आवश्यक आहे";
    else if (!/^\S+@\S+\.\S+$/.test(formData.email_id))
      newErrors.email_id = "योग्य ईमेल टाका";

    if (!formData.mobile_no2.trim())
      newErrors.mobile_no2 = "मोबाईल क्रमांक आवश्यक आहे";
    else if (!/^\d{10}$/.test(formData.mobile_no2))
      newErrors.mobile_no2 = "10 अंकी मोबाईल क्रमांक टाका";

    if (formData.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(formData.pan))
      newErrors.pan = "योग्य PAN क्रमांक टाका (उदा. ABCDE1234F)";

    if (formData.aadhar_no && !/^\d{12}$/.test(formData.aadhar_no))
      newErrors.aadhar_no = "12 अंकी आधार क्रमांक टाका";

    if (formData.uan && !/^\d{12}$/.test(formData.uan))
      newErrors.uan = "12 अंकी UAN क्रमांक टाका";

    if (
      formData.retirement_age &&
      (isNaN(formData.retirement_age) || Number(formData.retirement_age) <= 0)
    )
      newErrors.retirement_age = "योग्य वय टाका";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitStatus(null);

    if (!validate()) {
      setSubmitStatus("error");
      return;
    }

    // Build multipart form data because profile_photo is a file
    const payload = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (value !== null && value !== undefined) payload.append(key, value);
    });

    try {
      // Replace this URL with your real backend registration endpoint
      const response = await fetch("/api/members/register", {
        method: "POST",
        body: payload,
      });

      if (!response.ok) throw new Error("Server error");

      setSubmitStatus("success");
      setFormData(initialState);
      setPhotoPreview(null);
    } catch (err) {
      console.error(err);
      setSubmitStatus("error");
    }
  };

  return (
    <Box sx={{ bgcolor: "background.hero", py: { xs: 4, md: 6 } }}>
      <Container maxWidth="md">
        <Paper elevation={2} sx={{ p: { xs: 3, md: 5 }, borderRadius: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
            <Avatar sx={{ bgcolor: "secondary.main" }}>
              <PersonAddAlt1Icon />
            </Avatar>
            <Typography variant="h5" sx={{ color: "primary.main" }}>
              सदस्य नोंदणी फॉर्म (Member Registration)
            </Typography>
          </Box>

          {submitStatus === "success" && (
            <Alert severity="success" sx={{ mb: 3 }}>
              नोंदणी यशस्वीरीत्या सबमिट झाली!
            </Alert>
          )}
          {submitStatus === "error" && (
            <Alert severity="error" sx={{ mb: 3 }}>
              कृपया खालील त्रुटी तपासा किंवा पुन्हा प्रयत्न करा.
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleSubmit}
            noValidate
            sx={{
              width: "100%",
              "& .MuiGrid-item": { minWidth: 0 },
              "& .MuiTextField-root": { minWidth: 0, width: "100%" },
            }}
          >
            {/* ---- Login credentials ---- */}
            <SectionTitle>लॉगिन माहिती</SectionTitle>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  required
                  label="युजरनेम (Username)"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  error={!!errors.username}
                  helperText={errors.username}
                  inputProps={{ maxLength: 10 }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  required
                  type="password"
                  label="पासवर्ड (Password)"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  error={!!errors.password}
                  helperText={errors.password}
                />
              </Grid>
            </Grid>

            {/* ---- Personal details ---- */}
            <SectionTitle>वैयक्तिक माहिती</SectionTitle>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={3}>
                <TextField
                  select
                  fullWidth
                  label="मराठी संबोधन"
                  name="prefix"
                  value={formData.prefix}
                  onChange={handleChange}
                  SelectProps={{
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 160 } },
                    },
                  }}
                >
                  {prefixOptions.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField
                  fullWidth
                  required
                  label="नाव (इंग्रजीत)"
                  name="member_name_english"
                  value={formData.member_name_english}
                  onChange={handleChange}
                  error={!!errors.member_name_english}
                  helperText={errors.member_name_english}
                />
              </Grid>
              <Grid item xs={12} sm={5}>
                <TextField
                  fullWidth
                  required
                  label="नाव (मराठीत)"
                  name="member_name_marathi"
                  value={formData.member_name_marathi}
                  onChange={handleChange}
                  error={!!errors.member_name_marathi}
                  helperText={errors.member_name_marathi}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  required
                  select
                  label="लिंग"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  error={!!errors.gender}
                  helperText={errors.gender}
                  SelectProps={{
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 160 } },
                    },
                  }}
                  sx={{ minWidth: 0 }}
                >
                  {genderOptions.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <DatePicker
                    label="जन्मतारीख"
                    value={formData.dob}
                    onChange={(newValue) =>
                      setFormData((prev) => ({ ...prev, dob: newValue }))
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        fullWidth
                        required
                        error={!!errors.dob}
                        helperText={errors.dob}
                      />
                    )}
                  />
                </LocalizationProvider>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="जात"
                  name="caste_name"
                  value={formData.caste_name}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="जात प्रवर्ग"
                  name="caste_category"
                  value={formData.caste_category}
                  onChange={handleChange}
                  SelectProps={{
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                >
                  {casteCategoryOptions.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12}>
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  label="पत्ता (Address)"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="शैक्षणिक पात्रता (Qualification)"
                  name="qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <FormControlLabel
                  sx={{ mt: 1 }}
                  control={
                    <Checkbox
                      name="handicap"
                      checked={formData.handicap}
                      onChange={handleChange}
                    />
                  }
                  label="दिव्यांग (Handicap)"
                />
              </Grid>

              <Grid item xs={12}>
                <Button variant="outlined" component="label" size="small">
                  प्रोफाईल फोटो अपलोड करा
                  <input
                    type="file"
                    hidden
                    accept="image/*"
                    onChange={handlePhotoChange}
                  />
                </Button>
                {photoPreview && (
                  <Avatar
                    src={photoPreview}
                    sx={{ width: 56, height: 56, mt: 1 }}
                    variant="rounded"
                  />
                )}
              </Grid>
            </Grid>

            {/* ---- Employment details ---- */}
            <SectionTitle>नोकरी विषयक माहिती</SectionTitle>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="पद (Role)"
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  SelectProps={{
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                >
                  {roleOptions.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="पद क्रमांक (Post)"
                  name="post_id"
                  value={formData.post_id}
                  onChange={handleChange}
                  SelectProps={{
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                >
                  {postOptions.map((opt) => (
                    <MenuItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6}>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <DatePicker
                    label="नियुक्ती दिनांक (DOJ)"
                    value={formData.doj}
                    onChange={(newValue) =>
                      setFormData((prev) => ({ ...prev, doj: newValue }))
                    }
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        fullWidth
                        required
                        error={!!errors.doj}
                        helperText={errors.doj}
                      />
                    )}
                  />
                </LocalizationProvider>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="निवृत्ती वय (Retirement Age)"
                  name="retirement_age"
                  value={formData.retirement_age}
                  onChange={handleChange}
                  error={!!errors.retirement_age}
                  helperText={errors.retirement_age}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="APMC आयडी"
                  name="apmc_id"
                  value={formData.apmc_id}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="वेतन श्रेणी (Pay Scale)"
                  name="pay_scale"
                  value={formData.pay_scale}
                  onChange={handleChange}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="मूळ वेतन (Basic Pay)"
                  name="basic_pay"
                  value={formData.basic_pay}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">₹</InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  type="number"
                  label="ग्रेड वेतन (Grade Pay)"
                  name="grade_pay"
                  value={formData.grade_pay}
                  onChange={handleChange}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">₹</InputAdornment>
                    ),
                  }}
                />
              </Grid>
            </Grid>

            {/* ---- Bank & PF details ---- */}
            <SectionTitle>बँक व PF माहिती</SectionTitle>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="खाते क्रमांक (Account No.)"
                  name="acc_no"
                  value={formData.acc_no}
                  onChange={handleChange}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="शाखा (Branch)"
                  name="branch_id"
                  value={formData.branch_id}
                  onChange={handleChange}
                  SelectProps={{
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                >
                  {branchOptions.map((opt) => (
                    <MenuItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="UAN क्रमांक"
                  name="uan"
                  value={formData.uan}
                  onChange={handleChange}
                  error={!!errors.uan}
                  helperText={errors.uan}
                  inputProps={{ maxLength: 12 }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="PF क्रमांक"
                  name="pf_no"
                  value={formData.pf_no}
                  onChange={handleChange}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  select
                  fullWidth
                  label="PF शाखा"
                  name="pf_branch_id"
                  value={formData.pf_branch_id}
                  onChange={handleChange}
                  SelectProps={{
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                >
                  {branchOptions.map((opt) => (
                    <MenuItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
            </Grid>

            {/* ---- Identity & contact ---- */}
            <SectionTitle>ओळख व संपर्क माहिती</SectionTitle>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="PAN क्रमांक"
                  name="pan"
                  value={formData.pan}
                  onChange={handleChange}
                  error={!!errors.pan}
                  helperText={errors.pan}
                  inputProps={{
                    maxLength: 10,
                    style: { textTransform: "uppercase" },
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="आधार क्रमांक"
                  name="aadhar_no"
                  value={formData.aadhar_no}
                  onChange={handleChange}
                  error={!!errors.aadhar_no}
                  helperText={errors.aadhar_no}
                  inputProps={{ maxLength: 12 }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  required
                  label="मोबाईल क्रमांक"
                  name="mobile_no2"
                  value={formData.mobile_no2}
                  onChange={handleChange}
                  error={!!errors.mobile_no2}
                  helperText={errors.mobile_no2}
                  inputProps={{ maxLength: 10 }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  required
                  type="email"
                  label="ईमेल आयडी"
                  name="email_id"
                  value={formData.email_id}
                  onChange={handleChange}
                  error={!!errors.email_id}
                  helperText={errors.email_id}
                />
              </Grid>
            </Grid>

            <Divider sx={{ my: 4 }} />

            <Box sx={{ display: "flex", justifyContent: "center", gap: 2 }}>
              <Button
                type="button"
                variant="outlined"
                onClick={() => {
                  setFormData(initialState);
                  setPhotoPreview(null);
                  setErrors({});
                  setSubmitStatus(null);
                }}
              >
                रिसेट करा
              </Button>
              <Button
                type="submit"
                variant="contained"
                color="secondary"
                size="large"
                sx={{ px: 5 }}
              >
                नोंदणी सबमिट करा
              </Button>
            </Box>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
}

function SectionTitle({ children }) {
  return (
    <Typography
      variant="subtitle1"
      sx={{
        color: "secondary.dark",
        fontWeight: 700,
        mt: 4,
        mb: 2,
        borderLeft: "4px solid",
        borderColor: "secondary.main",
        pl: 1.5,
      }}
    >
      {children}
    </Typography>
  );
}
