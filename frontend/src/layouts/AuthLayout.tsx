import { Outlet, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2 } from 'lucide-react';
import { Logo } from '@/components/shared/logo';
import { ThemeToggle } from '@/components/shared/theme-toggle';

const highlights = [
  'Preventive maintenance on autopilot',
  'Real-time equipment health scores',
  'Work orders your technicians love',
  'Multi-location, multi-team ready',
];

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Left brand panel — hidden on mobile */}
      <aside className="relative hidden w-[44%] flex-col justify-between overflow-hidden bg-sidebar p-10 lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.35]"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 60% 45% at 20% 0%, oklch(0.546 0.215 262.9 / 0.5), transparent), radial-gradient(ellipse 50% 40% at 90% 100%, oklch(0.546 0.215 262.9 / 0.3), transparent)',
          }}
        />
        <div className="relative">
          <Link to="/" aria-label="MaintainOS home">
            <Logo className="text-sidebar-accent-foreground" />
          </Link>
        </div>

        <div className="relative flex flex-col gap-8">
          <blockquote className="text-balance text-3xl font-semibold leading-tight tracking-tight text-sidebar-accent-foreground">
            The maintenance platform for teams that keep the world running.
          </blockquote>
          <ul className="flex flex-col gap-3">
            {highlights.map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-sidebar-foreground">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-sidebar-foreground/70">
          Trusted by maintenance teams across manufacturing, healthcare, and hospitality.
        </p>
      </aside>

      {/* Right form panel */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-8">
        <div className="absolute right-4 top-4 flex items-center gap-2 sm:right-6 sm:top-6">
          <ThemeToggle />
        </div>
        <div className="mb-8 lg:hidden">
          <Link to="/" aria-label="MaintainOS home">
            <Logo />
          </Link>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <Outlet />
        </motion.div>
      </main>
    </div>
  );
}
