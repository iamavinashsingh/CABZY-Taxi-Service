import { useContext, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Eye, EyeOff, Lock } from 'lucide-react'
import { UserDataContext } from '@/context/UserContext'
import { CaptainDataContext } from '@/context/CaptainContext'
import { SocketContext } from '@/context/SocketContext'
import { useToast } from '@/context/ToastContext'
import { api, persistSession } from '@/lib/api'
import { cn, getErrorMessage } from '@/lib/utils'
import { CabzyLogo, CabzyMark } from '@/components/mobility/CabzyBrand'
import AppleButton from '@/components/apple/AppleButton'
import AmbientTaxiCanvas from '@/components/apple/AmbientTaxiCanvas'
import InteractiveRoutePreview from '@/components/apple/InteractiveRoutePreview'

const SPRING = { type: 'spring', stiffness: 460, damping: 36, mass: 0.8 }
const EASE = [0.25, 0.1, 0.25, 1]

function parseAuthRoute(pathname) {
  switch (pathname) {
    case '/signup':
      return { role: 'user', mode: 'signup' }
    case '/captain-login':
      return { role: 'captain', mode: 'login' }
    case '/captain-signup':
      return { role: 'captain', mode: 'signup' }
    default:
      return { role: 'user', mode: 'login' }
  }
}

function getAuthPath(role, mode) {
  if (role === 'captain') {
    return mode === 'signup' ? '/captain-signup' : '/captain-login'
  }
  return mode === 'signup' ? '/signup' : '/login'
}

export default function AuthPortal() {
  const location = useLocation()
  const navigate = useNavigate()
  const { setUser } = useContext(UserDataContext)
  const { setCaptain } = useContext(CaptainDataContext)
  const { syncSocketAuth } = useContext(SocketContext)
  const toast = useToast()

  const { role, mode } = parseAuthRoute(location.pathname)
  const isCaptain = role === 'captain'
  const isSignup = mode === 'signup'

  // Persistent shared state across switches = zero reset flash & instant responsiveness
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')

  // Captain vehicle fields with exact capacity rules
  const [vehicleModel, setVehicleModel] = useState('')
  const [vehicleColor, setVehicleColor] = useState('')
  const [vehiclePlate, setVehiclePlate] = useState('')
  const [vehicleType, setVehicleType] = useState('car')
  const [carCapacity, setCarCapacity] = useState(4)

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Strict derived capacity: bike = 1 fixed, auto = 3 fixed, car = 4 or 6 only
  const effectiveCapacity =
    vehicleType === 'motorcycle' ? 1 : vehicleType === 'auto' ? 3 : carCapacity

  const switchRoute = (nextRole, nextMode) => {
    setError('')
    const target = getAuthPath(nextRole, nextMode)
    if (target !== location.pathname) {
      navigate(target, { replace: true })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const minPasswordLen = isCaptain ? 6 : 8
    if (password.length < minPasswordLen) {
      setError(`Password must be at least ${minPasswordLen} characters long.`)
      return
    }

    if (isSignup) {
      if (firstName.trim().length < 3) {
        setError('First name must be at least 3 characters long.')
        return
      }
      if (!isCaptain && lastName.trim().length < 3) {
        setError('Last name must be at least 3 characters long.')
        return
      }
      if (isCaptain && lastName.trim() && lastName.trim().length < 3) {
        setError('Last name must be at least 3 characters long or left blank.')
        return
      }
    }

    setSubmitting(true)
    try {
      if (!isCaptain && !isSignup) {
        const res = await api.post('/users/login', { email: email.trim().toLowerCase(), password })
        persistSession(res.data.token, 'user')
        setUser(res.data.user)
        syncSocketAuth()
        toast.success(`Welcome back, ${res.data.user?.fullname?.firstname || 'rider'}.`)
        navigate('/home', { replace: true })
      } else if (!isCaptain && isSignup) {
        const res = await api.post('/users/register', {
          fullname: { firstname: firstName.trim(), lastname: lastName.trim() },
          email: email.trim().toLowerCase(),
          password,
        })
        persistSession(res.data.token, 'user')
        setUser(res.data.user)
        syncSocketAuth()
        toast.success('Your Cabzy account is ready.')
        navigate('/home', { replace: true })
      } else if (isCaptain && !isSignup) {
        const res = await api.post('/captains/login', { email: email.trim().toLowerCase(), password })
        persistSession(res.data.token, 'captain')
        setCaptain(res.data.captain)
        syncSocketAuth()
        toast.success(`Ready for dispatch, ${res.data.captain?.fullname?.firstname || 'captain'}.`)
        navigate('/captain-home', { replace: true })
      } else {
        const res = await api.post('/captains/register', {
          fullname: { firstname: firstName.trim(), lastname: lastName.trim() },
          email: email.trim().toLowerCase(),
          password,
          vehicle: {
            model: vehicleModel.trim(),
            color: vehicleColor.trim(),
            plate: vehiclePlate.trim().toUpperCase(),
            vehicleType,
            capacity: effectiveCapacity,
          },
        })
        persistSession(res.data.token, 'captain')
        setCaptain(res.data.captain)
        syncSocketAuth()
        toast.success('Captain account registered.')
        navigate('/captain-home', { replace: true })
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to complete request. Please check your details.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className={cn(
        'min-h-dvh-screen relative flex flex-col overflow-x-clip transition-colors duration-300 ease-out',
        isCaptain ? 'bg-[#1d1d1f] text-white' : 'bg-[#f5f5f7] text-[#1d1d1f]'
      )}
    >
      {/* Whisper-quiet muted-gray wind & taxi vector atmosphere */}
      <AmbientTaxiCanvas tone={isCaptain ? 'dark' : 'light'} />

      {/* Slim Apple Global Bar (44px) */}
      <header
        className={cn(
          'sticky top-0 z-30 border-b transition-colors duration-300',
          isCaptain ? 'bg-[#000000] border-white/[0.1]' : 'bg-[#ffffff] border-[#e0e0e0]'
        )}
      >
        <div className="mx-auto flex h-12 max-w-[1280px] items-center justify-between px-5 sm:px-8">
          <Link to="/" className="shrink-0">
            <CabzyLogo tone={isCaptain ? 'dark' : 'light'} size="sm" />
          </Link>
          <Link
            to="/"
            className={cn(
              'text-[13px] font-normal transition-opacity hover:opacity-70',
              isCaptain ? 'text-[#2997ff]' : 'text-[#0066cc]'
            )}
          >
            Back to Home
          </Link>
        </div>
      </header>

      {/* Single Persistent Split Layout — Never Unmounts on Role/Mode Switch */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-1 items-center justify-center px-4 py-10 sm:px-8 sm:py-14">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Left Editorial Column (Desktop) */}
          <div className="hidden lg:col-span-6 lg:block">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={role}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: EASE }}
              >
                <p
                  className={cn(
                    'text-[13px] font-semibold tracking-[0.02em]',
                    isCaptain ? 'text-[#2997ff]' : 'text-[#0066cc]'
                  )}
                >
                  {isCaptain ? 'Cabzy Captain' : 'Cabzy ID'}
                </p>
                <h2 className="mt-2 font-display text-[44px] font-semibold leading-[1.07] tracking-[-0.03em]">
                  {isCaptain
                    ? 'Built for every mile on the road.'
                    : 'Every trip, thoughtfully simple.'}
                </h2>
                <p
                  className={cn(
                    'mt-4 max-w-[430px] text-[17px] font-normal leading-[1.47]',
                    isCaptain ? 'text-[#cccccc]' : 'text-[#6e6e73]'
                  )}
                >
                  {isCaptain
                    ? 'A quiet, dark cockpit for managing availability, verifying 6-digit OTPs, and tracking completed earnings.'
                    : 'Compare live dynamic fares across Go, Auto, and Bike, track your captain live, and board with OTP verification.'}
                </p>
              </motion.div>
            </AnimatePresence>

            <div className="mt-8 max-w-[460px]">
              <InteractiveRoutePreview
                tone={isCaptain ? 'dark' : 'light'}
                origin={isCaptain ? 'Partner Zone' : 'Pickup'}
                destination={isCaptain ? 'Next Dispatch' : 'Destination'}
                distance={isCaptain ? 'Live GPS' : 'Dynamic'}
                eta={isCaptain ? '75% Share' : 'OTP Ready'}
              />
            </div>
          </div>

          {/* Right Persistent Auth Card */}
          <div className="mx-auto w-full max-w-[440px] lg:col-span-6 lg:ml-auto lg:mr-0">
            <div
              className={cn(
                'rounded-[20px] border p-6 transition-colors duration-300 sm:p-8',
                isCaptain
                  ? 'bg-[#272729] border-white/[0.1] text-white'
                  : 'bg-white border-[#e0e0e0] text-[#1d1d1f]'
              )}
            >
              {/* Brand Mark & Title */}
              <div className="mb-6 flex flex-col items-center text-center">
                <CabzyMark className="h-11 w-11" tone={isCaptain ? 'dark' : 'light'} />
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${role}-${mode}-title`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    className="mt-3.5"
                  >
                    <h1 className="font-display text-[26px] font-semibold tracking-[-0.025em]">
                      {isCaptain
                        ? isSignup ? 'Become a Captain' : 'Captain Sign In'
                        : isSignup ? 'Create your account' : 'Sign in to Cabzy'}
                    </h1>
                    <p
                      className={cn(
                        'mt-1 text-[14px]',
                        isCaptain ? 'text-[#cccccc]' : 'text-[#6e6e73]'
                      )}
                    >
                      {isCaptain
                        ? isSignup ? 'Register your vehicle to start driving.' : 'Enter your partner credentials.'
                        : isSignup ? 'Get started in under a minute.' : 'Sign in with your Cabzy ID.'}
                    </p>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Instant Spring Switcher 1: Rider <-> Captain */}
              <div
                role="tablist"
                aria-label="Account role"
                className={cn(
                  'relative grid grid-cols-2 rounded-full p-1 text-[13px] font-semibold transition-colors duration-300',
                  isCaptain ? 'bg-[#1c1c1e]' : 'bg-[#f5f5f7]'
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isCaptain}
                  onClick={() => switchRoute('user', mode)}
                  className={cn(
                    'relative z-10 h-9 rounded-full transition-colors duration-200',
                    !isCaptain ? 'text-[#1d1d1f]' : 'text-[#a1a1a6] hover:text-white'
                  )}
                >
                  {!isCaptain && (
                    <motion.span
                      layoutId="portal-role-thumb"
                      transition={SPRING}
                      className="absolute inset-0 -z-10 rounded-full bg-white border border-black/[0.06]"
                    />
                  )}
                  Rider
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={isCaptain}
                  onClick={() => switchRoute('captain', mode)}
                  className={cn(
                    'relative z-10 h-9 rounded-full transition-colors duration-200',
                    isCaptain ? 'text-white' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                  )}
                >
                  {isCaptain && (
                    <motion.span
                      layoutId="portal-role-thumb"
                      transition={SPRING}
                      className="absolute inset-0 -z-10 rounded-full bg-[#3a3a3c]"
                    />
                  )}
                  Captain
                </button>
              </div>

              {/* Instant Spring Switcher 2: Sign In <-> Create Account */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className={cn(
                  'mt-4 flex border-b transition-colors duration-300',
                  isCaptain ? 'border-white/[0.1]' : 'border-[#e8e8ed]'
                )}
              >
                {[
                  { id: 'login', label: 'Sign In' },
                  { id: 'signup', label: 'Create Account' },
                ].map((tab) => {
                  const active = mode === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => switchRoute(role, tab.id)}
                      className={cn(
                        'relative flex-1 pb-2.5 text-[13.5px] font-semibold transition-colors',
                        active
                          ? isCaptain ? 'text-white' : 'text-[#1d1d1f]'
                          : isCaptain ? 'text-[#8e8e93] hover:text-white' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                      )}
                    >
                      {tab.label}
                      {active && (
                        <motion.span
                          layoutId="portal-mode-bar"
                          transition={SPRING}
                          className={cn(
                            'absolute inset-x-6 bottom-0 h-[2px] rounded-full',
                            isCaptain ? 'bg-[#2997ff]' : 'bg-[#0066cc]'
                          )}
                        />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Validation / API Error Banner */}
              <AnimatePresence initial={false}>
                {error && (
                  <motion.div
                    role="alert"
                    initial={{ opacity: 0, height: 0, marginTop: 0 }}
                    animate={{ opacity: 1, height: 'auto', marginTop: 16 }}
                    exit={{ opacity: 0, height: 0, marginTop: 0 }}
                    transition={{ duration: 0.2, ease: EASE }}
                    className="overflow-hidden"
                  >
                    <div
                      className={cn(
                        'flex items-start gap-2.5 rounded-[12px] border px-3.5 py-3 text-[13px]',
                        isCaptain
                          ? 'border-[#ff453a]/35 bg-[#ff453a]/12 text-[#ffb4b0]'
                          : 'border-[#ff3b30]/25 bg-[#ff3b30]/8 text-[#d70015]'
                      )}
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                {/* Smooth expandable Name fields on Create Account */}
                <AnimatePresence initial={false}>
                  {isSignup && (
                    <motion.div
                      key="name-fields"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.24, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <div className="grid grid-cols-1 gap-3 pb-0.5 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="auth-firstname"
                            className={cn('mb-1 block text-[12.5px] font-medium', isCaptain ? 'text-[#cccccc]' : 'text-[#333333]')}
                          >
                            First name
                          </label>
                          <input
                            id="auth-firstname"
                            type="text"
                            required={isSignup}
                            minLength={3}
                            autoComplete="given-name"
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="Aarav"
                            className={isCaptain ? 'apple-input-dark h-11' : 'apple-input-light h-11'}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="auth-lastname"
                            className={cn('mb-1 block text-[12.5px] font-medium', isCaptain ? 'text-[#cccccc]' : 'text-[#333333]')}
                          >
                            Last name
                          </label>
                          <input
                            id="auth-lastname"
                            type="text"
                            required={isSignup && !isCaptain}
                            minLength={!isCaptain ? 3 : undefined}
                            autoComplete="family-name"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Sharma"
                            className={isCaptain ? 'apple-input-dark h-11' : 'apple-input-light h-11'}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div>
                  <label
                    htmlFor="auth-email"
                    className={cn('mb-1 block text-[12.5px] font-medium', isCaptain ? 'text-[#cccccc]' : 'text-[#333333]')}
                  >
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isCaptain ? 'captain@example.com' : 'name@example.com'}
                    className={isCaptain ? 'apple-input-dark' : 'apple-input-light'}
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className={cn('mb-1 block text-[12.5px] font-medium', isCaptain ? 'text-[#cccccc]' : 'text-[#333333]')}
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={isCaptain ? 6 : 8}
                      autoComplete={isSignup ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isCaptain ? 'Min. 6 characters' : 'Min. 8 characters'}
                      className={cn(isCaptain ? 'apple-input-dark' : 'apple-input-light', 'pr-11')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className={cn(
                        'absolute right-3 top-1/2 -translate-y-1/2 p-1 transition-colors',
                        isCaptain ? 'text-[#8e8e93] hover:text-white' : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                      )}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Captain Vehicle Section with Exact Capacity Rules */}
                <AnimatePresence initial={false}>
                  {isCaptain && isSignup && (
                    <motion.div
                      key="captain-vehicle-fields"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.26, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <div className="mt-1 space-y-3 rounded-[14px] border border-white/[0.1] bg-[#1c1c1e] p-4">
                        <p className="text-[12.5px] font-semibold text-white">Vehicle Details</p>

                        <input
                          id="vehicle-model"
                          type="text"
                          required={isCaptain && isSignup}
                          minLength={3}
                          aria-label="Vehicle model"
                          value={vehicleModel}
                          onChange={(e) => setVehicleModel(e.target.value)}
                          placeholder="Vehicle model (e.g. Maruti Dzire)"
                          className="apple-input-dark h-11 bg-[#272729]"
                        />

                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            id="vehicle-color"
                            type="text"
                            required={isCaptain && isSignup}
                            minLength={3}
                            aria-label="Vehicle color"
                            value={vehicleColor}
                            onChange={(e) => setVehicleColor(e.target.value)}
                            placeholder="Color"
                            className="apple-input-dark h-11 bg-[#272729]"
                          />
                          <input
                            id="vehicle-plate"
                            type="text"
                            required={isCaptain && isSignup}
                            minLength={3}
                            aria-label="Plate number"
                            value={vehiclePlate}
                            onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                            placeholder="DL01AB1234"
                            className="apple-input-dark h-11 bg-[#272729] font-mono uppercase"
                          />
                        </div>

                        <div>
                          <label htmlFor="vehicle-type" className="mb-1 block text-[12px] text-[#cccccc]">
                            Vehicle type
                          </label>
                          <select
                            id="vehicle-type"
                            required={isCaptain && isSignup}
                            value={vehicleType}
                            onChange={(e) => {
                              const nextType = e.target.value
                              setVehicleType(nextType)
                              if (nextType === 'car' && carCapacity !== 4 && carCapacity !== 6) {
                                setCarCapacity(4)
                              }
                            }}
                            className="apple-input-dark h-11 bg-[#272729]"
                          >
                            <option value="car" className="bg-[#1d1d1f] text-white">Car / Sedan</option>
                            <option value="auto" className="bg-[#1d1d1f] text-white">Auto Rickshaw</option>
                            <option value="motorcycle" className="bg-[#1d1d1f] text-white">Bike / Motorcycle</option>
                          </select>
                        </div>

                        {/* Strict Passenger Capacity Rule */}
                        <div>
                          <div className="mb-1.5 flex items-center justify-between">
                            <span className="text-[12px] text-[#cccccc]">Passenger seats</span>
                            {vehicleType !== 'car' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8e8e93]">
                                <Lock className="h-3 w-3" />
                                Fixed
                              </span>
                            )}
                          </div>

                          {vehicleType === 'car' ? (
                            <div
                              role="radiogroup"
                              aria-label="Car seating capacity"
                              className="grid grid-cols-2 gap-2"
                            >
                              {[4, 6].map((seats) => {
                                const selected = carCapacity === seats
                                return (
                                  <button
                                    key={seats}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    onClick={() => setCarCapacity(seats)}
                                    className={cn(
                                      'h-11 rounded-[10px] border text-[14px] font-medium transition-colors duration-150',
                                      selected
                                        ? 'border-[#2997ff] bg-[#2997ff]/15 text-white'
                                        : 'border-[#3a3a3c] bg-[#272729] text-[#cccccc] hover:border-[#636366]'
                                    )}
                                  >
                                    {seats} Seats
                                  </button>
                                )
                              })}
                            </div>
                          ) : (
                            <input
                              id="vehicle-capacity-locked"
                              type="text"
                              value={`${effectiveCapacity} ${effectiveCapacity === 1 ? 'Seat' : 'Seats'}`}
                              disabled
                              readOnly
                              aria-label="Fixed seating capacity"
                              className="apple-input-dark h-11 opacity-85"
                            />
                          )}

                          <p className="mt-1.5 text-[11.5px] text-[#8e8e93]">
                            {vehicleType === 'motorcycle'
                              ? 'Motorcycles are fixed at 1 passenger seat.'
                              : vehicleType === 'auto'
                                ? 'Auto rickshaws are fixed at 3 passenger seats.'
                                : 'Choose between 4-seat and 6-seat car configurations.'}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Pure text-only Apple pill submit button */}
                <AppleButton
                  id="auth-submit"
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={submitting}
                  loadingText={isSignup ? 'Creating account…' : 'Signing in…'}
                  className="mt-2 w-full"
                >
                  {isCaptain
                    ? isSignup ? 'Create Captain Account' : 'Enter Console'
                    : isSignup ? 'Create Account' : 'Continue'}
                </AppleButton>
              </form>

              <p
                className={cn(
                  'mt-5 text-center text-[13.5px]',
                  isCaptain ? 'text-[#8e8e93]' : 'text-[#6e6e73]'
                )}
              >
                {isSignup ? 'Already have an account? ' : 'New to Cabzy? '}
                <button
                  type="button"
                  onClick={() => switchRoute(role, isSignup ? 'login' : 'signup')}
                  className={cn(
                    'font-medium hover:underline',
                    isCaptain ? 'text-[#2997ff]' : 'text-[#0066cc]'
                  )}
                >
                  {isSignup ? 'Sign in' : 'Create an account'}
                </button>
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
