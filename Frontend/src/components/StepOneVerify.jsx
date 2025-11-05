import { useEffect, useMemo, useState } from 'react';
import { requestOtp, verifyOtp } from '../lib/api';

export default function StepOneVerify({ onVerified }) {
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState(''); // accept 0712345678 or +94712345678
  const [emailSent, setEmailSent] = useState(false);
  const [smsSent, setSmsSent] = useState(false);
  const [emailCode, setEmailCode] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [emailTimer, setEmailTimer] = useState(0);
  const [smsTimer, setSmsTimer] = useState(0);
  const [busy, setBusy] = useState(false);
  const canProceed = useMemo(()=> (emailSent ? emailCode.length===6 : true) && (smsSent ? smsCode.length===6 : true), [emailSent, smsSent, emailCode, smsCode]);

  useEffect(()=>{
    const t = setInterval(()=>{
      setEmailTimer(v => v>0 ? v-1 : 0);
      setSmsTimer(v => v>0 ? v-1 : 0);
    }, 1000);
    return ()=>clearInterval(t);
  },[]);

  const normalizePhone = (v)=>{
    const digits = v.replace(/[^\d+]/g,'');
    if (digits.startsWith('+94')) return digits;
    if (digits.startsWith('0') && digits.length===10) return '+94' + digits.slice(1);
    return digits;
  };

  const handleSend = async (which) => {
    setBusy(true);
    try{
      const channels = [];
      if (which==='both'){ if (email) channels.push('email'); if (phone) channels.push('sms'); }
      else if (which==='email') channels.push('email');
      else if (which==='sms') channels.push('sms');

      if (channels.length===0) throw new Error('Enter email or phone first');
      const payload = {
        email,
        phone: phone ? normalizePhone(phone) : undefined,
        channels
      };
      const { data } = await requestOtp(payload);
      if (channels.includes('email')) { setEmailSent(true); setEmailTimer(data.cooldownSeconds ?? 60); }
      if (channels.includes('sms'))   { setSmsSent(true);   setSmsTimer(data.cooldownSeconds ?? 60); }
      alert('OTP sent.');
    }catch(err){
      alert(err?.response?.data?.message || err.message || 'Failed to send OTP');
    }finally{ setBusy(false); }
  };

  const handleVerify = async ()=>{
    setBusy(true);
    try{
      // verify email (if sent)
      if (emailSent){
        const { data } = await verifyOtp({ channel:'email', target: email, code: emailCode });
        if (!data.ok) throw new Error(data.message || 'Email verification failed');
      }
      // verify sms (if sent)
      if (smsSent){
        const { data } = await verifyOtp({ channel:'sms', target: normalizePhone(phone), code: smsCode });
        if (!data.ok) throw new Error(data.message || 'SMS verification failed');
      }
      alert('Contact verified!');
      onVerified?.({ email, phone: normalizePhone(phone) });
    }catch(err){
      alert(err?.response?.data?.message || err.message || 'Verification failed');
    }finally{ setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input className="w-full rounded border px-3 py-2" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" />
          <div className="mt-2 flex items-center gap-2">
            <button disabled={busy || !email || emailTimer>0} onClick={()=>handleSend('email')} className="rounded bg-blue-600 text-white px-3 py-1 disabled:opacity-60">
              {emailTimer>0 ? `Resend in ${emailTimer}s` : (emailSent ? 'Resend code' : 'Send code')}
            </button>
            {emailSent && (
              <input className="ml-auto w-32 rounded border px-3 py-2 tracking-widest text-center" maxLength={6} value={emailCode} onChange={e=>setEmailCode(e.target.value.replace(/\D/g,''))} placeholder="123456" />
            )}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Mobile (Sri Lanka)</label>
          <input className="w-full rounded border px-3 py-2" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="0712345678 or +94712345678" />
          <div className="mt-2 flex items-center gap-2">
            <button disabled={busy || !phone || smsTimer>0} onClick={()=>handleSend('sms')} className="rounded bg-green-600 text-white px-3 py-1 disabled:opacity-60">
              {smsTimer>0 ? `Resend in ${smsTimer}s` : (smsSent ? 'Resend code' : 'Send code')}
            </button>
            {smsSent && (
              <input className="ml-auto w-32 rounded border px-3 py-2 tracking-widest text-center" maxLength={6} value={smsCode} onChange={e=>setSmsCode(e.target.value.replace(/\D/g,''))} placeholder="123456" />
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-600">We’ll use these to verify it’s you. Codes expire in 10 minutes.</div>
        <div className="flex gap-2">
          <button disabled={busy} onClick={()=>handleSend('both')} className="rounded border px-3 py-2">Send Both</button>
          <button disabled={busy || !canProceed} onClick={handleVerify} className="rounded bg-black text-white px-4 py-2 disabled:opacity-50">Verify & Continue</button>
        </div>
      </div>
    </div>
  );
}
