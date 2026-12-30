import { Suspense, lazy } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import './App.css'
import CabzyLoadingScreen from './components/mobility/CabzyLoadingScreen'
import AuthPortal from './pages/AuthPortal'
import UserProtectWrapper from './pages/UserProtectWrapper'
import CaptainProtectWrapper from './pages/CaptainProtectWrapper'

const Start = lazy(() => import('./pages/Start'))
const Home = lazy(() => import('./pages/Home'))
const Riding = lazy(() => import('./pages/Riding'))
const UserAccount = lazy(() => import('./pages/UserAccount'))
const UserHistory = lazy(() => import('./pages/UserHistory'))
const UserLogout = lazy(() => import('./pages/UserLogout'))
const CaptainHome = lazy(() => import('./pages/CaptainHome'))
const CaptainRiding = lazy(() => import('./pages/CaptainRiding'))
const CaptainAccount = lazy(() => import('./pages/CaptainAccount'))
const CaptainHistory = lazy(() => import('./pages/CaptainHistory'))
const CaptainLogout = lazy(() => import('./pages/CaptainLogout'))
const NotFound = lazy(() => import('./pages/NotFound'))
const TrackRide = lazy(() => import('./pages/TrackRide'))

const AUTH_PATHS = new Set(['/login', '/signup', '/captain-login', '/captain-signup'])

function App() {
  const location = useLocation()

  // Keep ONE persistent AuthPortal mounted across all 4 auth routes for zero-lag transitions
  if (AUTH_PATHS.has(location.pathname)) {
    return <AuthPortal />
  }

  return (
    <Suspense fallback={<CabzyLoadingScreen message="Loading Cabzy…" tone="light" />}>
      <Routes>
        <Route path="/" element={<Start />} />
        <Route path="/track/:token" element={<TrackRide />} />

        <Route
          path="/home"
          element={
            <UserProtectWrapper>
              <Home />
            </UserProtectWrapper>
          }
        />
        <Route
          path="/riding"
          element={
            <UserProtectWrapper>
              <Riding />
            </UserProtectWrapper>
          }
        />
        <Route
          path="/account"
          element={
            <UserProtectWrapper>
              <UserAccount />
            </UserProtectWrapper>
          }
        />
        <Route
          path="/history"
          element={
            <UserProtectWrapper>
              <UserHistory />
            </UserProtectWrapper>
          }
        />
        <Route
          path="/users/logout"
          element={
            <UserProtectWrapper>
              <UserLogout />
            </UserProtectWrapper>
          }
        />

        <Route
          path="/captain-home"
          element={
            <CaptainProtectWrapper>
              <CaptainHome />
            </CaptainProtectWrapper>
          }
        />
        <Route
          path="/captain-riding"
          element={
            <CaptainProtectWrapper>
              <CaptainRiding />
            </CaptainProtectWrapper>
          }
        />
        <Route
          path="/captain/account"
          element={
            <CaptainProtectWrapper>
              <CaptainAccount />
            </CaptainProtectWrapper>
          }
        />
        <Route
          path="/captain/history"
          element={
            <CaptainProtectWrapper>
              <CaptainHistory />
            </CaptainProtectWrapper>
          }
        />
        <Route
          path="/captains/logout"
          element={
            <CaptainProtectWrapper>
              <CaptainLogout />
            </CaptainProtectWrapper>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

export default App
