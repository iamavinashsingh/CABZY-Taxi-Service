import { useContext, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Bell,
  Building2,
  Camera,
  Car,
  FileText,
  Globe,
  History,
  Lock,
  LogOut,
  MapPin,
  Navigation,
  Shield,
  ShieldAlert,
  Sliders,
  Trash2,
  Upload,
  User,
  Volume2,
  Wallet,
  Zap,
  Moon,
  Vibrate,
  Banknote,
  Smartphone,
} from 'lucide-react'
import { CaptainDataContext } from '@/context/CaptainContext'
import { useToast } from '@/context/ToastContext'
import { api, clearSession, persistSession } from '@/lib/api'
import { processAvatarFile, processDocumentFile } from '@/lib/imageUpload'
import { formatDateTime, getErrorMessage, getPersonName, getVehicleMeta } from '@/lib/utils'
import { CabzyLogo } from '@/components/mobility/CabzyBrand'
import Avatar from '@/components/mobility/Avatar'
import NotificationBell from '@/components/mobility/NotificationBell'
import StatusBadge from '@/components/mobility/StatusBadge'
import SettingToggleRow from '@/components/mobility/SettingToggleRow'
import AppleButton from '@/components/apple/AppleButton'

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'vehicle', label: 'Vehicle Details', icon: Car },
  { id: 'documents', label: 'Documents (KYC)', icon: FileText },
  { id: 'payout', label: 'Payouts & Bank', icon: Wallet },
  { id: 'driving', label: 'Driving Prefs', icon: Sliders },
  { id: 'safety', label: 'Safety & Alerts', icon: Shield },
  { id: 'security', label: 'Security', icon: Lock },
]

const DOC_FIELDS = [
  { key: 'drivingLicense', label: 'Driving License (DL)', placeholder: 'DL01 20220012345' },
  { key: 'rc', label: 'Registration Certificate (RC)', placeholder: 'DL01AB1234' },
  { key: 'insurance', label: 'Commercial / Motor Insurance', placeholder: 'POL-2026-984312' },
  { key: 'puc', label: 'Pollution Certificate (PUC)', placeholder: 'PUC-0912345' },
  { key: 'permit', label: 'Tourist / City Permit', placeholder: 'PRM-DL-77219' },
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

const DOC_STATUS_STYLE = {
  verified: { label: 'Verified', cls: 'bg-[#34c759]/15 text-[#5ee07f]' },
  pending: { label: 'Pending Review', cls: 'bg-[#ffd60a]/15 text-[#ffd60a]' },
  expired: { label: 'Expired', cls: 'bg-[#ff3b30]/15 text-[#ff6961]' },
  not_submitted: { label: 'Not Submitted', cls: 'bg-white/[0.08] text-white/60' },
}

export default function CaptainAccount() {
  const navigate = useNavigate()
  const { captain, setCaptain, clearCaptain } = useContext(CaptainDataContext)
  const toast = useToast()
  const fileInputRef = useRef(null)

  const [activeSection, setActiveSection] = useState('profile')
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [saving, setSaving] = useState(false)

  // Profile
  const [firstname, setFirstname] = useState('')
  const [lastname, setLastname] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [gender, setGender] = useState('')
  const [dob, setDob] = useState('')

  // Vehicle
  const [vehicleType, setVehicleType] = useState('car')
  const [vehicleModel, setVehicleModel] = useState('')
  const [vehicleColor, setVehicleColor] = useState('')
  const [vehiclePlate, setVehiclePlate] = useState('')
  const [vehicleCapacity, setVehicleCapacity] = useState(4)
  const [vehicleYear, setVehicleYear] = useState('')
  const [acAvailable, setAcAvailable] = useState(true)

  // Documents
  const [docs, setDocs] = useState({
    drivingLicense: { number: '', expiry: '', status: 'not_submitted', imageData: '' },
    rc: { number: '', expiry: '', status: 'not_submitted', imageData: '' },
    insurance: { number: '', expiry: '', status: 'not_submitted', imageData: '' },
    puc: { number: '', expiry: '', status: 'not_submitted', imageData: '' },
    permit: { number: '', expiry: '', status: 'not_submitted', imageData: '' },
  })
  const [uploadingDoc, setUploadingDoc] = useState('')
  const [sosAlerts, setSosAlerts] = useState([])

  // Payout
  const [payoutMethod, setPayoutMethod] = useState('upi')
  const [upiId, setUpiId] = useState('')
  const [accountHolder, setAccountHolder] = useState('')
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [ifsc, setIfsc] = useState('')
  const [instantPayoutEnabled, setInstantPayoutEnabled] = useState(false)

  // Emergency contact
  const [emergencyName, setEmergencyName] = useState('')
  const [emergencyPhone, setEmergencyPhone] = useState('')
  const [emergencyRelation, setEmergencyRelation] = useState('')

  // Preferences
  const [prefs, setPrefs] = useState({
    language: 'en',
    autoAcceptRides: false,
    maxPickupKm: 5,
    homeDestination: '',
    navigationApp: 'in-app',
    soundAlerts: true,
    vibrationAlerts: true,
    nightShiftMode: false,
    womenSafetyPriority: false,
    sosAutoAlert: false,
    shareLiveLocation: true,
    acceptCash: true,
    acceptUpi: true,
    notifyRideRequests: true,
    notifyEarnings: true,
    notifyDocuments: true,
    notifyPromos: false,
  })

  // Security
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordBusy, setPasswordBusy] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!captain) return
    setFirstname(captain.fullname?.firstname || '')
    setLastname(captain.fullname?.lastname || '')
    setPhone(captain.phone || '')
    setCity(captain.city || '')
    setGender(captain.gender || '')
    setDob(captain.dob || '')

    setVehicleType(captain.vehicle?.vehicleType || 'car')
    setVehicleModel(captain.vehicle?.model || '')
    setVehicleColor(captain.vehicle?.color || '')
    setVehiclePlate(captain.vehicle?.plate || '')
    setVehicleCapacity(captain.vehicle?.capacity || 4)
    setVehicleYear(captain.vehicle?.year ? String(captain.vehicle.year) : '')
    setAcAvailable(captain.vehicle?.acAvailable ?? true)

    const nextDocs = {}
    for (const f of DOC_FIELDS) {
      const existing = captain.documents?.[f.key] || {}
      nextDocs[f.key] = {
        number: existing.number || '',
        expiry: existing.expiry || '',
        status: existing.status || 'not_submitted',
        imageData: existing.imageData || '',
      }
    }
    setDocs(nextDocs)

    setPayoutMethod(captain.payout?.method || 'upi')
    setUpiId(captain.payout?.upiId || '')
    setAccountHolder(captain.payout?.accountHolder || '')
    setBankName(captain.payout?.bankName || '')
    setIfsc(captain.payout?.ifsc || '')
    setInstantPayoutEnabled(Boolean(captain.payout?.instantPayoutEnabled))

    setEmergencyName(captain.emergencyContact?.name || '')
    setEmergencyPhone(captain.emergencyContact?.phone || '')
    setEmergencyRelation(captain.emergencyContact?.relation || '')

    setPrefs({
      language: captain.preferences?.language || 'en',
      autoAcceptRides: captain.preferences?.autoAcceptRides ?? false,
      maxPickupKm: captain.preferences?.maxPickupKm ?? 5,
      homeDestination: captain.preferences?.homeDestination || '',
      navigationApp: captain.preferences?.navigationApp || 'in-app',
      soundAlerts: captain.preferences?.soundAlerts ?? true,
      vibrationAlerts: captain.preferences?.vibrationAlerts ?? true,
      nightShiftMode: captain.preferences?.nightShiftMode ?? false,
      womenSafetyPriority: captain.preferences?.womenSafetyPriority ?? false,
      sosAutoAlert: captain.preferences?.sosAutoAlert ?? false,
      shareLiveLocation: captain.preferences?.shareLiveLocation ?? true,
      acceptCash: captain.preferences?.acceptCash ?? true,
      acceptUpi: captain.preferences?.acceptUpi ?? true,
      notifyRideRequests: captain.preferences?.notifyRideRequests ?? true,
      notifyEarnings: captain.preferences?.notifyEarnings ?? true,
      notifyDocuments: captain.preferences?.notifyDocuments ?? true,
      notifyPromos: captain.preferences?.notifyPromos ?? false,
    })
  }, [captain])

  const patchProfile = async (payload, successMessage) => {
    setSaving(true)
    try {
      const res = await api.patch('/captains/profile', payload)
      if (res.data?.captain) setCaptain(res.data.captain)
      toast.success(successMessage)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save captain settings.'))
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
      const res = await api.patch('/captains/avatar', { avatar: dataUrl })
      if (res.data?.captain) setCaptain(res.data.captain)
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
      const res = await api.delete('/captains/avatar')
      if (res.data?.captain) setCaptain(res.data.captain)
      toast.info('Profile photo removed.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove photo.'))
    } finally {
      setAvatarBusy(false)
    }
  }

  const handleSaveProfile = (e) => {
    e.preventDefault()
    if (firstname.trim().length < 3) {
      toast.error('First name must be at least 3 characters.')
      return
    }
    patchProfile(
      {
        fullname: {
          firstname: firstname.trim(),
          ...(lastname.trim() ? { lastname: lastname.trim() } : {}),
        },
        phone: phone.trim(),
        city: city.trim(),
        gender,
        dob: dob.trim(),
      },
      'Captain profile updated.'
    )
  }

  const handleVehicleTypeChange = (nextType) => {
    setVehicleType(nextType)
    if (nextType === 'motorcycle') setVehicleCapacity(1)
    else if (nextType === 'auto') setVehicleCapacity(3)
    else if (vehicleCapacity !== 4 && vehicleCapacity !== 6) setVehicleCapacity(4)
  }

  const handleSaveVehicle = (e) => {
    e.preventDefault()
    patchProfile(
      {
        vehicle: {
          vehicleType,
          model: vehicleModel.trim(),
          color: vehicleColor.trim(),
          plate: vehiclePlate.trim().toUpperCase(),
          capacity: Number(vehicleCapacity),
          ...(vehicleYear ? { year: Number(vehicleYear) } : {}),
          acAvailable,
        },
      },
      'Vehicle details saved.'
    )
  }

  useEffect(() => {
    if (activeSection !== 'safety') return
    api
      .get('/captains/sos')
      .then((res) => setSosAlerts(Array.isArray(res.data?.alerts) ? res.data.alerts : []))
      .catch(() => {})
  }, [activeSection])

  const handleResolveSos = async (alertId) => {
    try {
      const res = await api.patch(`/captains/sos/${alertId}/resolve`)
      setSosAlerts((prev) => prev.map((a) => (a._id === alertId ? res.data.alert : a)))
      toast.success('SOS alert marked resolved.')
    } catch {
      toast.error('Could not update alert.')
    }
  }

  const handleDocImageUpload = async (docKey, file) => {
    if (!file) return
    setUploadingDoc(docKey)
    try {
      const dataUrl = await processDocumentFile(file, 1200, 0.82)
      const res = await api.post(`/captains/documents/${docKey}/upload`, {
        image: dataUrl,
        number: docs[docKey]?.number || '',
        expiry: docs[docKey]?.expiry || '',
      })
      if (res.data?.captain) setCaptain(res.data.captain)
      toast.success(res.data?.message || 'Document uploaded.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not upload document image.'))
    } finally {
      setUploadingDoc('')
    }
  }

  const handleRemoveDocImage = async (docKey) => {
    setUploadingDoc(docKey)
    try {
      const res = await api.delete(`/captains/documents/${docKey}/image`)
      if (res.data?.captain) setCaptain(res.data.captain)
      toast.info('Document image removed.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not remove document image.'))
    } finally {
      setUploadingDoc('')
    }
  }

  const handleSaveDocuments = (e) => {
    e.preventDefault()
    const payload = {}
    for (const f of DOC_FIELDS) {
      payload[f.key] = {
        number: docs[f.key].number.trim().toUpperCase(),
        expiry: docs[f.key].expiry.trim(),
      }
    }
    patchProfile({ documents: payload }, 'Documents submitted for verification.')
  }

  const handleSavePayout = (e) => {
    e.preventDefault()
    patchProfile(
      {
        payout: {
          method: payoutMethod,
          upiId: upiId.trim(),
          accountHolder: accountHolder.trim(),
          bankName: bankName.trim(),
          ...(accountNumber.trim() ? { accountNumber: accountNumber.trim() } : {}),
          ifsc: ifsc.trim().toUpperCase(),
          instantPayoutEnabled,
        },
      },
      'Payout details updated.'
    )
    setAccountNumber('')
  }

  const handlePrefToggle = (key, value) => {
    setPrefs((prev) => ({ ...prev, [key]: value }))
    patchProfile({ preferences: { [key]: value } }, 'Preference updated.')
  }

  const handleSaveDrivingPrefs = (e) => {
    e.preventDefault()
    patchProfile(
      {
        preferences: {
          language: prefs.language,
          navigationApp: prefs.navigationApp,
          maxPickupKm: Number(prefs.maxPickupKm),
          homeDestination: prefs.homeDestination.trim(),
        },
      },
      'Driving preferences saved.'
    )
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
      const res = await api.patch('/captains/password', { currentPassword, newPassword })
      if (res.data?.token) persistSession(res.data.token, 'captain')
      if (res.data?.captain) setCaptain(res.data.captain)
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
      await api.delete('/captains/account', { data: { password: deletePassword } })
      clearSession()
      clearCaptain()
      toast.info('Your captain account has been deleted.')
      navigate('/', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete captain account.'))
    } finally {
      setDeleting(false)
    }
  }

  const vehicleMeta = getVehicleMeta(captain?.vehicle?.vehicleType)
  const submittedDocCount = DOC_FIELDS.filter((f) => Boolean(docs[f.key]?.number)).length

  return (
    <div className="min-h-screen bg-[#0f1115] text-white">
      {/* Sticky Dark Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#16181d]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1160px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              to="/captain-home"
              aria-label="Back to captain console"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition-colors hover:bg-white/[0.12]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <Link to="/captain-home" className="hidden sm:block">
              <CabzyLogo tone="dark" size="sm" subtitle="Captain Console" />
            </Link>
          </div>

          <nav className="flex items-center gap-1 rounded-full border border-white/[0.1] bg-[#1d1d1f] p-1">
            <Link
              to="/captain/account"
              className="flex items-center gap-1.5 rounded-full bg-white/[0.12] px-3.5 py-1.5 text-[13px] font-semibold text-white"
            >
              <User className="h-3.5 w-3.5 text-primary-on-dark" />
              Account
            </Link>
            <Link
              to="/captain/history"
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-white/60 transition-colors hover:text-white"
            >
              <History className="h-3.5 w-3.5" />
              Trips &amp; Earnings
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <NotificationBell role="captain" tone="dark" />
            <Link
              to="/captains/logout"
              className="flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-[13px] font-medium text-white/70 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1160px] px-4 py-6 sm:px-6 sm:py-8">
        {/* Captain Profile Hero Card */}
        <section className="apple-card-dark flex flex-col gap-5 bg-[#1d1d1f] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-5">
            <div className="relative">
              <Avatar person={captain} fallback="CP" size="2xl" shape="rounded" tone="dark" />
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload captain photo"
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#1d1d1f] bg-primary-on-dark text-black shadow-sm transition-transform hover:scale-105 disabled:opacity-50"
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
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="truncate font-display text-[24px] font-semibold tracking-[-0.025em] capitalize sm:text-[28px]">
                  {getPersonName(captain, 'Captain')}
                </h1>
                <StatusBadge
                  status={captain?.status === 'active' ? 'online' : 'offline'}
                  tone="dark"
                />
              </div>
              <p className="truncate text-[13.5px] text-white/55">
                {captain?.email} · {vehicleMeta.name} {captain?.vehicle?.plate ? `(${captain.vehicle.plate})` : ''}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-white/55">
                <span className="rounded-full bg-primary-on-dark/15 px-2.5 py-0.5 font-medium text-primary-on-dark">
                  {submittedDocCount}/{DOC_FIELDS.length} Docs Submitted
                </span>
                <span className="rounded-full bg-white/[0.08] px-2.5 py-0.5 font-medium text-white/75">
                  75% Earnings Share
                </span>
                {captain?.createdAt && (
                  <span>Partner since {formatDateTime(captain.createdAt).split(',')[0]}</span>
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
            {captain?.avatar && (
              <AppleButton
                variant="neutralDark"
                size="sm"
                disabled={avatarBusy}
                onClick={handleRemoveAvatar}
              >
                Remove
              </AppleButton>
            )}
          </div>
        </section>

        {/* Layout */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar lg:sticky lg:top-24 lg:flex-col lg:gap-1 lg:rounded-[18px] lg:border lg:border-white/[0.1] lg:bg-[#1d1d1f] lg:p-2 lg:pb-2">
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
                        ? 'bg-primary-on-dark text-black lg:bg-white/[0.1] lg:text-primary-on-dark'
                        : 'border border-white/[0.1] bg-[#1d1d1f] text-white/70 hover:bg-white/[0.06] hover:text-white lg:border-0 lg:bg-transparent'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>
          </aside>

          <div className="lg:col-span-9">
            {activeSection === 'profile' && (
              <form onSubmit={handleSaveProfile} className="apple-card-dark space-y-5 bg-[#1d1d1f] p-6">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Captain Profile</h2>
                  <p className="mt-0.5 text-[13.5px] text-white/55">
                    Keep your contact and city details current for riders and partner support.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">First Name</label>
                    <input
                      type="text"
                      value={firstname}
                      onChange={(e) => setFirstname(e.target.value)}
                      className="apple-input-dark"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Last Name</label>
                    <input
                      type="text"
                      value={lastname}
                      onChange={(e) => setLastname(e.target.value)}
                      className="apple-input-dark"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Email Address</label>
                    <input type="email" value={captain?.email || ''} disabled className="apple-input-dark" />
                    <p className="mt-1 text-[11.5px] text-white/45">Verified login email (read-only)</p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Mobile Number</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="apple-input-dark"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Operating City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="New Delhi / Bengaluru / Mumbai"
                      className="apple-input-dark"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Gender</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="apple-input-dark"
                    >
                      <option value="">Prefer not to specify</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="non-binary">Non-binary</option>
                      <option value="prefer-not-to-say">Prefer not to say</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Date of Birth</label>
                    <input
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="apple-input-dark"
                    />
                  </div>
                </div>

                <div className="flex justify-end border-t border-white/[0.08] pt-4">
                  <AppleButton type="submit" variant="primary" loading={saving} loadingText="Saving…">
                    Save Changes
                  </AppleButton>
                </div>
              </form>
            )}

            {activeSection === 'vehicle' && (
              <form onSubmit={handleSaveVehicle} className="apple-card-dark space-y-5 bg-[#1d1d1f] p-6">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Vehicle Details</h2>
                  <p className="mt-0.5 text-[13.5px] text-white/55">
                    Shown to riders upon confirmation so they can spot you instantly.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Vehicle Class</label>
                    <select
                      value={vehicleType}
                      onChange={(e) => handleVehicleTypeChange(e.target.value)}
                      className="apple-input-dark"
                    >
                      <option value="car">Cabzy Go (Car)</option>
                      <option value="auto">Cabzy Auto (3-Wheeler)</option>
                      <option value="motorcycle">Cabzy Bike (Motorcycle)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Seating Capacity</label>
                    {vehicleType === 'car' ? (
                      <select
                        value={vehicleCapacity}
                        onChange={(e) => setVehicleCapacity(Number(e.target.value))}
                        className="apple-input-dark"
                      >
                        <option value={4}>4 seats (Sedan / Hatchback)</option>
                        <option value={6}>6 seats (SUV / XL)</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        disabled
                        value={vehicleType === 'auto' ? '3 seats (Fixed)' : '1 seat (Fixed)'}
                        className="apple-input-dark"
                      />
                    )}
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Vehicle Model</label>
                    <input
                      type="text"
                      value={vehicleModel}
                      onChange={(e) => setVehicleModel(e.target.value)}
                      placeholder="e.g. Maruti Dzire / Honda Activa"
                      className="apple-input-dark"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">License Plate</label>
                    <input
                      type="text"
                      value={vehiclePlate}
                      onChange={(e) => setVehiclePlate(e.target.value.toUpperCase())}
                      placeholder="DL01AB1234"
                      className="apple-input-dark font-mono uppercase"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Color</label>
                    <input
                      type="text"
                      value={vehicleColor}
                      onChange={(e) => setVehicleColor(e.target.value)}
                      placeholder="White / Silver / Black"
                      className="apple-input-dark"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">Manufacturing Year</label>
                    <input
                      type="number"
                      min="1995"
                      max="2030"
                      value={vehicleYear}
                      onChange={(e) => setVehicleYear(e.target.value)}
                      placeholder="2023"
                      className="apple-input-dark"
                    />
                  </div>
                </div>

                <div className="border-t border-white/[0.08] pt-2">
                  <SettingToggleRow
                    tone="dark"
                    icon={Car}
                    title="Air Conditioning Available"
                    description="Highlight AC comfort on your vehicle card for rider bookings."
                    checked={acAvailable}
                    onChange={setAcAvailable}
                  />
                </div>

                <div className="flex justify-end border-t border-white/[0.08] pt-4">
                  <AppleButton type="submit" variant="primary" loading={saving} loadingText="Saving…">
                    Save Vehicle
                  </AppleButton>
                </div>
              </form>
            )}

            {activeSection === 'documents' && (
              <form onSubmit={handleSaveDocuments} className="apple-card-dark space-y-5 bg-[#1d1d1f] p-6">
                <div>
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Documents &amp; KYC</h2>
                  <p className="mt-0.5 text-[13.5px] text-white/55">
                    Keep DL, RC, Insurance, PUC, and Permit up to date. Any edits submit for verification review.
                  </p>
                </div>

                <div className="space-y-4">
                  {DOC_FIELDS.map((field) => {
                    const entry = docs[field.key]
                    const badge = DOC_STATUS_STYLE[entry?.status] || DOC_STATUS_STYLE.not_submitted
                    return (
                      <div
                        key={field.key}
                        className="rounded-2xl border border-white/[0.08] bg-[#272729] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[14.5px] font-semibold text-white">{field.label}</p>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            value={entry?.number || ''}
                            onChange={(e) =>
                              setDocs((prev) => ({
                                ...prev,
                                [field.key]: { ...prev[field.key], number: e.target.value.toUpperCase() },
                              }))
                            }
                            placeholder={field.placeholder}
                            className="apple-input-dark font-mono uppercase"
                          />
                          <input
                            type="date"
                            value={entry?.expiry || ''}
                            onChange={(e) =>
                              setDocs((prev) => ({
                                ...prev,
                                [field.key]: { ...prev[field.key], expiry: e.target.value },
                              }))
                            }
                            className="apple-input-dark"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
                          {entry?.imageData ? (
                            <div className="flex items-center gap-3">
                              <img
                                src={entry.imageData}
                                alt={field.label}
                                className="h-12 w-16 rounded-lg border border-white/15 object-cover"
                              />
                              <button
                                type="button"
                                disabled={uploadingDoc === field.key}
                                onClick={() => handleRemoveDocImage(field.key)}
                                className="inline-flex items-center gap-1 text-[12px] text-[#ff6961] hover:underline"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Remove scan
                              </button>
                            </div>
                          ) : (
                            <span className="text-[12px] text-white/45">No scan uploaded yet</span>
                          )}
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-white/[0.12]">
                            <Upload className="h-3.5 w-3.5 text-primary-on-dark" />
                            <span>{uploadingDoc === field.key ? 'Uploading…' : entry?.imageData ? 'Replace Scan' : 'Upload Scan'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              disabled={uploadingDoc === field.key}
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                e.target.value = ''
                                handleDocImageUpload(field.key, file)
                              }}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>
                    )
                  })}
                </div>

                <div className="flex justify-end border-t border-white/[0.08] pt-4">
                  <AppleButton type="submit" variant="primary" loading={saving} loadingText="Submitting…">
                    Submit Documents
                  </AppleButton>
                </div>
              </form>
            )}

            {activeSection === 'payout' && (
              <form onSubmit={handleSavePayout} className="apple-card-dark space-y-5 bg-[#1d1d1f] p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Payouts &amp; Bank Account</h2>
                    <p className="mt-0.5 text-[13.5px] text-white/55">
                      Receive your 75% captain earnings directly via UPI or bank settlement.
                    </p>
                  </div>
                  <span className="self-start rounded-full bg-[#34c759]/15 px-3 py-1 font-mono text-[12px] font-semibold text-[#5ee07f]">
                    75% Net Share
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {[
                    { key: 'upi', label: 'Instant UPI', icon: Smartphone },
                    { key: 'bank', label: 'Bank Transfer (NEFT/IMPS)', icon: Building2 },
                  ].map((m) => {
                    const Icon = m.icon
                    const selected = payoutMethod === m.key
                    return (
                      <button
                        key={m.key}
                        type="button"
                        onClick={() => setPayoutMethod(m.key)}
                        className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-[14px] font-semibold transition-colors ${
                          selected
                            ? 'border-primary-on-dark bg-primary-on-dark/15 text-primary-on-dark'
                            : 'border-white/[0.1] bg-[#272729] text-white/75 hover:bg-white/[0.08]'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {m.label}
                      </button>
                    )
                  })}
                </div>

                {payoutMethod === 'upi' ? (
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-white/80">UPI ID</label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="captainname@okhdfcbank"
                      className="apple-input-dark"
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium text-white/80">Account Holder Name</label>
                      <input
                        type="text"
                        value={accountHolder}
                        onChange={(e) => setAccountHolder(e.target.value)}
                        placeholder="Full name as on bank account"
                        className="apple-input-dark"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium text-white/80">Bank Name</label>
                      <input
                        type="text"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        placeholder="HDFC / SBI / ICICI"
                        className="apple-input-dark"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium text-white/80">
                        Account Number {captain?.payout?.accountNumberLast4 ? `(Saved: •••• ${captain.payout.accountNumberLast4})` : ''}
                      </label>
                      <input
                        type="text"
                        value={accountNumber}
                        onChange={(e) => setAccountNumber(e.target.value)}
                        placeholder="Enter number to update (last 4 saved securely)"
                        className="apple-input-dark font-mono"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[13px] font-medium text-white/80">IFSC Code</label>
                      <input
                        type="text"
                        value={ifsc}
                        onChange={(e) => setIfsc(e.target.value.toUpperCase())}
                        placeholder="HDFC0001234"
                        className="apple-input-dark font-mono uppercase"
                      />
                    </div>
                  </div>
                )}

                <div className="border-t border-white/[0.08] pt-2">
                  <SettingToggleRow
                    tone="dark"
                    icon={Zap}
                    title="Daily Instant Payouts"
                    description="Automatically transfer eligible earnings at the end of every shift."
                    checked={instantPayoutEnabled}
                    onChange={setInstantPayoutEnabled}
                  />
                </div>

                <div className="flex justify-end border-t border-white/[0.08] pt-4">
                  <AppleButton type="submit" variant="primary" loading={saving} loadingText="Saving…">
                    Save Payout Settings
                  </AppleButton>
                </div>
              </form>
            )}

            {activeSection === 'driving' && (
              <div className="space-y-5">
                <form onSubmit={handleSaveDrivingPrefs} className="apple-card-dark space-y-5 bg-[#1d1d1f] p-6">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Driving &amp; Navigation</h2>
                    <p className="mt-0.5 text-[13.5px] text-white/55">
                      Control dispatch range, go-home routing, and preferred navigation app.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-white/80">
                        <Globe className="h-3.5 w-3.5 text-primary-on-dark" />
                        App Language
                      </label>
                      <select
                        value={prefs.language}
                        onChange={(e) => setPrefs((p) => ({ ...p, language: e.target.value }))}
                        className="apple-input-dark"
                      >
                        {LANGUAGES.map((l) => (
                          <option key={l.value} value={l.value}>{l.label}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-white/80">
                        <Navigation className="h-3.5 w-3.5 text-primary-on-dark" />
                        Navigation App
                      </label>
                      <select
                        value={prefs.navigationApp}
                        onChange={(e) => setPrefs((p) => ({ ...p, navigationApp: e.target.value }))}
                        className="apple-input-dark"
                      >
                        <option value="in-app">Cabzy In-App Navigation</option>
                        <option value="google-maps">Google Maps</option>
                        <option value="apple-maps">Apple Maps</option>
                        <option value="waze">Waze</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium text-white/80">
                        <MapPin className="h-3.5 w-3.5 text-primary-on-dark" />
                        Go-Home Destination Filter
                      </label>
                      <input
                        type="text"
                        value={prefs.homeDestination}
                        onChange={(e) => setPrefs((p) => ({ ...p, homeDestination: e.target.value }))}
                        placeholder="Area or address when heading home at end of shift"
                        className="apple-input-dark"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between text-[13px] font-medium text-white/80">
                        <span>Max Pickup Distance Radius</span>
                        <span className="font-mono text-primary-on-dark">{prefs.maxPickupKm} km</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="15"
                        value={prefs.maxPickupKm}
                        onChange={(e) => setPrefs((p) => ({ ...p, maxPickupKm: Number(e.target.value) }))}
                        className="mt-2 w-full accent-[#2997ff]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-white/[0.08] pt-4">
                    <AppleButton type="submit" variant="primary" loading={saving} loadingText="Saving…">
                      Save Driving Settings
                    </AppleButton>
                  </div>
                </form>

                <div className="apple-card-dark bg-[#1d1d1f] p-6">
                  <h3 className="mb-2 text-[17px] font-semibold">Dispatch &amp; Payment Modes</h3>
                  <SettingToggleRow
                    tone="dark"
                    icon={Zap}
                    title="Auto-Accept Ride Requests"
                    description="Automatically confirm incoming rides matching your vehicle class."
                    checked={prefs.autoAcceptRides}
                    onChange={(val) => handlePrefToggle('autoAcceptRides', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Banknote}
                    title="Accept Cash Payments"
                    description="Allow cash-paying riders on your incoming requests."
                    checked={prefs.acceptCash}
                    onChange={(val) => handlePrefToggle('acceptCash', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Smartphone}
                    title="Accept UPI Payments"
                    description="Show QR/UPI option to riders upon drop-off."
                    checked={prefs.acceptUpi}
                    onChange={(val) => handlePrefToggle('acceptUpi', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Moon}
                    title="Night Shift Focus Mode"
                    description="Optimize alerts and brightness for late-night shifts."
                    checked={prefs.nightShiftMode}
                    onChange={(val) => handlePrefToggle('nightShiftMode', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Volume2}
                    title="Ride Request Sound Alerts"
                    description="Play chime when a new pickup request arrives."
                    checked={prefs.soundAlerts}
                    onChange={(val) => handlePrefToggle('soundAlerts', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Vibrate}
                    title="Vibration Alerts"
                    description="Haptic pulse for incoming bookings and rider cancellations."
                    checked={prefs.vibrationAlerts}
                    onChange={(val) => handlePrefToggle('vibrationAlerts', val)}
                  />
                </div>
              </div>
            )}

            {activeSection === 'safety' && (
              <div className="space-y-5">
                <div className="apple-card-dark bg-[#1d1d1f] p-6">
                  <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Safety &amp; Notifications</h2>
                  <p className="mt-0.5 mb-3 text-[13.5px] text-white/55">
                    Partner safety tools, shift notifications, and document expiry reminders.
                  </p>
                  <SettingToggleRow
                    tone="dark"
                    icon={MapPin}
                    title="Share Live GPS With Safety Team"
                    description="Stream live location during active pickups and trips."
                    checked={prefs.shareLiveLocation}
                    onChange={(val) => handlePrefToggle('shareLiveLocation', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={ShieldAlert}
                    title="SOS Auto-Alert"
                    description="Instantly notify your trusted contact when you press emergency SOS."
                    checked={prefs.sosAutoAlert}
                    onChange={(val) => handlePrefToggle('sosAutoAlert', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Shield}
                    title="Women Safety Priority Requests"
                    description="Prioritize safe late-evening pickup corridors and verified rides."
                    checked={prefs.womenSafetyPriority}
                    onChange={(val) => handlePrefToggle('womenSafetyPriority', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Bell}
                    title="Ride Request Alerts"
                    description="Receive push alerts whenever riders request nearby."
                    checked={prefs.notifyRideRequests}
                    onChange={(val) => handlePrefToggle('notifyRideRequests', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Wallet}
                    title="Daily Earnings Summary"
                    description="Get daily payout and completed-trip summaries."
                    checked={prefs.notifyEarnings}
                    onChange={(val) => handlePrefToggle('notifyEarnings', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={FileText}
                    title="Document Expiry Reminders"
                    description="Alerts before your DL, RC, PUC, or insurance expires."
                    checked={prefs.notifyDocuments}
                    onChange={(val) => handlePrefToggle('notifyDocuments', val)}
                  />
                  <SettingToggleRow
                    tone="dark"
                    icon={Bell}
                    title="Partner Incentives & Offers"
                    description="Updates about city bonuses and partner perks."
                    checked={prefs.notifyPromos}
                    onChange={(val) => handlePrefToggle('notifyPromos', val)}
                  />
                </div>

                <form onSubmit={handleSaveSafety} className="apple-card-dark space-y-4 bg-[#1d1d1f] p-6">
                  <div>
                    <h3 className="text-[17px] font-semibold">Emergency Trusted Contact</h3>
                    <p className="mt-0.5 text-[13px] text-white/55">
                      Called automatically if you trigger SOS during a trip.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <input
                      type="text"
                      value={emergencyName}
                      onChange={(e) => setEmergencyName(e.target.value)}
                      placeholder="Contact name"
                      className="apple-input-dark"
                    />
                    <input
                      type="tel"
                      value={emergencyPhone}
                      onChange={(e) => setEmergencyPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="apple-input-dark"
                    />
                    <input
                      type="text"
                      value={emergencyRelation}
                      onChange={(e) => setEmergencyRelation(e.target.value)}
                      placeholder="Relation (e.g. Spouse)"
                      className="apple-input-dark"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                    <span className="text-[12.5px] text-white/55">
                      24×7 Emergency Helpline: <strong className="text-white">112</strong>
                    </span>
                    <AppleButton type="submit" variant="primary" size="sm" loading={saving}>
                      Save Contact
                    </AppleButton>
                  </div>
                </form>

                {sosAlerts.length > 0 && (
                  <div className="apple-card-dark space-y-3 bg-[#1d1d1f] p-6">
                    <h3 className="text-[16px] font-semibold">Recent SOS Alerts</h3>
                    {sosAlerts.map((alert) => (
                      <div
                        key={alert._id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#272729] px-4 py-3 text-[13px]"
                      >
                        <div>
                          <p className="font-medium text-white">{alert.message}</p>
                          <p className="text-[11.5px] text-white/50">
                            {formatDateTime(alert.createdAt)} · Status: {alert.status}
                          </p>
                        </div>
                        {alert.status === 'active' && (
                          <button
                            type="button"
                            onClick={() => handleResolveSos(alert._id)}
                            className="rounded-full bg-[#34c759]/20 px-3 py-1 text-[12px] font-semibold text-[#5ee07f]"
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

            {activeSection === 'security' && (
              <div className="space-y-5">
                <form onSubmit={handlePasswordChange} className="apple-card-dark space-y-4 bg-[#1d1d1f] p-6">
                  <div>
                    <h2 className="text-[20px] font-semibold tracking-[-0.02em]">Change Password</h2>
                    <p className="mt-0.5 text-[13.5px] text-white/55">
                      Refreshing your password keeps your captain console protected.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="apple-input-dark"
                      required
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 8 chars)"
                      className="apple-input-dark"
                      required
                    />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="apple-input-dark"
                      required
                    />
                  </div>
                  <div className="flex justify-end">
                    <AppleButton type="submit" variant="primary" loading={passwordBusy} loadingText="Updating…">
                      Update Password
                    </AppleButton>
                  </div>
                </form>

                <div className="apple-card-dark flex flex-col gap-4 border-[#ff3b30]/35 bg-[#1d1d1f] p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-[17px] font-semibold text-[#ff6961]">Delete Captain Account</h3>
                    <p className="mt-0.5 text-[13px] text-white/55">
                      Permanently close your Cabzy partner account and settings.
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

      {deleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleDeleteAccount}
            className="w-full max-w-[420px] rounded-[24px] border border-white/[0.12] bg-[#1d1d1f] p-6 space-y-4 text-white"
          >
            <h3 className="text-[20px] font-semibold">Confirm Account Deletion</h3>
            <p className="text-[13.5px] text-white/60">
              This action is permanent. Enter your current password to delete your captain account.
            </p>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Enter password"
              className="apple-input-dark"
              required
            />
            <div className="flex justify-end gap-2.5 pt-2">
              <AppleButton
                type="button"
                variant="neutralDark"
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
