function Footer() {
  return (
    <footer className="flex flex-col items-center bg-gray-800 text-white px-1 pt-5 pb-1">
      <div className=" mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr] gap-10">
        <div className="flex flex-col gap-2 lg:text-left">
          <p className="text-2xl">Quick Links</p>
          <a
            href="#credits"
            className="hover:text-gray-400 focus:text-gray-400 underline"
          >
            Credits
          </a>
          <a
            href="#about"
            className="hover:text-gray-400 focus:text-gray-400 underline"
          >
            About
          </a>
          <a
            href="#contact"
            className="hover:text-gray-400 focus:text-gray-400 underline"
          >
            Contact
          </a>
        </div>
        <div className="flex flex-col gap-2 lg:text-center">
          <p className="text-2xl">Support</p>
          <a
            href="#FAQ"
            className="hover:text-gray-400 focus:text-gray-400 underline"
          >
            FAQ
          </a>
          <a
            href="#Privacy"
            className="hover:text-gray-400 focus:text-gray-400 underline"
          >
            Privacy Policy
          </a>
          <a
            href="#Terms"
            className="hover:text-gray-400 focus:text-gray-400 underline"
          >
            Terms & Conditions
          </a>
        </div>
        <div className="flex flex-col gap-2 lg:text-right">
          <p className="text-2xl">Northumbria University</p>
          <p className="text-amber-400">KV6014</p>
          <p className="text-amber-400">Group AG4</p>
        </div>
      </div>

      <div>
        <p>© 2026 StatComm. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
