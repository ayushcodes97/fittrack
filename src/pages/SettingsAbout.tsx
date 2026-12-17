import { Link } from 'react-router-dom'
import { ChevronLeft, Heart, Mail, Star, Info, ExternalLink, GitBranch, Rss, Shield } from 'lucide-react'
import { Capacitor } from '@capacitor/core'
import { Card } from '../components/ui'
import { tapSoft } from '../utils/haptics'

export default function SettingsAbout() {
  const openLink = (url: string) => {
    tapSoft()
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handleRateApp = () => {
    tapSoft()
    if (Capacitor.isNativePlatform()) {
      // Native app store links would go here
      openLink('https://play.google.com/store/apps/details?id=com.fittrack.app')
    } else {
      // Web - maybe show a toast or redirect to a feedback form
      openLink('https://github.com/ayushcodes97/fittrack')
    }
  }

  const handleSendFeedback = () => {
    tapSoft()
    openLink('mailto:support@fittrack.app?subject=FITTRACK Feedback')
  }

  const handleContactSupport = () => {
    tapSoft()
    openLink('mailto:support@fittrack.app?subject=FITTRACK Support')
  }

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Link to="/settings" onClick={() => tapSoft()} className="press flex h-10 w-10 items-center justify-center rounded-xl bg-tile text-text hover:bg-tile-hover">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="font-sans text-[28px] font-extrabold leading-tight tracking-tight text-text sm:text-4xl">About FITTRACK</h1>
          <p className="mt-1 text-sm text-muted">Version 1.0.0 · Premium gym &amp; nutrition platform</p>
        </div>
      </div>

      {/* App Info Card */}
      <Card className="mb-5 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-accent-dim text-3xl font-extrabold text-accent">
          FT
        </div>
        <h2 className="mt-4 font-sans text-2xl font-extrabold text-text">FITTRACK</h2>
        <p className="mt-1 text-sm text-muted">Your fitness journey, simplified</p>
        <div className="mt-4 flex items-center justify-center gap-4 text-sm text-muted">
          <span>Version 1.0.0</span>
          <span>•</span>
          <span>{Capacitor.isNativePlatform() ? 'Mobile App' : 'Web App'}</span>
          <span>•</span>
          <span>Build 2025.01</span>
        </div>
      </Card>

      {/* Description */}
      <Card className="mb-5">
        <h3 className="mb-3 font-bold text-text">About</h3>
        <p className="text-sm text-muted leading-relaxed">
          FITTRACK is a premium gym and nutrition tracking platform designed for serious fitness enthusiasts.
          Built with an Indian-first food database, Hevy-style workout tracking, and Gemini AI-powered food scanning.
        </p>
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted">
            <Heart size={16} className="text-accent" />
            <span>Indian-first nutrition database with 500+ foods</span>
          </div>
          <div className="flex items-center gap-2 text-muted">
            <Heart size={16} className="text-accent" />
            <span>Hevy-style workout logging with progressive overload</span>
          </div>
          <div className="flex items-center gap-2 text-muted">
            <Heart size={16} className="text-accent" />
            <span>AI-powered food recognition via Gemini</span>
          </div>
          <div className="flex items-center gap-2 text-muted">
            <Heart size={16} className="text-accent" />
            <span>Offline-first, local data storage</span>
          </div>
          <div className="flex items-center gap-2 text-muted">
            <Heart size={16} className="text-accent" />
            <span>Privacy-focused — no cloud sync required</span>
          </div>
        </div>
      </Card>

      {/* Tech Stack */}
      <Card className="mb-5">
        <h3 className="mb-3 font-bold text-text">Built With</h3>
        <div className="flex flex-wrap gap-2">
          {['React 19', 'TypeScript', 'Vite', 'Tailwind CSS', 'Capacitor', 'Recharts', 'Lucide React'].map((tech) => (
            <span key={tech} className="rounded-full bg-tile px-3 py-1 text-xs font-medium text-text">{tech}</span>
          ))}
        </div>
      </Card>

      {/* Links */}
      <Card className="mb-5">
        <h3 className="mb-3 font-bold text-text">Links</h3>
        <div className="space-y-3">
          <button onClick={handleContactSupport} className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Mail size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">Contact Support</p>
              <p className="text-xs text-muted">support@fittrack.app</p>
            </div>
            <ExternalLink size={18} className="shrink-0 text-muted" />
          </button>
          <button onClick={handleSendFeedback} className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Info size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">Send Feedback</p>
              <p className="text-xs text-muted">Help us improve FITTRACK</p>
            </div>
            <ExternalLink size={18} className="shrink-0 text-muted" />
          </button>
          <button onClick={handleRateApp} className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Star size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">Rate FITTRACK</p>
              <p className="text-xs text-muted">Leave a review on the app store</p>
            </div>
            <ExternalLink size={18} className="shrink-0 text-muted" />
          </button>
          <button onClick={() => openLink('https://github.com/ayushcodes97/fittrack')} className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <GitBranch size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">View on GitHub</p>
              <p className="text-xs text-muted">Source code &amp; issues</p>
            </div>
            <ExternalLink size={18} className="shrink-0 text-muted" />
          </button>
          <button onClick={() => openLink('https://twitter.com/fittrackapp')} className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Rss size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">Follow on X</p>
              <p className="text-xs text-muted">@fittrackapp</p>
            </div>
            <ExternalLink size={18} className="shrink-0 text-muted" />
          </button>
        </div>
      </Card>

      {/* Legal */}
      <Card className="mb-5">
        <h3 className="mb-3 font-bold text-text">Legal</h3>
        <div className="space-y-3">
          <button className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Info size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">Terms &amp; Conditions</p>
              <p className="text-xs text-muted">Service terms and user agreement</p>
            </div>
            <ExternalLink size={18} className="shrink-0 text-muted" />
          </button>
          <button className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Shield size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">Privacy Policy</p>
              <p className="text-xs text-muted">How we handle your data</p>
            </div>
            <ExternalLink size={18} className="shrink-0 text-muted" />
          </button>
        </div>
      </Card>

      {/* Acknowledgments */}
      <Card>
        <h3 className="mb-3 font-bold text-text">Acknowledgments</h3>
        <div className="space-y-2 text-sm text-muted">
          <p>Food data sourced from <span className="font-medium text-text">IFCT (Indian Food Composition Tables)</span> and <span className="font-medium text-text">NIN</span></p>
          <p>Icons by <span className="font-medium text-text">Lucide</span></p>
          <p>Charts by <span className="font-medium text-text">Recharts</span></p>
          <p>AI food scanning powered by <span className="font-medium text-text">Google Gemini</span></p>
          <p className="mt-2 text-center text-xs">
            Made with care for the fitness community © 2025 FITTRACK
          </p>
        </div>
      </Card>
    </div>
  )
}