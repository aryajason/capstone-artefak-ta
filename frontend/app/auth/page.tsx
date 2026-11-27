'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth, getHomeRouteByRole } from '../../lib/auth';
import { ApiError } from '../../lib/api';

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
    <div className="flex min-h-screen font-sans bg-[#F3F4F6]">
      {/* Sisi Kiri - Hero Biru UGM/DIKE + Ornamen Tile SVG */}
      <div className="hidden lg:flex lg:w-[44%] xl:w-[50%] bg-[#063A7B] text-white relative overflow-hidden flex-col justify-between p-11 xl:p-14 select-none">
        
        {/* === GRID ORNAMEN POJOK KANAN ATAS === */}
        <div
          className="absolute top-0 right-0 grid grid-cols-2 w-[164px] xl:w-[184px] pointer-events-none z-0"
          aria-hidden="true"
        >
          {/* Baris 1: Arches (Kiri) & Triangles (Kanan) */}
          <div className="aspect-square">
            <img src="/Tile/arches.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/triangles.svg" alt="" className="w-full h-full object-cover block" />
          </div>

          {/* Baris 2: Kosong (Kiri) & Flower (Kanan) */}
          <div className="aspect-square" />
          <div className="aspect-square">
            <img src="/Tile/flower.svg" alt="" className="w-full h-full object-cover block" />
          </div>

          {/* Baris 3: Kosong (Kiri) & Checker (Kanan) */}
          <div className="aspect-square" />
          <div className="aspect-square">
            <img src="/Tile/checker.svg" alt="" className="w-full h-full object-cover block" />
          </div>

          {/* Baris 4: Quarter (Kiri) & Cross (Kanan) */}
          <div className="aspect-square">
            <img src="/Tile/quarter.svg" alt="" className="w-full h-full object-cover block" />
          </div>
          <div className="aspect-square">
            <img src="/Tile/cross.svg" alt="" className="w-full h-full object-cover block" />
          </div>

          {/* Baris 5: Kosong (Kiri) & Ring Fade (Kanan) */}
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
          {/* Baris 1: Kosong, Kosong, Sparkle Tile */}
          <div className="aspect-square" />
          <div className="aspect-square" />
          <div className="aspect-square">
            <img src="/Tile/sparkleTile.svg" alt="" className="w-full h-full object-cover block" />
          </div>

          {/* Baris 2: Half Pill, Capsules, Flower */}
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
            {/* Badge Logo DIKE */}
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
            Department of Computer Science and Electronics
          </p>
        </div>

        {/* === KONTEN TENGAH (JUDUL UTAMA) === */}
        <div className="relative z-10 max-w-sm my-auto pr-6">
          <h1 className="text-4xl xl:text-[42px] font-bold mb-4 tracking-tight leading-[1.15] text-white">
            Thesis Artifact
            <br />
            Repository
          </h1>
          <p className="text-blue-100/80 text-sm xl:text-[15px] leading-relaxed font-normal">
            A trusted institutional repository for submitting, reviewing, and verifying digital thesis artifacts.
          </p>
        </div>

        {/* === FOOTER KIRI === */}
        <div className="relative z-10 text-[11px] xl:text-xs text-blue-100/75">
          Department of Computer Science and Electronics · Universitas Gadjah Mada
        </div>
      </div>

      {/* Sisi Kanan - Form Login */}
      <div className="w-full lg:w-[56%] xl:w-[57%] flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[420px] bg-white p-8 sm:p-10 rounded-xl shadow-[0_2px_16px_rgba(0,0,0,0.03)] border border-gray-100">
          {/* Header Mobile (Muncul hanya di layar kecil saat panel biru tersembunyi) */}
          <div className="flex items-center space-x-2.5 mb-6 lg:hidden">
            <div className="bg-[#063A7B] text-white font-extrabold px-2.5 py-1 rounded text-xs">
              DIKE
            </div>
            <span className="text-xs font-medium text-gray-500">
              DCSE · Universitas Gadjah Mada
            </span>
          </div>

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
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Password
              </label>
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
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-500 hover:text-gray-800 font-medium"
                >
                  {showPassword ? 'Hide' : 'Show'}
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
              className="w-full py-2.5 px-4 bg-[#1D2B44] hover:bg-[#131D30] disabled:opacity-50 text-white rounded-md text-sm font-medium transition mt-3 cursor-pointer"
            >
              {isSubmitting ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p className="text-[11px] text-gray-400 mt-6 leading-relaxed text-center">
            After login, you will be directed to the appropriate interface based on your assigned role.
          </p>

          {/* Akun demo asli dari seed backend */}
          <div className="mt-6 border-t border-gray-100 pt-4 text-[10px] text-gray-400 space-y-0.5">
            <p className="font-semibold text-gray-500">Demo Accounts:</p>
            <p>Student: maya@mail.ugm.ac.id / maya-password-123</p>
            <p>Admin: rizky@ugm.ac.id / rizky-password-123</p>
            <p>Faculty Admin: sari@ugm.ac.id / sari-password-123</p>
          </div>
        </div>
      </div>
    </div>
  );
}