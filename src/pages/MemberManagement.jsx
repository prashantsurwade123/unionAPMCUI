import React, { useState } from "react";
import {
  Alert, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogContentText,
  DialogTitle, Snackbar, TableCell,
} from "@mui/material";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import { useAuth } from "../auth/AuthContext";
import OperatorDashboard from "./OperatorDashboard";
import RegistrationForm from "./Registrationform";
import { authenticatedFetch, responseError } from "./memberRequests";

export default function MemberManagement({ title, children, onChanged, deleteLabel = "हटवा", committee }) {
  const { auth, refreshAccessToken } = useAuth();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  const openEditor = async (id) => {
    setBusy(true);
    setFeedback(null);
    try {
      const response = await authenticatedFetch(`/api/v1/members/${encodeURIComponent(id)}`, {}, auth, refreshAccessToken);
      if (!response.ok) await responseError(response, "सभासदाची सविस्तर माहिती आणता आली नाही.");
      setEditing(await response.json());
    } catch (error) {
      setFeedback({ severity: "error", message: error.message });
    } finally {
      setBusy(false);
    }
  };

  const saveComplete = () => {
    setEditing(null);
    setFeedback({ severity: "success", message: "सभासदाची माहिती यशस्वीरीत्या अद्ययावत झाली." });
    onChanged();
  };

  const confirmDelete = async () => {
    setBusy(true);
    setDeleteError("");
    try {
      const response = await authenticatedFetch(`/api/v1/members/${encodeURIComponent(deleting.id)}`,
        { method: "DELETE" }, auth, refreshAccessToken);
      if (!response.ok) await responseError(response, "सभासदाची नोंद हटवता आली नाही.");
      setDeleting(null);
      setFeedback({ severity: "success", message: "सभासदाची नोंद हटवली." });
      onChanged();
    } catch (error) {
      setDeleteError(error.message || "सभासदाची नोंद हटवता आली नाही.");
    } finally {
      setBusy(false);
    }
  };

  const actionCells = (id, name, retirementStatus) => <>
    <TableCell><Button size="small" startIcon={<EditRoundedIcon />} onClick={() => openEditor(id)} disabled={!id || busy}>Edit</Button></TableCell>
    <TableCell><Button size="small" color="error" startIcon={<DeleteOutlineRoundedIcon />} onClick={() => {
      setDeleteError("");
      setDeleting({ id, name });
    }} disabled={!id || busy || retirementStatus === "RETIRED"}>{deleteLabel}</Button></TableCell>
  </>;

  return <OperatorDashboard activeSection={title} fullWidth={Boolean(editing)}>
    {editing
      ? <RegistrationForm embedded committee={committee} memberToEdit={editing} onUpdateSuccess={saveComplete} onCancel={() => setEditing(null)} />
      : children({ busy, actionCells })}
    <Dialog open={Boolean(deleting)} onClose={() => !busy && setDeleting(null)} aria-labelledby="delete-member-title">
      <DialogTitle id="delete-member-title">सभासदाची नोंद हटवायची?</DialogTitle>
      <DialogContent>
        <DialogContentText>{deleting?.name} यांची नोंद कायमची हटवली जाईल. ही कृती पूर्ववत करता येणार नाही.</DialogContentText>
        {deleteError && <Alert severity="error" sx={{ mt: 2 }}>{deleteError}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setDeleting(null)} disabled={busy}>रद्द करा</Button>
        <Button color="error" variant="contained" onClick={confirmDelete} disabled={busy} startIcon={busy ? <CircularProgress size={16} color="inherit" /> : null}>{deleteLabel}</Button>
      </DialogActions>
    </Dialog>
    <Snackbar open={Boolean(feedback)} autoHideDuration={5000} onClose={() => setFeedback(null)} anchorOrigin={{ vertical: "bottom", horizontal: "center" }}>
      {feedback && <Alert severity={feedback.severity} onClose={() => setFeedback(null)}>{feedback.message}</Alert>}
    </Snackbar>
  </OperatorDashboard>;
}
