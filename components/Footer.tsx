import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#1d2f27] bg-[#050b09]">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <div>
          <Link
            href="/"
            className="text-3xl tracking-wider text-[#eef5ef]"
            style={{ fontFamily: "Anton, sans-serif" }}
          >
            BOOKMY<span className="text-[#c8ff4d]">TURF</span>
          </Link>
          <p className="mt-3 text-sm text-[#8da397] max-w-xs leading-relaxed">
            Book football turfs by the hour in minutes. Easy online payment, no
            phone calls, no double bookings.
          </p>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c8ff4d]">
            Explore
          </p>
          <ul className="mt-3 space-y-2 text-sm text-[#8da397]">
            <li>
              <Link href="/" className="hover:text-[#eef5ef] transition-colors">
                Home
              </Link>
            </li>
            <li>
              <Link
                href="/turfs"
                className="hover:text-[#eef5ef] transition-colors"
              >
                Browse Turfs
              </Link>
            </li>
            <li>
              <Link
                href="/login"
                className="hover:text-[#eef5ef] transition-colors"
              >
                Sign in
              </Link>
            </li>
            <li>
              <Link
                href="/register"
                className="hover:text-[#eef5ef] transition-colors"
              >
                Create account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#c8ff4d]">
            Booking Rules
          </p>
          <ul className="mt-3 space-y-2 text-sm text-[#8da397]">
            <li>1-hour games in local time.</li>
            <li>Unpaid holds release after 10 minutes.</li>
            <li>Safe online payments via Stripe.</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#1d2f27]/70">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#8da397]">
          <span>BookMyTurf — Football turf booking</span>
          <span>All prices shown in BDT (৳)</span>
        </div>
      </div>
    </footer>
  );
}
