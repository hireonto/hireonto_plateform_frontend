import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Spinner } from './components/ui'
import { useAuth } from './lib/auth'

const Analytics = lazy(() => import('./pages/Analytics'))
const CampaignsList = lazy(() => import('./pages/campaigns/CampaignsList'))
const CampaignNew = lazy(() => import('./pages/campaigns/CampaignNew'))
const CampaignDetail = lazy(() => import('./pages/campaigns/CampaignDetail'))
const Audit = lazy(() => import('./pages/Audit'))
const AcceptInvite = lazy(() => import('./pages/auth/AcceptInvite'))
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'))
const Login = lazy(() => import('./pages/auth/Login'))
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'))
const CandidateInterview = lazy(() => import('./pages/candidate/CandidateInterview'))
const CandidateProfile = lazy(() => import('./pages/CandidateProfile'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const GuestReview = lazy(() => import('./pages/guest/GuestReview'))
const DecisionPage = lazy(() => import('./pages/public/DecisionPage'))
const RecruiterDecidePage = lazy(() => import('./pages/public/RecruiterDecidePage'))
const CandidateMeet = lazy(() => import('./pages/candidate/CandidateMeet'))
const InterviewDetail = lazy(() => import('./pages/interviews/InterviewDetail'))
const InterviewsList = lazy(() => import('./pages/interviews/InterviewsList'))
const JobDetail = lazy(() => import('./pages/jobs/JobDetail'))
const JobsList = lazy(() => import('./pages/jobs/JobsList'))
const JobWizard = lazy(() => import('./pages/jobs/JobWizard'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Settings = lazy(() => import('./pages/Settings'))
const Team = lazy(() => import('./pages/Team'))
const LandingPage = lazy(() => import('./pages/public/LandingPage'))

function PageFallback() {
  return (
    <div className="relative z-10 grid min-h-[50vh] place-items-center">
      <Spinner className="size-7" />
    </div>
  )
}

function RequireStaff({ children }: { children: ReactNode }) {
  const { signedIn, loading } = useAuth()
  const location = useLocation()
  if (!signedIn) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (loading)
    return (
      <div className="relative z-10 grid min-h-screen place-items-center">
        <Spinner className="size-7" />
      </div>
    )
  return <>{children}</>
}

function RequireEditor({ children }: { children: ReactNode }) {
  const { canEdit } = useAuth()
  return canEdit ? <>{children}</> : <Navigate to="/" replace />
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/welcome" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/accept-invite" element={<AcceptInvite />} />
        <Route path="/candidate/interview/:accessToken" element={<CandidateInterview />} />
        <Route path="/guest/review/:token" element={<GuestReview />} />
        <Route path="/decision/:token" element={<DecisionPage />} />
        <Route path="/recruit/decide/:token" element={<RecruiterDecidePage />} />
        <Route path="/candidate/meet/:accessToken" element={<CandidateMeet />} />

        <Route
          element={
            <RequireStaff>
              <Layout />
            </RequireStaff>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="jobs" element={<JobsList />} />
          <Route
            path="jobs/new"
            element={
              <RequireEditor>
                <JobWizard />
              </RequireEditor>
            }
          />
          <Route path="jobs/:jobId" element={<JobDetail />} />
          <Route path="candidates/:candidateId" element={<CandidateProfile />} />
          <Route path="campaigns" element={<CampaignsList />} />
          <Route
            path="campaigns/new"
            element={
              <RequireEditor>
                <CampaignNew />
              </RequireEditor>
            }
          />
          <Route path="campaigns/:campaignId" element={<CampaignDetail />} />
          <Route path="interviews" element={<InterviewsList />} />
          <Route path="interviews/:interviewId" element={<InterviewDetail />} />
          <Route
            path="analytics"
            element={
              <RequireEditor>
                <Analytics />
              </RequireEditor>
            }
          />
          <Route
            path="team"
            element={
              <RequireEditor>
                <Team />
              </RequireEditor>
            }
          />
          <Route
            path="audit"
            element={
              <RequireEditor>
                <Audit />
              </RequireEditor>
            }
          />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
