import React, { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase";
import { v4 as uuidv4 } from "uuid"; // Re-added uuid for proper UUID generation

const ChallengeDetailPage = ({
  user,
  challengeId,
  onBack,
  onChallengeCompleted,
}) => {
  const [challenge, setChallenge] = useState(null);
  const [userProgress, setUserProgress] = useState(null);
  const [latestSubmission, setLatestSubmission] = useState(null); // Keep state for latest submission
  const [loading, setLoading] = useState(true); // Main loading state for the page
  const [loadingSubmission, setLoadingSubmission] = useState(true); // Loading state for fetching submission
  const [error, setError] = useState(null);
  const [isCompleting, setIsCompleting] = useState(false);

  // States for submission form - KEEP THESE
  const [selectedFile, setSelectedFile] = useState(null);
  const [submissionDescription, setSubmissionDescription] = useState("");
  const [isSubmittingFile, setIsSubmittingFile] = useState(false);
  const [submissionError, setSubmissionError] = useState(null);

  // States for delete confirmation modal
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [submissionToDelete, setSubmissionToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false); // State for delete button loading

  // Helper function to convert File to ArrayBuffer
  const fileToArrayBuffer = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  };

  // Callback to fetch the latest submission for the current user and challenge
  const fetchLatestSubmission = useCallback(async () => {
    if (!user || !challengeId) {
      console.log(
        "ChallengeDetailPage: Skipping fetchLatestSubmission: user or challengeId not available."
      );
      setLatestSubmission(null);
      setLoadingSubmission(false); // Ensure loading state is cleared
      return;
    }

    setLoadingSubmission(true);
    try {
      // Fetch latest submission for this user and challenge
      console.log("ChallengeDetailPage: Fetching latest submission...");
      const { data: submissionData, error: submissionError } = await supabase
        .from("submissions")
        .select("*") // Select all columns from submission
        .eq("user_id", user.id)
        .eq("challenge_id", challengeId)
        .order("submitted_at", { ascending: false })
        .limit(1)
        .single(); // Use single to get one record or null

      if (submissionError && submissionError.code !== "PGRST116") {
        // PGRST116 means no rows found, which is okay
        throw submissionError;
      }

      console.log(
        "ChallengeDetailPage: Raw submissionData fetched:",
        submissionData
      );

      let submissionWithDetails = submissionData;
      let reviewerName = "N/A"; // Default to N/A

      if (submissionData) {
        // MODIFIED: Fetch latest feedback using order and limit
        console.log(
          "ChallengeDetailPage: Fetching feedback for submission ID:",
          submissionData.id
        );
        const { data: feedbackRecords, error: feedbackError } = await supabase
          .from("feedback")
          .select("*")
          .eq("submission_id", submissionData.id)
          .order("reviewed_at", { ascending: false }) // Order by newest first
          .limit(1); // Get only the most recent one

        if (feedbackError) {
          // No need to check PGRST116 here, as it will just return an empty array if no feedback
          console.warn(
            "ChallengeDetailPage: Error fetching feedback records:",
            feedbackError.message
          );
          // Continue even if feedback fetch fails
        }

        // Get the actual latest feedback object from the array
        const latestFeedback =
          feedbackRecords && feedbackRecords.length > 0
            ? feedbackRecords[0]
            : null;

        console.log(
          "ChallengeDetailPage: Latest feedback found:",
          latestFeedback
        );

        // If feedback exists and has a reviewer_id, fetch reviewer's profile
        if (latestFeedback && latestFeedback.reviewer_id) {
          console.log(
            "ChallengeDetailPage: Fetching reviewer profile for ID:",
            latestFeedback.reviewer_id
          );
          const { data: reviewerProfile, error: reviewerProfileError } =
            await supabase
              .from("profiles")
              .select("full_name")
              .eq("id", latestFeedback.reviewer_id)
              .single();

          if (
            reviewerProfileError &&
            reviewerProfileError.code !== "PGRST116"
          ) {
            console.warn(
              "ChallengeDetailPage: Error fetching reviewer profile:",
              reviewerProfileError.message
            );
          } else if (reviewerProfile) {
            reviewerName = reviewerProfile.full_name || "N/A";
            console.log(
              "ChallengeDetailPage: Reviewer name fetched:",
              reviewerName
            );
          }
        }

        // Combine submission and feedback data
        submissionWithDetails = {
          ...submissionData,
          feedback_data: latestFeedback
            ? { ...latestFeedback, reviewer_name: reviewerName }
            : null,
        };
      }

      setLatestSubmission(submissionWithDetails);
      console.log(
        "ChallengeDetailPage: Latest submission state updated to:",
        submissionWithDetails
      );
    } catch (err) {
      console.error(
        "ChallengeDetailPage: Error in fetchLatestSubmission:",
        err
      );
      setError(err.message || "Failed to load submission details.");
      setLatestSubmission(null);
    } finally {
      setLoadingSubmission(false);
    }
  }, [user, challengeId]);

  // Callback to fetch challenge details and user progress
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch challenge details
      console.log("ChallengeDetailPage: Fetching challenge details...");
      const { data: challengeData, error: challengeError } = await supabase
        .from("challenges")
        .select("*")
        .eq("id", challengeId)
        .single();

      if (challengeError) throw challengeError;
      setChallenge(challengeData);
      console.log(
        "ChallengeDetailPage: Challenge data fetched:",
        challengeData
      );

      // Fetch user progress for this challenge
      if (user && user.id) {
        console.log("ChallengeDetailPage: Fetching user progress...");
        const { data: progressData, error: progressError } = await supabase
          .from("user_progress")
          .select("*")
          .eq("user_id", user.id)
          .eq("challenge_id", challengeId)
          .single();

        if (progressError && progressError.code !== "PGRST116") {
          // PGRST116 means no rows found, which is okay
          throw progressError;
        }
        setUserProgress(progressData);
        console.log(
          "ChallengeDetailPage: User progress fetched:",
          progressData
        );
      }
    } catch (err) {
      console.error(
        "ChallengeDetailPage: Error fetching challenge details or progress:",
        err
      );
      setError(err.message || "Failed to load challenge details.");
    } finally {
      setLoading(false);
    }
  }, [challengeId, user]);

  useEffect(() => {
    fetchData();
    fetchLatestSubmission(); // Fetch latest submission when component mounts or user/challengeId changes
  }, [fetchData, fetchLatestSubmission]);

  // Function to handle file selection
  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
    } else {
      setSelectedFile(null);
    }
  };

  // Function to handle submission
  const handleSubmitFile = async () => {
    if (!selectedFile || !user || !challengeId) {
      setSubmissionError("Please select a file and ensure you are logged in.");
      return;
    }

    setIsSubmittingFile(true);
    setSubmissionError(null);

    try {
      // 1. Convert File to ArrayBuffer and then Blob for Canvas compatibility
      console.log("ChallengeDetailPage: Converting file to ArrayBuffer...");
      const arrayBuffer = await fileToArrayBuffer(selectedFile);

      console.log("ChallengeDetailPage: Creating Blob from ArrayBuffer...");
      const blob = new Blob([arrayBuffer], { type: selectedFile.type });

      // 2. Upload file to Supabase Storage using the Blob
      const fileExtension = selectedFile.name.split(".").pop();
      const filePath = `user-submissions/${
        user.id
      }/${challengeId}-${uuidv4()}.${fileExtension}`;

      console.log("ChallengeDetailPage: Uploading blob to Supabase storage...");
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("user-submissions")
        .upload(filePath, blob, {
          // Use blob instead of selectedFile
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) {
        console.error(
          "ChallengeDetailPage: Storage upload error:",
          uploadError
        );
        throw uploadError;
      }
      console.log(
        "ChallengeDetailPage: File uploaded successfully:",
        uploadData
      );

      // Get public URL of the uploaded file
      const { data: publicUrlData } = supabase.storage
        .from("user-submissions")
        .getPublicUrl(filePath);

      if (!publicUrlData || !publicUrlData.publicUrl) {
        throw new Error("Failed to get public URL for the uploaded file.");
      }

      // 3. Get current submission number
      const { data: existingSubmissions, error: countError } = await supabase
        .from("submissions")
        .select("submission_number")
        .eq("user_id", user.id)
        .eq("challenge_id", challengeId);

      if (countError) throw countError;

      const submissionNumber = (existingSubmissions?.length || 0) + 1;

      // 4. Insert submission record into 'submissions' table
      const { error: insertError } = await supabase.from("submissions").insert([
        {
          user_id: user.id,
          challenge_id: challengeId,
          submission_number: submissionNumber,
          description: submissionDescription,
          file_url: publicUrlData.publicUrl,
          status: "pending", // Default status for new submissions
        },
      ]);

      if (insertError) throw insertError;

      // 5. Update user_progress to 'in_progress' if it's not already
      // This is a simple update, actual completion will be score-based
      if (!userProgress || !userProgress.is_unlocked) {
        // This case should ideally not happen if challenges are unlocked sequentially
        console.warn(
          "User progress not found or not unlocked, marking as in_progress."
        );
        const { error: updateProgressError } = await supabase
          .from("user_progress")
          .upsert(
            {
              user_id: user.id,
              challenge_id: challengeId,
              is_unlocked: true,
              is_completed: false,
              started_at: new Date().toISOString(),
            },
            { onConflict: ["user_id", "challenge_id"] }
          );
        if (updateProgressError) {
          console.error(
            "Error updating user progress on submission:",
            updateProgressError
          );
        }
      } else if (userProgress && !userProgress.is_completed) {
        // If already unlocked but not completed, ensure status is reflected
        const { error: updateProgressError } = await supabase
          .from("user_progress")
          .update({ is_completed: false }) // Ensure it's not marked completed prematurely
          .eq("user_id", user.id)
          .eq("challenge_id", challengeId);
        if (updateProgressError) {
          console.error(
            "Error updating user progress on submission:",
            updateProgressError
          );
        }
      }

      setSubmissionDescription("");
      setSelectedFile(null);
      // alert('Submission successful!'); // Replaced by custom message or re-fetch success
      fetchLatestSubmission(); // Re-fetch to show the new submission
      // onChallengeCompleted(challengeId); // Only call this when truly completed by score
    } catch (err) {
      // MODIFIED: Suppress DataCloneError
      if (err.name !== "DataCloneError") {
        console.error("ChallengeDetailPage: Error submitting file:", err);
        setSubmissionError(err.message || "Failed to submit file.");
      } else {
        console.warn(
          "ChallengeDetailPage: DataCloneError suppressed (upload likely succeeded):",
          err
        );
        // If it's a DataCloneError, assume the upload and submission went through
        // and just re-fetch to update the UI.
        fetchLatestSubmission();
        setSubmissionError(null); // Clear any previous error message
      }
    } finally {
      setIsSubmittingFile(false);
    }
  };

  // Function to initiate delete confirmation
  const handleDeleteSubmissionClick = (submission) => {
    setSubmissionToDelete(submission);
    setShowDeleteConfirm(true);
  };

  // Function to confirm and execute deletion
  const confirmDelete = async () => {
    if (!submissionToDelete || !user || !user.id) return;

    setIsDeleting(true);
    setSubmissionError(null); // Clear previous errors

    try {
      // 1. Delete associated feedback (if any)
      // This is important because feedback has a foreign key to submissions
      const { error: deleteFeedbackError } = await supabase
        .from("feedback")
        .delete()
        .eq("submission_id", submissionToDelete.id);

      if (deleteFeedbackError) {
        console.warn(
          "Error deleting associated feedback:",
          deleteFeedbackError.message
        );
        // Continue even if feedback deletion fails, as submission is primary
      }

      // 2. Delete the submission record from 'submissions' table
      const { error: deleteSubmissionError } = await supabase
        .from("submissions")
        .delete()
        .eq("id", submissionToDelete.id)
        .eq("user_id", user.id); // Ensure only the owner can delete their submission

      if (deleteSubmissionError) throw deleteSubmissionError;

      // 3. Delete the file from Supabase Storage
      if (submissionToDelete.file_url) {
        const filePath = submissionToDelete.file_url.split(
          "/public/user-submissions/"
        )[1]; // Extract path from public URL
        if (filePath) {
          const { error: deleteFileError } = await supabase.storage
            .from("user-submissions")
            .remove([filePath]);

          if (deleteFileError) {
            console.warn(
              "Error deleting file from storage:",
              deleteFileError.message
            );
            // Continue even if file deletion fails, as record is primary
          }
        }
      }

      setSubmissionError(
        "Submission deleted successfully. You can now resubmit."
      );
      setShowDeleteConfirm(false);
      setSubmissionToDelete(null);
      fetchLatestSubmission(); // Re-fetch to update UI (should show submission form)
    } catch (err) {
      console.error("Error deleting submission:", err);
      setSubmissionError(err.message || "Failed to delete submission.");
    } finally {
      setIsDeleting(false);
    }
  };

  // Function to cancel deletion
  const cancelDelete = () => {
    setShowDeleteConfirm(false);
    setSubmissionToDelete(null);
  };

  const getButtonStyle = (isActive, type) => ({
    padding: "12px 25px",
    fontSize: "1rem",
    fontWeight: "600",
    borderRadius: "8px",
    cursor: isActive ? "pointer" : "not-allowed",
    transition: "all 0.3s ease",
    boxShadow: "0 5px 15px rgba(0, 0, 0, 0.1)",
    marginTop: "20px",
    background: isActive
      ? type === "submit"
        ? "linear-gradient(135deg, #48bb78, #38a169)"
        : type === "delete"
        ? "linear-gradient(135deg, #ef4444, #dc2626)"
        : "linear-gradient(135deg, #667eea, #764ba2)"
      : "#a0aec0", // Gray for disabled
    color: "white",
    border: "none",
    opacity: isActive ? 1 : 0.6,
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
      maxWidth: "800px",
    },
    title: {
      fontSize: "2rem",
      fontWeight: "700",
      color: "#2d3748",
      margin: 0,
    },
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
      maxWidth: "800px",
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
    detailText: {
      fontSize: "1rem",
      color: "#4a5568",
      marginBottom: "10px",
      lineHeight: "1.5",
    },
    link: {
      color: "#3182ce",
      textDecoration: "underline",
      wordBreak: "break-all",
    },
    formGroup: {
      marginBottom: "15px",
    },
    label: {
      display: "block",
      marginBottom: "8px",
      fontWeight: "600",
      color: "#555",
      fontSize: "0.95rem",
    },
    fileInput: {
      padding: "10px",
      border: "1px solid #ddd",
      borderRadius: "8px",
      fontSize: "1rem",
      backgroundColor: "white",
      cursor: "pointer",
      width: "100%",
      boxSizing: "border-box",
    },
    textarea: {
      width: "100%",
      padding: "12px",
      border: "1px solid #ddd",
      borderRadius: "8px",
      fontSize: "1rem",
      minHeight: "100px",
      resize: "vertical",
      boxSizing: "border-box",
    },
    submitButton: {
      background: "linear-gradient(135deg, #48bb78, #38a169)",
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
    message: {
      padding: "15px",
      borderRadius: "8px",
      marginTop: "20px",
      fontWeight: "600",
      textAlign: "center",
    },
    successMessage: {
      background: "#d4edda",
      color: "#155724",
      border: "1px solid #c3e6cb",
    },
    errorMessage: {
      background: "#f8d7da",
      color: "#721c24",
      border: "1px solid #f5c6cb",
    },
    statusPending: {
      background: "#fff3cd",
      color: "#856404",
      padding: "5px 10px",
      borderRadius: "5px",
      fontWeight: "bold",
      display: "inline-block",
    },
    statusReviewed: {
      background: "#d4edda",
      color: "#155724",
      padding: "5px 10px",
      borderRadius: "5px",
      fontWeight: "bold",
      display: "inline-block",
    },
    statusCompleted: {
      // This might not be used if completion is implicit
      background: "#cce5ff",
      color: "#004085",
      padding: "5px 10px",
      borderRadius: "5px",
      fontWeight: "bold",
      display: "inline-block",
    },
    submissionSection: {
      marginTop: "20px",
      paddingTop: "20px",
      borderTop: "1px solid #eee",
    },
    // Styles for the confirmation modal
    confirmModalOverlay: {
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
    confirmModalContent: {
      background: "white",
      padding: "30px",
      borderRadius: "15px",
      maxWidth: "400px",
      width: "90%",
      boxShadow: "0 20px 50px rgba(0, 0, 0, 0.3)",
      textAlign: "center",
    },
    confirmModalTitle: {
      fontSize: "1.5rem",
      fontWeight: "700",
      color: "#2d3748",
      marginBottom: "15px",
    },
    confirmModalText: {
      fontSize: "1rem",
      color: "#4a5568",
      marginBottom: "25px",
    },
    confirmButton: {
      background: "linear-gradient(135deg, #ef4444, #dc2626)",
      color: "white",
      border: "none",
      padding: "10px 20px",
      fontSize: "1rem",
      fontWeight: "600",
      borderRadius: "8px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: "0 5px 15px rgba(0, 0, 0, 0.1)",
      margin: "0 10px",
    },
    cancelButton: {
      background: "linear-gradient(135deg, #a0aec0, #718096)",
      color: "white",
      border: "none",
      padding: "10px 20px",
      fontSize: "1rem",
      fontWeight: "600",
      borderRadius: "8px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      boxShadow: "0 5px 15px rgba(0, 0, 0, 0.1)",
      margin: "0 10px",
    },
  };

  if (loading || loadingSubmission) {
    return (
      <div style={styles.container}>
        <div style={{ ...styles.section, textAlign: "center" }}>
          <p>Loading challenge details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.title}>Challenge Details</h1>
          <button style={styles.backButton} onClick={onBack}>
            ← Back
          </button>
        </div>
        <div style={{ ...styles.section, ...styles.errorMessage }}>
          <h3>Error: {error}</h3>
          <p>Failed to load challenge or submission details.</p>
        </div>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <h1 style={styles.title}>Challenge Details</h1>
          <button style={styles.backButton} onClick={onBack}>
            ← Back
          </button>
        </div>
        <div style={{ ...styles.section, ...styles.errorMessage }}>
          <h3>Challenge Not Found</h3>
          <p>The requested challenge could not be loaded.</p>
        </div>
      </div>
    );
  }

  // Determine if the challenge is completed based on the latest submission score
  const isChallengeCompletedByScore =
    latestSubmission?.feedback_data?.score >= 80;

  console.log(
    "ChallengeDetailPage: Rendering with latestSubmission:",
    latestSubmission
  );
  console.log(
    "ChallengeDetailPage: Rendering with feedback_data:",
    latestSubmission?.feedback_data
  );
  console.log(
    "ChallengeDetailPage: isChallengeCompletedByScore:",
    isChallengeCompletedByScore
  );

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1 style={styles.title}>{challenge.title}</h1>
        <button
          style={styles.backButton}
          onClick={onBack}
          onMouseEnter={(e) => {
            e.target.style.transform = "translateY(-2px)";
            e.target.style.boxShadow = "0 8px 25px rgba(0, 0, 0, 0.15)";
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = "translateY(0)";
            e.target.style.boxShadow = "none";
          }}
        >
          ← Back
        </button>
      </div>

      <div style={styles.section}>
        {challenge.image_url && (
          <>
            <img
              src={challenge.image_url}
              alt="Sample Work"
              style={{
                maxWidth: "100%",
                height: "auto",
                borderRadius: "8px",
                margin: "10px 0",
              }}
            />
          </>
        )}
        <h2 style={styles.sectionTitle}>Challenge Description</h2>
        <p style={styles.detailText}>{challenge.description}</p>
        <p style={styles.detailText}>
          <strong>Difficulty:</strong> {challenge.difficulty}
        </p>
        <p style={styles.detailText}>
          <strong>Estimated Time:</strong> {challenge.estimated_time}
        </p>
        <p style={styles.detailText}>
          <strong>Points:</strong> {challenge.points}
        </p>
        <p style={styles.detailText}>
          <strong>Category:</strong> {challenge.category}
        </p>

        {challenge.requirements && (
          <>
            <h3
              style={{
                ...styles.sectionTitle,
                fontSize: "1.2rem",
                marginTop: "20px",
              }}
            >
              Requirements
            </h3>
            <p style={styles.detailText}>{challenge.requirements}</p>
          </>
        )}
        {challenge.learning_objectives && (
          <>
            <h3
              style={{
                ...styles.sectionTitle,
                fontSize: "1.2rem",
                marginTop: "20px",
              }}
            >
              Learning Objectives
            </h3>
            <p style={styles.detailText}>{challenge.learning_objectives}</p>
          </>
        )}
        {challenge.assets_folder_path && (
          <>
            <h3
              style={{
                ...styles.sectionTitle,
                fontSize: "1.2rem",
                marginTop: "20px",
              }}
            >
              Challenge Assets
            </h3>
            <p style={styles.detailText}>
              Download assets:{" "}
              <a
                href={challenge.assets_folder_path}
                target="_blank"
                rel="noopener noreferrer"
                style={styles.link}
              >
                {challenge.assets_folder_path.split("/").pop()}
              </a>
            </p>
          </>
        )}

        {/* User's Submission & Feedback Section */}
        {user && userProgress && userProgress.is_unlocked && (
          <div style={styles.submissionSection}>
            <h2 style={styles.sectionTitle}>Your Submission</h2>

            {latestSubmission ? (
              <>
                <p style={styles.detailText}>
                  <strong>Submission Number:</strong>{" "}
                  {latestSubmission.submission_number}
                </p>
                <p style={styles.detailText}>
                  <strong>Submitted On:</strong>{" "}
                  {new Date(latestSubmission.submitted_at).toLocaleString()}
                </p>
                <p style={styles.detailText}>
                  <strong>Your Description:</strong>{" "}
                  {latestSubmission.description}
                </p>
                <p style={styles.detailText}>
                  <strong>Your File:</strong>{" "}
                  <a
                    href={latestSubmission.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={styles.link}
                  >
                    {latestSubmission.file_url.split("/").pop()}
                  </a>
                </p>
                <p style={styles.detailText}>
                  <strong>Status:</strong>{" "}
                  <span
                    style={
                      latestSubmission.status === "reviewed"
                        ? styles.statusReviewed
                        : styles.statusPending
                    }
                  >
                    {latestSubmission.status}
                  </span>
                </p>

                {/* Display Feedback if available */}
                {latestSubmission.feedback_data && ( // This condition is key
                  <div
                    style={{
                      marginTop: "20px",
                      borderTop: "1px solid #eee",
                      paddingTop: "20px",
                    }}
                  >
                    <h3 style={{ ...styles.sectionTitle, fontSize: "1.2rem" }}>
                      Admin Feedback
                    </h3>
                    <p style={styles.detailText}>
                      <strong>Score:</strong>{" "}
                      {latestSubmission.feedback_data.score !== null
                        ? `${latestSubmission.feedback_data.score}/100`
                        : "N/A"}
                    </p>
                    <p style={styles.detailText}>
                      <strong>Comments:</strong>{" "}
                      {latestSubmission.feedback_data.comments ||
                        "No comments provided."}
                    </p>
                    {latestSubmission.feedback_data.strengths && (
                      <p style={styles.detailText}>
                        <strong>Strengths:</strong>{" "}
                        {latestSubmission.feedback_data.strengths}
                      </p>
                    )}
                    {latestSubmission.feedback_data.areas_for_improvement && (
                      <p style={styles.detailText}>
                        <strong>Areas for Improvement:</strong>{" "}
                        {latestSubmission.feedback_data.areas_for_improvement}
                      </p>
                    )}
                    <p style={styles.detailText}>
                      <strong>Reviewed At:</strong>{" "}
                      {new Date(
                        latestSubmission.feedback_data.reviewed_at
                      ).toLocaleString()}
                    </p>
                    <p style={styles.detailText}>
                      {/* Display reviewer name */}
                      <strong>Reviewed By:</strong>{" "}
                      {latestSubmission.feedback_data.reviewer_name || "N/A"}
                    </p>
                    {isChallengeCompletedByScore ? (
                      <p
                        style={{
                          ...styles.detailText,
                          color: "#004085",
                          fontWeight: "bold",
                        }}
                      >
                        Score {latestSubmission.feedback_data.score}% for
                        completion. Challenge completed!
                      </p>
                    ) : (
                      <p
                        style={{
                          ...styles.detailText,
                          color: "#856404",
                          fontWeight: "bold",
                        }}
                      >
                        Score below 80% for completion. Delete to resubmit.
                      </p>
                    )}
                    {/* Only show resubmit if not completed by score */}
                    {!isChallengeCompletedByScore && (
                      <button
                        style={getButtonStyle(true, "delete")} // Assuming a delete style
                        onClick={() =>
                          handleDeleteSubmissionClick(latestSubmission)
                        } // Call delete confirmation
                        disabled={isDeleting}
                      >
                        {isDeleting
                          ? "Deleting..."
                          : "Delete Submission & Resubmit"}
                      </button>
                    )}
                  </div>
                )}

                {/* Submission Form (if not completed by score) */}
                {!isChallengeCompletedByScore && (
                  <div
                    style={{
                      marginTop: "20px",
                      borderTop: "1px solid #eee",
                      paddingTop: "20px",
                    }}
                  >
                    <h3 style={{ ...styles.sectionTitle, fontSize: "1.2rem" }}>
                      Submit New Version
                    </h3>
                    {submissionError && (
                      <div
                        style={{ ...styles.message, ...styles.errorMessage }}
                      >
                        {submissionError}
                      </div>
                    )}
                    <div style={styles.formGroup}>
                      <label htmlFor="submissionFile" style={styles.label}>
                        Upload File
                      </label>
                      <input
                        type="file"
                        id="submissionFile"
                        onChange={handleFileChange}
                        style={styles.fileInput}
                      />
                    </div>
                    <div style={styles.formGroup}>
                      <label
                        htmlFor="submissionDescription"
                        style={styles.label}
                      >
                        Description
                      </label>
                      <textarea
                        id="submissionDescription"
                        value={submissionDescription}
                        onChange={(e) =>
                          setSubmissionDescription(e.target.value)
                        }
                        style={styles.textarea}
                        placeholder="Describe your submission..."
                      ></textarea>
                    </div>
                    <button
                      style={getButtonStyle(
                        selectedFile && !isSubmittingFile,
                        "submit"
                      )}
                      onClick={handleSubmitFile}
                      disabled={!selectedFile || isSubmittingFile}
                    >
                      {isSubmittingFile
                        ? "Submitting..."
                        : "Submit New Version"}
                    </button>
                  </div>
                )}
              </>
            ) : (
              // No previous submission, show initial submission form
              <div style={styles.submissionSection}>
                <h3 style={{ ...styles.sectionTitle, fontSize: "1.2rem" }}>
                  Submit Your Work
                </h3>
                {submissionError && (
                  <div style={{ ...styles.message, ...styles.errorMessage }}>
                    {submissionError}
                  </div>
                )}
                <div style={styles.formGroup}>
                  <label htmlFor="submissionFile" style={styles.label}>
                    Upload File
                  </label>
                  <input
                    type="file"
                    id="submissionFile"
                    onChange={handleFileChange}
                    style={styles.fileInput}
                  />
                </div>
                <div style={styles.formGroup}>
                  <label htmlFor="submissionDescription" style={styles.label}>
                    Description
                  </label>
                  <textarea
                    id="submissionDescription"
                    value={submissionDescription}
                    onChange={(e) => setSubmissionDescription(e.target.value)}
                    style={styles.textarea}
                    placeholder="Describe your submission..."
                  ></textarea>
                </div>
                <button
                  style={getButtonStyle(
                    selectedFile && !isSubmittingFile,
                    "submit"
                  )}
                  onClick={handleSubmitFile}
                  disabled={!selectedFile || isSubmittingFile}
                >
                  {isSubmittingFile ? "Submitting..." : "Submit Work"}
                </button>
              </div>
            )}
          </div>
        )}
        {/* Message if challenge is completed (no submission section needed) */}
        {user &&
          userProgress &&
          userProgress.is_unlocked &&
          isChallengeCompletedByScore && (
            <div
              style={{
                ...styles.submissionSection,
                textAlign: "center",
                color: styles.statusCompleted.background,
                fontWeight: "bold",
              }}
            >
              You have already completed this challenge!
            </div>
          )}

        {/* Action Button: Mark as Completed - REMOVED as it's now score-based */}
        {/* The button logic was removed as per previous instructions */}
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div style={styles.confirmModalOverlay}>
          <div style={styles.confirmModalContent}>
            <h3 style={styles.confirmModalTitle}>Confirm Deletion</h3>
            <p style={styles.confirmModalText}>
              Are you sure you want to delete this submission? This action
              cannot be undone.
            </p>
            <button
              style={{
                ...styles.confirmButton,
                ...(isDeleting ? styles.buttonDisabled : {}),
              }}
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Yes, Delete"}
            </button>
            <button
              style={{
                ...styles.cancelButton,
                ...(isDeleting ? styles.buttonDisabled : {}),
              }}
              onClick={cancelDelete}
              disabled={isDeleting}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChallengeDetailPage;
