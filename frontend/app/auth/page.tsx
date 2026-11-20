'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth, getHomeRouteByRole } from '../../lib/auth';
import { ApiError } from '../../lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const loggedInUser = await login(email, password);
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

  return (
    <div className="flex min-h-screen font-sans bg-[#F8F9FA]">
      {/* Sisi Kiri - Hero Dark */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#0D1117] text-white p-12 flex-col justify-between">
        <div>
          <div className="flex items-center space-x-3 mb-8">
            <div className="bg-white text-black font-bold px-3 py-1.5 rounded text-sm">
              UGM
            </div>
            <div>
              <h2 className="font-semibold text-sm leading-tight">Universitas Gadjah Mada</h2>
              <p className="text-xs text-gray-400">Department of Computer Science and Electronics</p>
            </div>
          </div>
        </div>

        <div className="max-w-md my-auto">
          <h1 className="text-4xl font-bold mb-4 tracking-tight">Thesis Artifact Repository</h1>
          <p className="text-gray-400 text-sm leading-relaxed">
            A trusted institutional repository for submitting, reviewing, and verifying digital thesis artifacts.
          </p>
        </div>

        <div className="text-xs text-gray-500">
          Department of Computer Science and Electronics · Universitas Gadjah Mada
        </div>
      </div>

      {/* Sisi Kanan - Form Login */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <div className="w-full max-w-md bg-white p-8 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Login</h2>
          <p className="text-xs text-gray-500 mb-6">
            Use your institutional account to access the repository.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="maya@mail.ugm.ac.id"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm text-gray-900 placeholder-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="••••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-xs text-gray-500 hover:text-gray-700 font-medium"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p className="text-[12px] text-red-500 bg-red-50 p-2 rounded border border-red-100">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2 px-4 bg-[#1E293B] hover:bg-[#0F172A] disabled:opacity-50 text-white rounded-md text-sm font-medium transition mt-2"
            >
              {isSubmitting ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p className="text-[11px] text-gray-400 mt-6 leading-relaxed text-center">
            After login, you will be directed to the appropriate interface based on your assigned role.
          </p>

          {/* Akun demo asli dari seed backend */}
          <div className="mt-6 border-t pt-4 text-[10px] text-gray-400 space-y-0.5">
            <p><strong>Demo Accounts:</strong></p>
            <p>Student: maya@mail.ugm.ac.id / maya-password-123</p>
            <p>Admin: rizky@ugm.ac.id / rizky-password-123</p>
            <p>Faculty Admin: sari@ugm.ac.id / sari-password-123</p>
          </div>
        </div>
      </div>
    </div>
  );
}