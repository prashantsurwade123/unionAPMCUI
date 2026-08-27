import React, { useEffect, useRef, useState } from "react";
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
  Dialog,
  DialogContent,
  DialogActions,
} from "@mui/material";
import PersonAddAlt1Icon from "@mui/icons-material/PersonAddAlt1";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import RestartAltRoundedIcon from "@mui/icons-material/RestartAltRounded";
import HowToRegRoundedIcon from "@mui/icons-material/HowToRegRounded";
import dayjs from "dayjs";
import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { useAuth } from "../auth/AuthContext";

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
const SELECT_DEFAULT = "__select_default__";
const selectPlaceholderProps = { displayEmpty: true };
const isSelectionMade = (value) => value && value !== SELECT_DEFAULT;

// Fields exactly mirror the `members` table columns (except member_id / inserted_ts,
// which are set by the backend, not entered by the user).
const initialState = {
  username: "",
  password: "",
  prefix: SELECT_DEFAULT,
  member_name_english: "",
  member_name_marathi: "",
  role: SELECT_DEFAULT,
  address: "",
  qualification: "",
  doj: null,
  dob: null,
  gender: SELECT_DEFAULT,
  caste_name: "",
  caste_category: SELECT_DEFAULT,
  post_id: SELECT_DEFAULT,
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
  branch_id: SELECT_DEFAULT,
  uan: "",
  pf_no: "",
  pf_branch_id: SELECT_DEFAULT,
  email_id: "",
  handicap: false,
};

export default function RegistrationForm({ embedded = false }) {
  const { auth, refreshAccessToken } = useAuth();
  const [formData, setFormData] = useState(initialState);
  const [errors, setErrors] = useState({});
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitStatus, setSubmitStatus] = useState(null); // 'success' | 'error' | null
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const transliterationRequest = useRef(0);

  useEffect(() => {
    const englishName = formData.member_name_english.trim();
    const requestId = ++transliterationRequest.current;

    if (!englishName) {
      setFormData((prev) => ({ ...prev, member_name_marathi: "" }));
      return undefined;
    }

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `https://inputtools.google.com/request?text=${encodeURIComponent(englishName)}&itc=mr-t-i0-und&num=1`
        );
        const result = await response.json();
        const marathiName = result?.[1]?.[0]?.[1]?.[0];

        if (requestId === transliterationRequest.current && marathiName) {
          setFormData((prev) => ({ ...prev, member_name_marathi: marathiName }));
          setErrors((prev) => ({ ...prev, member_name_marathi: "" }));
        }
      } catch {
        // Validation will ask the user to retry if transliteration is unavailable.
      }
    }, 300);

    return () => window.clearTimeout(timer);
  }, [formData.member_name_english]);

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

    if (!isSelectionMade(formData.gender)) newErrors.gender = "लिंग निवडा";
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
    setErrorMessage("");
    setConfirmationOpen(false);

    if (!validate()) {
      setSubmitStatus("error");
      return;
    }

    // Build JSON payload mapping component state to backend API shape
    const apiPayload = {
      username: formData.username,
      password: formData.password,
      prefix: isSelectionMade(formData.prefix) ? formData.prefix : null,
      memberNameEnglish: formData.member_name_english,
      memberNameMarathi: formData.member_name_marathi,
      role: isSelectionMade(formData.role) ? formData.role : null,
      address: formData.address,
      qualification: formData.qualification,
      doj: formData.doj ? dayjs(formData.doj).format("YYYY-MM-DD") : null,
      dob: formData.dob ? dayjs(formData.dob).format("YYYY-MM-DD") : null,
      gender: isSelectionMade(formData.gender) ? formData.gender : null,
      casteName: formData.caste_name,
      casteCategory: isSelectionMade(formData.caste_category) ? formData.caste_category : null,
      postId: isSelectionMade(formData.post_id) ? Number(formData.post_id) : null,
      profilePhoto: formData.profile_photo ? formData.profile_photo.name : null,
      pan: formData.pan,
      aadharNo: formData.aadhar_no,
      mobileNo2: formData.mobile_no2,
      retirementAge: formData.retirement_age ? Number(formData.retirement_age) : null,
      apmcId: formData.apmc_id,
      payScale: formData.pay_scale,
      basicPay: formData.basic_pay ? Number(formData.basic_pay) : null,
      gradePay: formData.grade_pay ? Number(formData.grade_pay) : null,
      accNo: formData.acc_no,
      branchId: isSelectionMade(formData.branch_id) ? Number(formData.branch_id) : null,
      uan: formData.uan,
      pfNo: formData.pf_no,
      pfBranchId: isSelectionMade(formData.pf_branch_id) ? Number(formData.pf_branch_id) : null,
      emailId: formData.email_id,
      handicap: !!formData.handicap,
    };

    try {
      const submitRegistration = (accessToken) =>
        fetch("/api/members/register", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
          },
          body: JSON.stringify(apiPayload),
        });

      // If Keycloak has just expired the access token, renew it and retry once.
      let response = await submitRegistration(auth?.accessToken);
      if (response.status === 401) {
        const refreshedAuth = await refreshAccessToken();
        response = await submitRegistration(refreshedAuth.accessToken);
      }

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        let message = "";
        try {
          const details = JSON.parse(text);
          message = details.message || details.error || details.detail || "";
        } catch {
          message = text;
        }

        const fallbackMessages = {
          400: "भरलेली माहिती तपासा आणि पुन्हा प्रयत्न करा.",
          401: "तुमचे सत्र संपले आहे. कृपया पुन्हा लॉग इन करा.",
          403: "तुम्हाला सदस्य नोंदणीची परवानगी नाही.",
          409: "ही सदस्य माहिती आधीच नोंदवलेली आहे.",
          500: "सर्व्हरमध्ये तात्पुरती अडचण आहे. कृपया थोड्या वेळाने प्रयत्न करा.",
        };
        throw new Error(message || fallbackMessages[response.status] || `नोंदणी अयशस्वी झाली (त्रुटी ${response.status}).`);
      }

      setSubmitStatus("success");
      setConfirmationOpen(true);
      setFormData(initialState);
      setPhotoPreview(null);
    } catch (err) {
      console.error(err);
      setErrorMessage(
        err.message === "Failed to fetch"
          ? "सर्व्हरशी संपर्क होऊ शकला नाही. कृपया सर्व्हर चालू आहे का ते तपासा."
          : err.message || "नोंदणी करताना अनपेक्षित त्रुटी आली.",
      );
      setSubmitStatus("error");
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100%",
        py: embedded ? 0 : { xs: 3, md: 6 },
        background: embedded ? "transparent" : "#f4f7f2",
      }}
    >
      <Container maxWidth={embedded ? false : "lg"} disableGutters={embedded}>
        <Paper
          elevation={0}
          sx={{
            overflow: "hidden",
            border: "1px solid",
            borderColor: embedded ? "#dce7e2" : "rgba(11, 31, 77, 0.10)",
            borderRadius: 2,
            boxShadow: embedded ? "none" : "0 18px 45px rgba(11, 31, 77, 0.10)",
          }}
        >
          <Box
            sx={{
              px: { xs: 2.5, md: 5 },
              py: { xs: 3, md: 3.5 },
              color: "common.white",
              background: embedded ? "#176b59" : "linear-gradient(112deg, #071b42 0%, #0b1f4d 58%, #1f5b47 100%)",
              display: "flex",
              alignItems: { xs: "flex-start", sm: "center" },
              justifyContent: "space-between",
              gap: 2,
              flexWrap: "wrap",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
              <Avatar
                sx={{
                  width: 52,
                  height: 52,
                  bgcolor: "rgba(255,255,255,0.16)",
                  border: "1px solid rgba(255,255,255,0.26)",
                }}
              >
                <PersonAddAlt1Icon fontSize="large" />
              </Avatar>
              <Box>
                <Typography variant="h5" sx={{ color: "inherit", lineHeight: 1.25 }}>
                  सदस्य नोंदणी फॉर्म
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5, color: "rgba(255,255,255,0.78)" }}>
                  Member Registration · सुरक्षित खाते निर्मिती
                </Typography>
              </Box>
            </Box>
            <Box
              sx={{
                px: 1.5,
                py: 0.75,
                borderRadius: 99,
                bgcolor: "rgba(255,255,255,0.12)",
                border: "1px solid rgba(255,255,255,0.20)",
                fontSize: "0.8rem",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              * आवश्यक माहिती भरा
            </Box>
          </Box>

          <Box sx={{ p: { xs: 2.5, sm: 3.5, md: 5 } }}>

          {submitStatus === "error" && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {errorMessage || "कृपया खालील त्रुटी तपासा किंवा पुन्हा प्रयत्न करा."}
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
              "& .MuiOutlinedInput-root": {
                borderRadius: 1.75,
                bgcolor: "#fbfcfd",
                transition: "background-color 160ms ease, box-shadow 160ms ease",
                "&:hover": { bgcolor: "#fff" },
                "&.Mui-focused": {
                  bgcolor: "#fff",
                  boxShadow: "0 0 0 3px rgba(61, 139, 61, 0.13)",
                },
              },
              "& .MuiInputLabel-root.Mui-focused": { color: "secondary.dark" },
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
                    ...selectPlaceholderProps,
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 160 } },
                    },
                  }}
                  InputLabelProps={{ shrink: true }}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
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
                  error={!!errors.member_name_marathi}
                  helperText={
                    errors.member_name_marathi ||
                    "\u0907\u0902\u0917\u094d\u0930\u091c\u0940 \u0928\u093e\u0935\u093e\u0935\u0930\u0942\u0928 \u0906\u092a\u094b\u0906\u092a \u0924\u092f\u093e\u0930 \u0939\u094b\u0924\u0947"
                  }
                  InputProps={{ readOnly: true }}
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
                    ...selectPlaceholderProps,
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 160 } },
                    },
                  }}
                  InputLabelProps={{ shrink: true }}
                  sx={{ minWidth: 0 }}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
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
                    ...selectPlaceholderProps,
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                  InputLabelProps={{ shrink: true }}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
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
                <Box
                  sx={{
                    minHeight: 88,
                    p: 1.5,
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                    border: "1px dashed",
                    borderColor: "rgba(61, 139, 61, 0.46)",
                    borderRadius: 2,
                    bgcolor: "rgba(76, 175, 80, 0.035)",
                  }}
                >
                  <Avatar
                    src={photoPreview || undefined}
                    variant="rounded"
                    sx={{ width: 56, height: 56, bgcolor: "rgba(61, 139, 61, 0.12)", color: "secondary.dark" }}
                  >
                    {!photoPreview && <CloudUploadOutlinedIcon />}
                  </Avatar>
                  <Box>
                    <Button variant="outlined" component="label" size="small" startIcon={<CloudUploadOutlinedIcon />}>
                      प्रोफाईल फोटो निवडा
                      <input type="file" hidden accept="image/*" onChange={handlePhotoChange} />
                    </Button>
                    <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.75 }}>
                      JPG किंवा PNG स्वरूपातील स्पष्ट फोटो अपलोड करा.
                    </Typography>
                  </Box>
                </Box>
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
                    ...selectPlaceholderProps,
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                  InputLabelProps={{ shrink: true }}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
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
                    ...selectPlaceholderProps,
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                  InputLabelProps={{ shrink: true }}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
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
                    ...selectPlaceholderProps,
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                  InputLabelProps={{ shrink: true }}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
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
                    ...selectPlaceholderProps,
                    MenuProps: {
                      PaperProps: { sx: { minWidth: 260 } },
                      MenuListProps: { sx: { whiteSpace: "normal" } },
                    },
                  }}
                  InputLabelProps={{ shrink: true }}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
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

            <Divider sx={{ mt: 5, mb: 2.5 }} />

            <Box
              sx={{
                p: { xs: 1.5, sm: 2 },
                borderRadius: 2,
                bgcolor: "rgba(11, 31, 77, 0.035)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 2,
                flexWrap: "wrap",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                कृपया सबमिट करण्यापूर्वी माहिती तपासा.
              </Typography>
              <Box sx={{ display: "flex", gap: 1.25, flexWrap: "wrap" }}>
              <Button
                type="button"
                variant="outlined"
                startIcon={<RestartAltRoundedIcon />}
                onClick={() => {
                  setFormData(initialState);
                  setPhotoPreview(null);
                  setErrors({});
                  setSubmitStatus(null);
                  setErrorMessage("");
                  setConfirmationOpen(false);
                }}
              >
                रिसेट करा
              </Button>
              <Button
                type="submit"
                variant="contained"
                color="secondary"
                size="large"
                startIcon={<HowToRegRoundedIcon />}
                sx={{ px: { xs: 2.5, sm: 4 } }}
              >
                नोंदणी सबमिट करा
              </Button>
              </Box>
            </Box>
          </Box>
          </Box>
        </Paper>
      </Container>
      <Dialog
        open={confirmationOpen}
        onClose={() => setConfirmationOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
            overflow: "hidden",
            textAlign: "center",
          },
        }}
      >
        <Box
          sx={{
            pt: 4,
            pb: 2.5,
            px: 3,
            background: "linear-gradient(135deg, #e8f5e9 0%, #f1f8e9 100%)",
          }}
        >
          <CheckCircleRoundedIcon color="success" sx={{ fontSize: 68, mb: 1 }} />
          <Typography variant="h5" fontWeight={700} color="success.dark">
            नोंदणी यशस्वी झाली!
          </Typography>
        </Box>
        <DialogContent sx={{ px: 4, pt: 3, pb: 1 }}>
          <Typography color="text.primary" sx={{ fontSize: "1.05rem", lineHeight: 1.8 }}>
            सदस्याची माहिती यशस्वीरीत्या नोंदवण्यात आली आहे.
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            पुढील सदस्याची नोंदणी करण्यासाठी खालील फॉर्म वापरा.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", px: 4, pb: 3.5, pt: 2 }}>
          <Button
            variant="contained"
            color="success"
            size="large"
            onClick={() => setConfirmationOpen(false)}
            sx={{ minWidth: 150, borderRadius: 2, fontWeight: 700 }}
          >
            ठीक आहे
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

function SectionTitle({ children }) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        mt: 4.5,
        mb: 2.25,
      }}
    >
      <Box
        sx={{
          width: 8,
          height: 28,
          borderRadius: 99,
          background: "linear-gradient(180deg, #4caf50, #2e6b2e)",
          boxShadow: "0 2px 6px rgba(61, 139, 61, 0.28)",
        }}
      />
      <Typography variant="subtitle1" sx={{ color: "primary.main", fontWeight: 800 }}>
        {children}
      </Typography>
      <Box sx={{ height: 1, flexGrow: 1, bgcolor: "rgba(11, 31, 77, 0.10)" }} />
    </Box>
  );
}
