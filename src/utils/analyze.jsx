import api from './api.jsx';
import { REFERENCE } from './config.jsx';

export async function fetchNormalReferenceData() {
  try {
    const { data } = await api.get('/reference');
    return {
      eyeImage: data?.eyeImageUrl || REFERENCE.eyeImage,
      chartImage: data?.chartImageUrl ?? REFERENCE.chartImage,
      distribution: data?.distribution || REFERENCE.distribution,
    };
  } catch {
    return REFERENCE;
  }
}

export async function analyzeImage(file) {
  const formData = new FormData();
  formData.append('image', file);

  const { data } = await api.post('/analyze', formData);

  return data;
}

export async function captureFromCamera() {
  const { data } = await api.post('/camera/capture');
  if (data?.cancelled || !data?.imageUrl) return null;

  const response = await fetch(data.imageUrl);
  if (!response.ok) throw new Error('Failed to load captured image');

  const blob = await response.blob();
  return new File([blob], data.filename || 'captured_eye.jpg', {
    type: blob.type || 'image/jpeg',
  });
}
