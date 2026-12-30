import React, { useEffect, useRef, useState } from "react";
import { Autocomplete, Box, Button, TextField } from "@mui/material";
import { useAuth } from "../auth/AuthContext";

const apmcCollator = new Intl.Collator("en-IN", { sensitivity: "base", numeric: true });
const startsWithLatin = /^\p{Script=Latin}/u;

function committeeSortName({ name, id, districtName }) {
  if (startsWithLatin.test(name)) return name;
  const identifier = String(id).trim();
  return startsWithLatin.test(identifier) ? identifier : name || districtName;
}

export function normalizeApmcs(payload) {
  const rows = Array.isArray(payload) ? payload : payload?.content || payload?.data;
  if (!Array.isArray(rows)) throw new Error("Unexpected APMC response");
  return rows.map((row) => {
    const id = row.apmc_id ?? row.apmcId;
    const district = row.dist_name_mr ?? row.distNameMr;
    if (id === undefined || id === null || String(id) === "" || typeof district !== "string" || !district.trim()) throw new Error("Incomplete APMC record");
    const rawName = row.apmc_name ?? row.apmcName;
    const name = typeof rawName === "string" ? rawName.trim() : "";
    return {
      id,
      label: `${name ? `${name} (${district.trim()})` : district.trim()} - ${id}`,
      name,
      districtName: district.trim(),
    };
  }).sort((a, b) =>
    apmcCollator.compare(committeeSortName(a), committeeSortName(b))
    || apmcCollator.compare(a.districtName, b.districtName)
    || apmcCollator.compare(a.id, b.id));
}

export default function ApmcSelect({ value, onChange, disabled = false, compact = false, required = false, validationError = "" }) {
  const { auth, refreshAccessToken } = useAuth();
  const session = useRef({ auth, refreshAccessToken });
  session.current = { auth, refreshAccessToken };
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      setLoading(true); setError(false);
      try {
        const request = (token) => fetch("/api/apmcs", { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal });
        let response = await request(session.current.auth?.accessToken);
        if (response.status === 401) {
          const user = await session.current.refreshAccessToken();
          if (controller.signal.aborted) return;
          response = await request(user.accessToken);
        }
        if (!response.ok) throw new Error("APMC lookup failed");
        const rows = normalizeApmcs(await response.json());
        if (!controller.signal.aborted) setOptions(rows);
      } catch {
        if (!controller.signal.aborted) { setOptions([]); setError(true); }
      } finally { if (!controller.signal.aborted) setLoading(false); }
    };
    load();
    return () => controller.abort();
  }, [attempt]);
  return <Box sx={{ width: "100%", maxWidth: compact ? "none" : 480 }}>
    <Autocomplete
      size="small"
      fullWidth
      options={options}
      value={options.find((option) => String(option.id) === String(value)) || null}
      getOptionLabel={(option) => option.label}
      isOptionEqualToValue={(option, selected) => String(option.id) === String(selected.id)}
      onChange={(_, selected) => onChange({
        target: {
          name: "apmc_id",
          value: selected?.id ?? "",
          apmc: selected,
        },
      })}
      disabled={disabled || loading || error || !options.length}
      loading={loading}
      noOptionsText="जुळणारी बाजार समिती सापडली नाही."
      openText="यादी उघडा"
      closeText="यादी बंद करा"
      clearText="निवड साफ करा"
      slotProps={{
        listbox: { sx: { maxHeight: compact ? 160 : 200, p: 0.25, "& .MuiAutocomplete-option": { fontSize: 13, lineHeight: 1.5, minHeight: compact ? 32 : 40, borderRadius: 1, whiteSpace: "normal", overflowWrap: "anywhere" } } },
        paper: { sx: { mt: 0.5, border: "1px solid", borderColor: "divider", boxShadow: "0 8px 24px rgba(24,61,54,.12)" } },
      }}
      renderInput={(params) => <TextField {...params} required={required} label="बाजार समिती (APMC)" placeholder="नाव किंवा आयडी शोधा…" error={error || Boolean(validationError)}
        helperText={validationError || (loading ? "बाजार समिती यादी येत आहे…" : error ? "यादी मिळाली नाही. पुन्हा प्रयत्न करा." : !options.length ? "बाजार समितीची नोंद उपलब्ध नाही." : "नाव किंवा आयडी टाइप करून शोधा.")}
        sx={{ "& .MuiInputBase-root": { fontSize: 14, minHeight: compact ? 40 : 38 }, "& .MuiAutocomplete-inputRoot.MuiOutlinedInput-root": { py: 0.25 }, "& input": { textOverflow: "ellipsis" }, "& .MuiFormHelperText-root": { fontSize: 11, mt: 0.5 } }}
      />}
    />
    {error && <Button onClick={() => setAttempt((previous) => previous + 1)} size="small">पुन्हा प्रयत्न करा</Button>}
  </Box>;
}
