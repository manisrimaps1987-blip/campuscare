import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  Cpu,
  GraduationCap,
  Home,
  MessageSquare,
  ShieldCheck,
  Wrench,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Link } from '../lib/router';

const CATEGORY_CARDS = [
  {
    name: 'IT Support',
    department: 'IT Support Department',
    summary: 'Campus Wi-Fi, lab workstations, LMS access, and classroom AV systems.',
    icon: Cpu,
  },
  {
    name: 'Infrastructure',
    department: 'Maintenance Department',
    summary: 'HVAC cooling, plumbing leaks, furniture repairs, and building access.',
    icon: Building2,
  },
  {
    name: 'Electrical',
    department: 'Electrical Department',
    summary: 'Lighting fixtures, power outlets, circuit breakers, and backup power.',
    icon: Zap,
  },
  {
    name: 'Hostel',
    department: 'Hostel Management',
    summary: 'Residence hall utilities, security gates, water heaters, and common rooms.',
    icon: Home,
  },
  {
    name: 'Library',
    department: 'Library Operations',
    summary: 'Self-checkout kiosks, study bay facilities, catalog terminals, and quiet zones.',
    icon: BookOpen,
  },
  {
    name: 'Academic Support',
    department: 'Academic Department',
    summary: 'Timetable clashes, lab slot allocation, and department scheduling inquiries.',
    icon: GraduationCap,
  },
  {
    name: 'General',
    department: 'General Administration',
    summary: 'Shuttle signage, campus grounds, parking permits, and general services.',
    icon: Wrench,
  },
];

export function LandingPage() {
  const { user } = useAuth();

  const portalPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'staff'
      ? '/staff/dashboard'
      : '/student/dashboard';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-lg font-display font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <span className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </span>
            <span>CampusCare</span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#categories"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="#about"
              className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              to={user ? portalPath : '/login'}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Portal' : 'Sign In'}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-[1280px] mx-auto px-6 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-semibold text-blue-700 tracking-wide mb-3">
              Report. Track. Resolve.
            </p>
            <h1
              className="font-display font-bold text-slate-950 tracking-tight leading-[1.1]"
              style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
            >
              Centralized campus support built for transparent resolution.
            </h1>
            <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
              CampusCare connects students, maintenance specialists, and university administrators in one real-time helpdesk. Report campus issues in seconds, follow live status milestones, and message assigned staff directly.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={user ? portalPath : '/register'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <span>{user ? 'Go to Dashboard' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!user && (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Login</span>
                </Link>
              )}
            </div>

            <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums">
                  7
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Campus Departments</p>
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums">
                  5-Step
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Tracked Lifecycle</p>
              </div>
              <div>
                <p className="text-2xl font-display font-bold text-slate-950 font-mono tabular-nums">
                  Live
                </p>
                <p className="text-xs text-slate-500 mt-0.5">Socket.IO Updates</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative min-h-[300px]">
              <img
                src="/src/assets/images/hero_campus_quad_1795744791968.jpg"
                alt="University campus quadrangle in morning sunlight"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities & Campus Facilities */}
      <section id="features" className="py-16 lg:py-20 border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-blue-700 mb-2">Platform Capabilities</p>
            <h2
              className="text-3xl font-display font-bold text-slate-950 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Built for rapid triage, accountability, and campus visibility.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white overflow-hidden grid grid-cols-1 md:grid-cols-2">
              <div className="p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-5">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-display font-semibold text-slate-950">
                    Real-Time Complaint Chat & Live Alerts
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    Every complaint opens a dedicated communication channel between the reporting student and the assigned specialist. Status transitions and replies broadcast immediately via Socket.IO.
                  </p>
                </div>
                <p className="mt-6 text-xs font-medium text-slate-500">
                  Authorized participants only · Full audit trail
                </p>
              </div>
              <div className="min-h-[220px] bg-slate-100">
                <img
                  src="/src/assets/images/campus_innovation_hub_1795744792492.jpg"
                  alt="University IT and engineering support desk"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center mb-5">
                  <Bell className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-display font-semibold text-slate-950">
                  Instant Department Routing
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  Submissions automatically suggest the appropriate campus department—from IT Support to Hostel Management—while administrators retain full reassignment control.
                </p>
              </div>
              <p className="mt-6 text-xs font-medium text-slate-500">
                Auto-suggested · Admin verified
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-950 text-white p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center mb-5">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-display font-semibold text-white">
                  Campus Issue Analytics & Building Heatmap
                </h3>
                <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                  Track resolution velocity, department workloads, and recurring hotspots across every academic hall and hostel block with interactive visualizations.
                </p>
              </div>
              <p className="mt-6 text-xs font-medium text-slate-400">
                Live MongoDB aggregations
              </p>
            </div>

            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white overflow-hidden grid grid-cols-1 md:grid-cols-2">
              <div className="min-h-[220px] bg-slate-100 order-2 md:order-1">
                <img
                  src="/src/assets/images/campus_library_hall_1795744792612.jpg"
                  alt="University library atrium and student commons"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 sm:p-8 flex flex-col justify-between order-1 md:order-2">
                <div>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-5">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-display font-semibold text-slate-950">
                    Role-Based Workspaces & Feedback Loop
                  </h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    Dedicated dashboards for Students, Support Staff, and Administrators ensure clear ownership. Once resolved, students rate service quality on a 1–5 scale.
                  </p>
                </div>
                <p className="mt-6 text-xs font-medium text-slate-500">
                  Student · Staff · Admin portals
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="workflow" className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-blue-700 mb-2">How It Works</p>
            <h2 className="text-3xl font-display font-bold text-slate-950 tracking-tight">
              From report to verified resolution in four steps.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01. Submit Complaint',
                desc: 'Students log campus issues with category, exact building location, priority level, and optional photo evidence.',
              },
              {
                step: '02. Assign Department',
                desc: 'Administrators review incoming tickets with smart department suggestions and assign the right campus specialist.',
              },
              {
                step: '03. Track & Collaborate',
                desc: 'Staff post work progress notes, update live statuses, and chat directly with the student in real time.',
              },
              {
                step: '04. Resolve & Rate',
                desc: 'Once verified and marked Resolved, students receive instant notification and submit a 1–5 star rating.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="bg-white border border-slate-200 rounded-xl p-6"
              >
                <h3 className="text-base font-display font-semibold text-slate-950">
                  {item.step}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories of Campus Issues */}
      <section id="categories" className="py-16 lg:py-20 border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold text-blue-700 mb-2">Coverage</p>
              <h2 className="text-3xl font-display font-bold text-slate-950 tracking-tight">
                Seven campus support categories, routed automatically.
              </h2>
            </div>
            <Link
              to={user ? portalPath : '/register'}
              className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1.5"
            >
              <span>Report an issue</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CATEGORY_CARDS.map((cat) => {
              const Icon = cat.icon;
              return (
                <div
                  key={cat.name}
                  className="rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-300 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-display font-semibold text-slate-950">
                    {cat.name}
                  </h3>
                  <p className="text-xs font-medium text-blue-700 mt-0.5">{cat.department}</p>
                  <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">{cat.summary}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* About Platform */}
      <section id="about" className="py-16 lg:py-20 bg-slate-950 text-white">
        <div className="max-w-[1280px] mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-blue-400 mb-2">About CampusCare</p>
            <h2
              className="text-3xl font-display font-bold text-white tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Designed to replace fragmented emails and paper logs with a single source of truth.
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Universities operate dozens of academic halls, laboratories, libraries, and residential hostels. CampusCare unifies facility maintenance, IT helpdesks, and student services under one accountable, role-secured platform—ensuring no student request gets lost.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap lg:justify-end gap-3">
            <Link
              to="/register"
              className="px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-600 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Create Student Account
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white border border-slate-700 text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Explore Demo Portal
            </Link>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-[1280px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-medium text-slate-700">
            <ShieldCheck className="w-4 h-4 text-blue-700" />
            <span>CampusCare · Real-Time Campus Complaint & Support System</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/login" className="hover:text-slate-900">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-slate-900">
              Student Registration
            </Link>
            <span>© {new Date().getFullYear()} CampusCare</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
