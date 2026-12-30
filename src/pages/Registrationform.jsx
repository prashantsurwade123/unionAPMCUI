import React, { useEffect, useId, useRef, useState } from "react";
import {
  Box,
  Container,
  Paper,
  Grid,
  Typography,
  TextField,
  MenuItem,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Radio,
  RadioGroup,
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
import ApmcSelect from "../components/ApmcSelect";
import { RetirementStatus } from "../components/RetirementStatus";
import { authenticatedJsonRequest } from "./paymentCollectionsApi";

// ---- Dropdown option lists (edit these to match your real lookup tables) ----
const prefixOptions = ["श्री.", "श्रीमती", "कुमारी", "डॉ."];
const genderOptions = ["Male", "Female", "Other"];
const casteCategoryOptions = ["Open", "OBC", "SC", "ST", "NT", "SBC", "EWS"];
const branchOptions = [
  { id: 1, name: "Nagpur" },
  { id: 2, name: "Pune" },
  { id: 3, name: "Nashik" },
  { id: 4, name: "Mumbai" },
];
const SELECT_DEFAULT = "__select_default__";
const compactSelectSlots = {
  inputLabel: { shrink: true },
  select: {
    displayEmpty: true,
    MenuProps: {
      slotProps: {
        paper: { sx: { maxHeight: 192 } },
        list: { dense: true, sx: { "& .MuiMenuItem-root": { whiteSpace: "normal" } } },
      },
    },
  },
};
const isSelectionMade = (value) => value && value !== SELECT_DEFAULT;
const postLabel = (post) => post.marathiName?.trim() || post.englishName?.trim() || `पद #${post.postId}`;
const MAX_PHOTO_BYTES = 512 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png"];

function readProfilePhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("प्रोफाईल फोटो वाचता आला नाही. फोटो पुन्हा निवडा."));
    reader.readAsDataURL(file);
  });
}
export const credentialsForMember = (formData, memberToEdit) => {
  if (memberToEdit) return { username: formData.username.trim() };
  const mobileNumber = formData.mobile_no2.trim();
  return { username: mobileNumber, password: mobileNumber };
};
const memberValue = (member, snakeCase, camelCase) => member?.[snakeCase] ?? member?.[camelCase];
const memberId = (member) => member?.member_id ?? member?.memberId ?? member?.id;

function formDataFromMember(member) {
  const value = (snakeCase, camelCase) => memberValue(member, snakeCase, camelCase);
  const selection = (snakeCase, camelCase) => {
    const result = value(snakeCase, camelCase);
    return result == null || result === "" ? SELECT_DEFAULT : String(result);
  };
  const date = (snakeCase, camelCase) => {
    const result = value(snakeCase, camelCase);
    return result ? dayjs(result) : null;
  };
  return {
    ...initialState,
    username: value("username", "username") || "",
    prefix: value("prefix", "prefix") || SELECT_DEFAULT,
    member_name_english: value("member_name_english", "memberNameEnglish") || "",
    member_name_marathi: value("member_name_marathi", "memberNameMarathi") || "",
    role: value("role", "role") || SELECT_DEFAULT,
    address: value("address", "address") || "",
    qualification: value("qualification", "qualification") || "",
    doj: date("doj", "doj"),
    dob: date("dob", "dob"),
    gender: value("gender", "gender") || SELECT_DEFAULT,
    caste_name: value("caste_name", "casteName") || "",
    caste_category: value("caste_category", "casteCategory") || SELECT_DEFAULT,
    post_id: selection("post_id", "postId"),
    pan: value("pan", "pan") || "",
    aadhar_no: value("aadhar_no", "aadharNo") || "",
    mobile_no2: value("mobile_no2", "mobileNo2") || "",
    alternate_mobile_no: value("alternate_mobile_no", "alternateMobileNo") || "",
    whatsapp_mobile_preference: value("whatsapp_mobile_preference", "whatsappMobilePreference") || "",
    apmc_id: value("apmc_id", "apmcId") || "",
    pay_scale: value("pay_scale", "payScale") || "",
    basic_pay: value("basic_pay", "basicPay") ?? "",
    grade_pay: value("grade_pay", "gradePay") ?? "",
    acc_no: value("acc_no", "accNo") || "",
    branch_id: selection("branch_id", "branchId"),
    uan: value("uan", "uan") || "",
    pf_no: value("pf_no", "pfNo") || "",
    pf_branch_id: selection("pf_branch_id", "pfBranchId"),
    email_id: value("email_id", "emailId") || "",
    handicap: [true, 1, "1", "true"].includes(value("handicap", "handicap")),
    profile_photo: value("profile_photo", "profilePhoto") || null,
  };
}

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
  alternate_mobile_no: "",
  whatsapp_mobile_preference: "",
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

export default function RegistrationForm({ embedded = false, memberToEdit = null, onUpdateSuccess, onCancel, committee }) {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };
  const signedIn = Boolean(auth?.accessToken);
  const [posts, setPosts] = useState(null);
  const [postError, setPostError] = useState(false);
  const [postAttempt, setPostAttempt] = useState(0);
  const whatsappChoiceId = useId();
  const blankForm = committee ? { ...initialState, apmc_id: committee.apmcId } : initialState;
  const [formData, setFormData] = useState(() => memberToEdit ? formDataFromMember(memberToEdit) : blankForm);
  const [errors, setErrors] = useState({});
  const [photoPreview, setPhotoPreview] = useState(null);
  const [submitStatus, setSubmitStatus] = useState(null); // 'success' | 'error' | null
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const transliterationRequest = useRef(0);

  useEffect(() => {
    if (!signedIn) return undefined;
    const controller = new AbortController();
    setPostError(false);
    authenticatedJsonRequest("/api/v1/members/posts", { signal: controller.signal }, session)
      .then((rows) => {
        if (!Array.isArray(rows)) throw new Error("Invalid post list");
        if (!controller.signal.aborted) setPosts(rows);
      })
      .catch(() => { if (!controller.signal.aborted) setPostError(true); });
    return () => controller.abort();
  }, [postAttempt, signedIn]);

  const hasStoredPost = isSelectionMade(formData.post_id) || isSelectionMade(formData.role);
  const storedPostOnly = hasStoredPost && !posts?.some((post) => String(post.postId) === formData.post_id);
  const storedPostLabel = isSelectionMade(formData.role) ? formData.role : `पद #${formData.post_id}`;

  function selectPost(event) {
    const post = posts.find((option) => String(option.postId) === event.target.value);
    setFormData((previous) => ({
      ...previous,
      post_id: post ? String(post.postId) : SELECT_DEFAULT,
      role: post ? postLabel(post) : SELECT_DEFAULT,
    }));
  }

  useEffect(() => () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
  }, [photoPreview]);

  useEffect(() => {
    const englishName = formData.member_name_english.trim();
    if (memberToEdit && englishName === (memberValue(memberToEdit, "member_name_english", "memberNameEnglish") || "").trim()) {
      return undefined;
    }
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
  }, [formData.member_name_english, memberToEdit]);

  const updateField = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === "alternate_mobile_no" && !value.trim() && prev.whatsapp_mobile_preference === "ALTERNATE"
        ? { whatsapp_mobile_preference: "NONE" } : {}),
    }));
    setErrors((prev) => prev[name] ? { ...prev, [name]: "" } : prev);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    updateField(name, type === "checkbox" ? checked : value);
  };

  const handlePhotoChange = (e) => {
    const [file] = e.target.files;
    e.target.value = "";
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type) || !file.size || file.size > MAX_PHOTO_BYTES) {
      setErrorMessage("512 KB पर्यंतचा JPG किंवा PNG फोटो निवडा.");
      setSubmitStatus("error");
      return;
    }
    updateField("profile_photo", file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const validate = () => {
    const newErrors = {};
    if (!String(formData.apmc_id ?? "").trim())
      newErrors.apmc_id = "बाजार समिती निवडा.";

    if (!formData.member_name_english.trim())
      newErrors.member_name_english = "इंग्रजीत नाव आवश्यक आहे";

    if (!formData.member_name_marathi.trim())
      newErrors.member_name_marathi = "मराठीत नाव आवश्यक आहे";

    if (!isSelectionMade(formData.gender)) newErrors.gender = "लिंग निवडा";
    if (!formData.dob || !dayjs(formData.dob).isValid())
      newErrors.dob = "जन्मतारीख आवश्यक आहे";
    if (!formData.doj || !dayjs(formData.doj).isValid())
      newErrors.doj = "नियुक्ती दिनांक आवश्यक आहे";

    if (formData.email_id.trim() && !/^\S+@\S+\.\S+$/.test(formData.email_id.trim()))
      newErrors.email_id = "योग्य ईमेल टाका";

    if (!formData.mobile_no2.trim())
      newErrors.mobile_no2 = "मोबाईल क्रमांक आवश्यक आहे";
    else if (!/^\d{10}$/.test(formData.mobile_no2))
      newErrors.mobile_no2 = "10 अंकी मोबाईल क्रमांक टाका";

    if (formData.alternate_mobile_no.trim() && !/^\d{10}$/.test(formData.alternate_mobile_no.trim()))
      newErrors.alternate_mobile_no = "10 अंकी पर्यायी मोबाईल क्रमांक टाका";

    if (formData.pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(formData.pan))
      newErrors.pan = "योग्य PAN क्रमांक टाका (उदा. ABCDE1234F)";

    if (formData.aadhar_no && !/^\d{12}$/.test(formData.aadhar_no))
      newErrors.aadhar_no = "12 अंकी आधार क्रमांक टाका";

    if (formData.uan && !/^\d{12}$/.test(formData.uan))
      newErrors.uan = "12 अंकी UAN क्रमांक टाका";

    for (const field of ["basic_pay", "grade_pay"]) {
      const value = formData[field];
      if (value !== "" && (!/^\d+$/.test(value) || Number(value) > 2147483647)) {
        newErrors[field] = "वेतनासाठी वैध पूर्णांक टाका";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting.current) return;
    setSubmitStatus(null);
    setErrorMessage("");
    setConfirmationOpen(false);

    if (!validate()) {
      setSubmitStatus("error");
      return;
    }

    submitting.current = true;
    setSaving(true);

    try {
      const photo = formData.profile_photo;
      const apiPayload = {
        ...credentialsForMember(formData, memberToEdit),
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
        profilePhoto: photo && typeof photo !== "string" ? await readProfilePhoto(photo) : undefined,
        pan: formData.pan,
        aadharNo: formData.aadhar_no,
        mobileNo2: formData.mobile_no2,
        alternateMobileNo: formData.alternate_mobile_no.trim() || null,
        whatsappMobilePreference: formData.whatsapp_mobile_preference || undefined,
        apmcId: formData.apmc_id,
        payScale: formData.pay_scale,
        basicPay: formData.basic_pay === "" ? null : Number(formData.basic_pay),
        gradePay: formData.grade_pay === "" ? null : Number(formData.grade_pay),
        accNo: formData.acc_no,
        branchId: isSelectionMade(formData.branch_id) ? Number(formData.branch_id) : null,
        uan: formData.uan,
        pfNo: formData.pf_no,
        pfBranchId: isSelectionMade(formData.pf_branch_id) ? Number(formData.pf_branch_id) : null,
        emailId: formData.email_id.trim() || null,
        handicap: !!formData.handicap,
      };

      if (memberToEdit && memberId(memberToEdit) == null) {
        throw new Error("या सभासदाचा आयडी उपलब्ध नसल्यामुळे माहिती अद्ययावत करता येत नाही.");
      }
      const isEditing = Boolean(memberToEdit);
      const endpoint = isEditing
        ? `/api/v1/members/${encodeURIComponent(memberId(memberToEdit))}`
        : "/api/members/register";
      const submitRegistration = (accessToken) =>
        fetch(endpoint, {
          method: isEditing ? "PUT" : "POST",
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
          message = details.validationErrors?.join("\n") || details.message || details.error || details.detail || "";
        } catch {
          message = response.headers?.get("content-type")?.includes("text/plain") ? text : "";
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

      const saved = await response.json().catch(() => null);
      if (!saved?.memberId) {
        throw new Error("नोंदणीची पुष्टी मिळाली नाही. पुन्हा प्रयत्न करण्यापूर्वी सभासद नोंदवही तपासा.");
      }
      setSubmitStatus("success");
      setConfirmationOpen(true);
      if (memberToEdit) {
        onUpdateSuccess?.();
      } else {
        setFormData(blankForm);
        setPhotoPreview(null);
      }
    } catch (err) {
      setErrorMessage(
        err.message === "Failed to fetch"
          ? "सर्व्हरशी संपर्क होऊ शकला नाही. कृपया सर्व्हर चालू आहे का ते तपासा."
          : err.message || "नोंदणी करताना अनपेक्षित त्रुटी आली.",
      );
      setSubmitStatus("error");
    } finally {
      submitting.current = false;
      setSaving(false);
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
      <Container maxWidth={false} disableGutters={embedded}>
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
              px: { xs: 2, sm: 4 },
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
                  {memberToEdit ? "सभासद माहिती संपादित करा" : "सदस्य नोंदणी फॉर्म"}
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5, color: "rgba(255,255,255,0.78)" }}>
                  {memberToEdit ? "Member Information · माहिती अद्ययावत करा" : "Member Registration · सुरक्षित खाते निर्मिती"}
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

          <Box sx={{ p: { xs: 2, sm: 4 } }}>

          <Box
            component="form"
            onSubmit={handleSubmit}
            noValidate
            sx={{
              width: "100%",
              "& > :first-child": { mt: 0 },
              "& .MuiGrid-root": { minWidth: 0 },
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
            {/* ---- Personal details ---- */}
            <SectionTitle>वैयक्तिक माहिती</SectionTitle>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                {committee ? <TextField label="बाजार समिती" value={committee.name} fullWidth disabled /> :
                  <ApmcSelect required validationError={errors.apmc_id} value={formData.apmc_id} onChange={handleChange} compact />}
              </Grid>
              <Grid size={12}>
                <Alert severity="info">
                  पूर्ण नाव स्पष्टपणे भरा: पहिले नाव, मधले नाव आणि आडनाव. उदाहरण: आदित्य राजेश पाटील.
                </Alert>
              </Grid>
              <Grid size={{ xs: 8, sm: 4, lg: 4 }}>
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="मराठी संबोधन"
                  name="prefix"
                  value={formData.prefix}
                  onChange={handleChange}
                  slotProps={compactSelectSlots}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
                  {prefixOptions.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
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
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  required
                  label="नाव (मराठीत)"
                  name="member_name_marathi"
                  value={formData.member_name_marathi}
                  onChange={handleChange}
                  error={!!errors.member_name_marathi}
                  helperText={
                    errors.member_name_marathi ||
                    "\u0907\u0902\u0917\u094d\u0930\u091c\u0940 \u0928\u093e\u0935\u093e\u0935\u0930\u0942\u0928 \u0906\u092a\u094b\u0906\u092a \u0924\u092f\u093e\u0930 \u0939\u094b\u0924\u0947"
                  }
                  slotProps={{ input: { readOnly: !memberToEdit } }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  fullWidth
                  required
                  select
                  size="small"
                  label="लिंग"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  error={!!errors.gender}
                  helperText={errors.gender}
                  slotProps={compactSelectSlots}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
                  {genderOptions.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <DatePicker
                    label="जन्मतारीख"
                    value={formData.dob}
                    onChange={(newValue) => updateField("dob", newValue)}
                    slotProps={{ textField: { size: "small", fullWidth: true, required: true, error: !!errors.dob, helperText: errors.dob } }}
                  />
                </LocalizationProvider>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="जात"
                  name="caste_name"
                  value={formData.caste_name}
                  onChange={handleChange}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="जात प्रवर्ग"
                  name="caste_category"
                  value={formData.caste_category}
                  onChange={handleChange}
                  slotProps={compactSelectSlots}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
                  {casteCategoryOptions.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  multiline
                  minRows={2}
                  label="पत्ता (Address)"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  slotProps={{ htmlInput: { maxLength: 4000 } }}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="शैक्षणिक पात्रता (Qualification)"
                  name="qualification"
                  value={formData.qualification}
                  onChange={handleChange}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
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

              <Grid size={{ xs: 12 }}>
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
                    src={photoPreview || (typeof formData.profile_photo === "string"
                      && /^data:image\/(jpeg|png);base64,/.test(formData.profile_photo) ? formData.profile_photo : undefined)}
                    variant="rounded"
                    sx={{ width: 56, height: 56, bgcolor: "rgba(61, 139, 61, 0.12)", color: "secondary.dark" }}
                  >
                    {!photoPreview && <CloudUploadOutlinedIcon />}
                  </Avatar>
                  <Box>
                    <Button variant="outlined" component="label" size="small" startIcon={<CloudUploadOutlinedIcon />}>
                      प्रोफाईल फोटो निवडा
                      <input type="file" hidden accept="image/jpeg,image/png" onChange={handlePhotoChange} disabled={saving} />
                    </Button>
                    <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.75 }}>
                      JPG किंवा PNG फोटो, कमाल 512 KB.
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            </Grid>

            {/* ---- Employment details ---- */}
            <SectionTitle>नोकरी विषयक माहिती</SectionTitle>
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="पद (Role)"
                  name="post_id"
                  value={storedPostOnly ? "stored" : formData.post_id}
                  onChange={selectPost}
                  disabled={saving || !posts?.length || postError}
                  error={postError}
                  helperText={postError ? "पदांची यादी मिळाली नाही." : !posts ? "पदांची यादी येत आहे…" : !posts.length ? "पदांची नोंद उपलब्ध नाही." : undefined}
                  slotProps={compactSelectSlots}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
                  {storedPostOnly && <MenuItem value="stored" disabled>{storedPostLabel}</MenuItem>}
                  {posts?.map((post) => (
                    <MenuItem key={post.postId} value={String(post.postId)}>
                      {postLabel(post)}
                    </MenuItem>
                  ))}
                </TextField>
                {postError && <Button type="button" size="small" onClick={() => setPostAttempt((count) => count + 1)}>पुन्हा प्रयत्न करा</Button>}
              </Grid>
              

              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <LocalizationProvider dateAdapter={AdapterDayjs}>
                  <DatePicker
                    label="नियुक्ती दिनांक (DOJ)"
                    value={formData.doj}
                    onChange={(newValue) => updateField("doj", newValue)}
                    slotProps={{ textField: { size: "small", fullWidth: true, required: true, error: !!errors.doj, helperText: errors.doj } }}
                  />
                </LocalizationProvider>
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  type="number"
                  label="निवृत्ती वय (Retirement Age)"
                  disabled
                  value={posts?.find((post) => String(post.postId) === String(formData.post_id))?.retirementAge ?? ""}
                  helperText="Calculated from the selected post"
                />
                {memberToEdit && <Typography component="div" variant="body2">Recorded retirement status · <RetirementStatus member={memberToEdit} /></Typography>}
              </Grid>


              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="वेतन श्रेणी (Pay Scale)"
                  name="pay_scale"
                  value={formData.pay_scale}
                  onChange={handleChange}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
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
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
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
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="खाते क्रमांक (Account No.)"
                  name="acc_no"
                  value={formData.acc_no}
                  onChange={handleChange}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="शाखा (Branch)"
                  name="branch_id"
                  value={formData.branch_id}
                  onChange={handleChange}
                  slotProps={compactSelectSlots}
                >
                  <MenuItem value={SELECT_DEFAULT}>निवडा</MenuItem>
                  {branchOptions.map((opt) => (
                    <MenuItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>

              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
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
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="PF क्रमांक"
                  name="pf_no"
                  value={formData.pf_no}
                  onChange={handleChange}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  select
                  size="small"
                  fullWidth
                  label="PF शाखा"
                  name="pf_branch_id"
                  value={formData.pf_branch_id}
                  onChange={handleChange}
                  slotProps={compactSelectSlots}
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
            <Grid container spacing={3}>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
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
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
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

              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  required
                  label="मोबाईल क्रमांक"
                  name="mobile_no2"
                  value={formData.mobile_no2}
                  onChange={handleChange}
                  error={!!errors.mobile_no2}
                  helperText={errors.mobile_no2}
                  slotProps={{ htmlInput: { maxLength: 10, inputMode: "numeric" } }}
                  autoComplete="tel"
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
                <TextField
                  size="small"
                  fullWidth
                  label="पर्यायी मोबाईल क्रमांक"
                  name="alternate_mobile_no"
                  value={formData.alternate_mobile_no}
                  onChange={handleChange}
                  error={!!errors.alternate_mobile_no}
                  helperText={errors.alternate_mobile_no}
                  slotProps={{ htmlInput: { maxLength: 10, inputMode: "numeric" } }}
                  autoComplete="tel"
                />
              </Grid>
              <Grid size={12}>
                <TextField
                  size="small"
                  fullWidth
                  type="email"
                  label="ईमेल आयडी"
                  name="email_id"
                  value={formData.email_id}
                  onChange={handleChange}
                  error={!!errors.email_id}
                  helperText={errors.email_id}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl component="fieldset" disabled={saving}>
                  <FormLabel component="legend" id={whatsappChoiceId}>WhatsApp कोणत्या क्रमांकावर आहे?</FormLabel>
                  <RadioGroup row aria-labelledby={whatsappChoiceId} name="whatsapp_mobile_preference"
                    value={formData.whatsapp_mobile_preference} onChange={handleChange}>
                    <FormControlLabel value="PRIMARY" control={<Radio />} label="मुख्य मोबाईल क्रमांक" />
                    <FormControlLabel value="ALTERNATE" disabled={!formData.alternate_mobile_no.trim()} control={<Radio />} label="पर्यायी मोबाईल क्रमांक" />
                    <FormControlLabel value="NONE" control={<Radio />} label="दोन्हीपैकी कोणताही नाही" />
                  </RadioGroup>
                  <FormHelperText>WhatsApp साठी वर दिलेल्या क्रमांकांपैकी एक निवडा.</FormHelperText>
                </FormControl>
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
                disabled={saving}
                variant="outlined"
                startIcon={<RestartAltRoundedIcon />}
                onClick={() => {
                  setFormData(memberToEdit ? formDataFromMember(memberToEdit) : blankForm);
                  setPhotoPreview(null);
                  setErrors({});
                  setSubmitStatus(null);
                  setErrorMessage("");
                  setConfirmationOpen(false);
                }}
              >
                {memberToEdit ? "मूळ माहिती पूर्ववत करा" : "रिसेट करा"}
              </Button>
              {memberToEdit && <Button type="button" onClick={onCancel} disabled={saving}>रद्द करा</Button>}
              <Button
                type="submit"
                disabled={saving}
                variant="contained"
                color="secondary"
                size="large"
                startIcon={<HowToRegRoundedIcon />}
                sx={{ px: { xs: 2.5, sm: 4 } }}
              >
                {saving ? "जतन करत आहे…" : memberToEdit ? "बदल जतन करा" : "नोंदणी सबमिट करा"}
              </Button>
              </Box>
            </Box>
          </Box>
          </Box>
        </Paper>
      </Container>
      <Dialog
        open={submitStatus === "error" && (Boolean(errorMessage) || Object.keys(errors).length > 0)}
        onClose={() => {
          setSubmitStatus(null);
          setErrorMessage("");
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogContent sx={{ pt: 3 }}>
          <Alert severity="error" aria-live="polite">
            {errorMessage ? (
              errorMessage
            ) : (
              <>
                <Typography component="p" sx={{ mt: 0, mb: 0.5, fontWeight: 700 }}>
                  कृपया खालील माहिती दुरुस्त करा:
                </Typography>
                <Box component="ul" sx={{ my: 0, pl: 2.5 }}>
                  {Object.entries(errors).map(([field, message]) => (
                    <li key={field}>{message}</li>
                  ))}
                </Box>
              </>
            )}
          </Alert>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", pb: 2.5 }}>
          <Button
            variant="contained"
            color="error"
            onClick={() => {
              setSubmitStatus(null);
              setErrorMessage("");
            }}
          >
            ठीक आहे
          </Button>
        </DialogActions>
      </Dialog>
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
            {memberToEdit ? "माहिती यशस्वीरीत्या अद्ययावत झाली!" : "नोंदणी यशस्वी झाली!"}
          </Typography>
        </Box>
        <DialogContent sx={{ px: 4, pt: 3, pb: 1 }}>
          <Typography color="text.primary" sx={{ fontSize: "1.05rem", lineHeight: 1.8 }}>
            {memberToEdit ? "सभासदाची अद्ययावत माहिती जतन करण्यात आली आहे." : "सदस्याची माहिती यशस्वीरीत्या नोंदवण्यात आली आहे."}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {memberToEdit ? "बदल अहवालात लागू झाले आहेत." : "पुढील सदस्याची नोंदणी करण्यासाठी खालील फॉर्म वापरा."}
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
