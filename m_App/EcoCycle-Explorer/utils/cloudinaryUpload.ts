interface CloudinaryResponse {
  secure_url: string;
  public_id: string;
}

const CLOUDINARY_CLOUD_NAME = 'dzytk7ias';
const CLOUDINARY_UPLOAD_PRESET = 'ecocycle_profiles'; // You need to create this in Cloudinary

export const uploadImageToCloudinary = async (
  imageUri: string,
  folder: string = 'ecocycle/profiles'
): Promise<string> => {
  try {
    const formData = new FormData();
    formData.append('file', {
      uri: imageUri,
      type: 'image/jpeg',
      name: 'profile.jpg',
    } as any);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('folder', folder);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to upload image');
    }

    const data: CloudinaryResponse = await response.json();
    return data.secure_url;
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    throw new Error('Failed to upload image');
  }
};