
import { Link } from "react-router";
import {
  BookOpenCheck,
  ArrowRight,
  Sparkles,
  Target,
  Clock3,
  CheckCircle2,
  ShieldCheck,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#faf9ff] text-[#211b3b]">
      {/* Background decoration */}
      <div className="pointer-events-none absolute -right-40 -top-40 h-[500px] w-[500px] rounded-full bg-purple-200/50 blur-[100px]" />
      <div className="pointer-events-none absolute -bottom-48 -left-40 h-[500px] w-[500px] rounded-full bg-indigo-200/40 blur-[100px]" />

      {/* Navbar */}
      <nav className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-12">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-200">
            <BookOpenCheck size={24} />
          </div>

          <span className="text-2xl font-extrabold tracking-tight">
            Study<span className="text-violet-600">Track</span>
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/admin/login"
            className="flex items-center gap-2 rounded-xl border border-violet-200 bg-white/70 px-3 py-3 text-sm font-semibold text-violet-700 transition hover:border-violet-400 hover:bg-violet-50 sm:px-4"
          >
            <ShieldCheck size={17} />
            Admin
          </Link>

          <Link
            to="/login"
            className="rounded-xl px-4 py-3 text-sm font-semibold text-[#40365f] transition hover:bg-violet-100/70 sm:px-5"
          >
            Login
          </Link>

          <Link
            to="/signin"
            className="group flex items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-200 transition duration-300 hover:-translate-y-0.5 hover:bg-violet-700 hover:shadow-xl sm:px-5"
          >
            Sign Up
            <ArrowRight
              size={17}
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="relative z-10 mx-auto grid max-w-7xl items-center gap-14 px-6 pb-20 pt-12 md:pt-20 lg:grid-cols-2 lg:px-12 lg:pb-28">
        <section>
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-white/80 px-4 py-2 text-sm font-semibold text-violet-700 shadow-sm">
            <Sparkles size={16} />
            Your goals. Your progress. Your future.
          </div>

          <h1 className="max-w-2xl text-5xl font-black leading-[1.12] tracking-tight sm:text-6xl lg:text-7xl">
            Your dreams deserve a{" "}
            <span className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              plan.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-[#77718d] sm:text-xl">
            Take control of your assignments, organize your deadlines, and
            turn your everyday efforts into meaningful progress. One task
            at a time.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              to="/signin"
              className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 px-7 py-4 font-bold text-white shadow-xl shadow-violet-200 transition duration-300 hover:-translate-y-1 hover:shadow-2xl"
            >
              Get Started
              <ArrowRight
                size={19}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>

            <Link
              to="/login"
              className="rounded-2xl border border-violet-200 bg-white/80 px-7 py-4 font-bold text-[#40365f] transition hover:border-violet-400 hover:bg-white"
            >
              I have an account
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[#77718d]">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} className="text-violet-600" />
              Simple to organize
            </span>
            <span className="flex items-center gap-2">
              <CheckCircle2 size={17} className="text-violet-600" />
              Progress at your pace
            </span>
          </div>
        </section>

        {/* Decorative dashboard preview */}
        <section className="relative mx-auto w-full max-w-lg">
          <div className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-purple-300/40 blur-2xl" />
          <div className="absolute -bottom-8 -left-7 h-32 w-32 rounded-full bg-indigo-300/40 blur-2xl" />

          <div className="relative rounded-[2rem] border border-white bg-white/80 p-4 shadow-2xl shadow-violet-200/60 backdrop-blur-xl sm:p-7">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#89829f]">
                  YOUR WORKSPACE
                </p>
                <h2 className="mt-1 text-2xl font-extrabold">
                  Make it happen.
                </h2>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                <Target size={25} />
              </div>
            </div>

            <div className="mt-7 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 p-5 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-violet-100">
                    Every little step counts
                  </p>
                  <p className="mt-2 text-2xl font-bold">
                    Keep moving forward.
                  </p>
                </div>
                <Sparkles size={28} className="text-violet-200" />
              </div>

              <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/20">
                <div className="h-full w-2/3 rounded-full bg-white" />
              </div>
              <p className="mt-2 text-xs text-violet-100">
                Progress begins with one task
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between">
              <h3 className="font-bold">Your daily focus</h3>
              <span className="text-sm text-violet-600">Stay consistent</span>
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-4 rounded-2xl border border-violet-100 bg-[#fcfbff] p-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                  <BookOpenCheck size={21} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">Complete assignments</p>
                  <p className="mt-1 text-sm text-[#89829f]">
                    Keep everything organized
                  </p>
                </div>
                <CheckCircle2 size={20} className="text-violet-500" />
              </div>

              <div className="flex items-center gap-4 rounded-2xl border border-indigo-100 bg-[#fcfbff] p-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700">
                  <Clock3 size={21} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">Stay ahead of deadlines</p>
                  <p className="mt-1 text-sm text-[#89829f]">
                    Make time for what matters
                  </p>
                </div>
                <ArrowRight size={19} className="text-indigo-500" />
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3 rounded-2xl bg-violet-50 p-4">
              <Sparkles size={20} className="shrink-0 text-violet-600" />
              <p className="text-sm leading-6 text-[#655b83]">
                Small steps every day lead to big achievements.
              </p>
            </div>
          </div>

          <div className="absolute -left-8 top-1/3 hidden items-center gap-3 rounded-2xl border border-white bg-white p-4 shadow-xl sm:flex">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-green-600">
              <CheckCircle2 size={22} />
            </div>
            <div>
              <p className="text-sm font-bold">One step at a time</p>
              <p className="text-xs text-[#89829f]">You've got this!</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-violet-100/80 px-6 py-6 text-center text-sm text-[#89829f]">
        Made for your goals, built for your growth. © StudyTrack
      </footer>
    </div>
  );
}
