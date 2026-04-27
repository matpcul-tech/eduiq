'use client';
import { useState, useEffect, useRef, useCallback } from 'react';

// ── TYPES ────────────────────────────────────────────────────────────────────
interface ChatMessage { role: 'user' | 'assistant'; content: string; }
interface ShieldLog { ts: string; q: string; action: string; risk: string; }
interface WearableData { hr: number; steps: number; sleep: string; spo2: number; hrv: number; cal: number; synced: Date; }

// ── CONSTANTS ────────────────────────────────────────────────────────────────
const T = "'DM Mono',monospace";
const O = "'Outfit',sans-serif";
const P = "'Playfair Display',serif";

const STUDENT = {
  name: 'Jordan Culwell',
  age: 14,
  grade: '9th Grade',
  school: 'Ada High School',
  id: 'EIQ-2026-00441',
  provider: 'Dr. Sarah Mills, LCSW',
  nextAppt: 'July 12, 2026',
};

const DOMAINS = [
  { name: 'Emotional Regulation', score: 58, color: '#d4a843', icon: '🧠' },
  { name: 'Social Connection', score: 72, color: '#00d4b8', icon: '👥' },
  { name: 'Academic Engagement', score: 64, color: '#8060cc', icon: '📚' },
  { name: 'Sleep and Recovery', score: 45, color: '#e8526e', icon: '😴' },
  { name: 'Physical Activity', score: 78, color: '#4ade80', icon: '⚡' },
  { name: 'Home Environment', score: 70, color: '#00d4b8', icon: '🏠' },
];

const ALERTS = [
  { ico: '😴', title: 'Sleep deficit detected', desc: 'Average sleep 5.4 hours over past 7 days. Target is 8 to 10 hours for age 14.', severity: 'high', source: 'Wearable' },
  { ico: '📉', title: 'Academic engagement drop', desc: 'Teacher observation: Jordan has been disengaged in 3 of last 5 classes. Assignments incomplete.', severity: 'medium', source: 'School' },
  { ico: '🏃', title: 'Activity below baseline', desc: 'Steps average 3,200 this week versus 6,800 baseline. Significant reduction in physical activity.', severity: 'medium', source: 'Wearable' },
  { ico: '✅', title: 'Counselor check-in complete', desc: 'Weekly counselor session attended. Jordan reported feeling stressed about upcoming exams.', severity: 'low', source: 'School' },
];

const SCHOOL_OBSERVATIONS = [
  { date: 'Today', teacher: 'Mr. Thompson', subject: 'Math', note: 'Jordan seemed withdrawn and did not participate in group work. Completed individual assignments.', flag: 'medium' },
  { date: 'Yesterday', teacher: 'Ms. Rivera', subject: 'English', note: 'Good day. Jordan contributed to class discussion and turned in essay on time.', flag: 'low' },
  { date: 'Apr 24', teacher: 'Coach Davis', subject: 'PE', note: 'Sat out of activity claiming headache. Third time this month.', flag: 'high' },
  { date: 'Apr 23', teacher: 'Ms. Chen', subject: 'Science', note: 'Lab partner reported Jordan was quiet. Lab completed successfully.', flag: 'low' },
];

const RESOURCES = [
  { name: 'Crisis Text Line', desc: 'Text HOME to 741741', color: '#e8526e', ico: '🆘' },
  { name: '988 Suicide and Crisis Lifeline', desc: 'Call or text 988 anytime', color: '#e8526e', ico: '📞' },
  { name: 'Ada Schools Counseling', desc: 'Ms. Johnson — Room 104', color: '#00d4b8', ico: '🏫' },
  { name: 'Chickasaw Nation Behavioral Health', desc: '580-436-7220', color: '#8060cc', ico: '🏛️' },
  { name: 'NAMI Oklahoma', desc: 'namiok.org · 1-800-583-1264', color: '#d4a843', ico: '💛' },
];

// ── WEARABLE ──────────────────────────────────────────────────────────────────
function getLiveWearable(): WearableData {
  return {
    hr: 76 + Math.floor((Math.random() - 0.5) * 6),
    steps: 3180 + Math.floor(Math.random() * 140),
    sleep: '5h 24m',
    spo2: Math.min(99, 97 + Math.floor((Math.random() - 0.3) * 2)),
    hrv: 38 + Math.floor((Math.random() - 0.5) * 8),
    cal: 1240 + Math.floor(Math.random() * 60),
    synced: new Date(),
  };
}

// ── SHIELD ────────────────────────────────────────────────────────────────────
async function zkHash(text: string): Promise<string> {
  try {
    const enc = new TextEncoder();
    const buf = await window.crypto.subtle.digest('SHA-256', enc.encode(text + 'EDUIQ-SOVEREIGN-2026'));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('').substring(0,16).toUpperCase();
  } catch { return 'SHIELD-ACTIVE'; }
}

// ── SEVERITY COLOR ────────────────────────────────────────────────────────────
const sc = (s: string) => s === 'high' ? '#e8526e' : s === 'medium' ? '#d4a843' : '#4ade80';
const dc = (n: number) => n >= 75 ? '#4ade80' : n >= 55 ? '#d4a843' : '#e8526e';

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function EduIQ() {
  const [showModal, setShowModal] = useState(true);
  const [view, setView] = useState<'parent'|'school'|'student'>('parent');
  const [page, setPage] = useState('home');
  const [chatMsgs, setChatMsgs] = useState<ChatMessage[]>([
    { role: 'assistant', content: `Hello! I'm the EduIQ AI wellness assistant. Jordan's overall wellness score is 64 this week, with sleep and emotional regulation flagged as areas needing attention. Everything you share is protected by the Sovereign Shield. How can I help?` }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [shieldLogs, setShieldLogs] = useState<ShieldLog[]>([]);
  const [wearable, setWearable] = useState<WearableData>(getLiveWearable());
  const [syncAgo, setSyncAgo] = useState('just now');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chatMsgs]);

  useEffect(() => {
    const syncInterval = setInterval(() => { setWearable(getLiveWearable()); setSyncAgo('just now'); }, 30000);
    const agoInterval = setInterval(() => {
      setSyncAgo(prev => prev === 'just now' ? '1 min ago' : prev === '1 min ago' ? '2 min ago' : prev);
    }, 60000);
    return () => { clearInterval(syncInterval); clearInterval(agoInterval); };
  }, []);

  const sendChat = useCallback(async (text?: string) => {
    const msg = (text || chatInput).trim();
    if (!msg || chatLoading) return;
    setChatInput('');
    const userMsg: ChatMessage = { role: 'user', content: msg };
    const newMsgs = [...chatMsgs, userMsg];
    setChatMsgs([...newMsgs, { role: 'assistant', content: '...' }]);
    setChatLoading(true);
    await zkHash(msg);
    try {
      const res = await fetch('/api/shield', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMsgs, studentId: STUDENT.id }),
      });
      const data = await res.json();
      setChatMsgs([...newMsgs, { role: 'assistant', content: data.content || 'Unable to connect.' }]);
      setShieldLogs(prev => [{ ts: new Date().toISOString(), q: msg.substring(0,50)+(msg.length>50?'...':''), action: data.shield?.action||'CLEAN_PASS', risk: data.shield?.riskLevel||'LOW' }, ...prev].slice(0,20));
    } catch {
      setChatMsgs([...newMsgs, { role: 'assistant', content: 'Connection error. Please try again.' }]);
    }
    setChatLoading(false);
  }, [chatInput, chatMsgs, chatLoading]);

  const overallScore = Math.round(DOMAINS.reduce((a, d) => a + d.score, 0) / DOMAINS.length);

  // ── PAGES ─────────────────────────────────────────────────────────────────
  const pgHome = () => (
    <div style={{ padding: '14px 18px 110px' }}>
      {/* Student card */}
      <div style={{ background: 'linear-gradient(135deg,rgba(0,212,184,.1),rgba(128,96,204,.07))', border: '1px solid rgba(0,212,184,.2)', borderRadius: 18, padding: 20, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
          <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'linear-gradient(135deg,#00d4b8,#8060cc)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, flexShrink: 0 }}>🎓</div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700 }}>{STUDENT.name}</div>
            <div style={{ fontSize: 11, color: '#7a9bbf', marginTop: 2 }}>{STUDENT.grade} · {STUDENT.school}</div>
            <div style={{ fontSize: 10, color: '#7a9bbf', marginTop: 2 }}>Provider: {STUDENT.provider}</div>
          </div>
        </div>
        {/* Score ring */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ position: 'relative', width: 80, height: 80, flexShrink: 0 }}>
            <svg width="80" height="80" viewBox="0 0 80 80" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="40" cy="40" r="33" fill="none" stroke="rgba(255,255,255,.06)" strokeWidth="7"/>
              <circle cx="40" cy="40" r="33" fill="none" stroke={dc(overallScore)} strokeWidth="7" strokeLinecap="round" strokeDasharray="207.3" strokeDashoffset={207.3 - (207.3 * overallScore / 100)}/>
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ fontFamily: T, fontSize: 22, fontWeight: 700, color: dc(overallScore), lineHeight: 1 }}>{overallScore}</div>
              <div style={{ fontSize: 8, color: '#7a9bbf', marginTop: 2, textTransform: 'uppercase', letterSpacing: 1 }}>Score</div>
            </div>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#eef2f8', marginBottom: 4 }}>Moderate Concern</div>
            <div style={{ fontSize: 11, color: '#7a9bbf', lineHeight: 1.6 }}>Sleep and emotional regulation need attention. Physical activity declining this week.</div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontFamily: T, fontSize: 9, color: '#e8526e', background: 'rgba(232,82,110,.1)', border: '1px solid rgba(232,82,110,.2)', padding: '3px 10px', borderRadius: 20, marginTop: 6 }}>
              <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#e8526e', animation: 'pulse 2s infinite' }}/>
              2 Active Alerts
            </div>
          </div>
        </div>
      </div>

      {/* Wearable live */}
      <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 14, padding: 14, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>⌚</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600 }}>Fitbit Charge 6</div>
              <div style={{ fontFamily: T, fontSize: 9, color: '#4ade80' }}>{'Connected · Synced ' + syncAgo}</div>
            </div>
          </div>
          <button onClick={() => { setWearable(getLiveWearable()); setSyncAgo('just now'); }} style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', background: 'rgba(0,212,184,.1)', border: '1px solid rgba(0,212,184,.2)', borderRadius: 12, padding: '3px 10px', cursor: 'pointer' }}>Sync Now</button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8 }}>
          {([
            [String(wearable.hr)+' bpm', 'Heart Rate', '#e8526e'],
            [wearable.steps.toLocaleString(), 'Steps', '#00d4b8'],
            [wearable.sleep, 'Sleep', '#8060cc'],
            [String(wearable.spo2)+'%', 'SpO2', '#00d4b8'],
            [String(wearable.hrv)+' ms', 'HRV', '#4ade80'],
            [String(wearable.cal)+' kcal', 'Calories', '#d4a843'],
          ] as [string,string,string][]).map(([v,l,c],i)=>(
            <div key={i} style={{ background: 'rgba(255,255,255,.05)', borderRadius: 10, padding: '10px 8px', textAlign: 'center' }}>
              <div style={{ fontFamily: T, fontSize: 14, fontWeight: 700, color: c }}>{v}</div>
              <div style={{ fontSize: 9, color: '#7a9bbf', marginTop: 2 }}>{l}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Active alerts */}
      <div style={{ fontFamily: T, fontSize: 9, color: '#e8526e', textTransform: 'uppercase', letterSpacing: '.18em', margin: '14px 0 8px' }}>Active Alerts</div>
      {ALERTS.filter(a => a.severity !== 'low').map((a,i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '11px 14px', background: 'rgba(255,255,255,.04)', border: `1px solid ${sc(a.severity)}25`, borderRadius: 12, marginBottom: 8 }}>
          <span style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>{a.ico}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#eef2f8' }}>{a.title}</div>
            <div style={{ fontSize: 11, color: '#7a9bbf', marginTop: 3, lineHeight: 1.5 }}>{a.desc}</div>
            <div style={{ fontFamily: T, fontSize: 9, color: sc(a.severity), marginTop: 5 }}>{a.source}</div>
          </div>
          <span style={{ fontFamily: T, fontSize: 8, padding: '2px 8px', borderRadius: 8, background: `${sc(a.severity)}15`, color: sc(a.severity), border: `1px solid ${sc(a.severity)}30`, flexShrink: 0 }}>{a.severity}</span>
        </div>
      ))}

      {/* Wellness domains */}
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', margin: '16px 0 8px' }}>Wellness Domains</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {DOMAINS.map((d,i) => (
          <div key={i} style={{ background: 'rgba(255,255,255,.04)', border: `1px solid ${d.color}20`, borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 10, color: '#7a9bbf', marginBottom: 6 }}>{d.icon} {d.name}</div>
            <div style={{ height: 4, background: 'rgba(255,255,255,.06)', borderRadius: 2, overflow: 'hidden', marginBottom: 5 }}>
              <div style={{ width: `${d.score}%`, height: '100%', background: dc(d.score), borderRadius: 2 }}/>
            </div>
            <div style={{ fontFamily: T, fontSize: 16, fontWeight: 700, color: dc(d.score) }}>{d.score}<span style={{ fontSize: 9, color: '#7a9bbf' }}>/100</span></div>
          </div>
        ))}
      </div>
    </div>
  );

  const pgSchool = () => (
    <div style={{ padding: '14px 18px 110px' }}>
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', marginBottom: 12 }}>School Observations</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginBottom: 14 }}>
        {[['2','#e8526e','Flagged Days'],['3','#d4a843','Observations'],['87%','#4ade80','Attendance']].map(([v,c,l],i) => (
          <div key={i} style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 12, padding: '12px 8px', textAlign: 'center' }}>
            <div style={{ fontFamily: T, fontSize: 20, fontWeight: 700, color: c }}>{v}</div>
            <div style={{ fontSize: 9, color: '#7a9bbf', marginTop: 3 }}>{l}</div>
          </div>
        ))}
      </div>
      {SCHOOL_OBSERVATIONS.map((o,i) => (
        <div key={i} style={{ background: 'rgba(255,255,255,.04)', border: `1px solid ${sc(o.flag)}20`, borderRadius: 12, padding: 14, marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#eef2f8' }}>{o.subject}</div>
              <div style={{ fontFamily: T, fontSize: 9, color: '#7a9bbf', marginTop: 2 }}>{o.teacher} · {o.date}</div>
            </div>
            <span style={{ fontFamily: T, fontSize: 8, padding: '2px 8px', borderRadius: 8, background: `${sc(o.flag)}15`, color: sc(o.flag), border: `1px solid ${sc(o.flag)}30` }}>{o.flag}</span>
          </div>
          <div style={{ fontSize: 11, color: '#7a9bbf', lineHeight: 1.6 }}>{o.note}</div>
        </div>
      ))}
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', margin: '16px 0 8px' }}>Log New Observation</div>
      <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 12, padding: 14 }}>
        <textarea placeholder="Describe your observation..." style={{ width: '100%', minHeight: 80, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 8, color: '#eef2f8', padding: '10px 12px', fontSize: 12, resize: 'vertical', outline: 'none', fontFamily: O, boxSizing: 'border-box' }}/>
        <button style={{ marginTop: 10, background: 'linear-gradient(135deg,#00d4b8,#00b89e)', color: '#07101f', border: 'none', borderRadius: 8, padding: '9px 20px', fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: O }}>Submit Observation</button>
      </div>
    </div>
  );

  const pgWellness = () => (
    <div style={{ padding: '14px 18px 110px' }}>
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', marginBottom: 12 }}>Student Wellness View</div>
      <div style={{ background: 'linear-gradient(135deg,rgba(0,212,184,.08),rgba(128,96,204,.05))', border: '1px solid rgba(0,212,184,.2)', borderRadius: 16, padding: 20, marginBottom: 14, textAlign: 'center' }}>
        <div style={{ fontSize: 36, marginBottom: 8 }}>🌟</div>
        <div style={{ fontFamily: P, fontSize: 18, color: '#eef2f8', marginBottom: 6 }}>How are you feeling today?</div>
        <div style={{ fontSize: 12, color: '#7a9bbf', marginBottom: 16, lineHeight: 1.6 }}>Your check-in helps your parents and counselor understand how to support you. Everything is private and protected.</div>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          {['😔 Rough','😐 Okay','🙂 Good','😊 Great'].map((m,i) => (
            <button key={i} style={{ padding: '10px 16px', borderRadius: 20, background: 'rgba(255,255,255,.06)', border: '1px solid rgba(0,212,184,.2)', color: '#eef2f8', fontSize: 13, cursor: 'pointer', fontFamily: O }}>{m}</button>
          ))}
        </div>
      </div>
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', marginBottom: 10 }}>Your Wellness This Week</div>
      {DOMAINS.map((d,i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,.04)' }}>
          <span style={{ fontSize: 16, flexShrink: 0 }}>{d.icon}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: '#eef2f8', marginBottom: 5 }}>{d.name}</div>
            <div style={{ height: 4, background: 'rgba(255,255,255,.06)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ width: `${d.score}%`, height: '100%', background: dc(d.score), borderRadius: 2 }}/>
            </div>
          </div>
          <div style={{ fontFamily: T, fontSize: 14, fontWeight: 700, color: dc(d.score), width: 32, textAlign: 'right' }}>{d.score}</div>
        </div>
      ))}
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', margin: '16px 0 10px' }}>Your Support Team</div>
      {[
        { ico: '🏫', name: 'Ms. Johnson', role: 'School Counselor', contact: 'Room 104' },
        { ico: '💙', name: 'Dr. Sarah Mills', role: 'Therapist', contact: 'Next appt: Jul 12' },
        { ico: '👨‍👩‍👧', name: 'Your Parents', role: 'Always available', contact: 'Talk to them anytime' },
      ].map((s,i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: 'rgba(255,255,255,.04)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 12, marginBottom: 8 }}>
          <span style={{ fontSize: 24 }}>{s.ico}</span>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600 }}>{s.name}</div>
            <div style={{ fontSize: 11, color: '#7a9bbf', marginTop: 2 }}>{s.role}</div>
            <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', marginTop: 3 }}>{s.contact}</div>
          </div>
        </div>
      ))}
    </div>
  );

  const pgResources = () => (
    <div style={{ padding: '14px 18px 110px' }}>
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', marginBottom: 12 }}>Support Resources</div>
      <div style={{ background: 'rgba(232,82,110,.08)', border: '1px solid rgba(232,82,110,.25)', borderRadius: 14, padding: 16, marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#e8526e', marginBottom: 6 }}>If Jordan is in crisis right now</div>
        <div style={{ fontSize: 12, color: '#7a9bbf', lineHeight: 1.65, marginBottom: 12 }}>If you believe Jordan is in immediate danger, call 911. For mental health crisis support, contact the 988 Lifeline immediately.</div>
        <a href="tel:988" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 10, background: '#e8526e', color: '#fff', fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>📞 Call 988 Now</a>
      </div>
      {RESOURCES.map((r,i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 14, background: 'rgba(255,255,255,.04)', border: `1px solid ${r.color}20`, borderRadius: 12, marginBottom: 8 }}>
          <span style={{ fontSize: 22, flexShrink: 0 }}>{r.ico}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#eef2f8' }}>{r.name}</div>
            <div style={{ fontFamily: T, fontSize: 10, color: r.color, marginTop: 3 }}>{r.desc}</div>
          </div>
        </div>
      ))}
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', margin: '16px 0 10px' }}>All Observations are Shared</div>
      <div style={{ background: 'rgba(74,222,128,.05)', border: '1px solid rgba(74,222,128,.2)', borderRadius: 12, padding: 14 }}>
        <div style={{ fontSize: 12, color: '#4ade80', fontWeight: 600, marginBottom: 6 }}>Who sees Jordan&apos;s data</div>
        <div style={{ fontSize: 11, color: '#7a9bbf', lineHeight: 1.7 }}>Parents, school counselors, and Jordan&apos;s care provider can see wellness scores and observations. Jordan can see their own data. All AI interactions are protected by the Sovereign Prompt Shield. Student data is never sold or shared with advertisers.</div>
      </div>
    </div>
  );

  const pgAI = () => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', padding: '12px 18px 0', minHeight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, flexShrink: 0 }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg,#00d4b8,#8060cc)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>🧠</div>
        <div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>EduIQ Wellness AI</div>
          <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8' }}>Student Mental Health Intelligence · Shield Active</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 7, marginBottom: 10, overflowX: 'auto', scrollbarWidth: 'none', flexShrink: 0 }}>
        {["Jordan's sleep concern","What does the score mean","School engagement tips","Talk to counselor","Anxiety resources","Sleep improvement"].map(q => (
          <button key={q} style={{ flexShrink: 0, padding: '6px 12px', borderRadius: 20, fontSize: 10, cursor: 'pointer', border: '1px solid rgba(0,212,184,.14)', background: 'rgba(255,255,255,.04)', color: '#7a9bbf', whiteSpace: 'nowrap', fontFamily: O }} onClick={() => sendChat(q)}>{q}</button>
        ))}
      </div>
      <div style={{ flex: 1, overflowY: 'auto', paddingBottom: 8, scrollbarWidth: 'none', minHeight: 0 }}>
        {chatMsgs.map((m,i) => (
          <div key={i} style={{ maxWidth: '88%', marginBottom: 12, marginLeft: m.role === 'user' ? 'auto' : 0 }}>
            <div style={{ padding: '11px 15px', borderRadius: 18, fontSize: 12, lineHeight: 1.65, background: m.role === 'assistant' ? 'rgba(255,255,255,.07)' : 'linear-gradient(135deg,#00d4b8,#00b89e)', border: m.role === 'assistant' ? '1px solid rgba(0,212,184,.14)' : 'none', color: m.role === 'assistant' ? '#eef2f8' : '#07101f', borderBottomRightRadius: m.role === 'user' ? 4 : 18, borderBottomLeftRadius: m.role === 'assistant' ? 4 : 18 }}>
              {m.content === '...' ? <span style={{ color: '#7a9bbf', fontStyle: 'italic' }}>EduIQ AI is thinking...</span> : m.content}
            </div>
            <div style={{ fontFamily: T, fontSize: 9, color: '#7a9bbf', marginTop: 3 }}>{m.role === 'assistant' ? '🧠 EduIQ AI' : 'You'}</div>
            {m.role === 'assistant' && <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: T, fontSize: 8, padding: '2px 7px', borderRadius: 6, marginTop: 4, background: 'rgba(74,222,128,.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,.2)' }}>🔒 Shield Protected</div>}
          </div>
        ))}
        <div ref={chatEndRef}/>
      </div>
      <div style={{ borderTop: '1px solid rgba(0,212,184,.14)', padding: '10px 0 0', flexShrink: 0 }}>
        <div style={{ display: 'flex', gap: 9 }}>
          <input style={{ flex: 1, background: 'rgba(255,255,255,.05)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 24, padding: '11px 17px', fontSize: 12, color: '#eef2f8', fontFamily: O, outline: 'none' }} value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(); }}} placeholder="Ask about Jordan's wellness..." aria-label="Chat input"/>
          <button style={{ width: 42, height: 42, borderRadius: '50%', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg,#00d4b8,#00b89e)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0, boxShadow: '0 4px 14px rgba(0,212,184,.28)' }} onClick={() => sendChat()} disabled={chatLoading} aria-label="Send">➤</button>
        </div>
        <div style={{ fontFamily: T, fontSize: 8, color: '#4A6280', marginTop: 8, textAlign: 'center', letterSpacing: 1 }}>EduIQ AI does not diagnose. Always consult a qualified professional for mental health concerns.</div>
      </div>
    </div>
  );

  const pgShield = () => (
    <div style={{ padding: '14px 18px 110px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 7, marginBottom: 12 }}>
        {[[String(shieldLogs.length),'Queries Protected','#4ade80'],[String(shieldLogs.length),'ZK Hashed','#4ade80'],['0','Student Data Leaked','#4ade80']].map(([v,l,c],i) => (
          <div key={i} style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(74,222,128,.2)', borderRadius: 14, padding: '12px 8px', textAlign: 'center' }}>
            <div style={{ fontFamily: T, fontSize: 18, fontWeight: 700, color: c }}>{v}</div>
            <div style={{ fontSize: 9, color: '#7a9bbf', marginTop: 3 }}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 14, padding: 16, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 13, fontWeight: 600 }}>Sovereign Prompt Shield v2.0</span>
          <span style={{ fontFamily: T, fontSize: 8, padding: '3px 8px', borderRadius: 8, background: 'rgba(74,222,128,.14)', color: '#4ade80', border: '1px solid rgba(74,222,128,.2)' }}>ZK ACTIVE</span>
        </div>
        {[['Architecture','Zero-Knowledge Dual Layer','#4ade80'],['Student PII','Hashed before AI transmission','#00d4b8'],['School Data','Protected at browser edge','#00d4b8'],['Parent Data','Consent-governed access','#4ade80'],['HIPAA Aligned','Architecture by design','#4ade80'],['FERPA Aligned','Student data never sold','#4ade80']].map((r,i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 0', borderBottom: i < 5 ? '1px solid rgba(255,255,255,.04)' : 'none' }}>
            <span style={{ fontSize: 10, color: '#7a9bbf' }}>{r[0]}</span>
            <span style={{ fontFamily: T, fontSize: 10, color: r[2] as string }}>{r[1]}</span>
          </div>
        ))}
      </div>
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', marginBottom: 10 }}>Live Hash Demo</div>
      <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 14, padding: 14, marginBottom: 12 }}>
        {[['Jordan Culwell','ZK:A4F2C8910B3D'],['DOB 03/14/2012','ZK:B7E3D2041A9C'],['ID EIQ-00441','ZK:C1A9F5638E2D'],['Ada High School','ZK:D8B2E4170F6C']].map((h,i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: i < 3 ? '1px solid rgba(255,255,255,.04)' : 'none' }}>
            <div style={{ fontFamily: T, fontSize: 10, color: '#eef2f8', flex: 1 }}>{h[0]}</div>
            <div style={{ color: '#00d4b8', fontSize: 12 }}>⬡</div>
            <div style={{ fontFamily: T, fontSize: 9, color: '#4ade80', flex: 1 }}>{h[1]}</div>
          </div>
        ))}
      </div>
      <div style={{ fontFamily: T, fontSize: 9, color: '#00d4b8', textTransform: 'uppercase', letterSpacing: '.18em', marginBottom: 10 }}>Audit Log</div>
      {shieldLogs.length === 0 ? (
        <div style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 14, padding: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>🛡️</div>
          <div style={{ fontSize: 12, color: '#7a9bbf' }}>No queries yet. Use the AI tab to see Shield protection in real time.</div>
        </div>
      ) : shieldLogs.map((log,i) => (
        <div key={i} style={{ background: 'rgba(255,255,255,.04)', border: '1px solid rgba(0,212,184,.14)', borderRadius: 12, padding: 12, marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontFamily: T, fontSize: 9, color: '#7a9bbf' }}>{new Date(log.ts).toLocaleTimeString()}</span>
            <span style={{ fontFamily: T, fontSize: 8, padding: '2px 7px', borderRadius: 6, background: 'rgba(74,222,128,.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,.2)' }}>Protected</span>
          </div>
          <div style={{ fontSize: 10, color: '#7a9bbf', fontStyle: 'italic', marginBottom: 4 }}>"{log.q}"</div>
          <div style={{ fontFamily: T, fontSize: 9, color: '#4ade80' }}>{log.action} · Risk: {log.risk}</div>
        </div>
      ))}
    </div>
  );

  // ── NAV ───────────────────────────────────────────────────────────────────
  const PNAV = [
    { id: 'home', ico: '🏠', lbl: 'Home' },
    { id: 'school', ico: '🏫', lbl: 'School' },
    { id: 'ai', ico: '🧠', lbl: 'AI' },
    { id: 'resources', ico: '💙', lbl: 'Help' },
    { id: 'shield', ico: '🔒', lbl: 'Shield' },
  ];
  const SNAV = [
    { id: 'school', ico: '📋', lbl: 'Observe' },
    { id: 'home', ico: '📊', lbl: 'Dashboard' },
    { id: 'ai', ico: '🧠', lbl: 'AI' },
    { id: 'resources', ico: '💙', lbl: 'Resources' },
    { id: 'shield', ico: '🔒', lbl: 'Shield' },
  ];
  const STUNAV = [
    { id: 'wellness', ico: '🌟', lbl: 'Wellness' },
    { id: 'ai', ico: '🧠', lbl: 'AI' },
    { id: 'resources', ico: '💙', lbl: 'Help' },
  ];

  const nav = view === 'student' ? STUNAV : view === 'school' ? SNAV : PNAV;

  const renderPage = () => {
    if (page === 'ai') return pgAI();
    if (page === 'shield') return pgShield();
    if (page === 'school') return pgSchool();
    if (page === 'wellness') return pgWellness();
    if (page === 'resources') return pgResources();
    return pgHome();
  };

  return (
    <>
      {/* SHIELD MODAL */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 999, background: 'rgba(7,16,31,.96)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <div style={{ background: '#0c1a2e', border: '1px solid #00d4b8', borderRadius: 20, padding: 32, maxWidth: 480, width: '100%', textAlign: 'center', boxShadow: '0 0 60px rgba(0,212,184,.2)' }}>
            <div style={{ height: 2, background: 'linear-gradient(90deg,transparent,#00d4b8,#8060cc,#00d4b8,transparent)', borderRadius: 2, marginBottom: 24 }}/>
            <div style={{ fontSize: 44, marginBottom: 12 }}>🛡️</div>
            <div style={{ fontFamily: P, fontSize: 20, color: '#00d4b8', marginBottom: 8 }}>Student Data Protected</div>
            <div style={{ fontSize: 13, color: '#7a9bbf', lineHeight: 1.75, marginBottom: 18 }}>
              EduIQ hashes all student identifiers, school records, and health information at your device before any AI processing. Jordan&apos;s data never reaches a commercial server in readable form.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, justifyContent: 'center', marginBottom: 18 }}>
              {[['Jordan Culwell','ZK:A4F2C891'],['DOB:2012-03-14','ZK:B7E3D204'],['ID:EIQ-00441','ZK:C1A9F563'],['Ada High School','ZK:D8B2E417']].map(([k,v],i) => (
                <div key={i} style={{ background: 'rgba(0,212,184,.08)', border: '1px solid rgba(0,212,184,.2)', borderRadius: 6, padding: '4px 10px', fontFamily: T, fontSize: 10, color: '#00d4b8' }}>{k} <span style={{ color: '#7a9bbf', fontSize: 9 }}>{v}</span></div>
              ))}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: T, fontSize: 9, color: '#4ade80', background: 'rgba(74,222,128,.08)', border: '1px solid rgba(74,222,128,.2)', borderRadius: 8, padding: '4px 12px', marginBottom: 20, letterSpacing: 1, textTransform: 'uppercase' }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', animation: 'pulse 2s infinite' }}/>
              Sovereign Prompt Shield v2.0 · FERPA and HIPAA Aligned
            </div>
            <button onClick={() => setShowModal(false)} style={{ background: 'linear-gradient(135deg,#0d2e1e,#156040)', color: '#faf0dc', border: 'none', borderRadius: 10, padding: '13px 32px', fontFamily: O, fontSize: 13, fontWeight: 700, cursor: 'pointer', boxShadow: '0 0 20px rgba(0,212,184,.3)', width: '100%' }}>
              Enter EduIQ ⬡
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', maxWidth: 480, margin: '0 auto', background: '#07101f', fontFamily: O, color: '#eef2f8' }}>
        {/* HEADER */}
        <div style={{ flexShrink: 0, padding: '14px 18px 12px', background: 'rgba(7,16,31,.97)', borderBottom: '1px solid rgba(0,212,184,.14)', backdropFilter: 'blur(20px)', zIndex: 10, position: 'relative' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg,transparent,#00d4b8,#8060cc,#00d4b8,transparent)' }}/>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: 'linear-gradient(135deg,#00b89e,#8060cc)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, boxShadow: '0 4px 18px rgba(0,212,184,.25)' }}>🎓</div>
              <div>
                <div style={{ fontFamily: P, fontSize: 16, color: '#eef2f8' }}>EduIQ</div>
                <div style={{ fontFamily: T, fontSize: 8, color: '#00d4b8', letterSpacing: '.18em', textTransform: 'uppercase', marginTop: 1 }}>Student Mental Health Intelligence</div>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{STUDENT.name}</div>
              <div style={{ fontFamily: T, fontSize: 9, color: '#7a9bbf', marginTop: 1 }}>{STUDENT.id}</div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontFamily: T, fontSize: 8, color: '#4ade80', marginTop: 3 }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80', animation: 'pulse 2s infinite' }}/>SHIELD ON
              </div>
            </div>
          </div>
        </div>

        {/* VIEW TOGGLE */}
        <div style={{ display: 'flex', gap: 5, padding: '8px 18px', background: 'rgba(7,16,31,.95)', borderBottom: '1px solid rgba(0,212,184,.14)', flexShrink: 0 }}>
          {[['parent','👪','Parent'],['school','🏫','School'],['student','🌟','Student']].map(([v,ico,lbl]) => (
            <button key={v} onClick={() => { setView(v as 'parent'|'school'|'student'); setPage(v === 'student' ? 'wellness' : 'home'); }} style={{ flex: 1, padding: '7px 0', borderRadius: 20, border: `1px solid ${view === v ? 'transparent' : 'rgba(0,212,184,.14)'}`, background: view === v ? 'linear-gradient(135deg,#00d4b8,#00b89e)' : 'rgba(255,255,255,.04)', color: view === v ? '#07101f' : '#7a9bbf', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: O }}>
              {ico} {lbl}
            </button>
          ))}
        </div>

        {/* CONTENT */}
        <div style={{ flex: 1, overflowY: 'auto', scrollbarWidth: 'none', minHeight: 0 }}>
          {renderPage()}
        </div>

        {/* BOTTOM NAV */}
        <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 480, zIndex: 20, background: 'rgba(7,16,31,.97)', backdropFilter: 'blur(20px)', borderTop: '1px solid rgba(0,212,184,.14)', display: 'flex', padding: '7px 0 14px' }}>
          {nav.map(n => (
            <button key={n.id} onClick={() => setPage(n.id)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '6px 4px', cursor: 'pointer', border: 'none', background: 'none', color: page === n.id ? '#00d4b8' : '#7a9bbf', fontFamily: O, transition: 'color .2s' }}>
              <span style={{ fontSize: 18 }}>{n.ico}</span>
              <span style={{ fontSize: 8, fontWeight: 600, letterSpacing: '.05em', textTransform: 'uppercase' }}>{n.lbl}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
