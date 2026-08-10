import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from 'expo-sharing';
import { Platform, Alert } from 'react-native';

export const downloadTestReport = async (usn, testResultId, apiClient) => {
  try {
    console.log("[reportUtils] Starting PDF download for:", testResultId);
    
    const response = await apiClient.get(
      `/test/report/${usn}/${testResultId}`,
      {
        responseType: 'blob',
      }
    );

    if (!response.data) {
      throw new Error("No data received from server");
    }

    console.log("[reportUtils] PDF blob received, size:", response.data.size);

    // Create a proper file URI using DocumentDirectory (more reliable)
    const fileName = `Placely_Test_Report_${testResultId}_${Date.now()}.pdf`;
    
    // Use DocumentDirectory instead of cacheDirectory
    const fileDir = `${FileSystem.documentDirectory}`;
    const fileUri = `${fileDir}${fileName}`;

    console.log("[reportUtils] File directory:", fileDir);
    console.log("[reportUtils] Writing file to:", fileUri);

    // Convert blob to base64
    const reader = new FileReader();
    
    return new Promise((resolve, reject) => {
      reader.onload = async () => {
        try {
          // Extract base64 data from data URL
          const base64data = reader.result.split(',')[1];
          
          if (!base64data) {
            throw new Error("Failed to convert blob to base64");
          }

          console.log("[reportUtils] Base64 data length:", base64data.length);
          
          // Write to file system
          await FileSystem.writeAsStringAsync(
            fileUri,
            base64data,
            { encoding: FileSystem.EncodingType.Base64 }
          );

          console.log("[reportUtils] File written successfully to:", fileUri);

          // Verify file exists
          const fileInfo = await FileSystem.getInfoAsync(fileUri);
          console.log("[reportUtils] File info:", fileInfo);

          if (!fileInfo.exists) {
            throw new Error("File was not created");
          }

          // Share the file
          if (await Sharing.isAvailableAsync()) {
            console.log("[reportUtils] Sharing file...");
            await Sharing.shareAsync(fileUri, {
              mimeType: 'application/pdf',
              dialogTitle: 'Share Test Report',
              UTI: 'com.adobe.pdf',
            });
            resolve({ success: true, fileUri });
          } else {
            console.log("[reportUtils] Sharing not available");
            Alert.alert(
              "Success",
              `Report downloaded to: ${fileName}`
            );
            resolve({ success: true, fileUri });
          }
        } catch (error) {
          console.error("[reportUtils] Error in onload handler:", error);
          console.error("[reportUtils] Error details:", {
            message: error.message,
            stack: error.stack
          });
          reject(error);
        }
      };

      reader.onerror = (error) => {
        console.error("[reportUtils] FileReader error:", reader.error || error);
        reject(new Error("Failed to read blob"));
      };

      reader.onabort = () => {
        console.error("[reportUtils] FileReader aborted");
        reject(new Error("File read was aborted"));
      };

      // Read blob as data URL
      try {
        reader.readAsDataURL(response.data);
      } catch (err) {
        console.error("[reportUtils] Error calling readAsDataURL:", err);
        reject(err);
      }
    });

  } catch (error) {
    console.error("[reportUtils] Error downloading report:", error);
    console.error("[reportUtils] Error message:", error.message);
    console.error("[reportUtils] Error stack:", error.stack);
    throw error;
  }
};

export const previewTestReport = async (usn, testResultId, apiClient) => {
  try {
    console.log("[reportUtils] Fetching report preview for:", testResultId);
    
    const response = await apiClient.get(
      `/test/report/preview/${usn}/${testResultId}`
    );

    if (response.data.success) {
      console.log("[reportUtils] Report preview fetched successfully");
      return response.data.data;
    } else {
      throw new Error(response.data.message || "Failed to fetch preview");
    }
  } catch (error) {
    console.error("[reportUtils] Error previewing report:", error);
    throw error;
  }
};

/**
 * Alternative: Download report to web (for testing in browser)
 */
export const downloadTestReportWeb = async (usn, testResultId, apiClient) => {
  try {
    const response = await apiClient.get(
      `/test/report/${usn}/${testResultId}`,
      {
        responseType: 'blob',
      }
    );

    // Only works in web environment
    if (typeof window !== 'undefined' && Platform.OS === 'web') {
      const url = URL.createObjectURL(response.data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Placely_Test_Report_${testResultId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      return { success: true };
    }

    throw new Error("Web download not available on this platform");
  } catch (error) {
    console.error("[reportUtils] Error downloading report (web):", error);
    throw error;
  }
};

/**
 * Direct share without saving to filesystem (fastest method)
 */
export const shareTestReportDirectly = async (usn, testResultId, apiClient) => {
  try {
    console.log("[reportUtils] Starting direct share for:", testResultId);
    
    const response = await apiClient.get(
      `/test/report/${usn}/${testResultId}`,
      {
        responseType: 'blob',
      }
    );

    if (!response.data) {
      throw new Error("No data received from server");
    }

    // Convert blob to base64
    const reader = new FileReader();
    
    return new Promise((resolve, reject) => {
      reader.onload = async () => {
        try {
          const base64data = reader.result.split(',')[1];
          
          if (!base64data) {
            throw new Error("Failed to convert blob to base64");
          }

          // Create temporary file
          const fileName = `Placely_Test_Report_${testResultId}.pdf`;
          const fileUri = `${FileSystem.documentDirectory}${fileName}`;

          // Write file
          await FileSystem.writeAsStringAsync(
            fileUri,
            base64data,
            { encoding: FileSystem.EncodingType.Base64 }
          );

          // Share directly
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(fileUri, {
              mimeType: 'application/pdf',
              dialogTitle: 'Share Test Report',
              UTI: 'com.adobe.pdf',
            });
          }

          resolve({ success: true, fileUri });
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => {
        reject(new Error("Failed to read blob"));
      };

      reader.readAsDataURL(response.data);
    });

  } catch (error) {
    console.error("[reportUtils] Error in direct share:", error);
    throw error;
  }
};