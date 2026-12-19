import RegisterForm from './RegisterForm';
import { googleEnabled } from '@/lib/google';

export const metadata = { title: 'Create account' };

export default function RegisterPage() {
  return <RegisterForm googleOn={googleEnabled()} />;
}
