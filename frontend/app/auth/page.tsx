'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth, getHomeRouteByRole } from '../../lib/auth';
import { apiFetch, ApiError } from '../../lib/api';

type AuthMode = 'login' | 'register' | 'verify' | 'profile' | 'forgot' | 'reset';

const DIKE_PROGRAMMES = [
  'S1 Ilmu Komputer',
  'S1 Elektronika dan Instrumentasi',
  'S2 Ilmu Komputer',
  'S3 Ilmu Komputer',
  'MSc Human-Computer Interaction',
];

/* Komponen kecil untuk aksen bintang 4-sudut putih/kuning */
function StarAccent({ className = '', color = '#FFF8B8' }: { className?: string; color?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M12 0C12.3 7.5 16.5 11.7 24 12C16.5 12.3 12.3 16.5 12 24C11.7 16.5 7.5 12.3 0 12C7.5 11.7 11.7 7.5 12 0Z"
        fill={color}
      />
    </svg>
  );
}

export default function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login');

  // State Login
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // State Sign Up (Langkah 1-3)
  const [signupEmail, setSignupEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isResending, setIsResending] = useState(false);
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // State Lengkapi Profil (Langkah 3)
  const [fullName, setFullName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [programme, setProgramme] = useState(DIKE_PROGRAMMES[0]);

  // State Lupa & Reset Password
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetDigits, setResetDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const resetInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const { login, refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Hitung mundur timer kirim ulang OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const switchMode = (nextMode: AuthMode, keepInfo = false) => {
    setErrorMsg('');
    if (!keepInfo) setInfoMsg('');
    setMode(nextMode);
  };

  // === HANDLER LOGIN ===
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setIsSubmitting(true);

    try {
      const loggedInUser = await login(email.trim(), password);
      const from = searchParams.get('from');
      router.push(from || getHomeRouteByRole(loggedInUser.role));
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Cannot connect to server. Please check if backend is running.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // === HANDLER LANGKAH 1: REGISTER EMAIL ===
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const normalizedEmail = signupEmail.trim().toLowerCase();
    if (!normalizedEmail.endsWith('@mail.ugm.ac.id')) {
      setErrorMsg('Hanya email mahasiswa @mail.ugm.ac.id yang diterima.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: normalizedEmail }),
      });
      setSignupEmail(normalizedEmail);
      setOtpDigits(['', '', '', '', '', '']);
      setResendCooldown(60);
      setMode('verify');
      setTimeout(() => otpInputRefs.current[0]?.focus(), 50);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal terhubung ke server. Pastikan backend berjalan.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // === HANDLER INPUT 6 DIGIT (REUSABLE UNTUK OTP & RESET) ===
  const handleDigitChange = (
    index: number,
    rawValue: string,
    digits: string[],
    setDigits: React.Dispatch<React.SetStateAction<string[]>>,
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    const digit = rawValue.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);

    if (digit && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
    digits: string[],
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };

  const handleDigitPaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    setDigits: React.Dispatch<React.SetStateAction<string[]>>,
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;

    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);

    const focusIdx = Math.min(pasted.length, 5);
    refs.current[focusIdx]?.focus();
  };

  // === HANDLER KIRIM ULANG OTP ===
  const handleResendCode = async () => {
    if (resendCooldown > 0 || isResending) return;
    setErrorMsg('');
    setInfoMsg('');
    setIsResending(true);

    try {
      await apiFetch('/auth/resend-code', {
        method: 'POST',
        body: JSON.stringify({ email: signupEmail }),
      });
      setResendCooldown(60);
      setInfoMsg('Kode verifikasi baru telah dikirim ke email Anda.');
    } catch (err) {
      if (err instanceof ApiError) {
        const retryAfter = (err.details as { retryAfterSeconds?: number } | undefined)?.retryAfterSeconds;
        if (typeof retryAfter === 'number' && retryAfter > 0) {
          setResendCooldown(retryAfter);
        }
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal mengirim ulang kode verifikasi.');
      }
    } finally {
      setIsResending(false);
    }
  };

  // === HANDLER LANGKAH 2: VERIFIKASI OTP & BUAT PASSWORD ===
  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const code = otpDigits.join('');
    if (code.length !== 6) {
      setErrorMsg('Masukkan 6 digit kode verifikasi.');
      return;
    }
    if (signupPassword.length < 8) {
      setErrorMsg('Password minimal 8 karakter.');
      return;
    }
    if (signupPassword !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({
          email: signupEmail,
          code,
          password: signupPassword,
        }),
      });

      await login(signupEmail, signupPassword);
      setMode('profile');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal memverifikasi email. Periksa koneksi ke backend.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // === HANDLER LANGKAH 3: LENGKAPI PROFIL ===
  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim() || !studentNumber.trim() || !programme.trim()) {
      setErrorMsg('Semua kolom profil wajib diisi.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/auth/me/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name: fullName.trim(),
          studentNumber: studentNumber.trim(),
          programme: programme.trim(),
        }),
      });
      await refreshUser();
      router.push('/dashboard');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal menyimpan profil.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // === HANDLER LUPA PASSWORD (KIRIM KODE RESET) ===
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const normalizedEmail = forgotEmail.trim().toLowerCase();
    setIsSubmitting(true);
    try {
      await apiFetch('/auth/forgot', {
        method: 'POST',
        body: JSON.stringify({ email: normalizedEmail }),
      });
      setForgotEmail(normalizedEmail);
      setResetDigits(['', '', '', '', '', '']);
      setNewPassword('');
      setConfirmNewPassword('');
      setMode('reset');
      setTimeout(() => resetInputRefs.current[0]?.focus(), 50);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal terhubung ke server. Pastikan backend berjalan.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // === HANDLER RESET PASSWORD ===
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const code = resetDigits.join('');
    if (code.length !== 6) {
      setErrorMsg('Masukkan 6 digit kode reset.');
      return;
    }
    if (newPassword.length < 8) {
      setErrorMsg('Password baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Konfirmasi password baru tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiFetch('/auth/reset', {
        method: 'POST',
        body: JSON.stringify({
          email: forgotEmail,
          code,
          newPassword,
        }),
      });
      setEmail(forgotEmail);
      setPassword('');
      setInfoMsg('Password berhasil diubah. Silakan login dengan password baru Anda.');
      switchMode('login', true);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Gagal mereset password. Periksa koneksi ke backend.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen font-sans bg-white lg:bg-[#F3F4F6]">
      {/* === HEADER MOBILE (< lg) === */}
      <div className="lg:hidden bg-[#063A7B] text-white relative overflow-hidden px-6 pt-7 pb-11 select-none">
        {/* Grid Ornamen Pojok Kanan Atas Mobile (2x3) */}
        <div
          className="absolute top-0 right-0 grid grid-cols-2 w-[124px] sm:w-[144px] pointer-events-none z-0"
          aria-hidden="true"
        >
          <div className="aspect-square">
            <img src="/Tile/arches.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/flower.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/quarter.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/checker.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square" />
          <div className="aspect-square">
            <img src="/Tile/sparkleTile.svg" alt="" className="w-full h-full object-cover block" />
          </div>
        </div>

        {/* Konten Header Mobile */}
        <div className="relative z-10">
          <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center shadow-sm mb-4">
            <div className="flex flex-col items-center leading-none">
              <span className="text-[7px] font-bold tracking-widest text-[#EAB308] -mb-0.5">
                •••
              </span>
              <span className="text-[#063A7B] font-extrabold text-[14px] tracking-tighter">
                DIKE
              </span>
            </div>
          </div>

          <div className="max-w-[65%]">
            <h2 className="font-semibold text-[15px] tracking-tight leading-snug text-white">
              Universitas Gadjah Mada
            </h2>
            <p className="text-[11px] text-blue-100/80 mt-0.5 leading-snug">
              Departemen Ilmu Komputer dan Elektronika
            </p>
          </div>

          <h1
            className={`font-bold tracking-tight text-white mt-4 ${
              mode === 'login'
                ? 'text-[26px] leading-[1.15]'
                : 'text-[22px] leading-tight whitespace-nowrap'
            }`}
          >
            {mode === 'login' ? (
              <>
                Thesis Artifact
                <br />
                Repository
              </>
            ) : (
              'Thesis Artifact Repository'
            )}
          </h1>

          {mode === 'login' && (
            <p className="text-[12px] text-blue-100/80 mt-2.5 max-w-[78%] leading-relaxed">
              Repository institusional tepercaya untuk mengirim, me-review, dan memverifikasi artefak thesis digital.
            </p>
          )}
        </div>
      </div>

      {/* === SISI KIRI DESKTOP (lg+) - Hero Biru UGM/DIKE + Ornamen Tile SVG === */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[50%] bg-[#063A7B] text-white relative overflow-hidden flex-col justify-between p-11 xl:p-14 select-none">
        {/* === GRID ORNAMEN POJOK KANAN ATAS === */}
        <div
          className="absolute top-0 right-0 grid grid-cols-2 w-[164px] xl:w-[184px] pointer-events-none z-0"
          aria-hidden="true"
        >
          <div className="aspect-square">
            <img src="/Tile/arches.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/triangles.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square" />
          <div className="aspect-square">
            <img src="/Tile/flower.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square" />
          <div className="aspect-square">
            <img src="/Tile/checker.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/quarter.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/cross.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square" />
          <div className="aspect-square">
            <img src="/Tile/ringFade.svg" alt="" className="w-full h-full object-cover block" />
          </div>
        </div>

        {/* === GRID ORNAMEN POJOK KANAN BAWAH === */}
        <div
          className="absolute bottom-[58px] right-0 grid grid-cols-3 w-[246px] xl:w-[276px] pointer-events-none z-0"
          aria-hidden="true"
        >
          <div className="aspect-square" />
          <div className="aspect-square" />
          <div className="aspect-square">
            <img src="/Tile/sparkleTile.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/halfPill.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/capsules.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/flower.svg" alt="" className="w-full h-full object-cover block" />
          </div>
        </div>

        {/* === AKSEN BINTANG KECIL === */}
        <StarAccent className="absolute top-[25%] left-[56%] w-2.5 h-2.5 z-0" color="#FFF49C" />
        <StarAccent className="absolute top-[40%] left-[60%] w-3.5 h-3.5 z-0" color="#FFFFFF" />
        <StarAccent className="absolute bottom-[31%] left-[72%] w-3.5 h-3.5 z-0" color="#FFF49C" />
        <StarAccent className="absolute bottom-[22%] left-[37%] w-4 h-4 z-0" color="#FFFFFF" />

        {/* === HEADER LOGO DIKE & UGM === */}
        <div className="relative z-10">
          <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center shadow-sm mb-5">
            <div className="flex flex-col items-center leading-none">
              <span className="text-[7px] font-bold tracking-widest text-[#EAB308] -mb-0.5">
                •••
              </span>
              <span className="text-[#063A7B] font-extrabold text-[15px] tracking-tighter">
                DIKE
              </span>
            </div>
          </div>

          <h2 className="font-semibold text-lg xl:text-[19px] tracking-tight leading-snug text-white">
            Universitas Gadjah Mada
          </h2>
          <p className="text-xs xl:text-[13px] text-blue-100/75 mt-0.5 font-normal">
            Departemen Ilmu Komputer dan Elektronika
          </p>
        </div>

        {/* === KONTEN TENGAH === */}
        <div className="relative z-10 max-w-sm my-auto pr-6">
          <h1 className="text-4xl xl:text-[42px] font-bold mb-4 tracking-tight leading-[1.15] text-white">
            Thesis Artifact
            <br />
            Repository
          </h1>
          <p className="text-blue-100/80 text-sm xl:text-[15px] leading-relaxed font-normal">
            Repository institusional tepercaya untuk mengirim, me-review, dan memverifikasi artefak thesis digital.
          </p>
        </div>

        {/* === FOOTER KIRI === */}
        <div className="relative z-10 text-[11px] xl:text-xs text-blue-100/75">
          Departemen Ilmu Komputer dan Elektronika · Universitas Gadjah Mada
        </div>
      </div>

      {/* === SISI KANAN / SHEET BAWAH - Card Form === */}
      <div className="w-full flex-1 lg:flex-initial lg:w-[56%] xl:w-[57%] flex items-start lg:items-center justify-center p-0 lg:p-10 -mt-5 lg:mt-0 relative z-10">
        <div className="w-full h-full lg:h-auto lg:max-w-[420px] bg-white px-6 py-7 sm:p-10 rounded-t-[24px] lg:rounded-xl lg:shadow-[0_2px_16px_rgba(0,0,0,0.03)] lg:border lg:border-gray-100">
          {/* === MODE LOGIN === */}
          {mode === 'login' && (
            <>
              <h2 className="text-[26px] font-bold text-[#1E293B] tracking-tight mb-1.5">
                Login
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed mb-7">
                Use your institutional account to access the repository.
              </p>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                    placeholder="maya@mail.ugm.ac.id"
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-gray-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(email.trim());
                        switchMode('forgot');
                      }}
                      className="text-xs text-[#063A7B] font-medium hover:underline cursor-pointer"
                    >
                      Lupa password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-14 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                      placeholder="••••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-800 font-medium cursor-pointer"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                {infoMsg && (
                  <p className="text-[12px] text-emerald-700 bg-emerald-50 p-2.5 rounded-md border border-emerald-100">
                    {infoMsg}
                  </p>
                )}

                {errorMsg && (
                  <p className="text-[12px] text-red-600 bg-red-50 p-2.5 rounded-md border border-red-100">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-md text-sm font-medium transition mt-3 cursor-pointer"
                >
                  {isSubmitting ? 'Logging in...' : 'Login'}
                </button>
              </form>

              <p className="text-xs text-gray-500 mt-5 text-center">
                Belum punya akun mahasiswa?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="text-[#063A7B] font-semibold hover:underline cursor-pointer"
                >
                  Buat akun
                </button>
              </p>

              {/* Akun demo asli dari seed backend */}
              <div className="mt-6 border-t border-gray-100 pt-4 text-[10px] text-gray-400 space-y-0.5">
                <p className="font-semibold text-gray-500">Demo Accounts:</p>
                <p>Student: maya@mail.ugm.ac.id / maya-password-123</p>
                <p>Admin: rizky@ugm.ac.id / rizky-password-123</p>
                <p>Faculty Admin: sari@ugm.ac.id / sari-password-123</p>
              </div>
            </>
          )}

          {/* === LANGKAH 1 DARI 3: BUAT AKUN === */}
          {mode === 'register' && (
            <>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8F0FA] text-[#063A7B] text-[11px] font-semibold mb-3">
                Langkah 1 dari 3
              </span>
              <h2 className="text-[26px] font-bold text-[#1E293B] tracking-tight mb-1.5">
                Buat akun
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed mb-6">
                Gunakan email UGM Anda. Kami akan mengirim kode verifikasi 6 digit ke email tersebut.
              </p>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Email UGM
                  </label>
                  <input
                    type="email"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                    placeholder="maya.chen@mail.ugm.ac.id"
                    required
                  />
                  <p className="text-[11px] text-gray-400 mt-1.5">
                    Hanya email @mail.ugm.ac.id yang diterima.
                  </p>
                </div>

                {errorMsg && (
                  <p className="text-[12px] text-red-600 bg-red-50 p-2.5 rounded-md border border-red-100">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-md text-sm font-medium transition cursor-pointer"
                >
                  {isSubmitting ? 'Mengirim kode...' : 'Kirim kode verifikasi'}
                </button>
              </form>

              <p className="text-xs text-gray-500 mt-5 text-center">
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-[#063A7B] font-semibold hover:underline cursor-pointer"
                >
                  Login
                </button>
              </p>
            </>
          )}

          {/* === LANGKAH 2 DARI 3: VERIFIKASI EMAIL & BUAT PASSWORD === */}
          {mode === 'verify' && (
            <>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8F0FA] text-[#063A7B] text-[11px] font-semibold mb-3">
                Langkah 2 dari 3
              </span>
              <h2 className="text-[26px] font-bold text-[#1E293B] tracking-tight mb-1.5">
                Verifikasi email Anda
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed mb-6">
                Masukkan kode 6 digit yang kami kirim ke{' '}
                <span className="text-gray-600 font-medium">{signupEmail}</span>.
              </p>

              <form onSubmit={handleVerifyEmail} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">
                    Kode verifikasi
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {otpDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          otpInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) =>
                          handleDigitChange(idx, e.target.value, otpDigits, setOtpDigits, otpInputRefs)
                        }
                        onKeyDown={(e) => handleDigitKeyDown(idx, e, otpDigits, otpInputRefs)}
                        onPaste={(e) => handleDigitPaste(e, setOtpDigits, otpInputRefs)}
                        className="h-12 w-full text-center text-lg font-semibold text-gray-800 border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                        aria-label={`Digit kode ke-${idx + 1}`}
                      />
                    ))}
                  </div>
                  <div className="mt-2 text-[11px] text-gray-400">
                    {resendCooldown > 0 ? (
                      <span>Belum menerima kode? Kirim ulang kode dalam {resendCooldown} detik</span>
                    ) : (
                      <span>
                        Belum menerima kode?{' '}
                        <button
                          type="button"
                          onClick={handleResendCode}
                          disabled={isResending}
                          className="text-[#063A7B] font-semibold hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {isResending ? 'Mengirim...' : 'Kirim ulang kode'}
                        </button>
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Buat password
                  </label>
                  <div className="relative">
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-20 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                      placeholder="••••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignupPassword(!showSignupPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-800 font-medium cursor-pointer"
                    >
                      {showSignupPassword ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">Minimal 8 karakter.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Konfirmasi password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-20 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                      placeholder="••••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-800 font-medium cursor-pointer"
                    >
                      {showConfirmPassword ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                  </div>
                </div>

                {infoMsg && (
                  <p className="text-[12px] text-emerald-700 bg-emerald-50 p-2.5 rounded-md border border-emerald-100">
                    {infoMsg}
                  </p>
                )}

                {errorMsg && (
                  <p className="text-[12px] text-red-600 bg-red-50 p-2.5 rounded-md border border-red-100">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-md text-sm font-medium transition cursor-pointer"
                >
                  {isSubmitting ? 'Membuat akun...' : 'Buat akun'}
                </button>
              </form>

              <p className="text-xs text-gray-400 mt-4 text-center">
                Salah email?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="text-[#063A7B] font-semibold hover:underline cursor-pointer"
                >
                  Ganti email
                </button>
              </p>
            </>
          )}

          {/* === LANGKAH 3 DARI 3: LENGKAPI PROFIL === */}
          {mode === 'profile' && (
            <>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8F0FA] text-[#063A7B] text-[11px] font-semibold mb-3">
                Langkah 3 dari 3
              </span>
              <h2 className="text-[26px] font-bold text-[#1E293B] tracking-tight mb-1.5">
                Lengkapi profil Anda
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed mb-6">
                Data ini muncul di submission Anda dan membantu admin memverifikasi artefak Anda.
              </p>

              <form onSubmit={handleCompleteProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Nama lengkap
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                    placeholder="Maya Chen"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    NIM
                  </label>
                  <input
                    type="text"
                    value={studentNumber}
                    onChange={(e) => setStudentNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                    placeholder="26/512841/PA/22418"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Program studi
                  </label>
                  <select
                    value={programme}
                    onChange={(e) => setProgramme(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-md text-sm text-gray-800 bg-white focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                    required
                  >
                    {DIKE_PROGRAMMES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                {errorMsg && (
                  <p className="text-[12px] text-red-600 bg-red-50 p-2.5 rounded-md border border-red-100">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-md text-sm font-medium transition mt-2 cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan dan lanjutkan'}
                </button>
              </form>
            </>
          )}

          {/* === LUPA PASSWORD: KIRIM KODE RESET === */}
          {mode === 'forgot' && (
            <>
              <h2 className="text-[26px] font-bold text-[#1E293B] tracking-tight mb-1.5">
                Lupa password?
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed mb-6">
                Masukkan email akun Anda, kami akan mengirim kode 6 digit untuk reset password.
              </p>

              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                    placeholder="maya.chen@mail.ugm.ac.id"
                    required
                  />
                </div>

                {errorMsg && (
                  <p className="text-[12px] text-red-600 bg-red-50 p-2.5 rounded-md border border-red-100">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-md text-sm font-medium transition cursor-pointer"
                >
                  {isSubmitting ? 'Mengirim kode...' : 'Kirim kode reset'}
                </button>
              </form>

              <p className="text-xs text-gray-500 mt-5 text-center">
                Sudah ingat?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-[#063A7B] font-semibold hover:underline cursor-pointer"
                >
                  Kembali ke login
                </button>
              </p>
            </>
          )}

          {/* === RESET PASSWORD: KODE 6 DIGIT + PASSWORD BARU === */}
          {mode === 'reset' && (
            <>
              <h2 className="text-[26px] font-bold text-[#1E293B] tracking-tight mb-1.5">
                Reset password Anda
              </h2>
              <p className="text-xs text-gray-400 leading-relaxed mb-6">
                Masukkan kode 6 digit yang dikirim ke{' '}
                <span className="text-gray-600 font-medium">{forgotEmail}</span> lalu buat password baru.
              </p>

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-2">
                    Kode reset
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {resetDigits.map((digit, idx) => (
                      <input
                        key={idx}
                        ref={(el) => {
                          resetInputRefs.current[idx] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) =>
                          handleDigitChange(idx, e.target.value, resetDigits, setResetDigits, resetInputRefs)
                        }
                        onKeyDown={(e) => handleDigitKeyDown(idx, e, resetDigits, resetInputRefs)}
                        onPaste={(e) => handleDigitPaste(e, setResetDigits, resetInputRefs)}
                        className="h-12 w-full text-center text-lg font-semibold text-gray-800 border border-gray-200 rounded-lg focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                        aria-label={`Digit kode reset ke-${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Password baru
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-20 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                      placeholder="••••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-800 font-medium cursor-pointer"
                    >
                      {showNewPassword ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-1">Minimal 8 karakter.</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Konfirmasi password baru
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmNewPassword ? 'text' : 'password'}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 pr-20 border border-gray-200 rounded-md text-sm text-gray-800 placeholder-gray-300 focus:outline-none focus:border-[#063A7B] focus:ring-1 focus:ring-[#063A7B] transition"
                      placeholder="••••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmNewPassword(!showConfirmNewPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-800 font-medium cursor-pointer"
                    >
                      {showConfirmNewPassword ? 'Sembunyikan' : 'Tampilkan'}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-[12px] text-red-600 bg-red-50 p-2.5 rounded-md border border-red-100">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-md text-sm font-medium transition cursor-pointer"
                >
                  {isSubmitting ? 'Mereset password...' : 'Reset password'}
                </button>
              </form>

              <p className="text-xs text-gray-500 mt-5 text-center">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-[#063A7B] font-semibold hover:underline cursor-pointer"
                >
                  Kembali ke login
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}