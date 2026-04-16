import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAuth, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, form.email, form.password);
      navigate('/');
    } catch (err: any) {
      setError('Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      navigate('/');
    } catch (err: any) {
      setError('Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md bg-white rounded-3xl shadow-xl p-8 text-center border border-slate-100">
        <h1 className="text-3xl font-bold mb-4">Log In</h1>
        {error && <div className="text-red-600 mb-2">{error}</div>}
        <input name="email" type="email" placeholder="Email Address" value={form.email} onChange={handleChange} className="w-full mb-3 p-3 border rounded-xl" required />
        <input name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} className="w-full mb-3 p-3 border rounded-xl" required />
        <button type="submit" className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold mb-3" disabled={loading}>{loading ? 'Logging in...' : 'Sign In'}</button>
        <div className="my-2">or</div>
        <button type="button" onClick={handleGoogleLogin} className="w-full py-3 bg-white border border-blue-600 text-blue-600 rounded-xl font-bold flex items-center justify-center gap-2" disabled={loading}>
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
          Sign in with Google
        </button>
        <div className="mt-4 text-sm">Don't have an account? <a href="/signup" className="text-blue-600">Sign Up</a></div>
      </form>
    </div>
  );
}
