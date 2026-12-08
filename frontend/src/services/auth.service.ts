import { api } from "@/lib/api";
import type { LoginResponse, User } from "@/types";
import type {
  ForgotPasswordFormValues,
  LoginFormValues,
  RegisterFormValues,
  ResetPasswordFormValues,
} from "@/schemas";

export const authService = {
  async login(payload: LoginFormValues): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>("/auth/login/", payload);
    return data;
  },

  async register(payload: RegisterFormValues): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>("/auth/register/", payload);
    return data;
  },

  async forgotPassword(payload: ForgotPasswordFormValues): Promise<{ detail: string }> {
    const { data } = await api.post<{ detail: string }>(
      "/auth/forgot-password/",
      payload
    );
    return data;
  },

  async resetPassword(payload: ResetPasswordFormValues): Promise<{ detail: string }> {
    const { data } = await api.post<{ detail: string }>(
      "/auth/reset-password/",
      payload
    );
    return data;
  },

  async getMe(): Promise<User> {
    const { data } = await api.get<User>("/auth/me/");
    return data;
  },

  async logout(refresh: string | null): Promise<void> {
    if (!refresh) return;
    await api.post("/auth/logout/", { refresh }).catch(() => undefined);
  },
};
