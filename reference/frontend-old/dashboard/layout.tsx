import { LayoutGrid, FileText, Upload, Database, Bell, HelpCircle } from 'lucide-react';
import Link from 'next/link';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-[#F8F9FA] text-gray-800 font-sans">
      {/* Sidebar Gelap - Responsif Lebar */}
      {/* 
        - W-20 (80px) untuk mode mobile.
        - md:w-64 (256px) untuk mode desktop/layar yang lebih besar.
      */}
      <aside className="w-20 md:w-64 bg-[#0D1117] text-white flex flex-col justify-between p-4 md:p-6 shrink-0 transition-all duration-300">
        <div>
          {/* Header Brand UGM */}
          <div className="flex items-center space-x-0 md:space-x-3 mb-8 justify-center md:justify-start">
            <div className="bg-white text-black font-bold px-2 py-1 rounded text-xs shrink-0">
              UGM
            </div>
            {/* Teks UGM disembunyikan di layar kecil */}
            <div className="hidden md:block">
              <h2 className="font-semibold text-xs leading-tight">Universitas Gadjah Mada</h2>
              <p className="text-[10px] text-gray-400">Computer Science & Electronics</p>
            </div>
          </div>

          {/* Label Workspace disembunyikan di layar kecil */}
          <div className="hidden md:block text-[10px] font-semibold text-gray-400 tracking-wider uppercase mb-3">
            Student Workspace
          </div>

          {/* Navigasi Sidebar */}
          <nav className="space-y-2">
            <Link href="/dashboard" className="flex items-center justify-center md:justify-start space-x-0 md:space-x-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-md text-xs font-medium transition" title="Dashboard">
              <LayoutGrid size={20} className="shrink-0" />
              {/* Teks Navigasi disembunyikan di layar kecil */}
              <span className="hidden md:block">Dashboard</span>
            </Link>
            <Link href="/dashboard/submissions" className="flex items-center justify-center md:justify-start space-x-0 md:space-x-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-md text-xs font-medium transition" title="My Submissions">
              <FileText size={20} className="shrink-0" />
              <span className="hidden md:block">My Submissions</span>
            </Link>
            <Link href="/dashboard/upload" className="flex items-center justify-center md:justify-start space-x-0 md:space-x-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-md text-xs font-medium transition" title="Upload Artifact">
              <Upload size={20} className="shrink-0" />
              <span className="hidden md:block">Upload Artifact</span>
            </Link>
            <Link href="/dashboard/repository" className="flex items-center justify-center md:justify-start space-x-0 md:space-x-3 px-3 py-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-md text-xs font-medium transition" title="Repository">
              <Database size={20} className="shrink-0" />
              <span className="hidden md:block">Repository</span>
            </Link>
          </nav>
        </div>

        {/* User Info di Bagian Bawah */}
        <div className="border-t border-gray-800 pt-4 flex flex-col items-center md:items-start">
          {/* Tampilkan inisial saja di mobile, nama lengkap di desktop */}
          <div className="font-medium text-xs hidden md:block">Maya Chen</div>
          <div className="font-bold text-sm md:hidden bg-gray-800 w-8 h-8 flex items-center justify-center rounded-full">MC</div>
          <div className="text-[10px] text-gray-400 hidden md:block">MSc Human-Computer Interaction</div>
        </div>
      </aside>

      {/* Konten Utama */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Navbar Atas */}
        {/* Padding responsif dan penyederhanaan breadcrumb */}
        <header className="flex justify-between items-center px-4 md:px-8 py-4 bg-white border-b border-gray-100 text-xs text-gray-500 shrink-0">
          <div className="truncate w-32 md:w-auto">DCSE Thesis Artifact Repository / Dashboard</div>
          <div className="flex items-center space-x-3 md:space-x-4">
            <HelpCircle size={16} className="cursor-pointer hover:text-gray-700 hidden sm:block" />
            <Bell size={16} className="cursor-pointer hover:text-gray-700" />
            <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center font-bold text-gray-600 text-xs shrink-0">
              MC
            </div>
          </div>
        </header>

        {/* Isi Dashboard */}
        <div className="flex-1 overflow-auto">
          {children}
        </div>
      </main>
    </div>
  );
}