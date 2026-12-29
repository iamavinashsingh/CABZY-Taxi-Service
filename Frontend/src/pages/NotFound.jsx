import { Link } from 'react-router-dom'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'

export default function NotFound() {
  return (
    <div className="h-dvh-screen flex flex-col justify-between bg-[#f5f5f7] px-6 py-8 text-[#1d1d1f]">
      <Link to="/" className="w-fit">
        <CabzyLogo tone="light" />
      </Link>

      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <p className="font-mono text-[13px] font-semibold tracking-[0.08em] text-[#0066cc] uppercase">
          Route 404
        </p>
        <h1 className="mt-3 font-display text-[36px] font-semibold leading-tight tracking-[-0.03em] sm:text-[44px]">
          This street isn&apos;t on our map.
        </h1>
        <p className="mt-3 text-[17px] leading-[1.47] text-[#6e6e73]">
          The page you tried to reach may have moved or doesn&apos;t exist.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="apple-btn-primary-lg">
            Back to Home
          </Link>
          <Link to="/home" className="apple-btn-outline h-12 px-7 text-[17px]">
            Book a Ride
          </Link>
        </div>
      </div>

      <p className="text-center text-[12px] text-[#6e6e73]">
        Copyright © {new Date().getFullYear()} Cabzy Inc.
      </p>
    </div>
  )
}
