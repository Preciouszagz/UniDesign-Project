import React, { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { v4 as uuidv4 } from "uuid"; // For generating challenge IDs

// A reusable Message component
const Message = ({ type, children, style }) => {
  const baseStyle = {
    padding: "15px",
    borderRadius: "8px",
    marginTop: "20px",
    marginBottom: "20px",
    fontWeight: "600",
    textAlign: "center",
  };

  const typeStyles = {
    success: {
      background: "#d4edda",
      color: "#155724",
      border: "1px solid #c3e6cb",
    },
    error: {
      background: "#f8d7da",
      color: "#721c24",
      border: "1px solid #f5c6cb",
    },
    info: {
      background: "#e2e3e5",
      color: "#383d41",
      border: "1px solid #d6d8db",
    },
  };

  return (
    <div style={{ ...baseStyle, ...typeStyles[type], ...style }}>
      {children}
    </div>
  );
};

// A Toast notification component
const Toast = ({ message, onDismiss }) => {
  if (!message) return null;

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, 5000); // Auto-dismiss after 5 seconds
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  const toastStyle = {
    position: "fixed",
    bottom: "20px",
    left: "50%",
    transform: "translateX(-50%)",
    padding: "12px 25px",
    borderRadius: "8px",
    color: "white",
    fontWeight: "600",
    zIndex: 2000,
    boxShadow: "0 10px 25px rgba(0, 0, 0, 0.2)",
    transition: "all 0.3s ease-in-out",
  };

  const successStyle = {
    background: "linear-gradient(135deg, #48bb78, #38a169)",
  };

  const errorStyle = {
    background: "linear-gradient(135deg, #f56565, #c53030)",
  };

  const finalStyle = {
    ...toastStyle,
    ...(message.type === "success" ? successStyle : errorStyle),
  };

  return (
    <div style={finalStyle} onClick={onDismiss}>
      {message.text}
    </div>
  );
};

const AdminDashboardPage = ({ user, onBack, onNavigateToChallengeDetail }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Challenge Management States
  const [challenges, setChallenges] = useState([]);
  const [newChallenge, setNewChallenge] = useState({
    title: "",
    description: "",
    order_sequence: "",
    estimated_time: "",
    points: "",
    difficulty: "beginner",
    category: "UI/UX Design",
    image_url: "",
    requirements: "",
    learning_objectives: "",
    assets_folder_path: "",
  });
  const [isAddingChallenge, setIsAddingChallenge] = useState(false);
  const [addChallengeError, setAddChallengeError] = useState(null);

  // State for editing existing challenges
  const [selectedChallengeToEdit, setSelectedChallengeToEdit] = useState(null);
  const [isUpdatingChallenge, setIsUpdatingChallenge] = useState(false);
  const [editChallengeError, setEditChallengeError] = useState(null);

  // Submission Review States
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [feedbackScore, setFeedbackScore] = useState("");
  const [feedbackComments, setFeedbackComments] = useState("");
  const [feedbackStrengths, setFeedbackStrengths] = useState("");
  const [feedbackAreasForImprovement, setFeedbackAreasForImprovement] =
    useState("");
  const [isUpdatingFeedback, setIsUpdatingFeedback] = useState(false);
  const [submissionMessage, setSubmissionMessage] = useState(null);

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState(null);

  // Search term states
  const [submissionSearchTerm, setSubmissionSearchTerm] = useState("");
  const [challengeSearchTerm, setChallengeSearchTerm] = useState("");

  const showToast = (type, text) => {
    setToastMessage({ type, text });
  };

  // --- Challenge Management Functions ---
  const fetchChallenges = useCallback(async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from("challenges")
        .select("*")
        .order("order_sequence", { ascending: true });
      if (fetchError) throw fetchError;
      setChallenges(data || []);
    } catch (err) {
      console.error("Error fetching challenges for admin:", err);
      showToast("error", `Failed to load challenges: ${err.message}`);
    }
  }, []);

  const handleNewChallengeChange = (e) => {
    const { name, value } = e.target;
    setNewChallenge((prev) => ({ ...prev, [name]: value }));
    setAddChallengeError(null);
  };

  const isAddChallengeFormValid = () => {
    const requiredFields = [
      "title",
      "description",
      "difficulty",
      "estimated_time",
      "points",
      "category",
      "order_sequence",
    ];
    return requiredFields.every((field) => {
      const value = newChallenge[field];
      if (typeof value === "string") return value.trim() !== "";
      return value !== null && value !== undefined;
    });
  };

  const handleAddChallenge = async () => {
    setAddChallengeError(null);

    if (!isAddChallengeFormValid()) {
      setAddChallengeError("Please fill in all required fields.");
      return;
    }

    setIsAddingChallenge(true);

    try {
      const challengeDataToInsert = {
        ...newChallenge,
        order_sequence: parseInt(newChallenge.order_sequence, 10),
        points: parseInt(newChallenge.points, 10),
        estimated_time: parseInt(newChallenge.estimated_time, 10),
        requirements:
          newChallenge.requirements.trim() === ""
            ? null
            : newChallenge.requirements,
        learning_objectives:
          newChallenge.learning_objectives.trim() === ""
            ? null
            : newChallenge.learning_objectives,
        assets_folder_path:
          newChallenge.assets_folder_path.trim() === ""
            ? null
            : newChallenge.assets_folder_path,
        image_url:
          newChallenge.image_url.trim() === "" ? null : newChallenge.image_url,
      };

      const { error: insertError } = await supabase
        .from("challenges")
        .insert([challengeDataToInsert])
        .select();

      if (insertError) throw insertError;

      showToast(
        "success",
        `Challenge "${newChallenge.title}" added successfully!`
      );
      setNewChallenge({
        title: "",
        description: "",
        order_sequence: "",
        estimated_time: "",
        points: "",
        difficulty: "beginner",
        category: "UI/UX Design",
        image_url: "",
        requirements: "",
        learning_objectives: "",
        assets_folder_path: "",
      });
      fetchChallenges();
    } catch (err) {
      console.error("Error adding challenge:", err);
      setAddChallengeError(`Failed to add challenge: ${err.message}`);
    } finally {
      setIsAddingChallenge(false);
    }
  };

  const handleEditChallengeClick = (challenge) => {
    setSelectedChallengeToEdit(challenge);
    setEditChallengeError(null);
  };

  const handleEditChallengeChange = (e) => {
    const { name, value } = e.target;
    setSelectedChallengeToEdit((prev) => ({ ...prev, [name]: value }));
    setEditChallengeError(null);
  };

  const isEditChallengeFormValid = () => {
    if (!selectedChallengeToEdit) return false;
    const requiredFields = [
      "title",
      "description",
      "difficulty",
      "estimated_time",
      "points",
      "category",
      "order_sequence",
    ];
    return requiredFields.every((field) => {
      const value = selectedChallengeToEdit[field];
      if (typeof value === "string") return value.trim() !== "";
      return value !== null && value !== undefined;
    });
  };

  const handleUpdateChallenge = async () => {
    if (!selectedChallengeToEdit) return;

    setEditChallengeError(null);
    if (!isEditChallengeFormValid()) {
      setEditChallengeError("Please fill in all required fields.");
      return;
    }

    setIsUpdatingChallenge(true);
    try {
      const challengeDataToUpdate = {
        ...selectedChallengeToEdit,
        order_sequence: parseInt(selectedChallengeToEdit.order_sequence, 10),
        points: parseInt(selectedChallengeToEdit.points, 10),
        estimated_time: parseInt(selectedChallengeToEdit.estimated_time, 10),
        requirements:
          (selectedChallengeToEdit.requirements || "").trim() === ""
            ? null
            : selectedChallengeToEdit.requirements,
        learning_objectives:
          (selectedChallengeToEdit.learning_objectives || "").trim() === ""
            ? null
            : selectedChallengeToEdit.learning_objectives,
        assets_folder_path:
          (selectedChallengeToEdit.assets_folder_path || "").trim() === ""
            ? null
            : selectedChallengeToEdit.assets_folder_path,
        image_url:
          (selectedChallengeToEdit.image_url || "").trim() === ""
            ? null
            : selectedChallengeToEdit.image_url,
      };

      const { error: updateError } = await supabase
        .from("challenges")
        .update(challengeDataToUpdate)
        .eq("id", selectedChallengeToEdit.id);

      if (updateError) throw updateError;

      showToast(
        "success",
        `Challenge "${selectedChallengeToEdit.title}" updated successfully!`
      );
      setSelectedChallengeToEdit(null);
      fetchChallenges();
    } catch (err) {
      console.error("Error updating challenge:", err);
      setEditChallengeError(`Failed to update challenge: ${err.message}`);
    } finally {
      setIsUpdatingChallenge(false);
    }
  };

  // --- Submission Review Functions ---
  const fetchSubmissions = useCallback(async () => {
    try {
      const { data: submissionsData, error: submissionsError } = await supabase
        .from("submissions")
        .select(
          `id, user_id, challenge_id, submission_number, description, submitted_at, status, file_url, score, challenges (title)`
        )
        .order("submitted_at", { ascending: false });

      if (submissionsError) throw submissionsError;

      const userIds = new Set(
        submissionsData.map((s) => s.user_id).filter(Boolean)
      );
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", Array.from(userIds));
      if (profilesError)
        console.warn("Error fetching profiles:", profilesError.message);

      const { data: feedbackData, error: feedbackError } = await supabase
        .from("feedback")
        .select("*");
      if (feedbackError)
        console.warn("Error fetching feedback:", feedbackError.message);

      const submissionsWithDetails = submissionsData.map((submission) => {
        const profile = profilesData?.find((p) => p.id === submission.user_id);
        const relatedFeedback = feedbackData?.find(
          (f) => f.submission_id === submission.id
        );

        const feedback = relatedFeedback
          ? {
              id: relatedFeedback.id,
              score: relatedFeedback.score,
              comments: relatedFeedback.comments || "",
              strengths: relatedFeedback.strengths || "",
              areas_for_improvement:
                relatedFeedback.areas_for_improvement || "",
              reviewed_at: relatedFeedback.reviewed_at,
              reviewer_id: relatedFeedback.reviewer_id,
            }
          : {
              id: null,
              score: null,
              comments: "",
              strengths: "",
              areas_for_improvement: "",
              reviewed_at: null,
              reviewer_id: null,
            };

        const displayScore = feedback.score ?? submission.score;
        const displayStatus =
          feedback.score !== null && feedback.score !== undefined
            ? "reviewed"
            : submission.status;

        return {
          ...submission,
          profiles: profile ? { full_name: profile.full_name } : null,
          score: displayScore,
          status: displayStatus,
          feedback_data: feedback,
        };
      });
      setSubmissions(submissionsWithDetails);
    } catch (err) {
      console.error("Error in fetchSubmissions:", err);
      showToast("error", `Failed to load submissions: ${err.message}`);
      setSubmissions([]);
    }
  }, []);

  useEffect(() => {
    const checkAdminStatus = async () => {
      if (!user || !user.id) {
        setIsAdmin(false);
        setLoading(false);
        setError("User not logged in.");
        return;
      }
      try {
        const { data, error: profileError } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("id", user.id)
          .single();

        if (profileError) throw profileError;

        if (data && data.is_admin) {
          setIsAdmin(true);
          await Promise.all([fetchChallenges(), fetchSubmissions()]);
        } else {
          setIsAdmin(false);
          setError("Access Denied: You are not an administrator.");
        }
      } catch (err) {
        console.error("Error checking admin status:", err);
        setError(err.message || "Failed to verify admin status.");
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    };
    checkAdminStatus();
  }, [user, fetchChallenges, fetchSubmissions]);

  const handleSelectSubmission = (submission) => {
    setSelectedSubmission(submission);
    setFeedbackScore(submission.feedback_data?.score ?? submission.score ?? "");
    setFeedbackComments(submission.feedback_data?.comments || "");
    setFeedbackStrengths(submission.feedback_data?.strengths || "");
    setFeedbackAreasForImprovement(
      submission.feedback_data?.areas_for_improvement || ""
    );
    setSubmissionMessage(null);
  };

  const handleUpdateFeedback = async () => {
    if (!selectedSubmission || !user || !user.id) return;

    setIsUpdatingFeedback(true);
    setSubmissionMessage(null);
    try {
      const parsedScore = feedbackScore === "" ? null : parseInt(feedbackScore);
      if (parsedScore < 0 || parsedScore > 100) {
        setSubmissionMessage({
          type: "error",
          text: "Score must be between 0 and 100.",
        });
        setIsUpdatingFeedback(false);
        return;
      }
      const newStatus = parsedScore !== null ? "reviewed" : "pending";

      const { error: updateSubmissionError } = await supabase
        .from("submissions")
        .update({ score: parsedScore, status: newStatus })
        .eq("id", selectedSubmission.id);
      if (updateSubmissionError) throw updateSubmissionError;

      const feedbackRecord = {
        submission_id: selectedSubmission.id,
        reviewer_id: user.id,
        score: parsedScore,
        comments: feedbackComments,
        strengths: feedbackStrengths,
        areas_for_improvement: feedbackAreasForImprovement,
        reviewed_at: new Date().toISOString(),
      };

      if (
        selectedSubmission.feedback_data &&
        selectedSubmission.feedback_data.id
      ) {
        const { error: updateFeedbackError } = await supabase
          .from("feedback")
          .update(feedbackRecord)
          .eq("id", selectedSubmission.feedback_data.id);
        if (updateFeedbackError) throw updateFeedbackError;
      } else {
        const { error: insertFeedbackError } = await supabase
          .from("feedback")
          .insert([feedbackRecord]);
        if (insertFeedbackError) throw insertFeedbackError;
      }

      showToast("success", "Feedback updated successfully!");
      setSelectedSubmission(null);
      fetchSubmissions();
    } catch (err) {
      console.error("Error updating feedback:", err);
      setSubmissionMessage({
        type: "error",
        text: `Failed to update feedback: ${err.message}`,
      });
    } finally {
      setIsUpdatingFeedback(false);
    }
  };

  const filteredSubmissions = submissions.filter((submission) => {
    const searchTerm = submissionSearchTerm.toLowerCase();
    const challengeTitle = submission.challenges?.title?.toLowerCase() || "";
    const userName = submission.profiles?.full_name?.toLowerCase() || "";
    return challengeTitle.includes(searchTerm) || userName.includes(searchTerm);
  });

  const filteredChallenges = challenges.filter((challenge) => {
    const searchTerm = challengeSearchTerm.toLowerCase();
    const challengeTitle = challenge.title.toLowerCase();
    const challengeDesc = challenge.description.toLowerCase();
    return (
      challengeTitle.includes(searchTerm) || challengeDesc.includes(searchTerm)
    );
  });

  const styles = {
    container: {
      minHeight: "100vh",
      width: "100%",
      background: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
      fontFamily:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: "20px",
      boxSizing: "border-box",
      overflowY: "auto",
    },
    header: {
      background: "rgba(255, 255, 255, 0.95)",
      backdropFilter: "blur(20px)",
      borderRadius: "15px",
      padding: "20px 30px",
      margin: "0 auto 30px auto",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      boxShadow: "0 10px 30px rgba(0, 0, 0, 0.1)",
      maxWidth: "1200px",
    },
    title: { fontSize: "2rem", fontWeight: "700", color: "#2d3748", margin: 0 },
    backButton: {
      background: "linear-gradient(135deg, #667eea, #764ba2)",
      color: "white",
      border: "none",
      padding: "12px 24px",
      fontSize: "0.95rem",
      fontWeight: "600",
      borderRadius: "8px",
      cursor: "pointer",
      transition: "all 0.3s ease",
    },
    section: {
      background: "rgba(255, 255, 255, 0.95)",
      backdropFilter: "blur(20px)",
      borderRadius: "15px",
      padding: "30px",
      boxShadow: "0 15px 35px rgba(0, 0, 0, 0.1)",
      border: "1px solid rgba(255, 255, 255, 0.3)",
      width: "100%",
      maxWidth: "1200px",
      margin: "0 auto 30px auto",
      textAlign: "left",
    },
    sectionTitle: {
      fontSize: "1.8rem",
      fontWeight: "700",
      color: "#2d3748",
      marginBottom: "20px",
      background: "linear-gradient(90deg, #f093fb, #f5576c)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
    },
    form: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
      gap: "20px",
    },
    formGroup: { display: "flex", flexDirection: "column" },
    label: {
      marginBottom: "8px",
      fontWeight: "600",
      color: "#555",
      fontSize: "0.95rem",
    },
    input: {
      padding: "12px",
      border: "1px solid #ddd",
      borderRadius: "8px",
      fontSize: "1rem",
      color: "#333",
      outline: "none",
      transition: "border-color 0.3s ease, box-shadow 0.3s ease",
      boxSizing: "border-box",
    },
    textarea: {
      padding: "12px",
      border: "1px solid #ddd",
      borderRadius: "8px",
      fontSize: "1rem",
      color: "#333",
      minHeight: "100px",
      resize: "vertical",
      boxSizing: "border-box",
    },
    select: {
      padding: "12px",
      border: "1px solid #ddd",
      borderRadius: "8px",
      fontSize: "1rem",
      color: "#333",
      backgroundColor: "white",
      outline: "none",
      boxSizing: "border-box",
    },
    button: {
      background: "linear-gradient(135deg, #667eea, #764ba2)",
      color: "white",
      border: "none",
      padding: "12px 25px",
      fontSize: "1rem",
      fontWeight: "600",
      borderRadius: "8px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: "0 5px 15px rgba(0, 0, 0, 0.1)",
      marginTop: "20px",
    },
    buttonDisabled: { opacity: 0.6, cursor: "not-allowed", boxShadow: "none" },
    table: {
      width: "100%",
      borderCollapse: "separate",
      borderSpacing: "0 10px",
      marginTop: "20px",
    },
    th: {
      textAlign: "left",
      padding: "12px",
      borderBottom: "1px solid #e2e8f0",
      color: "#4a5568",
      fontWeight: "600",
      fontSize: "0.9rem",
    },
    td: {
      padding: "12px",
      borderBottom: "1px solid #e2e8f0",
      color: "#2d3748",
      fontSize: "0.9rem",
    },
    tr: {
      borderRadius: "8px",
      overflow: "hidden",
      boxShadow: "0 2px 5px rgba(0,0,0,0.05)",
    },
    reviewButton: {
      background: "linear-gradient(135deg, #48bb78, #38a169)",
      color: "white",
      border: "none",
      padding: "8px 15px",
      fontSize: "0.85rem",
      fontWeight: "600",
      borderRadius: "6px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: "0 3px 10px rgba(0, 0, 0, 0.1)",
    },
    viewButton: {
      background: "linear-gradient(135deg, #4299e1, #3182ce)",
      color: "white",
      border: "none",
      padding: "8px 15px",
      fontSize: "0.85rem",
      fontWeight: "600",
      borderRadius: "6px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: "0 3px 10px rgba(0, 0, 0, 0.1)",
      marginLeft: "10px",
    },
    modalOverlay: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: "rgba(0, 0, 0, 0.7)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 1000,
    },
    modalContent: {
      background: "white",
      padding: "30px",
      borderRadius: "15px",
      maxWidth: "600px",
      width: "90%",
      boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)",
      textAlign: "left",
      maxHeight: "90vh",
      overflowY: "auto",
      position: "relative",
    },
    closeButton: {
      position: "absolute",
      top: "15px",
      right: "15px",
      background: "none",
      border: "none",
      fontSize: "1.5rem",
      cursor: "pointer",
      color: "#2d3748",
    },
    modalTitle: {
      fontSize: "1.8rem",
      fontWeight: "700",
      color: "#2d3748",
      marginBottom: "20px",
    },
    modalDetail: { marginBottom: "10px", color: "#4a5568", fontSize: "1rem" },
    modalLink: {
      color: "#3182ce",
      textDecoration: "underline",
      wordBreak: "break-all",
    },
    feedbackFormGroup: { marginBottom: "15px" },
    feedbackInput: {
      width: "100%",
      padding: "10px",
      border: "1px solid #ddd",
      borderRadius: "5px",
      fontSize: "1rem",
    },
    feedbackTextarea: {
      width: "100%",
      padding: "10px",
      border: "1px solid #ddd",
      borderRadius: "5px",
      fontSize: "1rem",
      minHeight: "80px",
      resize: "vertical",
      boxSizing: "border-box",
    },
    updateFeedbackButton: {
      background: "linear-gradient(135deg, #48bb78, #38a169)",
      color: "white",
      border: "none",
      padding: "10px 20px",
      fontSize: "1rem",
      fontWeight: "600",
      borderRadius: "8px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: "0 5px 15px rgba(0, 0, 0, 0.1)",
      marginTop: "15px",
    },
    modalFeedbackTitle: {
      fontSize: "1.2rem",
      fontWeight: "700",
      color: "#2d3748",
      marginTop: "20px",
      marginBottom: "15px",
      background: "linear-gradient(90deg, #f093fb, #f5576c)",
      WebkitBackgroundClip: "text",
      WebkitTextFillColor: "transparent",
    },
    searchBar: {
      width: "100%",
      padding: "12px",
      border: "1px solid #e2e8f0",
      borderRadius: "8px",
      fontSize: "1rem",
      marginBottom: "20px",
      boxShadow: "inset 0 1px 3px rgba(0,0,0,0.08)",
      backgroundColor: "white",
      color: "#4a5568",
    },
    editButton: {
      background: "linear-gradient(135deg, #ffbe0b, #fb5607)",
      color: "white",
      border: "none",
      padding: "8px 15px",
      fontSize: "0.85rem",
      fontWeight: "600",
      borderRadius: "6px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: "0 3px 10px rgba(0, 0, 0, 0.1)",
    },
    cancelButton: {
      background: "linear-gradient(135deg, #a0aec0, #718096)",
      color: "white",
      border: "none",
      padding: "12px 25px",
      fontSize: "1rem",
      fontWeight: "600",
      borderRadius: "8px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: "0 5px 15px rgba(0, 0, 0, 0.1)",
      marginTop: "20px",
    },
  };

  if (loading)
    return (
      <div style={styles.container}>
        <Message type="info">Verifying admin status...</Message>
      </div>
    );
  if (error)
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.title}>Admin Dashboard</h1>
          <button style={styles.backButton} onClick={onBack}>
            ← Back
          </button>
        </div>
        <Message type="error">
          <h3>Error: {error}</h3>
          <p>Please ensure you are logged in with an administrator account.</p>
        </Message>
      </div>
    );
  if (!isAdmin)
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.title}>Admin Dashboard</h1>
          <button style={styles.backButton} onClick={onBack}>
            ← Back
          </button>
        </div>
        <Message type="error">
          <h3>Access Denied</h3>
          <p>You do not have administrative privileges to view this page.</p>
        </Message>
      </div>
    );

  return (
    <div style={styles.container}>
      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
      <div style={styles.header}>
        <h1 style={styles.title}>Admin Dashboard</h1>
        <button style={styles.backButton} onClick={onBack}>
          ← Back
        </button>
      </div>

      {/* Challenge Management Section */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Add New Challenge</h2>
        {addChallengeError && (
          <Message type="error">{addChallengeError}</Message>
        )}
        <div style={styles.form}>
          {/* Form Groups for new challenge */}
          <div style={styles.formGroup}>
            <label htmlFor="challengeTitle" style={styles.label}>
              Title <span style={{ color: "red" }}>*</span>
            </label>
            <input
              type="text"
              id="challengeTitle"
              name="title"
              value={newChallenge.title}
              onChange={handleNewChallengeChange}
              style={styles.input}
              placeholder="Challenge Title"
            />
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="challengeDesc" style={styles.label}>
              Description <span style={{ color: "red" }}>*</span>
            </label>
            <textarea
              id="challengeDesc"
              name="description"
              value={newChallenge.description}
              onChange={handleNewChallengeChange}
              style={styles.textarea}
              placeholder="Detailed description"
            ></textarea>
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="orderSequence" style={styles.label}>
              Order Sequence <span style={{ color: "red" }}>*</span>
            </label>
            <input
              type="number"
              id="orderSequence"
              name="order_sequence"
              value={newChallenge.order_sequence}
              onChange={handleNewChallengeChange}
              style={styles.input}
              placeholder="e.g., 1, 2, 3"
            />
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="estimatedTime" style={styles.label}>
              Estimated Time (mins) <span style={{ color: "red" }}>*</span>
            </label>
            <input
              type="number"
              id="estimatedTime"
              name="estimated_time"
              value={newChallenge.estimated_time}
              onChange={handleNewChallengeChange}
              style={styles.input}
              placeholder="e.g., 60"
            />
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="points" style={styles.label}>
              Points <span style={{ color: "red" }}>*</span>
            </label>
            <input
              type="number"
              id="points"
              name="points"
              value={newChallenge.points}
              onChange={handleNewChallengeChange}
              style={styles.input}
              placeholder="e.g., 100"
            />
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="difficulty" style={styles.label}>
              Difficulty <span style={{ color: "red" }}>*</span>
            </label>
            <select
              id="difficulty"
              name="difficulty"
              value={newChallenge.difficulty}
              onChange={handleNewChallengeChange}
              style={styles.select}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="category" style={styles.label}>
              Category <span style={{ color: "red" }}>*</span>
            </label>
            <select
              id="category"
              name="category"
              value={newChallenge.category}
              onChange={handleNewChallengeChange}
              style={styles.select}
            >
              <option value="UI/UX Design">UI/UX Design</option>
              <option value="Graphic Design">Graphic Design</option>
              <option value="Illustration">Illustration</option>
              <option value="Web Design">Web Design</option>
              <option value="Product Design">Product Design</option>
              <option value="Branding">Branding</option>
            </select>
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="imageUrl" style={styles.label}>
              Sample Image URL
            </label>
            <input
              type="text"
              id="imageUrl"
              name="image_url"
              value={newChallenge.image_url}
              onChange={handleNewChallengeChange}
              style={styles.input}
              placeholder="URL for sample work image"
            />
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="requirements" style={styles.label}>
              Requirements
            </label>
            <textarea
              id="requirements"
              name="requirements"
              value={newChallenge.requirements}
              onChange={handleNewChallengeChange}
              style={styles.textarea}
              placeholder="Challenge requirements"
            ></textarea>
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="learningObjectives" style={styles.label}>
              Learning Objectives
            </label>
            <textarea
              id="learningObjectives"
              name="learning_objectives"
              value={newChallenge.learning_objectives}
              onChange={handleNewChallengeChange}
              style={styles.textarea}
              placeholder="What users will learn"
            ></textarea>
          </div>
          <div style={styles.formGroup}>
            <label htmlFor="assetsPath" style={styles.label}>
              Assets Folder Path
            </label>
            <input
              type="text"
              id="assetsPath"
              name="assets_folder_path"
              value={newChallenge.assets_folder_path}
              onChange={handleNewChallengeChange}
              style={styles.input}
              placeholder="e.g., challenges/challenge-1-assets"
            />
          </div>
        </div>
        <button
          style={{
            ...styles.button,
            ...(isAddingChallenge || !isAddChallengeFormValid()
              ? styles.buttonDisabled
              : {}),
          }}
          onClick={handleAddChallenge}
          disabled={isAddingChallenge || !isAddChallengeFormValid()}
        >
          {isAddingChallenge ? "Adding..." : "Add New Challenge"}
        </button>

        <h3 style={{ ...styles.sectionTitle, marginTop: "40px" }}>
          Existing Challenges
        </h3>
        <input
          type="text"
          placeholder="Search challenges..."
          value={challengeSearchTerm}
          onChange={(e) => setChallengeSearchTerm(e.target.value)}
          style={styles.searchBar}
        />
        {filteredChallenges.length === 0 ? (
          <Message type="info">No challenges found.</Message>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Order</th>
                <th style={styles.th}>Title</th>
                <th style={styles.th}>Difficulty</th>
                <th style={styles.th}>Points</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredChallenges.map((challenge) => (
                <tr key={challenge.id} style={styles.tr}>
                  <td style={styles.td}>{challenge.order_sequence}</td>
                  <td style={styles.td}>{challenge.title}</td>
                  <td style={styles.td}>{challenge.difficulty}</td>
                  <td style={styles.td}>{challenge.points}</td>
                  <td style={styles.td}>
                    <button
                      style={styles.editButton}
                      onClick={() => handleEditChallengeClick(challenge)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Submission Review Section */}
      <div style={styles.section}>
        <h2 style={styles.sectionTitle}>Review Submissions</h2>
        <input
          type="text"
          placeholder="Search submissions by challenge or user..."
          value={submissionSearchTerm}
          onChange={(e) => setSubmissionSearchTerm(e.target.value)}
          style={styles.searchBar}
        />
        {filteredSubmissions.length === 0 ? (
          <Message type="info">No submissions to review yet.</Message>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={styles.th}>Challenge</th>
                <th style={styles.th}>User</th>
                <th style={styles.th}>Submitted At</th>
                <th style={styles.th}>Status</th>
                <th style={styles.th}>Score</th>
                <th style={styles.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubmissions.map((submission) => (
                <tr key={submission.id} style={styles.tr}>
                  <td style={styles.td}>
                    {submission.challenges?.title || "N/A"}
                  </td>
                  <td style={styles.td}>
                    {submission.profiles?.full_name || "N/A"}
                  </td>
                  <td style={styles.td}>
                    {new Date(submission.submitted_at).toLocaleString()}
                  </td>
                  <td style={styles.td}>{submission.status}</td>
                  <td style={styles.td}>
                    {submission.score !== null && submission.score !== undefined
                      ? `${submission.score}/100`
                      : "Not reviewed"}
                  </td>
                  <td style={styles.td}>
                    <button
                      style={styles.viewButton}
                      onClick={() => handleSelectSubmission(submission)}
                    >
                      View/Grade
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Submission Detail Modal */}
      {selectedSubmission && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <button
              style={styles.closeButton}
              onClick={() => setSelectedSubmission(null)}
            >
              ×
            </button>
            <h3 style={styles.modalTitle}>Submission Details</h3>
            {submissionMessage && (
              <Message type={submissionMessage.type}>
                {submissionMessage.text}
              </Message>
            )}
            <p style={styles.modalDetail}>
              <strong>Challenge:</strong>{" "}
              {selectedSubmission.challenges?.title || "N/A"}
            </p>
            <p style={styles.modalDetail}>
              <strong>User:</strong>{" "}
              {selectedSubmission.profiles?.full_name || "N/A"}
            </p>
            <p style={styles.modalDetail}>
              <strong>Submitted At:</strong>{" "}
              {new Date(selectedSubmission.submitted_at).toLocaleString()}
            </p>
            <p style={styles.modalDetail}>
              <strong>Description:</strong> {selectedSubmission.description}
            </p>
            <p style={styles.modalDetail}>
              <strong>File:</strong>{" "}
              <a
                href={selectedSubmission.file_url}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.modalLink}
              >
                {selectedSubmission.file_url.split("/").pop()}
              </a>
            </p>

            <h4 style={styles.modalFeedbackTitle}>Provide Feedback</h4>
            <div style={styles.feedbackFormGroup}>
              <label htmlFor="feedbackScore" style={styles.label}>
                Score (0-100)
              </label>
              <input
                type="number"
                id="feedbackScore"
                min="0"
                max="100"
                value={feedbackScore}
                onChange={(e) => setFeedbackScore(e.target.value)}
                style={styles.feedbackInput}
                placeholder="Enter score"
              />
            </div>
            <div style={styles.feedbackFormGroup}>
              <label htmlFor="feedbackComments" style={styles.label}>
                Comments
              </label>
              <textarea
                id="feedbackComments"
                value={feedbackComments}
                onChange={(e) => setFeedbackComments(e.target.value)}
                style={styles.feedbackTextarea}
                placeholder="Provide detailed comments here..."
              ></textarea>
            </div>
            <div style={styles.feedbackFormGroup}>
              <label htmlFor="feedbackStrengths" style={styles.label}>
                Strengths
              </label>
              <textarea
                id="feedbackStrengths"
                value={feedbackStrengths}
                onChange={(e) => setFeedbackStrengths(e.target.value)}
                style={styles.feedbackTextarea}
                placeholder="What did the user do well?"
              ></textarea>
            </div>
            <div style={styles.feedbackFormGroup}>
              <label htmlFor="feedbackAreasForImprovement" style={styles.label}>
                Areas for Improvement
              </label>
              <textarea
                id="feedbackAreasForImprovement"
                value={feedbackAreasForImprovement}
                onChange={(e) => setFeedbackAreasForImprovement(e.target.value)}
                style={styles.feedbackTextarea}
                placeholder="What areas can the user improve on?"
              ></textarea>
            </div>
            <button
              style={
                isUpdatingFeedback
                  ? { ...styles.updateFeedbackButton, ...styles.buttonDisabled }
                  : styles.updateFeedbackButton
              }
              onClick={handleUpdateFeedback}
              disabled={isUpdatingFeedback}
            >
              {isUpdatingFeedback ? "Updating..." : "Update Feedback & Score"}
            </button>
          </div>
        </div>
      )}

      {/* Edit Challenge Modal */}
      {selectedChallengeToEdit && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <button
              style={styles.closeButton}
              onClick={() => setSelectedChallengeToEdit(null)}
            >
              ×
            </button>
            <h3 style={styles.modalTitle}>Edit Challenge</h3>
            {editChallengeError && (
              <Message type="error">{editChallengeError}</Message>
            )}
            <div style={styles.form}>
              {/* Form Groups for editing challenge */}
              <div style={styles.formGroup}>
                <label htmlFor="editChallengeTitle" style={styles.label}>
                  Title <span style={{ color: "red" }}>*</span>
                </label>
                <input
                  type="text"
                  id="editChallengeTitle"
                  name="title"
                  value={selectedChallengeToEdit.title}
                  onChange={handleEditChallengeChange}
                  style={styles.input}
                />
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editChallengeDesc" style={styles.label}>
                  Description <span style={{ color: "red" }}>*</span>
                </label>
                <textarea
                  id="editChallengeDesc"
                  name="description"
                  value={selectedChallengeToEdit.description}
                  onChange={handleEditChallengeChange}
                  style={styles.textarea}
                ></textarea>
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editOrderSequence" style={styles.label}>
                  Order Sequence <span style={{ color: "red" }}>*</span>
                </label>
                <input
                  type="number"
                  id="editOrderSequence"
                  name="order_sequence"
                  value={selectedChallengeToEdit.order_sequence}
                  onChange={handleEditChallengeChange}
                  style={styles.input}
                />
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editEstimatedTime" style={styles.label}>
                  Estimated Time (mins) <span style={{ color: "red" }}>*</span>
                </label>
                <input
                  type="number"
                  id="editEstimatedTime"
                  name="estimated_time"
                  value={selectedChallengeToEdit.estimated_time}
                  onChange={handleEditChallengeChange}
                  style={styles.input}
                />
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editPoints" style={styles.label}>
                  Points <span style={{ color: "red" }}>*</span>
                </label>
                <input
                  type="number"
                  id="editPoints"
                  name="points"
                  value={selectedChallengeToEdit.points}
                  onChange={handleEditChallengeChange}
                  style={styles.input}
                />
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editDifficulty" style={styles.label}>
                  Difficulty <span style={{ color: "red" }}>*</span>
                </label>
                <select
                  id="editDifficulty"
                  name="difficulty"
                  value={selectedChallengeToEdit.difficulty}
                  onChange={handleEditChallengeChange}
                  style={styles.select}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editCategory" style={styles.label}>
                  Category <span style={{ color: "red" }}>*</span>
                </label>
                <select
                  id="editCategory"
                  name="category"
                  value={selectedChallengeToEdit.category}
                  onChange={handleEditChallengeChange}
                  style={styles.select}
                >
                  <option value="UI/UX Design">UI/UX Design</option>
                  <option value="Graphic Design">Graphic Design</option>
                  <option value="Illustration">Illustration</option>
                  <option value="Web Design">Web Design</option>
                  <option value="Product Design">Product Design</option>
                  <option value="Branding">Branding</option>
                </select>
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editImageUrl" style={styles.label}>
                  Sample Image URL
                </label>
                <input
                  type="text"
                  id="editImageUrl"
                  name="image_url"
                  value={selectedChallengeToEdit.image_url || ""}
                  onChange={handleEditChallengeChange}
                  style={styles.input}
                />
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editRequirements" style={styles.label}>
                  Requirements
                </label>
                <textarea
                  id="editRequirements"
                  name="requirements"
                  value={selectedChallengeToEdit.requirements || ""}
                  onChange={handleEditChallengeChange}
                  style={styles.textarea}
                ></textarea>
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editLearningObjectives" style={styles.label}>
                  Learning Objectives
                </label>
                <textarea
                  id="editLearningObjectives"
                  name="learning_objectives"
                  value={selectedChallengeToEdit.learning_objectives || ""}
                  onChange={handleEditChallengeChange}
                  style={styles.textarea}
                ></textarea>
              </div>
              <div style={styles.formGroup}>
                <label htmlFor="editAssetsPath" style={styles.label}>
                  Assets Folder Path
                </label>
                <input
                  type="text"
                  id="editAssetsPath"
                  name="assets_folder_path"
                  value={selectedChallengeToEdit.assets_folder_path || ""}
                  onChange={handleEditChallengeChange}
                  style={styles.input}
                />
              </div>
            </div>
            <button
              style={{
                ...styles.button,
                ...(isUpdatingChallenge || !isEditChallengeFormValid()
                  ? styles.buttonDisabled
                  : {}),
              }}
              onClick={handleUpdateChallenge}
              disabled={isUpdatingChallenge || !isEditChallengeFormValid()}
            >
              {isUpdatingChallenge ? "Updating..." : "Update Challenge"}
            </button>
            <button
              style={{
                ...styles.cancelButton,
                marginLeft: "10px",
                ...(isUpdatingChallenge ? styles.buttonDisabled : {}),
              }}
              onClick={() => setSelectedChallengeToEdit(null)}
              disabled={isUpdatingChallenge}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardPage;
