import { lazy } from "react"
import { Navigate, Route, Routes } from "react-router"
import ProtectedRoute from "../components/ProtectedRoutes"
import SubscribedRoute from "../components/SubscribedRoute"
import { CATEGORY_ALIASES, CATEGORY_SLUGS } from "../lib/categoryLinks"

// Each page loads on demand, so the landing and booking pages stay light.
const MarketingLayout = lazy(() => import("../pages/marketing/MarketingLayout"))
const Home = lazy(() => import("../pages/marketing/Home"))
const Features = lazy(() => import("../pages/marketing/Features"))
const Solutions = lazy(() => import("../pages/marketing/Solutions"))
const HowItWorks = lazy(() => import("../pages/marketing/HowItWorks"))
const About = lazy(() => import("../pages/marketing/About"))
const Pricing = lazy(() => import("../pages/marketing/Pricing"))
const CategoryLanding = lazy(() => import("../pages/marketing/CategoryLanding"))
const EarlyAccess = lazy(() => import("../pages/marketing/EarlyAccess"))
const Help = lazy(() => import("../pages/marketing/Help"))
const WhatsNew = lazy(() => import("../pages/marketing/WhatsNew"))
const EmailPreferences = lazy(() => import("../pages/EmailPreferences"))
const Terms = lazy(() => import("../pages/marketing/Legal").then((m) => ({ default: m.Terms })))
const Privacy = lazy(() => import("../pages/marketing/Legal").then((m) => ({ default: m.Privacy })))
const Login = lazy(() => import("../pages/Login"))
const Register = lazy(() => import("../pages/Register"))
const ForgotPassword = lazy(() => import("../pages/PasswordReset").then((m) => ({ default: m.ForgotPassword })))
const ResetPassword = lazy(() => import("../pages/PasswordReset").then((m) => ({ default: m.ResetPassword })))
const PlanPage = lazy(() => import("../pages/PlanPage"))
const BusinessOnboarding = lazy(() => import("../pages/BusinessOnboarding"))
const BusinessSelection = lazy(() => import("../pages/BusinessSelection"))
const DashboardOverview = lazy(() => import("../pages/DashboardOverview"))
const DashboardLayout = lazy(() => import("../pages/dashboard/DashboardLayout"))
const BookingsPage = lazy(() => import("../pages/dashboard/BookingsPage"))
const CustomersPage = lazy(() => import("../pages/dashboard/CustomersPage"))
const ServicesPage = lazy(() => import("../pages/dashboard/ServicesPage"))
const WorkPage = lazy(() => import("../pages/dashboard/WorkPage"))
const TeamPage = lazy(() => import("../pages/dashboard/TeamPage"))
const SchedulePage = lazy(() => import("../pages/dashboard/SchedulePage"))
const NotificationsPage = lazy(() => import("../pages/dashboard/NotificationsPage"))
const AnalyticsPage = lazy(() => import("../pages/dashboard/AnalyticsPage"))
const PaymentsPage = lazy(() => import("../pages/dashboard/PaymentsPage"))
const SettingsPage = lazy(() => import("../pages/dashboard/SettingsPage"))
const PlanBillingPage = lazy(() => import("../pages/dashboard/PlanBillingPage"))
const ChannelsPage = lazy(() => import("../pages/dashboard/ChannelsPage"))
const BookingPage = lazy(() => import("../pages/public/BookingPage"))
const ManageBooking = lazy(() => import("../pages/public/ManageBooking"))
const CustomerBookings = lazy(() => import("../pages/public/CustomerBookings"))
const StaffSchedule = lazy(() => import("../pages/public/StaffSchedule"))
const CustomerResetPassword = lazy(() => import("../pages/public/CustomerResetPassword"))
const SupportPage = lazy(() => import("../pages/dashboard/SupportPage"))
const SupportRedirect = lazy(() => import("../pages/SupportRedirect"))
// Admin console for the Velora team (staff accounts only; the server checks too)
const AdminLayout = lazy(() => import("../pages/admin/AdminLayout"))
const AdminOverview = lazy(() => import("../pages/admin/AdminOverview"))
const AdminFlags = lazy(() => import("../pages/admin/AdminOverview").then((m) => ({ default: m.FlagsPage })))
const AdminErrors = lazy(() => import("../pages/admin/AdminErrors").then((m) => ({ default: m.AdminErrors })))
const AdminErrorDetail = lazy(() => import("../pages/admin/AdminErrors").then((m) => ({ default: m.AdminErrorDetail })))
const AdminActivity = lazy(() => import("../pages/admin/AdminActivity"))
const AdminTickets = lazy(() => import("../pages/admin/AdminTickets").then((m) => ({ default: m.AdminTickets })))
const AdminTicketDetail = lazy(() => import("../pages/admin/AdminTickets").then((m) => ({ default: m.AdminTicketDetail })))
const AdminBusinesses = lazy(() => import("../pages/admin/AdminBusinesses").then((m) => ({ default: m.AdminBusinesses })))
const AdminBusinessDetail = lazy(() => import("../pages/admin/AdminBusinesses").then((m) => ({ default: m.AdminBusinessDetail })))
const AdminUsers = lazy(() => import("../pages/admin/AdminUsers").then((m) => ({ default: m.AdminUsers })))
const AdminUserDetail = lazy(() => import("../pages/admin/AdminUsers").then((m) => ({ default: m.AdminUserDetail })))
const AdminPayments = lazy(() => import("../pages/admin/AdminPlatform").then((m) => ({ default: m.AdminPayments })))
const AdminMessages = lazy(() => import("../pages/admin/AdminPlatform").then((m) => ({ default: m.AdminMessages })))
const AdminBrand = lazy(() => import("../pages/admin/AdminBrand"))
const AdminEarlyAccess = lazy(() => import("../pages/admin/AdminPlatform").then((m) => ({ default: m.AdminEarlyAccess })))
const NotFound = lazy(() => import("../pages/NotFound"))

function DefaultRoutes() {
  return (
    <Routes>
      {/* Public site: each part has its own page */}
      <Route element={<MarketingLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/features" element={<Features />} />
        <Route path="/solutions" element={<Solutions />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/pricing" element={<Pricing />} />
        <Route path="/about" element={<About />} />
        <Route path="/whats-new" element={<WhatsNew />} />
        {/* Sign-up links from the Velora team: every feature, nothing to pay */}
        <Route path="/early-access/:code" element={<EarlyAccess />} />
        <Route path="/help" element={<Help />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        {/* Short promo links per kind of business: /salon, /spa, /tattoo ... */}
        {CATEGORY_SLUGS.map((slug) => (
          <Route key={slug} path={`/${slug}`} element={<CategoryLanding slug={slug} />} />
        ))}
        {Object.entries(CATEGORY_ALIASES).map(([alias, slug]) => (
          <Route key={alias} path={`/${alias}`} element={<Navigate to={`/${slug}`} replace />} />
        ))}
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      {/* "Stop update emails" link in release announcements */}
      <Route path="/email-preferences" element={<EmailPreferences />} />

      {/* Customer-facing: guests can book; customers can join a business and rebook */}
      <Route path="/book/:businessRef" element={<BookingPage />} />
      <Route path="/book/:businessRef/account" element={<CustomerBookings />} />
      <Route path="/book/:businessRef/reset-password" element={<CustomerResetPassword />} />
      <Route path="/manage/:token" element={<ManageBooking />} />
      {/* A team member's own bookings, from the private link in their WhatsApp alerts */}
      <Route path="/team/:token" element={<StaffSchedule />} />

      <Route element={<ProtectedRoute />}>
        {/* Choosing and paying for a plan comes before the workspace (backend docs/PAYMENTS.md). */}
        <Route path="/onboarding/plan" element={<PlanPage />} />
        <Route path="/billing" element={<PlanPage />} />
        {/* Support tickets: opens the Support page in the owner's dashboard (links in emails) */}
        <Route path="/support" element={<SupportRedirect />} />
        <Route path="/support/:ticketId" element={<SupportRedirect />} />

        {/* Admin console for the Velora team */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<AdminOverview />} />
          <Route path="flags" element={<AdminFlags />} />
          <Route path="tickets" element={<AdminTickets />} />
          <Route path="tickets/:ticketId" element={<AdminTicketDetail />} />
          <Route path="errors" element={<AdminErrors />} />
          <Route path="errors/:errorId" element={<AdminErrorDetail />} />
          <Route path="activity" element={<AdminActivity />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="businesses" element={<AdminBusinesses />} />
          <Route path="businesses/:businessId" element={<AdminBusinessDetail />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="users/:userId" element={<AdminUserDetail />} />
          <Route path="early-access" element={<AdminEarlyAccess />} />
          <Route path="brand" element={<AdminBrand />} />
        </Route>
      </Route>

      <Route element={<SubscribedRoute />}>
        <Route path="/onboarding/business" element={<BusinessOnboarding />} />
        <Route path="/businesses" element={<BusinessSelection />} />

        {/* :businessRef is the business slug; old numeric ids still work and redirect */}
        <Route path="/dashboard/:businessRef" element={<DashboardLayout />}>
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<DashboardOverview />} />
          <Route path="bookings" element={<BookingsPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="work" element={<WorkPage />} />
          <Route path="team" element={<TeamPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="channels" element={<ChannelsPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="analytics" element={<AnalyticsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="plan" element={<PlanBillingPage />} />
          <Route path="support" element={<SupportPage />} />
          <Route path="support/:ticketId" element={<SupportPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default DefaultRoutes
