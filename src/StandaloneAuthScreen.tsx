import { useState, type FormEvent } from 'react';
import { signInWithPassword, signUpWithPassword, supabaseConfigured, type NexoraAuthUser } from './services/supabase-auth';
import './standalone-auth.css';
export default function StandaloneAuthScreen({ onAuthenticated }: { onAuthenticated: (user: NexoraAuthUser) => void }) {
  const [mode,setMode]=useState<'signin'|'signup'>('signin');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage('');
    try{
      if(mode==='signin'){const user=await signInWithPassword(email,password);onAuthenticated(user);}
      else{const result=await signUpWithPassword(email,password);if(result.user&&!result.needsEmailConfirmation)onAuthenticated(result.user);else setMessage('Check your email for the confirmation link, then return here and sign in.');}
    }catch(error){setMessage(error instanceof Error?error.message:'Authentication failed.');}
    finally{setBusy(false);}
  }
  return <main className="nexora-auth-screen"><section className="nexora-auth-card"><div className="nexora-auth-mark">N</div><p className="nexora-auth-eyebrow">NEXORA OS · SECURE WORKSPACE</p><h1>{mode==='signin'?'Welcome back':'Create your NEXORA account'}</h1><p className="nexora-auth-copy">Sign in with your existing TIKORA account credentials. NEXORA uses the same secure account system.</p>{!supabaseConfigured?<div className="nexora-auth-message" role="alert">Authentication configuration is missing. The deployment owner must configure the shared Supabase URL and publishable key.</div>:<form onSubmit={submit}><label>Email address<input type="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)} /></label><label>Password<input type="password" autoComplete={mode==='signin'?'current-password':'new-password'} minLength={8} required value={password} onChange={event=>setPassword(event.target.value)} /></label><button disabled={busy||!supabaseConfigured}>{busy?'Please wait…':mode==='signin'?'Sign in securely':'Create account'}</button></form>}{message&&<p className="nexora-auth-message" role="status">{message}</p>}<button className="nexora-auth-switch" onClick={()=>{setMode(mode==='signin'?'signup':'signin');setMessage('');}}>{mode==='signin'?'New to NEXORA? Create an account':'Already registered? Sign in'}</button><small>Protected by TIKORA Supabase Authentication. Your password is sent directly to Supabase over HTTPS and is never stored by NEXORA.</small></section></main>;
}
