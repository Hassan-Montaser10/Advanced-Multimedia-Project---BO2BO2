import logo from '../assets/icons/Logo.png';

export default function Navbar() {
  return (
    <header className="bg-white shadow-sm">
      <div className="mx-auto flex h-[60px] max-w-[1024px] items-center gap-3 px-6">
        <img src={logo} alt="" className="h-8 w-auto" />
        <span className="text-[22px] font-bold text-[#14263d]">بؤبؤ</span>
      </div>
    </header>
  );
}
