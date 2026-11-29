import appConfig from '../config/appConfig';
import apiClient from './api/apiClient';
import { ENDPOINTS } from './api/endpoints';
import { fail, mockDelay, nextId, ok } from './mock/mockStore';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const uploadService = {
  validateFile(file) {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return 'Unsupported file type. Allowed: JPG, PNG, WEBP, PDF.';
    }
    if (file.size > MAX_SIZE_BYTES) {
      return 'File exceeds the 5 MB upload limit.';
    }
    return null;
  },

  async uploadFile(file) {
    const validationError = this.validateFile(file);
    if (validationError) return fail(validationError);

    if (appConfig.isApiMode) {
      const formData = new FormData();
      formData.append('file', file);
      return apiClient.post(ENDPOINTS.UPLOADS, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }

    await mockDelay(250);
    // Demo mode creates a transient client preview; production backend persists to cloud storage.
    const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
    return ok(
      {
        id: nextId('att'),
        name: file.name,
        type: file.type,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        previewUrl,
        isTransientMockPreview: true,
      },
      'File staged (Mock preview — backend cloud storage used in API mode)'
    );
  },
};
