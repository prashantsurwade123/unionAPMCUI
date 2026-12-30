import React from "react";
import { Checkbox, FormControlLabel, MenuItem, TextField } from "@mui/material";
import dayjs from "dayjs";

const statuses = {
  NOT_RETIRED: ["Not Retired", "#15563b", "#ddf1e5"],
  RETIRED: ["Retired", "#842a2a", "#fbe6e4"],
  UNKNOWN: ["Unknown", "#714a04", "#fff0c2"],
};

export function RetirementStatus({ member, hideLabel = false }) {
  const [label, color, background] = statuses[member.retirementStatus] || statuses.UNKNOWN;
  return <span style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
    {!hideLabel && <span style={{ color, background, borderRadius: 12, padding: "2px 8px", fontSize: 12, fontWeight: 600 }}>{label}</span>}
    {member.dor && <time dateTime={member.dor} title="Date of retirement">{dayjs(member.dor).format("DD-MMM-YYYY")}</time>}
  </span>;
}

export function RetiredEmployeeFilter({ checked, disabled, onChange }) {
  return <FormControlLabel label="Show Retired Employee"
    control={<Checkbox checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />}
  />;
}

export function RetirementFilter({ value, onChange }) {
  return <TextField select size="small" label="Retirement status" value={value || "ALL"} sx={{ minWidth: 190 }}
    onChange={(event) => onChange(event.target.value === "ALL" ? "" : event.target.value)}>
    <MenuItem value="ALL">All employees</MenuItem>
    {Object.entries(statuses).map(([key, [label]]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
  </TextField>;
}

export function retirementOption(props, member) {
  const { key, ...attributes } = props;
  return <li key={key ?? member.memberId} {...attributes}>
    <span>{[member.memberNameMarathi, member.memberNameEnglish].filter(Boolean).join(" / ") || `Member ${member.memberId}`}
      {" · "}<RetirementStatus member={member} /></span>
  </li>;
}
