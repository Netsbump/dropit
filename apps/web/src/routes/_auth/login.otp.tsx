import { AuthFormHeader } from '@/features/auth/auth-form-header';
import { AuthLayout } from '@/features/auth/auth-layout';
import { LoginOtpForm } from '@/features/auth/login-otp-form';
import { useAuthRedirect } from '@/features/auth/use-auth-redirect';
import { useTranslation } from '@dropit/i18n';
import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';

export const Route = createFileRoute('/_auth/login/otp')({
  validateSearch: z.object({
    email: z.string().email(),
  }),
  component: LoginOtp,
});

function LoginOtp() {
  const { email } = Route.useSearch();
  const { redirectBasedOnRole } = useAuthRedirect();
  const { t } = useTranslation(['auth']);

  return (
    <AuthLayout>
      <AuthFormHeader
        title={t('login.title')}
        description={t('login.otpDescription')}
      />

      <LoginOtpForm email={email} onSuccess={redirectBasedOnRole} />
    </AuthLayout>
  );
}
