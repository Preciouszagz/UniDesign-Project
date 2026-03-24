import React, { useState, useEffect } from "react";
import { supabase } from "../lib/supabase"; // Ensure this path is correct

const ChallengesPage = ({ user, onBack, onNavigateToChallengeDetail }) => {
  const [challenges, setChallenges] = useState([]);
  const [userProgress, setUserProgress] = useState([]);
  const [submissions, setSubmissions] = useState([]); // NEW: State for user submissions
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false); // State for button loading indicator

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        // Fetch challenges
        console.log("Fetching challenges...");
        const { data: challengesData, error: challengesError } = await supabase
          .from("challenges")
          .select("*")
          .order("order_sequence", { ascending: true });

        if (challengesError) throw challengesError;
        setChallenges(challengesData || []);
        console.log("Challenges fetched:", challengesData);

        // Fetch user progress and submissions only if user is logged in
        if (user && user.id) {
          console.log("Fetching user progress for user:", user.id);
          const { data: progressData, error: progressError } = await supabase
            .from("user_progress")
            .select("*")
            .eq("user_id", user.id);

          if (progressError && progressError.code !== "PGRST116") {
            console.warn(
              "Error fetching user progress (might not exist yet):",
              progressError.message,
            );
            setError(progressError.message);
          }
          setUserProgress(progressData || []);
          console.log("User progress fetched:", progressData);

          // NEW: Fetch user's submissions
          console.log("Fetching user submissions for user:", user.id);
          const { data: submissionsData, error: submissionsError } =
            await supabase
              .from("submissions")
              .select("*")
              .eq("user_id", user.id)
              .order("submitted_at", { ascending: false }); // Order by latest submission first

          if (submissionsError) {
            console.warn(
              "Error fetching user submissions:",
              submissionsError.message,
            );
            setError(submissionsError.message);
          }
          setSubmissions(submissionsData || []); // Set submissions state
          console.log("User submissions fetched:", submissionsData);
        } else {
          // If no user, clear progress and submissions
          setUserProgress([]);
          setSubmissions([]);
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]); // Re-run effect if user changes (e.g., after login)

  const getDifficultyColor = (difficulty) => {
    switch (difficulty?.toLowerCase()) {
      case "easy":
        return "#48bb78";
      case "medium":
        return "#ed8936";
      case "hard":
        return "#e53e3e";
      default:
        return "#4299e1";
    }
  };

  /**
   * Determines the status of a given challenge based on user progress and submissions.
   * @param {object} challenge - The challenge object.
   * @returns {object} An object containing status (e.g., 'completed', 'available', 'locked')
   * and text/color for display.
   */
  const getStatusInfo = (challenge) => {
    if (!user) {
      return { status: "locked", color: "#a0aec0", text: "Login to Start" };
    }

    // Find the latest submission for this specific challenge by the current user
    // Submissions are already ordered by 'submitted_at' descending when fetched
    const latestSubmission = submissions.find(
      (sub) => sub.challenge_id === challenge.id,
    );

    // Check if the challenge is completed based on score (80 or higher)
    const isCompletedByScore = latestSubmission && latestSubmission.score >= 80;

    if (isCompletedByScore) {
      return { status: "completed", color: "#38a169", text: "Completed" };
    }

    // Check if the challenge is currently in progress (unlocked but not completed by score)
    const isInProgress = userProgress.some(
      (p) =>
        p.challenge_id === challenge.id && p.is_unlocked && !p.is_completed,
    );
    if (isInProgress) {
      return { status: "in_progress", color: "#3182ce", text: "In Progress" };
    }

    // Determine if the previous challenge is completed by score to unlock the current one
    const previousChallenge = challenges.find(
      (c) => c.order_sequence === challenge.order_sequence - 1,
    );

    let isPreviousChallengeCompletedByScore = false;
    if (previousChallenge) {
      const latestPreviousSubmission = submissions.find(
        (sub) => sub.challenge_id === previousChallenge.id,
      );
      isPreviousChallengeCompletedByScore =
        latestPreviousSubmission && latestPreviousSubmission.score >= 80;
    } else {
      // If there's no previous challenge (it's the first challenge), it's always considered "completed" for unlocking purposes
      isPreviousChallengeCompletedByScore = true;
    }

    // If not completed and previous is completed by score, it's available
    if (isPreviousChallengeCompletedByScore) {
      return { status: "available", color: "#48bb78", text: "Start Challenge" };
    } else {
      // Otherwise, it's locked
      return { status: "locked", color: "#a0aec0", text: "Complete Previous" };
    }
  };

  const handleStartChallenge = async (challengeId) => {
    if (!user || !user.id) {
      console.warn("User not logged in. Cannot start challenge.");
      setError("Please log in to start challenges.");
      return;
    }

    setIsLoading(true);
    setError(null); // Clear any previous errors
    try {
      // Check if progress already exists (e.g., if user refreshed page while in progress)
      const existingProgress = userProgress.find(
        (p) => p.challenge_id === challengeId,
      );
      console.log("Attempting to start challenge:", challengeId);
      console.log("Existing progress for this challenge:", existingProgress);

      // If the challenge is already completed by score, just navigate
      const currentChallenge = challenges.find((c) => c.id === challengeId);
      if (currentChallenge) {
        const statusInfo = getStatusInfo(currentChallenge);
        if (statusInfo.status === "completed") {
          console.log(
            "Challenge already completed by score, navigating:",
            challengeId,
          );
          onNavigateToChallengeDetail(challengeId);
          setIsLoading(false); // Ensure loading state is reset
          return;
        }
      }

      // Upsert new progress record
      console.log(
        "Upserting user_progress for user:",
        user.id,
        "challenge:",
        challengeId,
      );
      const { data, error } = await supabase
        .from("user_progress")
        .upsert(
          {
            user_id: user.id,
            challenge_id: challengeId,
            is_unlocked: true, // Mark as unlocked
            is_completed: false, // Ensure it's not completed when starting (completion is now score-based)
            first_unlocked_at:
              existingProgress?.first_unlocked_at || new Date().toISOString(), // Preserve existing timestamp or set new one
          },
          {
            onConflict: "user_id,challenge_id", // Specify the unique constraint for upsert
            ignoreDuplicates: false, // Ensure update if exists
          },
        )
        .select(); // Use .select() to get the upserted data back

      if (error) {
        console.error("Supabase UPSERT failed:", error);
        throw error; // Throw to be caught by the outer catch block
      }

      console.log("Supabase upsert successful. Data received:", data);

      // Ensure data is an array and has at least one item
      if (data && data.length > 0) {
        const upsertedProgress = data[0];
        console.log("Local userProgress updated (replaced):", upsertedProgress);

        // Update local state to reflect the new/updated progress
        setUserProgress((prev) => {
          const existingIndex = prev.findIndex(
            (p) => p.challenge_id === challengeId,
          );
          if (existingIndex > -1) {
            const newProgress = [...prev];
            newProgress[existingIndex] = upsertedProgress; // Replace existing
            console.log("Local userProgress updated (replaced):", newProgress);
            return newProgress;
          } else {
            const updatedPrev = [...prev, upsertedProgress]; // Add new
            console.log("Local userProgress updated (added):", updatedPrev);
            return updatedPrev;
          }
        });

        // Navigate to the challenge detail page after starting
        onNavigateToChallengeDetail(challengeId);
      } else {
        console.warn(
          "Upsert returned no data, but no error. This is unexpected.",
        );
        setError("Failed to update challenge progress. Please try again.");
      }
    } catch (err) {
      console.error("Error starting challenge (caught):", err);
      setError(err.message || "Failed to start challenge.");
    } finally {
      setIsLoading(false);
    }
  };

  const styles = {
    container: {
      minHeight: "100vh",
      width: "100%",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      fontFamily:
        '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      padding: "20px",
      boxSizing: "border-box",
      overflowY: "auto", // ADDED: This is crucial for scrollability
    },

    header: {
      background: "rgba(255, 255, 255, 0.95)",
      backdropFilter: "blur(20px)",
      borderRadius: "15px",
      padding: "20px 30px",
      marginBottom: "30px",
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      boxShadow: "0 10px 30px rgba(0, 0, 0, 0.1)",
      maxWidth: "1200px",
      margin: "0 auto 30px auto",
    },

    title: {
      fontSize: "2rem",
      fontWeight: "700",
      color: "#2d3748",
      margin: 0,
    },

    subtitle: {
      fontSize: "1rem",
      color: "#718096",
      margin: "5px 0 0 0",
    },

    backButton: {
      background: "linear-gradient(135deg, #f093fb, #f5576c)",
      color: "white",
      border: "none",
      padding: "12px 24px",
      fontSize: "0.95rem",
      fontWeight: "600",
      borderRadius: "8px",
      cursor: "pointer",
      transition: "all 0.3s ease",
    },

    progressSection: {
      background: "rgba(255, 255, 255, 0.95)",
      backdropFilter: "blur(20px)",
      borderRadius: "15px",
      padding: "25px",
      marginBottom: "30px",
      boxShadow: "0 10px 30px rgba(0, 0, 0, 0.1)",
      maxWidth: "1200px",
      margin: "0 auto 30px auto",
    },

    progressTitle: {
      fontSize: "1.2rem",
      fontWeight: "600",
      color: "#2d3748",
      marginBottom: "15px",
    },

    progressBar: {
      width: "100%",
      height: "12px",
      backgroundColor: "#e2e8f0",
      borderRadius: "6px",
      overflow: "hidden",
    },

    progressFill: {
      height: "100%",
      background: "linear-gradient(90deg, #48bb78, #38a169)",
      borderRadius: "6px",
      transition: "width 0.3s ease",
    },

    challengesGrid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(350px, 1fr))",
      gap: "25px",
      maxWidth: "1200px",
      margin: "0 auto",
    },

    challengeCard: {
      background: "rgba(255, 255, 255, 0.95)",
      backdropFilter: "blur(20px)",
      borderRadius: "15px",
      padding: "25px",
      boxShadow: "0 15px 35px rgba(0, 0, 0, 0.1)",
      border: "1px solid rgba(255, 255, 255, 0.3)",
      transition: "all 0.3s ease",
      position: "relative",
      overflow: "hidden",
    },

    challengeHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "flex-start",
      marginBottom: "15px",
    },

    challengeTitle: {
      fontSize: "1.4rem",
      fontWeight: "700",
      color: "#2d3748",
      margin: 0,
      flex: 1,
    },

    challengeDescription: {
      color: "#4a5568",
      lineHeight: "1.6",
      marginBottom: "20px",
    },

    challengeMeta: {
      display: "flex",
      flexWrap: "wrap",
      gap: "10px", // Maintains spacing between meta items
      marginBottom: "20px",
    },

    metaItem: {
      // REMOVED: background and borderRadius to make it plain text
      color: "#4a5568",
      padding: "6px 0", // Adjusted padding to remove background space
      fontSize: "0.85rem",
      fontWeight: "500",
    },

    difficultyBadge: {
      padding: "6px 12px",
      borderRadius: "15px",
      fontSize: "0.85rem",
      fontWeight: "600",
      color: "white",
    },

    statusBadge: {
      padding: "6px 12px",
      borderRadius: "15px",
      fontSize: "0.85rem",
      fontWeight: "600",
      color: "white",
    },

    challengeButton: {
      width: "100%",
      padding: "12px 20px",
      fontSize: "0.95rem",
      fontWeight: "600",
      borderRadius: "8px",
      cursor: "pointer",
      transition: "all 0.3s ease",
      border: "none",
    },

    availableButton: {
      background: "linear-gradient(135deg, #48bb78, #38a169)",
      color: "white",
    },

    lockedButton: {
      background: "#e2e8f0",
      color: "#a0aec0",
      cursor: "not-allowed",
    },

    // NEW: Styles for In Progress and Completed buttons
    inProgressButton: {
      background: "#3182ce", // Blue
      color: "white",
    },
    completedButton: {
      background: "#6b46c1", // Purple, distinct and active
      color: "white",
    },

    loadingContainer: {
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      minHeight: "400px",
      color: "white",
      fontSize: "1.2rem",
    },

    errorContainer: {
      background: "rgba(254, 202, 202, 0.95)",
      border: "1px solid #feb2b2",
      borderRadius: "8px",
      padding: "20px",
      margin: "20px auto",
      maxWidth: "600px",
      color: "#c53030",
      textAlign: "center",
    },
    // NEW: Styles for the image within the card
    challengeImage: {
      width: "100%",
      maxHeight: "200px", // Limits height to keep cards somewhat uniform
      objectFit: "contain", // Ensures entire image is visible, letterboxing if needed
      borderRadius: "10px", // Slightly less rounded than card for a nested look
      marginBottom: "20px",
      backgroundColor: "#f0f0f0", // Placeholder background if image is transparent
      border: "1px solid #eee", // Subtle border
    },
  };

  if (loading) {
    return (
      <div style={styles.container}>
        <div style={styles.loadingContainer}>
          <div>Loading challenges...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.container}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>Design Challenges</h1>
          </div>
          <button style={styles.backButton} onClick={onBack}>
            ← Back to Dashboard
          </button>
        </div>
        <div style={styles.errorContainer}>
          <h3>Error Loading Challenges</h3>
          <p>{error}</p>
          <button
            onClick={() => {
              const fetchData = async () => {
                setLoading(true);
                setError(null);
                try {
                  const { data: challengesData, error: challengesError } =
                    await supabase
                      .from("challenges")
                      .select("*")
                      .order("order_sequence", { ascending: true });
                  if (challengesError) throw challengesError;
                  setChallenges(challengesData || []);

                  if (user && user.id) {
                    const { data: progressData, error: progressError } =
                      await supabase
                        .from("user_progress")
                        .select("*")
                        .eq("user_id", user.id);
                    if (progressError && progressError.code !== "PGRST116")
                      throw progressError;
                    setUserProgress(progressData || []);

                    const { data: submissionsData, error: submissionsError } =
                      await supabase
                        .from("submissions")
                        .select("*")
                        .eq("user_id", user.id)
                        .order("submitted_at", { ascending: false });
                    if (submissionsError) throw submissionsError;
                    setSubmissions(submissionsData || []);
                  }
                } catch (err) {
                  setError(err.message);
                } finally {
                  setLoading(false);
                }
              };
              fetchData();
            }}
            style={{
              background: "#e53e3e",
              color: "white",
              border: "none",
              padding: "10px 16px",
              borderRadius: "6px",
              cursor: "pointer",
              marginTop: "10px",
            }}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Calculate completed challenges based on actual user progress (now score-based)
  const completedChallengesCount = challenges.filter(
    (challenge) => getStatusInfo(challenge).status === "completed",
  ).length;

  const progressPercentage =
    challenges.length > 0
      ? (completedChallengesCount / challenges.length) * 100
      : 0;

  return (
    <div style={styles.container}>
      {/* Header */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>Design Challenges</h1>
          <p style={styles.subtitle}>
            Complete challenges to improve your skills
          </p>
        </div>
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
          ← Back to Dashboard
        </button>
      </div>

      {/* Progress Section */}
      <div style={styles.progressSection}>
        <h3 style={styles.progressTitle}>
          Your Progress: {completedChallengesCount} of {challenges.length}{" "}
          completed
        </h3>
        <div style={styles.progressBar}>
          <div
            style={{
              ...styles.progressFill,
              width: `${progressPercentage}%`,
            }}
          />
        </div>
      </div>

      {/* Challenges Grid */}
      <div style={styles.challengesGrid}>
        {challenges.map((challenge) => {
          const statusInfo = getStatusInfo(challenge);

          // Only truly disable if locked or currently loading a start action
          const isButtonDisabled =
            (isLoading && statusInfo.status === "available") ||
            statusInfo.status === "locked" ||
            !user;

          return (
            <div
              key={challenge.id}
              style={styles.challengeCard}
              onMouseEnter={(e) => {
                // Only apply hover effect if the button is not disabled (i.e., clickable)
                if (!isButtonDisabled) {
                  e.currentTarget.style.transform = "translateY(-5px)";
                  e.currentTarget.style.boxShadow =
                    "0 20px 40px rgba(0, 0, 0, 0.15)";
                }
              }}
              onMouseLeave={(e) => {
                if (!isButtonDisabled) {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 15px 35px rgba(0, 0, 0, 0.1)";
                }
              }}
            >
              {/* NEW: Sample Image at the top of the card */}
              {challenge.image_url && (
                <img
                  src={challenge.image_url}
                  alt={`Sample for ${challenge.title}`}
                  style={styles.challengeImage}
                  onError={(e) => {
                    e.target.onerror = null; // Prevents infinite loop if fallback also fails
                    e.target.src = `https://placehold.co/400x200/cccccc/333333?text=No+Image+Found`;
                  }}
                />
              )}

              <div style={styles.challengeHeader}>
                <h3 style={styles.challengeTitle}>{challenge.title}</h3>
              </div>

              <p style={styles.challengeDescription}>{challenge.description}</p>

              <div style={styles.challengeMeta}>
                <span style={styles.metaItem}>
                  ⏱️ {challenge.estimated_time || "2-3 hours"}
                </span>
                <span style={styles.metaItem}>
                  ⭐ {challenge.points || 100} pts
                </span>
                <span
                  style={{
                    ...styles.difficultyBadge,
                    background: getDifficultyColor(challenge.difficulty),
                  }}
                >
                  {challenge.difficulty || "Medium"}
                </span>
                <span
                  style={{
                    ...styles.statusBadge,
                    background: statusInfo.color,
                  }}
                >
                  {statusInfo.text}
                </span>
              </div>

              <button
                style={{
                  ...styles.challengeButton,
                  ...(statusInfo.status === "available" &&
                    styles.availableButton),
                  ...(statusInfo.status === "in_progress" &&
                    styles.inProgressButton),
                  ...(statusInfo.status === "completed" &&
                    styles.completedButton), // Applies distinct active style
                  ...(statusInfo.status === "locked" && styles.lockedButton),
                  // Override for loading or not logged in, making it visually disabled
                  ...((isLoading && statusInfo.status === "available") || !user
                    ? styles.lockedButton
                    : {}),
                }}
                disabled={isButtonDisabled} // Uses the combined disabled logic
                onClick={() => {
                  if (
                    statusInfo.status === "available" ||
                    statusInfo.status === "in_progress" ||
                    statusInfo.status === "completed"
                  ) {
                    handleStartChallenge(challenge.id); // This will either start or just navigate
                  }
                }}
              >
                {isLoading && statusInfo.status === "available"
                  ? "Starting..."
                  : statusInfo.status === "available"
                    ? "Start Challenge"
                    : statusInfo.status === "in_progress"
                      ? "Continue Challenge"
                      : statusInfo.status === "completed"
                        ? "View Challenge" // Changed text for completed challenges
                        : statusInfo.text}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ChallengesPage;
