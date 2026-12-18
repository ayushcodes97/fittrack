import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Shield, Lock, Mail, LogOut, Download, AlertTriangle, Trash2 } from 'lucide-react'
import { useApp } from '../store/AppContext'
import { Card, Modal, Input } from '../components/ui'
import { tapSoft } from '../utils/haptics'

export default function SettingsPrivacy() {
  const { resetAllData } = useApp()
  const navigate = useNavigate()
  const [showPasswordModal, setShowPasswordModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [passwordData, setPasswordData] = useState({ current: '', new: '', confirm: '' })
  const [passwordError, setPasswordError] = useState('')
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleteLoading, setDeleteLoading] = useState(false)

  const handlePasswordChange = (field: string, value: string) => {
    setPasswordData((prev) => ({ ...prev, [field]: value }))
    setPasswordError('')
  }

  const handlePasswordSubmit = async () => {
    if (!passwordData.current || !passwordData.new || !passwordData.confirm) {
      setPasswordError('Please fill in all fields')
      return
    }
    if (passwordData.new !== passwordData.confirm) {
      setPasswordError('New passwords do not match')
      return
    }
    if (passwordData.new.length < 8) {
      setPasswordError('Password must be at least 8 characters')
      return
    }
    setPasswordLoading(true)
    setPasswordError('')
    // Simulate password change
    await new Promise((r) => setTimeout(r, 1000))
    setPasswordLoading(false)
    setShowPasswordModal(false)
    setPasswordData({ current: '', new: '', confirm: '' })
    tapSoft()
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') {
      setDeleteError('Please type "DELETE" to confirm')
      return
    }
    setDeleteLoading(true)
    await new Promise((r) => setTimeout(r, 1000))
    resetAllData()
    navigate('/')
  }

  const securityActions = [
    {
      icon: Lock,
      title: 'Change Password',
      desc: 'Update your account password',
      action: () => setShowPasswordModal(true),
    },
    {
      icon: Mail,
      title: 'Email Verification',
      desc: 'Verify your email address',
      action: () => tapSoft(),
      disabled: true,
      badge: 'Coming soon',
    },
    {
      icon: LogOut,
      title: 'Manage Login Sessions',
      desc: 'View and revoke active sessions',
      action: () => tapSoft(),
      disabled: true,
      badge: 'Coming soon',
    },
    {
      icon: Download,
      title: 'Download Personal Data',
      desc: 'Export all your fitness data',
      action: () => tapSoft(),
      disabled: true,
      badge: 'Coming soon',
    },
  ]

  return (
    <div>
      <div className="mb-6 flex items-center gap-4">
        <Link to="/settings" onClick={() => tapSoft()} className="press flex h-10 w-10 items-center justify-center rounded-xl bg-tile text-text hover:bg-tile-hover">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h1 className="font-sans text-[28px] font-extrabold leading-tight tracking-tight text-text sm:text-4xl">Privacy &amp; Security</h1>
          <p className="mt-1 text-sm text-muted">Manage your account security and data privacy</p>
        </div>
      </div>

      {/* Security Actions */}
      <Card className="mb-5">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Shield size={17} className="text-accent" /> Account Security
        </h3>
        <div className="space-y-3">
          {securityActions.map((item) => (
            <button
              key={item.title}
              onClick={item.action}
              disabled={item.disabled}
              className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50 disabled:opacity-50 disabled:hover:bg-transparent"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
                <item.icon size={18} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-text truncate">{item.title}</p>
                <p className="text-xs text-muted truncate">{item.desc}</p>
              </div>
              {item.badge && (
                <span className="shrink-0 rounded-full bg-tile px-2.5 py-1 text-[10px] font-bold text-muted">{item.badge}</span>
              )}
              {!item.disabled && <ChevronRight size={18} className="shrink-0 text-muted" />}
            </button>
          ))}
        </div>
      </Card>

      {/* Data & Privacy */}
      <Card className="mb-5">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Shield size={17} className="text-accent" /> Data &amp; Privacy
        </h3>
        <div className="space-y-3">
          <button className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Mail size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">Privacy Policy</p>
              <p className="text-xs text-muted">Read how we handle your data</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-muted" />
          </button>
          <button className="w-full text-left press flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors hover:bg-tile/50">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-accent">
              <Shield size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-text">Terms &amp; Conditions</p>
              <p className="text-xs text-muted">Service terms and user agreement</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-muted" />
          </button>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="mb-5 border-danger/30">
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <AlertTriangle size={17} className="text-danger" /> Danger Zone
        </h3>
        <p className="mb-4 text-sm text-muted">These actions are irreversible. Please proceed with caution.</p>
        <div className="space-y-3">
          <button
            onClick={() => setShowDeleteModal(true)}
            className="w-full text-left press flex items-center gap-3 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 transition-colors hover:bg-danger/10"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger/10 text-danger">
              <Trash2 size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-danger">Delete Account</p>
              <p className="text-xs text-muted">Permanently delete your account and all data</p>
            </div>
            <ChevronRight size={18} className="shrink-0 text-danger" />
          </button>
        </div>
      </Card>

      {/* Local Data Info */}
      <Card>
        <h3 className="mb-4 flex items-center gap-2 font-bold text-text">
          <Shield size={17} className="text-accent" /> Local Data Storage
        </h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Storage</span>
            <span className="font-medium text-text">Local (localStorage)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Encryption</span>
            <span className="font-medium text-text">None (local only)</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Cloud Sync</span>
            <span className="font-medium text-text">Not available</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Data Export</span>
            <span className="font-medium text-text">Available in app</span>
          </div>
        </div>
        <p className="mt-4 text-xs text-muted">
          Your data is stored locally on this device only. FITTRACK does not send your personal data to any external servers.
          AI food scanning sends your photo or typed dish name to the FITTRACK API server, which uses a server-side Gemini
          key to identify the food and looks up nutrition from public food databases (IFCT/NIN and Open Food Facts). API
          keys stay on the server and are never stored in your browser.
        </p>
      </Card>

      {/* Change Password Modal */}
      <Modal open={showPasswordModal} onClose={() => setShowPasswordModal(false)} title="Change Password" subtitle="Enter your current password and new password">
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Current Password</label>
            <Input
              type="password"
              value={passwordData.current}
              onChange={(e) => handlePasswordChange('current', e.target.value)}
              placeholder="Enter current password"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">New Password</label>
            <Input
              type="password"
              value={passwordData.new}
              onChange={(e) => handlePasswordChange('new', e.target.value)}
              placeholder="Enter new password (min 8 chars)"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">Confirm New Password</label>
            <Input
              type="password"
              value={passwordData.confirm}
              onChange={(e) => handlePasswordChange('confirm', e.target.value)}
              placeholder="Confirm new password"
              autoComplete="new-password"
            />
          </div>
          {passwordError && <p className="text-sm text-danger">{passwordError}</p>}
          <div className="mt-2 flex gap-3 justify-end">
            <button onClick={() => setShowPasswordModal(false)} className="press px-4 py-2 rounded-xl border border-border text-sm font-semibold text-text hover:bg-tile">
              Cancel
            </button>
            <button onClick={handlePasswordSubmit} disabled={passwordLoading} className="press px-4 py-2 rounded-xl bg-accent text-white text-sm font-semibold hover:brightness-105 disabled:opacity-50">
              {passwordLoading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Delete Account Modal */}
      <Modal open={showDeleteModal} onClose={() => { setShowDeleteModal(false); setDeleteConfirmText(''); setDeleteError(''); }} title="Delete Account?" subtitle="This action is irreversible. All your data will be permanently deleted.">
        <div className="space-y-4">
          <p className="text-sm text-muted">Type <span className="font-mono font-semibold text-text">DELETE</span> to confirm you want to permanently delete your account.</p>
          <Input
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder="Type DELETE to confirm"
            autoComplete="off"
          />
          {deleteError && <p className="text-sm text-danger">{deleteError}</p>}
          <div className="mt-2 flex gap-3 justify-end">
            <button onClick={() => { setShowDeleteModal(false); setDeleteConfirmText(''); setDeleteError(''); }} className="press px-4 py-2 rounded-xl border border-border text-sm font-semibold text-text hover:bg-tile">
              Cancel
            </button>
            <button onClick={handleDeleteAccount} disabled={deleteLoading} className="press px-4 py-2 rounded-xl bg-danger text-white text-sm font-semibold hover:brightness-105 disabled:opacity-50">
              {deleteLoading ? 'Deleting...' : 'Delete Account'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}