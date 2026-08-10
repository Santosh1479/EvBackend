import Toast from "react-native-toast-message";

export const showSuccess = (message) => {
  Toast.show({
    type: "success",
    text1: "Success",
    text2: message,
    position: "top",
    duration: 2500,
  });
};

export const showError = (message) => {
  Toast.show({
    type: "error",
    text1: "Error",
    text2: message,
    position: "top",
    duration: 3500,
  });
};

export const showInfo = (message) => {
  Toast.show({
    type: "info",
    text1: "Info",
    text2: message,
    position: "top",
    duration: 3000,
  });
};

export const showWarning = (message) => {
  Toast.show({
    type: "warning",
    text1: "Warning",
    text2: message,
    position: "top",
    duration: 3000,
  });
};

// ✅ Professional error handler
export const handleApiError = (error) => {
  const errorMessage = getErrorMessage(error);
  showError(errorMessage);
  return errorMessage;
};

// ✅ Handle enrollment errors specifically
export const handleEnrollmentError = (error) => {
  if (error.response?.status === 409) {
    showError("You're already enrolled in this drive.");
  } else if (error.response?.status === 400) {
    showError(error.response.data?.message || "Invalid request.");
  } else {
    handleApiError(error);
  }
};

// ✅ Handle upload errors specifically
export const handleUploadError = (error) => {
  let errorMessage = "Failed to analyze your resume. ";

  if (error.code === "ECONNREFUSED" || error.code === "ENOTFOUND") {
    errorMessage += "Check your internet connection.";
  } else if (error.response?.status === 401) {
    errorMessage += "Session expired. Please re-login.";
  } else if (error.response?.status === 400) {
    errorMessage += error.response.data?.message || "The file format is not supported.";
  } else if (error.response?.status === 413) {
    errorMessage += "File is too large. Maximum size: 5MB.";
  } else if (error.message.includes("No resume text extracted")) {
    errorMessage += "Could not read your resume. Try a different format.";
  } else {
    errorMessage += "Please try again.";
  }

  showError(errorMessage);
  return errorMessage;
};

// ✅ Get professional error message
export const getErrorMessage = (error) => {
  if (!error) {
    return "An unknown error occurred. Please try again.";
  }

  // Safely extract error data from various formats
  const errorData = error.response?.data || {};
  
  // Try to get message from various possible locations
  let errorMessage = 
    error.message ||
    errorData.message ||
    errorData.error ||
    errorData.msg ||
    (Array.isArray(errorData.errors) && errorData.errors[0]?.message) ||
    null;

  console.log("[ERROR] Extracted message:", {
    errorMessage,
    fromMessage: error.message,
    fromData: errorData.message || errorData.error || errorData.msg,
    fullData: errorData,
  });

  // If no message found, return generic based on status
  if (!errorMessage) {
    if (error.response?.status) {
      const status = error.response.status;
      if (status === 400) return "Invalid request. Please check your input.";
      if (status === 401) return "Your session has expired. Please log in again.";
      if (status === 403) return "You don't have permission to access this.";
      if (status === 404) return "The requested resource was not found.";
      if (status === 409) return "This action conflicts with existing data.";
      if (status >= 500) return "Server error. Please try again later.";
    }
    
    if (error.isTimeout || error.code === "TIMEOUT") {
      return "Server is not responding. Please check your internet connection.";
    }
    
    if (error.isNetworkError || error.code === "NETWORK_ERROR" || error.code === "ECONNREFUSED") {
      return "Unable to connect to server. Please check your internet connection.";
    }
    
    return "Something went wrong. Please try again.";
  }

  // ✅ Now process the extracted message through specific handlers
  
  // Timeout error
  if (error.isTimeout || error.code === "TIMEOUT") {
    return "Server is not responding. Please check your internet connection or try again in a moment.";
  }

  // Network error
  if (error.isNetworkError || error.code === "NETWORK_ERROR") {
    return "Unable to connect to server. Please check your internet connection and try again.";
  }

  // Authentication error
  if (error.isAuthError || error.code === "AUTH_ERROR") {
    return "Your session has expired. Please log in again to continue.";
  }

  // Network errors (ECONNREFUSED, ENOTFOUND)
  if (
    error.code === "ECONNREFUSED" ||
    error.code === "ENOTFOUND" ||
    error.code === "ERR_NETWORK"
  ) {
    return "Unable to connect to server. Please check your internet connection.";
  }

  // 400 Bad Request - return the actual backend message
  if (error.response?.status === 400) {
    return errorMessage; // Return the extracted message directly
  }

  // HTTP Status errors
  if (error.response?.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (error.response?.status === 403) {
    return "You don't have permission to access this resource. Please contact support.";
  }

  if (error.response?.status === 404) {
    return "The requested resource was not found.";
  }

  if (error.response?.status === 409) {
    return errorMessage || "This action conflicts with existing data.";
  }

  if (error.response?.status === 413) {
    return "File is too large. Maximum size: 5MB.";
  }

  if (error.response?.status === 500 || error.response?.status >= 500) {
    return "Server error. Our team has been notified. Please try again later.";
  }

  if (error.response?.status >= 400 && error.response?.status < 500) {
    return errorMessage || "Something went wrong. Please try again.";
  }

  // Fallback to extracted message
  return errorMessage || "Unable to complete this action. Please try again.";
};

// ✅ Map error to AppStatusScreen status for critical errors
export const mapErrorToStatus = (error) => {
  if (error.isTimeout || error.code === "TIMEOUT") {
    return "TIMEOUT";
  }
  if (error.isNetworkError || error.code === "NETWORK_ERROR") {
    return "OFFLINE";
  }
  if (error.response?.status === 401) {
    return "UNAUTHORIZED";
  }
  if (error.response?.status === 403) {
    return "FORBIDDEN";
  }
  if (error.response?.status === 404) {
    return "NOT_FOUND";
  }
  if (error.response?.status >= 500) {
    return "SERVER_ERROR";
  }
  return "SERVER_DOWN";
};

// ✅ Development logging only
export const logError = (context, error) => {
  if (__DEV__) {
    console.warn(`[${context}]`, {
      message: error?.message,
      code: error?.code,
      status: error?.response?.status,
    });
  }
};