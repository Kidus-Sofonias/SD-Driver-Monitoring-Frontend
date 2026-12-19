import { Alert, Platform } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

export async function downloadAdminArchive(
  url: string,
  token: string,
  filename: string,
  failureMessage: string,
): Promise<void> {
  const safeFilename = filename.replace(/[^A-Za-z0-9._-]/g, "_");
  if (Platform.OS === "web") {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new Error(`${failureMessage} (${response.status})`);
    }

    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = blobUrl;
    anchor.download = safeFilename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
    return;
  }

  if (!FileSystem.cacheDirectory) {
    throw new Error("A local download directory is unavailable.");
  }

  const destination = `${FileSystem.cacheDirectory}${safeFilename}`;
  const download = await FileSystem.downloadAsync(url, destination, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (download.status < 200 || download.status >= 300) {
    await FileSystem.deleteAsync(download.uri, { idempotent: true });
    throw new Error(`${failureMessage} (${download.status})`);
  }

  if (!(await Sharing.isAvailableAsync())) {
    await FileSystem.deleteAsync(download.uri, { idempotent: true });
    throw new Error("File sharing is not available on this device.");
  }

  await Sharing.shareAsync(download.uri, {
    mimeType: "application/zip",
    dialogTitle: safeFilename,
    UTI: "public.zip-archive",
  });
}

export function reportDownloadError(message: string, error: unknown) {
  const detail = error instanceof Error ? error.message : message;
  if (Platform.OS === "web") {
    window.alert(detail);
  } else {
    Alert.alert(message, detail);
  }
}
