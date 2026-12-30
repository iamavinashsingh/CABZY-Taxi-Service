import { useContext, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Camera,
  CreditCard,
  Globe,
  History,
  Home as HomeIcon,
  Lock,
  LogOut,
  MapPin,
  Mic,
  PhoneCall,
  Plus,
  Shield,
  ShieldAlert,
  Sliders,
  Trash2,
  User,
  VolumeX,
  Wallet,
  Wind,
  Accessibility,
  MessageSquare,
} from 'lucide-react'
import { UserDataContext } from '@/context/UserContext'
import { useToast } from '@/context/ToastContext'
import { api, clearSession, persistSession } from '@/lib/api'
import { processAvatarFile } from '@/lib/imageUpload'
import { formatDateTime, getErrorMessage, getPersonName } from '@/lib/utils'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import Avatar from '@/components/mobility/Avatar'
import NotificationBell from '@/components/mobility/NotificationBell'
import SettingToggleRow from '@/components/mobility/SettingToggleRow'
import AppleButton from '@/components/apple/AppleButton'

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'places', label: 'Saved Places', icon: MapPin },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'safety', label: 'Safety & Privacy', icon: Shield },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'preferences', label: 'Ride Preferences', icon: Sliders },
  { id: 'security', label: 'Security', icon: Lock },
]

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'ta', label: 'தமிழ் (Tamil)' },
  { value: 'te', label: 'తెలుగు (Telugu)' },
  { value: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
  { value: 'mr', label: 'मराठी (Marathi)' },
  { value: 'bn', label: 'বাংলা (Bengali)' },
]

export default function UserAccount() {
  const navigate = useNavigate()
  const { user, setUser, clearUser } = useContext(UserDataContext)
  const toast = useToast()
  const fileInputRef = useRef(null)

  const [activeSection, setActiveSection] = useState('profile')
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [saving, setSaving] = useState(false)

  // Profile fields
  const [firstname, setFirstname] = useState('')
  const [lastname, setLastname] = useState('')
  const [phone, setPhone] = useState('')
  const [gender, setGender] = useState('')
  const [dob, setDob] = useState('')

  // Saved places
  const [savedPlaces, setSavedPlaces] = useState([])
  const [newPlaceLabel, setNewPlaceLabel] = useState('')
  const [newPlaceAddress, setNewPlaceAddress] = useState('')
  const [newPlaceType, setNewPlaceType] = useState('home')

  // Emergency contact
  const [emergencyName, setEmergencyName] = useState('')
  const [emergencyPhone, setEmergencyPhone] = useState('')
  const [emergencyRelation, setEmergencyRelation] = useState('')

  // Preferences
  const [prefs, setPrefs] = useState({
    defaultPayment: 'cash',
    upiId: '',
    language: 'en',
    ridePinEnabled: true,
    shareLiveLocation: true,
    sosAutoAlert: false,
    audioSafety: false,
    notifyRideUpdates: true,
    notifyReceipts: true,
    notifySafety: true,
    notifyPromos: false,
    accessibilityNeed: 'none',
    quietRide: false,
    acPreference: 'auto',
    communicationPref: 'call_or_chat',
  })

  // Password form
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)

  // Delete account modal
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [sosAlerts, setSosAlerts] = useState([])

  useEffect(() => {
    if (activeSection !== 'safety') return
    api
      .get('/users/sos')
      .then((res) => setSosAlerts(Array.isArray(res.data?.alerts) ? res.data.alerts : []))
      .catch(() => {})
  }, [activeSection])

  const handleResolveSos = async (alertId) => {
    try {
      const res = await api.patch(`/users/sos/${alertId}/resolve`)
      setSosAlerts((prev) => prev.map((a) => (a._id === alertId ? res.data.alert : a)))
      toast.success('SOS alert marked resolved.')
    } catch {
      toast.error('Could not update alert.')
    }
  }

  useEffect(() => {
    if (!user) return
    setFirstname(user.fullname?.firstname || '')
    setLastname(user.fullname?.lastname || '')
    setPhone(user.phone || '')
    setGender(user.gender || '')
    setDob(user.dob || '')
    setSavedPlaces(Array.isArray(user.savedPlaces) ? user.savedPlaces : [])
    setEmergencyName(user.emergencyContact?.name || '')
    setEmergencyPhone(user.emergencyContact?.phone || '')
    setEmergencyRelation(user.emergencyContact?.relation || '')
    setPrefs({
      defaultPayment: user.preferences?.defaultPayment || 'cash',
      upiId: user.preferences?.upiId || '',
      language: user.preferences?.language || 'en',
      ridePinEnabled: user.preferences?.ridePinEnabled ?? true,
      shareLiveLocation: user.preferences?.shareLiveLocation ?? true,
      sosAutoAlert: user.preferences?.sosAutoAlert ?? false,
      audioSafety: user.preferences?.audioSafety ?? false,
      notifyRideUpdates: user.preferences?.notifyRideUpdates ?? true,
      notifyReceipts: user.preferences?.notifyReceipts ?? true,
      notifySafety: user.preferences?.notifySafety ?? true,
      notifyPromos: user.preferences?.notifyPromos ?? false,
      accessibilityNeed: user.preferences?.accessibilityNeed || 'none',
      quietRide: user.preferences?.quietRide ?? false,
      acPreference: user.preferences?.acPreference || 'auto',
      communicationPref: user.preferences?.communicationPref || 'call_or_chat',
    })
  }, [user])

  const patchProfile = async (payload, successMessage) => {
    setSaving(true)
    try {
      const res = await api.patch('/users/profile', payload)
      if (res.data?.user) {
        setUser(res.data.user)
      }
      toast.success(successMessage)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save settings.'))
    } finally {
      setSaving(false)
    }
  }

  const handleAvatarSelected = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setAvatarBusy(true)
    try {
      const dataUrl = await processAvatarFile(file, 360, 0.85)
      const res = await api.patch('/users/avatar', { avatar: dataUrl })
      if (res.data?.user) setUser(res.data.user)
      toast.success('Profile photo updated.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not upload profile photo.'))
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleRemoveAvatar = async () => {
    setAvatarBusy(true)
    try {
      const res = await api.delete('/users/avatar')
      if (res.data?.user) setUser(res.data.user)
      toast.info('Profile photo removed.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove photo.'))
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleSaveProfile = (e) => {
    e.preventDefault()
    if (firstname.trim().length < 3 || lastname.trim().length < 3) {
      toast.error('First and last name must each be at least 3 characters.')
      return
    }
    patchProfile(
      {
        fullname: { firstname: firstname.trim(), lastname: lastname.trim() },
        phone: phone.trim(),
        gender,
        dob: dob.trim(),
      },
      'Profile details saved.'
    )
  }

  const handleAddPlace = async (e) => {
    e.preventDefault()
    const label = newPlaceLabel.trim()
    const address = newPlaceAddress.trim()
    if (!label || !address) {
      toast.error('Enter both a label and address.')
      return
    }
    if (savedPlaces.length >= 10) {
      toast.error('You can save up to 10 places.')
      return
    }
    const nextPlaces = [...savedPlaces, { label, address, type: newPlaceType }]
    await patchProfile({ savedPlaces: nextPlaces }, `Saved "${label}".`)
    setNewPlaceLabel('')
    setNewPlaceAddress('')
  }

  const handleRemovePlace = (index) => {
    const nextPlaces = savedPlaces.filter((_, idx) => idx !== index)
    patchProfile({ savedPlaces: nextPlaces }, 'Saved place removed.')
  }

  const handlePrefToggle = (key, value) => {
    const next = { ...prefs, [key]: value }
    setPrefs(next)
    patchProfile({ preferences: { [key]: value } }, 'Preference updated.')
  }

  const handleSaveSafety = (e) => {
    e.preventDefault()
    patchProfile(
      {
        emergencyContact: {
          name: emergencyName.trim(),
          phone: emergencyPhone.trim(),
          relation: emergencyRelation.trim(),
        },
      },
      'Emergency contact updated.'
    )
  }

  const handleSavePayments = (e) => {
    e.preventDefault()
    patchProfile(
      {
        preferences: {
          defaultPayment: prefs.defaultPayment,
          upiId: prefs.upiId.trim(),
        },
      },
      'Payment preferences saved.'
    )
  }

  const handleSaveRidePrefs = (e) => {
    e.preventDefault()
    patchProfile(
      {
        preferences: {
          language: prefs.language,
          accessibilityNeed: prefs.accessibilityNeed,
          acPreference: prefs.acPreference,
          communicationPref: prefs.communicationPref,
        },
      },
      'Ride preferences saved.'
    )
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.')
      return
    }
    setPasswordBusy(true)
    try {
      const res = await api.patch('/users/password', { currentPassword, newPassword })
      if (res.data?.token) persistSession(res.data.token, 'user')
      if (res.data?.user) setUser(res.data.user)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      toast.success('Password updated successfully.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update password.'))
    } finally {
      setPasswordBusy(false)
    }
  }

  const handleDeleteAccount = async (e) => {
    e.preventDefault()
    if (!deletePassword) {
      toast.error('Enter your password to confirm deletion.')
      return
    }
    setDeleting(true)
    try {
      await api.delete('/users/account', { data: { password: deletePassword } })
      clearSession()
      clearUser()
      toast.info('Your account has been deleted.')
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete account.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#e0e0e0] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/home"
              aria-label="Back to dashboard"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e0e0e0] bg-[#f5f5f7] text-[#1d1d1f] transition-colors hover:bg-[#e8e8ed]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link to="/home" className="hidden sm:block">
              <CabzyLogo tone="light" size="sm" subtitle="Rider" />
            </Link>
          </div>

          <nav className="flex items-center gap-1 rounded-full border border-[#e0e0e0] bg-[#f5f5f7] p-1">
            <Link
              to="/account"
              className="flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#1d1d1f] shadow-sm"
            >
              <User className="h-3.5 w-3.5 text-[#0066cc]" />
              Account
            </Link>
            <Link
              to="/history"
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-[#6e6e73] transition-colors hover:text-[#1d1d1f]"
            >
              <History className="h-3.5 w-3.5" />
              Ride History
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell role="user" tone="light" />
            <Link
              to="/users/logout"
              className="flex items-center gap-1.5 rounded-full border border-[#e0e0e0] px-3 py-1.5 text-[13px] font-medium text-[#6e6e73] transition-colors hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Profile Hero Card */}
        <section className="apple-card-light flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="relative">
              <Avatar person={user} fallback="RD" size="2xl" />
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload profile photo"
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#0066cc] text-white shadow-sm transition-transform hover:scale-105 disabled:opacity-50"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelected}
                className="hidden"
              />
            </div>

            <div className="min-w-0">
              <h1 className="truncate font-display text-[24px] font-semibold tracking-[-0.025em] capitalize sm:text-[28px]">
                {getPersonName(user, 'Cabzy Rider')}
              </h1>
              <p className="truncate text-[14px] text-[#6e6e73]">{user?.email}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-[#6e6e73]">
                <span className="rounded-full bg-[#34c759]/12 px-2.5 py-0.5 font-medium text-[#1d7a36]">
                  Verified Account
                </span>
                {user?.createdAt && (
                  <span>Member since {formatDateTime(user.createdAt).split(',')[0]}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <AppleButton
              variant="primary"
              size="sm"
              loading={avatarBusy}
              loadingText="Uploading…"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload Photo
            </AppleButton>
            {user?.avatar && (
              <AppleButton
                variant="neutralLight"
                size="sm"
                disabled={avatarBusy}
                onClick={handleRemoveAvatar}
              >
                Remove
              </AppleButton>
            )}
          </div>
        </section>

        {/* Settings Layout */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Sidebar / Mobile Scroll Tabs */}
          <aside className="lg:col-span-3">
            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar lg:sticky lg:top-24 lg:flex-col lg:gap-1 lg:rounded-[18px] lg:border lg:border-[#e0e0e0] lg:bg-white lg:p-2 lg:pb-2">
              {SECTIONS.map((item) => {
                const Icon = item.icon
                const active = activeSection === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] font-medium transition-colors ${
                      active
                        ? 'bg-[#0066cc] text-white lg:bg-[#f5f5f7] lg:text-[#0066cc]'
                        : 'border border-[#e0e0e0] bg-white text-[#333333] hover:bg-[#f5f5f7] lg:border-0 lg:bg-transparent'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </aside>

          {/* Active Settings Content */}
          <div className="lg:col-span-9">
            {activeSection === 'profile' && (
              <form onSubmit={handleSaveProfile} className="apple-card-light space-y-5 p-6">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Personal Information</h2>
                  <p className="mt-0.5 text-[13.5px] text-[#6e6e73]">
                    Update how captains identify you on pickups and receipts.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">First Name</label>
                    <input
                      type="text"
                      value={firstname}
                      onChange={(e) => setFirstname(e.target.value)}
                      className="apple-input-light"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">Last Name</label>
                    <input
                      type="text"
                      value={lastname}
                      onChange={(e) => setLastname(e.target.value)}
                      className="apple-input-light"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">Email Address</label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="apple-input-light"
                    />
                    <p className="mt-1 text-[11.5px] text-[#6e6e73]">Verified login email (read-only)</p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">Mobile Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="apple-input-light"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="apple-input-light"
                    >
                      <option value="">Prefer not to specify</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="non-binary">Non-binary</option>
                      <option value="prefer-not-to-say">Prefer not to say</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">Date of Birth</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="apple-input-light"
                    />
                  </div>
                </div>

                <div className="flex justify-end border-t border-[#e8e8ed] pt-4">
                  <AppleButton type="submit" variant="primary" loading={saving} loadingText="Saving…">
                    Save Changes
                  </AppleButton>
                </div>
              </form>
            )}

            {activeSection === 'places' && (
              <div className="apple-card-light space-y-6 p-6">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Saved Places</h2>
                  <p className="mt-0.5 text-[13.5px] text-[#6e6e73]">
                    Save Home, Work, and frequent destinations just like in Ola, Uber, or Rapido.
                  </p>
                </div>

                <div className="space-y-3">
                  {savedPlaces.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#d2d2d7] bg-[#fafafc] p-6 text-center text-[13.5px] text-[#6e6e73]">
                      No saved places yet. Add your Home or Work address below.
                    </div>
                  ) : (
                    savedPlaces.map((place, idx) => {
                      const PlaceIcon =
                        place.type === 'home' ? HomeIcon : place.type === 'work' ? Briefcase : MapPin
                      return (
                        <div
                          key={place._id || `${place.label}-${idx}`}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[#e8e8ed] bg-[#fafafc] p-4"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white border border-[#e0e0e0] text-[#0066cc]">
                              <PlaceIcon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[14.5px] font-semibold text-[#1d1d1f]">{place.label}</p>
                              <p className="truncate text-[13px] text-[#6e6e73]">{place.address}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemovePlace(idx)}
                            aria-label={`Remove ${place.label}`}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#6e6e73] transition-colors hover:bg-[#ff3b30]/10 hover:text-[#ff3b30]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )
                    })
                  )}
                </div>

                <form onSubmit={handleAddPlace} className="rounded-2xl border border-[#e0e0e0] bg-white p-4 space-y-4">
                  <p className="text-[14px] font-semibold text-[#1d1d1f]">Add a new place</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <select
                      value={newPlaceType}
                      onChange={(e) => setNewPlaceType(e.target.value)}
                      className="apple-input-light"
                    >
                      <option value="home">Home</option>
                      <option value="work">Work</option>
                      <option value="other">Favorite / Other</option>
                    </select>
                    <input
                      type="text"
                      value={newPlaceLabel}
                      onChange={(e) => setNewPlaceLabel(e.target.value)}
                      placeholder="Label (e.g. Home, Gym)"
                      className="apple-input-light sm:col-span-2"
                    />
                  </div>
                  <input
                    type="text"
                    value={newPlaceAddress}
                    onChange={(e) => setNewPlaceAddress(e.target.value)}
                    placeholder="Full street address or landmark"
                    className="apple-input-light"
                  />
                  <div className="flex justify-end">
                    <AppleButton type="submit" variant="primary" size="sm" loading={saving} className="gap-1.5">
                      <Plus className="h-4 w-4" />
                      Add Place
                    </AppleButton>
                  </div>
                </form>
              </div>
            )}

            {activeSection === 'payments' && (
              <form onSubmit={handleSavePayments} className="apple-card-light space-y-5 p-6">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Payments &amp; UPI</h2>
                  <p className="mt-0.5 text-[13.5px] text-[#6e6e73]">
                    Choose your default payment mode for seamless checkout after every ride.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { key: 'cash', label: 'Cash', icon: Wallet },
                    { key: 'upi', label: 'UPI', icon: PhoneCall },
                    { key: 'card', label: 'Card', icon: CreditCard },
                    { key: 'wallet', label: 'Cabzy Wallet', icon: Wallet },
                  ].map((item) => {
                    const Icon = item.icon
                    const selected = prefs.defaultPayment === item.key
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setPrefs((p) => ({ ...p, defaultPayment: item.key }))}
                        className={`flex flex-col items-center gap-2 rounded-2xl border p-4 text-[13.5px] font-semibold transition-colors ${
                          selected
                            ? 'border-[#0066cc] bg-[#0066cc]/8 text-[#0066cc]'
                            : 'border-[#e0e0e0] bg-[#fafafc] text-[#333333] hover:bg-white'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </button>
                    )
                  })}
                </div>

                <div>
                  <label className="mb-1.5 block text-[13px] font-medium text-[#333333]">Preferred UPI ID</label>
                  <input
                    type="text"
                    value={prefs.upiId}
                    onChange={(e) => setPrefs((p) => ({ ...p, upiId: e.target.value }))}
                    placeholder="yourname@okaxis"
                    className="apple-input-light"
                  />
                  <p className="mt-1 text-[11.5px] text-[#6e6e73]">
                    Used for faster UPI confirmation at drop-off. Receipts are sent to {user?.email}.
                  </p>
                </div>

                <div className="flex justify-end border-t border-[#e8e8ed] pt-4">
                  <AppleButton type="submit" variant="primary" loading={saving} loadingText="Saving…">
                    Save Payment Settings
                  </AppleButton>
                </div>
              </form>
            )}

            {activeSection === 'safety' && (
              <div className="space-y-5">
                <div className="apple-card-light p-6">
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Safety &amp; Privacy</h2>
                  <p className="mt-0.5 mb-3 text-[13.5px] text-[#6e6e73]">
                    Control ride verification, live sharing, and emergency protection.
                  </p>
                  <SettingToggleRow
                    icon={Shield}
                    title="Verify Rides with 6-Digit OTP PIN"
                    description="Trips cannot begin until you share your private pickup PIN with your captain."
                    checked={prefs.ridePinEnabled}
                    onChange={(val) => handlePrefToggle('ridePinEnabled', val)}
                  />
                  <SettingToggleRow
                    icon={MapPin}
                    title="Auto-Share Live Trip Location"
                    description="Automatically allow your trusted contact to track active trips in real time."
                    checked={prefs.shareLiveLocation}
                    onChange={(val) => handlePrefToggle('shareLiveLocation', val)}
                  />
                  <SettingToggleRow
                    icon={ShieldAlert}
                    title="SOS Auto-Alert"
                    description="Send instant SMS location alerts to your trusted contact when SOS is pressed."
                    checked={prefs.sosAutoAlert}
                    onChange={(val) => handlePrefToggle('sosAutoAlert', val)}
                  />
                  <SettingToggleRow
                    icon={Mic}
                    title="In-Ride Audio Safety Check-In"
                    description="Opt in to encrypted audio safety recording when you tap the SOS shield."
                    checked={prefs.audioSafety}
                    onChange={(val) => handlePrefToggle('audioSafety', val)}
                  />
                </div>

                <form onSubmit={handleSaveSafety} className="apple-card-light space-y-4 p-6">
                  <div>
                    <h3 className="text-[17px] font-semibold">Trusted Emergency Contact</h3>
                    <p className="mt-0.5 text-[13px] text-[#6e6e73]">
                      Notified if you trigger emergency support during any ride.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <input
                      type="text"
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      placeholder="Contact name"
                      className="apple-input-light"
                    />
                    <input
                      type="tel"
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="apple-input-light"
                    />
                    <input
                      type="text"
                      value={emergencyRelation}
                      onChange={(e) => setEmergencyRelation(e.target.value)}
                      placeholder="Relation (e.g. Parent)"
                      className="apple-input-light"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e8e8ed] pt-4">
                    <span className="text-[12.5px] text-[#6e6e73]">
                      24×7 Emergency Helpline: <strong className="text-[#1d1d1f]">112</strong>
                    </span>
                    <AppleButton type="submit" variant="primary" size="sm" loading={saving}>
                      Save Contact
                    </AppleButton>
                  </div>
                </form>

                {sosAlerts.length > 0 && (
                  <div className="apple-card-light space-y-3 p-6">
                    <h3 className="text-[16px] font-semibold">Recent SOS Alerts</h3>
                    {sosAlerts.map((alert) => (
                      <div
                        key={alert._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8e8ed] bg-[#fafafc] px-4 py-3 text-[13px]"
                      >
                        <div>
                          <p className="font-medium text-[#1d1d1f]">{alert.message}</p>
                          <p className="text-[11.5px] text-[#6e6e73]">
                            {formatDateTime(alert.createdAt)} · Status: {alert.status}
                          </p>
                        </div>
                        {alert.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => handleResolveSos(alert._id)}
                            className="rounded-full bg-[#34c759]/15 px-3 py-1 text-[12px] font-semibold text-[#1d7a36]"
                          >
                            Mark Resolved
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeSection === 'notifications' && (
              <div className="apple-card-light p-6">
                <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Notification Preferences</h2>
                <p className="mt-0.5 mb-3 text-[13.5px] text-[#6e6e73]">
                  Decide which trip alerts and offers reach you.
                </p>
                <SettingToggleRow
                  icon={Bell}
                  title="Ride Status & Captain Arrival Alerts"
                  description="Booking confirmations, live ETA changes, and arrival notifications."
                  checked={prefs.notifyRideUpdates}
                  onChange={(val) => handlePrefToggle('notifyRideUpdates', val)}
                />
                <SettingToggleRow
                  icon={CreditCard}
                  title="Trip Receipts & Invoices"
                  description="Receive digital fare receipts after each completed trip."
                  checked={prefs.notifyReceipts}
                  onChange={(val) => handlePrefToggle('notifyReceipts', val)}
                />
                <SettingToggleRow
                  icon={ShieldAlert}
                  title="Safety & Account Security Alerts"
                  description="Password changes, login notices, and emergency check-in reminders."
                  checked={prefs.notifySafety}
                  onChange={(val) => handlePrefToggle('notifySafety', val)}
                />
                <SettingToggleRow
                  icon={Bell}
                  title="Offers, Discounts & Promotions"
                  description="Occasional ride coupons and city launch updates."
                  checked={prefs.notifyPromos}
                  onChange={(val) => handlePrefToggle('notifyPromos', val)}
                />
              </div>
            )}

            {activeSection === 'preferences' && (
              <form onSubmit={handleSaveRidePrefs} className="apple-card-light space-y-5 p-6">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Ride &amp; App Preferences</h2>
                  <p className="mt-0.5 text-[13.5px] text-[#6e6e73]">
                    Personalize comfort, language, and accessibility for every pickup.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#333333]">
                      <Globe className="h-3.5 w-3.5 text-[#0066cc]" />
                      App Language
                    </label>
                    <select
                      value={prefs.language}
                      onChange={(e) => setPrefs((p) => ({ ...p, language: e.target.value }))}
                      className="apple-input-light"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>{l.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#333333]">
                      <Wind className="h-3.5 w-3.5 text-[#0066cc]" />
                      AC Preference
                    </label>
                    <select
                      value={prefs.acPreference}
                      onChange={(e) => setPrefs((p) => ({ ...p, acPreference: e.target.value }))}
                      className="apple-input-light"
                    >
                      <option value="auto">Auto (Standard comfort)</option>
                      <option value="cool">Extra cool cabin</option>
                      <option value="off">AC off / Windows</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#333333]">
                      <MessageSquare className="h-3.5 w-3.5 text-[#0066cc]" />
                      Captain Communication
                    </label>
                    <select
                      value={prefs.communicationPref}
                      onChange={(e) => setPrefs((p) => ({ ...p, communicationPref: e.target.value }))}
                      className="apple-input-light"
                    >
                      <option value="call_or_chat">Call or chat</option>
                      <option value="chat_only">Chat only</option>
                      <option value="call_only">Call only</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-[#333333]">
                      <Accessibility className="h-3.5 w-3.5 text-[#0066cc]" />
                      Accessibility Support
                    </label>
                    <select
                      value={prefs.accessibilityNeed}
                      onChange={(e) => setPrefs((p) => ({ ...p, accessibilityNeed: e.target.value }))}
                      className="apple-input-light"
                    >
                      <option value="none">None required</option>
                      <option value="wheelchair">Wheelchair-friendly boot</option>
                      <option value="hearing">Hard of hearing (use chat)</option>
                      <option value="visual">Visual assistance needed</option>
                    </select>
                  </div>
                </div>

                <div className="border-t border-[#e8e8ed] pt-2">
                  <SettingToggleRow
                    icon={VolumeX}
                    title="Quiet Ride Mode"
                    description="Let your captain know you prefer a quiet, peaceful trip."
                    checked={prefs.quietRide}
                    onChange={(val) => handlePrefToggle('quietRide', val)}
                  />
                </div>

                <div className="flex justify-end border-t border-[#e8e8ed] pt-4">
                  <AppleButton type="submit" variant="primary" loading={saving} loadingText="Saving…">
                    Save Preferences
                  </AppleButton>
                </div>
              </form>
            )}

            {activeSection === 'security' && (
              <div className="space-y-5">
                <form onSubmit={handlePasswordChange} className="apple-card-light space-y-4 p-6">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Change Password</h2>
                    <p className="mt-0.5 text-[13.5px] text-[#6e6e73]">
                      Changing your password refreshes your active session automatically.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="apple-input-light"
                      required
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 8 chars)"
                      className="apple-input-light"
                      required
                    />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="apple-input-light"
                      required
                    />
                  </div>
                  <div className="flex justify-end">
                    <AppleButton type="submit" variant="primary" loading={passwordBusy} loadingText="Updating…">
                      Update Password
                    </AppleButton>
                  </div>
                </form>

                <div className="apple-card-light flex flex-col gap-4 border-[#ff3b30]/25 p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-[17px] font-semibold text-[#d70015]">Delete Account</h3>
                    <p className="mt-0.5 text-[13px] text-[#6e6e73]">
                      Permanently remove your Cabzy rider account and personal settings.
                    </p>
                  </div>
                  <AppleButton variant="danger" onClick={() => setDeleteOpen(true)}>
                    Delete Account
                  </AppleButton>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Delete Account Confirmation Modal */}
      {deleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleDeleteAccount}
            className="w-full max-w-[420px] rounded-[24px] border border-[#e0e0e0] bg-white p-6 space-y-4"
          >
            <h3 className="text-[20px] font-semibold text-[#1d1d1f]">Confirm Account Deletion</h3>
            <p className="text-[13.5px] text-[#6e6e73]">
              This cannot be undone. Enter your current password to permanently delete your rider account.
            </p>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Enter password"
              className="apple-input-light"
              required
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <AppleButton
                type="button"
                variant="neutralLight"
                onClick={() => {
                  setDeleteOpen(false)
                  setDeletePassword('')
                }}
              >
                Cancel
              </AppleButton>
              <AppleButton type="submit" variant="danger" loading={deleting} loadingText="Deleting…">
                Delete Permanently
              </AppleButton>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
