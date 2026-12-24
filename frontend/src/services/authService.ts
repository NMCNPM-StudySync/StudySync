import type {
  AuthResponseData,
  MessageResponse,
  ResetPasswordRequest,
  SetPasswordRequest,
  VerifyEmailResponse,
} from '../types/auth';
import { apiClient } from './apiClient';

export const authService = {
  async loginWithGoogle(idToken: string): Promise<AuthResponseData> {
    const res = await apiClient.post<AuthResponseData>(
      '/auth/google',
      { idToken },
      { skipAuth: true },
    );
    return res.data;
  },

  async setPassword(payload: SetPasswordRequest): Promise<AuthResponseData> {
    const res = await apiClient.post<AuthResponseData>('/auth/set-password', payload);
    return res.data;
  },

  async forgotPassword(email: string): Promise<MessageResponse> {
    const res = await apiClient.post<MessageResponse>(
      '/auth/forgot-password',
      { email },
      { skipAuth: true },
    );
    return res.data;
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<MessageResponse> {
    const res = await apiClient.post<MessageResponse>('/auth/reset-password', payload, {
      skipAuth: true,
    });
    return res.data;
  },

  async verifyEmail(token: string): Promise<VerifyEmailResponse> {
    const res = await apiClient.post<VerifyEmailResponse>(
      '/auth/verify-email',
      { token },
      { skipAuth: true },
    );
    return res.data;
  },

  async resendVerification(email: string): Promise<MessageResponse> {
    const res = await apiClient.post<MessageResponse>(
      '/auth/resend-verification',
      { email },
      { skipAuth: true },
    );
    return res.data;
  },
};
