import React, { useEffect, useState } from 'react';
import { ShieldCheck, Users, Eye, EyeOff, RefreshCw, CheckCircle2, Lock, UserX } from 'lucide-react';
import { collection, doc, limit, onSnapshot, query, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db, BOOTSTRAPPED_ADMIN_EMAIL, formatFriendlyDbError } from '../../firebase';
import { ROLE_DEFINITIONS, UserRole } from '../../data/agriData';

interface UserEntry {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  requestedRole?: UserRole;
  location: string;
}

export const AdminConsoleView: React.FC = () => {
  const [users, setUsers] = useState<UserEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isLiveAdmin, setIsLiveAdmin] = useState(false);
  const [statusReason, setStatusReason] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    const currentUser = auth.currentUser;
    const currentEmail = currentUser?.email?.toLowerCase();
    const isVerified = Boolean(currentUser?.emailVerified);
    const authorizedAdmin =
      Boolean(currentUser) &&
      isVerified &&
      currentEmail === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

    if (!authorizedAdmin) {
      setUsers([]);
      setIsLiveAdmin(false);
      setLoading(false);
      if (!currentUser) {
        setStatusReason(
          `Sign in with your verified Admin account (${BOOTSTRAPPED_ADMIN_EMAIL}) to view real registered users. No sample or fake accounts are shown.`
        );
      } else if (!isVerified) {
        setStatusReason(
          'Please verify your email address first to unlock the live user directory.'
        );
      } else {
        setStatusReason(
          `This session (${currentUser.email}) does not have Admin access to the user directory.`
        );
      }
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setIsLiveAdmin(true);
    setStatusReason('Connected directly to your live user database. Real accounts appear here as soon as someone signs in.');

    const q = query(collection(db, 'users'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: UserEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: String(data.uid || d.id),
            email: String(data.email || ''),
            displayName: String(data.displayName || 'Unnamed User'),
            role: (data.role as UserRole) || 'farmer',
            requestedRole: data.requestedRole as UserRole | undefined,
            location: String(data.location || 'Telangana'),
          };
        });
        setUsers(list);
        setLoading(false);
      },
      (err) => {
        setUsers([]);
        setLoading(false);
        setErrorMsg(formatFriendlyDbError(err));
      }
    );

    return unsub;
  }, [refreshTick]);

  const handleChangeRole = async (uid: string, newRole: UserRole) => {
    setFeedback('');
    setErrorMsg('');
    if (!isLiveAdmin) {
      setErrorMsg('Sign in as the verified Admin account to update user roles.');
      return;
    }
    try {
      await updateDoc(doc(db, 'users', uid), {
        role: newRole,
        updatedAt: serverTimestamp(),
      });
      setFeedback(`Updated role to ${ROLE_DEFINITIONS[newRole].label} in the database.`);
    } catch (err) {
      setErrorMsg(formatFriendlyDbError(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            Administrator Governance & Access Matrix
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Live registered accounts only — no fake or placeholder users are ever populated here.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRefreshTick((t) => t + 1)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/90 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-white cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Live Directory
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs font-semibold text-[#1B5E20]">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-[#D32F2F]">
          {errorMsg}
        </div>
      )}

      {/* Live User Directory Table */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#1B5E20]" />
            <h2 className="font-display font-bold text-slate-900 text-lg">
              Registered Users ({users.length})
            </h2>
          </div>
          <span
            className={`text-xs font-semibold px-3 py-1 rounded-lg self-start sm:self-auto ${
              isLiveAdmin ? 'bg-emerald-50 text-[#1B5E20]' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isLiveAdmin ? 'Live Database' : 'Admin Sign-In Required'}
          </span>
        </div>

        <p className="text-xs text-slate-600">{statusReason}</p>

        {!isLiveAdmin ? (
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-8 text-center space-y-2">
            <Lock className="w-7 h-7 text-slate-400 mx-auto" />
            <div className="font-display font-bold text-slate-800 text-sm">
              Directory Protected
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Real user emails and roles are private and never replaced with random sample records. Sign out and sign in with Google or email using your verified Admin account to manage live users.
            </p>
          </div>
        ) : loading ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-8 text-center text-xs text-slate-500">
            Checking your live database for registered users...
          </div>
        ) : users.length === 0 ? (
          <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50/40 p-8 text-center space-y-2">
            <UserX className="w-7 h-7 text-emerald-700 mx-auto" />
            <div className="font-display font-bold text-slate-900 text-sm">
              No Registered Users in Database Yet
            </div>
            <p className="text-xs text-slate-600 max-w-md mx-auto">
              Your database is completely clean. As soon as a farmer, transporter, or cold storage operator signs in with Google or creates an account, they will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Member</th>
                  <th className="py-2.5 pr-4 font-semibold">Verified Email</th>
                  <th className="py-2.5 pr-4 font-semibold">Hub</th>
                  <th className="py-2.5 pr-4 font-semibold">Requested</th>
                  <th className="py-2.5 font-semibold text-right">Assigned Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.uid} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pr-4 font-semibold text-slate-900">{u.displayName}</td>
                    <td className="py-3 pr-4 text-slate-600 font-mono text-xs">{u.email}</td>
                    <td className="py-3 pr-4 text-slate-600">{u.location}</td>
                    <td className="py-3 pr-4 text-xs text-slate-500 capitalize">
                      {u.requestedRole ? ROLE_DEFINITIONS[u.requestedRole].label : '—'}
                    </td>
                    <td className="py-3 text-right">
                      <select
                        value={u.role}
                        onChange={(e) => handleChangeRole(u.uid, e.target.value as UserRole)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#2E7D32]/30 cursor-pointer"
                      >
                        <option value="farmer">Farmer</option>
                        <option value="transporter">Transporter</option>
                        <option value="cold_storage">Cold Storage</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Need-to-Know RBAC Visibility Matrix */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#1B5E20]" />
          <h2 className="font-display font-bold text-slate-900 text-lg">
            Need-to-Know Data Visibility Matrix
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(['farmer', 'transporter', 'cold_storage', 'admin'] as UserRole[]).map((key) => {
            const def = ROLE_DEFINITIONS[key];
            return (
              <div key={key} className={`rounded-2xl p-5 border ${def.accentBg}`}>
                <div className="font-display font-bold text-slate-900 text-base">{def.label}</div>
                <div className="text-xs text-slate-600 mt-0.5 mb-4">{def.description}</div>

                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-[#1B5E20] mb-1.5">
                      <Eye className="w-3.5 h-3.5" /> Can Access
                    </div>
                    <ul className="space-y-1 text-slate-700">
                      {def.visibleData.map((line) => (
                        <li key={line}>• {line}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-500 mb-1.5">
                      <EyeOff className="w-3.5 h-3.5" /> Hidden / Restricted
                    </div>
                    <ul className="space-y-1 text-slate-500">
                      {def.hiddenData.map((line) => (
                        <li key={line}>• {line}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
