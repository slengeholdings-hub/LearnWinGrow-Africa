import React, { useState } from 'react';
import { ArrowLeft, Mail, Lock, User, MapPin, Phone, ShieldCheck, CheckCircle2, Loader2 } from 'lucide-react';
import { AppView } from '../types';
import { createTalentAccount, signInTalentAccount, resendTalentVerification, refreshTalentVerification, completeTalentProfile, getTalentProfile, requestTalentPasswordReset, signOutTalentAccount } from '../lib/secureAuth';
import { auth } from '../lib/firebase';

interface Props { onNavigate: (view: AppView) => void; }

type Mode = 'register' | 'verify' | 'profile' | 'signin' | 'success';

const provinces = ['Eastern Cape','Free State','Gauteng','KwaZulu-Natal','Limpopo','Mpumalanga','Northern Cape','North West','Western Cape'];
const skillsList = ['Coding & Web Dev','Digital Marketing','Data Analysis','Graphic Design','Project Management','Financial Planning','Customer Relations','Public Speaking','Sales & Pitching','Technical Writing','Excel & Office','Social Media Management'];

export default function SecureRegistrationPage({ onNavigate }: Props) {
  const [mode, setMode] = useState<Mode>('register');
  const [role, setRole] = useState<'seeker'|'partner'>('seeker');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [province, setProvince] = useState('Gauteng');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [careerInterest, setCareerInterest] = useState('Software Development');
  const [bio, setBio] = useState('');
  const [qualification, setQualification] = useState('Grade 12 / Matric');
  const [skills, setSkills] = useState<string[]>([]);
  const [avatar, setAvatar] = useState('tech');
  const [ageRange, setAgeRange] = useState('18-24 (Early Youth)');
  const [race, setRace] = useState('Black African');
  const [nationality, setNationality] = useState('South African Citizen');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (task: () => Promise<void>) => {
    setBusy(true); setError(''); setNotice('');
    try { await task(); } catch (e) {
      const message = e instanceof Error ? e.message : 'Something went wrong. Please try again.';
      setError(message);
    } finally { setBusy(false); }
  };

  const register = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { setError('Use a password with at least 8 characters.'); return; }
    if (password !== confirmPassword) { setError('Your passwords do not match.'); return; }
    if (!consent) { setError('Please confirm that you have read and accept the terms and privacy notice.'); return; }
    void run(async () => {
      await createTalentAccount(email, password, { name, role, province, phone });
      setMode('verify');
      setNotice('Your account has been created. Please check your inbox for the Firebase verification email.');
    });
  };

  const checkVerification = () => void run(async () => {
    const user = await refreshTalentVerification();
    if (!user?.emailVerified) {
      setError('Firebase has not confirmed verification yet. Open the verification link in your email, then try again.');
      return;
    }
    setMode('profile');
    setNotice('Email verified. You can now complete your talent profile.');
  });

  const resend = () => void run(async () => {
    const user = auth.currentUser;
    if (!user) throw new Error('Your registration session has expired. Please sign in and request a new verification email.');
    await resendTalentVerification(user);
    setNotice('A new verification email has been requested. Please check your inbox and spam folder.');
  });

  const signIn = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const user = await signInTalentAccount(email, password);
      const profile = await getTalentProfile(user);
      if (!profile) throw new Error('Your account profile could not be found. Please contact platform support.');
      setName(String(profile.name || ''));
      setRole(profile.role === 'partner' ? 'partner' : 'seeker');
      setProvince(String(profile.province || 'Gauteng'));
      setPhone(String(profile.phone || ''));
      if (profile.profileCompleted) {
        setMode('success');
      } else {
        setMode('profile');
        setNotice('Welcome back. Please complete your talent profile.');
      }
    });
  };

  const resetPassword = () => void run(async () => {
    await requestTalentPasswordReset(email);
    setNotice('If an account exists for this email, Firebase will send a password reset message. Check your inbox.');
  });

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const user = auth.currentUser;
      if (!user) throw new Error('Your session has expired. Please sign in again.');
      await completeTalentProfile(user, { ageRange: role === 'seeker' ? ageRange : undefined, race: role === 'seeker' ? race : undefined, nationality: role === 'seeker' ? nationality : undefined, careerInterest, bio, qualification, skills, avatar });
      setMode('success');
    });
  };

  const inputClass = 'w-full rounded-xl border border-white/10 bg-slate-900/80 px-4 py-3 text-white placeholder:text-slate-500 outline-none focus:border-indigo-400';
  const labelClass = 'mb-2 block text-sm font-medium text-slate-300';
  const panelClass = 'rounded-3xl border border-white/10 bg-white/[0.04] p-6 shadow-2xl backdrop-blur-xl sm:p-8';

  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
    <div className="mx-auto max-w-2xl">
      <button onClick={() => onNavigate('splash')} className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16}/> Back</button>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300"><ShieldCheck size={28}/></div>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-indigo-300">LearnWinGrow Africa</p>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{mode === 'register' ? 'Create your talent account' : mode === 'verify' ? 'Verify your email' : mode === 'profile' ? 'Build your talent profile' : mode === 'signin' ? 'Welcome back' : 'You’re all set'}</h1>
        <p className="mt-3 text-slate-400">Unlocking future skills. Inspiring future careers. Connecting future talent.</p>
      </div>
      <section className={panelClass}>
        {error && <div role="alert" className="mb-5 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200">{error}</div>}
        {notice && <div role="status" className="mb-5 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-sm text-emerald-200">{notice}</div>}
        {mode === 'register' && <form onSubmit={register} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={labelClass}>I am joining as</label><select className={inputClass} value={role} onChange={e=>setRole(e.target.value as 'seeker'|'partner')}><option value="seeker">Talent / Individual</option><option value="partner">Employer / Partner</option></select></div>
            <div><label className={labelClass}>Full name</label><input className={inputClass} autoComplete="name" required value={name} onChange={e=>setName(e.target.value)} placeholder="Your full name"/></div>
          </div>
          <div><label className={labelClass}>Email address</label><input className={inputClass} type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={labelClass}>Mobile number</label><input className={inputClass} type="tel" autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+27..."/></div>
            <div><label className={labelClass}>Province</label><select className={inputClass} value={province} onChange={e=>setProvince(e.target.value)}>{provinces.map(p=><option key={p}>{p}</option>)}</select></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className={labelClass}>Password (minimum 8 characters)</label><input className={inputClass} type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)}/></div>
            <div><label className={labelClass}>Confirm password</label><input className={inputClass} type="password" autoComplete="new-password" required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></div>
          </div>
          <label className="flex items-start gap-3 text-xs leading-5 text-slate-400"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)} className="mt-1"/> I have read and accept the platform’s terms and privacy notice. I understand that my information will be used to create and manage my talent account.</label><p className="text-xs leading-5 text-slate-400">Your password is managed by Firebase Authentication and is not stored in your talent profile.</p>
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3.5 font-semibold hover:bg-indigo-400 disabled:opacity-60">{busy?<Loader2 className="animate-spin"/>:<User size={18}/>} Create account</button>
          <p className="text-center text-sm text-slate-400">Already registered? <button type="button" onClick={()=>{setMode('signin');setError('');setNotice('');}} className="font-semibold text-indigo-300 hover:text-white">Sign in</button></p>
        </form>}

        {mode === 'signin' && <form onSubmit={signIn} className="space-y-5">
          <div><label className={labelClass}>Email address</label><input className={inputClass} type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div>
          <div><label className={labelClass}>Password</label><input className={inputClass} type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></div>
          <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3.5 font-semibold disabled:opacity-60">{busy?<Loader2 className="animate-spin"/>:<Lock size={18}/>} Sign in</button>
          <div className="text-center"><button type="button" onClick={resetPassword} disabled={busy || !email.trim()} className="text-sm text-indigo-300 hover:text-white disabled:opacity-50">Forgot your password?</button></div>
          <p className="text-center text-sm text-slate-400">New to LearnWinGrow Africa? <button type="button" onClick={()=>setMode('register')} className="font-semibold text-indigo-300">Create an account</button></p>
        </form>}

        {mode === 'verify' && <div className="space-y-5 text-center">
          <Mail className="mx-auto text-indigo-300" size={42}/>
          <p className="text-slate-300">We sent a verification link to <strong className="text-white">{email.trim().toLowerCase()}</strong>. Open that email and follow the link to verify your account.</p>
          <button disabled={busy} onClick={checkVerification} className="w-full rounded-xl bg-indigo-500 px-5 py-3.5 font-semibold disabled:opacity-60">{busy?'Checking…':'I have verified my email'}</button>
          <button disabled={busy} onClick={resend} className="text-sm font-semibold text-indigo-300 hover:text-white">Resend verification email</button>
        </div>}

        {mode === 'profile' && <form onSubmit={saveProfile} className="space-y-5">
          {role === 'seeker' && <div className="grid gap-4 sm:grid-cols-2"><div><label className={labelClass}>Age range</label><select className={inputClass} value={ageRange} onChange={e=>setAgeRange(e.target.value)}>{['Under 18','18-24 (Early Youth)','25-34 (Young Professional)','35-44','45-54','55+'].map(x=><option key={x}>{x}</option>)}</select></div><div><label className={labelClass}>Nationality</label><input className={inputClass} value={nationality} onChange={e=>setNationality(e.target.value)}/></div><div><label className={labelClass}>Demographic group (optional)</label><input className={inputClass} value={race} onChange={e=>setRace(e.target.value)}/></div></div>}
          <div><label className={labelClass}>Career interest</label><input className={inputClass} value={careerInterest} onChange={e=>setCareerInterest(e.target.value)} placeholder="e.g. Engineering, Finance, ICT"/></div>
          <div><label className={labelClass}>Highest qualification</label><input className={inputClass} value={qualification} onChange={e=>setQualification(e.target.value)}/></div>
          <div><label className={labelClass}>Professional introduction</label><textarea className={inputClass} rows={4} maxLength={1000} value={bio} onChange={e=>setBio(e.target.value)} placeholder="Tell employers and partners about your interests and experience."/></div>
          <div><label className={labelClass}>Select up to five skills</label><div className="grid grid-cols-2 gap-2">{skillsList.map(skill=><label key={skill} className="flex items-center gap-2 rounded-lg border border-white/10 p-2 text-xs text-slate-300"><input type="checkbox" checked={skills.includes(skill)} disabled={!skills.includes(skill)&&skills.length>=5} onChange={e=>setSkills(e.target.checked?[...skills,skill]:skills.filter(s=>s!==skill))}/>{skill}</label>)}</div></div>
          <div><label className={labelClass}>Profile identity</label><select className={inputClass} value={avatar} onChange={e=>setAvatar(e.target.value)}><option value="tech">Technology</option><option value="design">Creative</option><option value="business">Business</option><option value="science">Research</option><option value="social">People & Community</option><option value="aviation">Operations</option></select></div>
          <button disabled={busy} className="w-full rounded-xl bg-indigo-500 px-5 py-3.5 font-semibold disabled:opacity-60">{busy?'Saving…':'Save talent profile'}</button>
        </form>}

        {mode === 'success' && <div className="space-y-5 text-center"><CheckCircle2 className="mx-auto text-emerald-300" size={52}/><h2 className="text-xl font-bold">Your account is ready</h2><p className="text-slate-300">Your email has been verified and your profile is saved. You can now continue exploring the LearnWinGrow Africa platform.</p><button onClick={()=>onNavigate(role === 'seeker' ? 'dashboard' : 'landing')} className="w-full rounded-xl bg-indigo-500 px-5 py-3.5 font-semibold">Continue to platform</button><button onClick={()=>void signOutTalentAccount().then(()=>{setMode('signin');setPassword('');})} className="w-full text-sm text-slate-400 hover:text-white">Sign out</button></div>}
      </section>
      <p className="mt-6 text-center text-xs text-slate-500">Secure account access powered by Firebase Authentication.</p>
    </div>
  </main>;
}
