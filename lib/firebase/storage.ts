import { getDownloadURL, ref, uploadBytes } from "firebase/storage";

import { getFirebaseStorage } from "./client";

const sanitizeFileName = (name: string): string =>
  name
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "");

export const uploadImageToFirebase = async (
  file: File,
  folder: string = "uploads"
): Promise<string> => {
  const storage = getFirebaseStorage();
  const safeName = sanitizeFileName(file.name || "file");
  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${safeName}`;
  const storageRef = ref(storage, `${folder}/${uniqueName}`);

  await uploadBytes(storageRef, file, {
    contentType: file.type || "application/octet-stream",
  });

  return getDownloadURL(storageRef);
};
