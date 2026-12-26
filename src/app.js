import React, { useState, useEffect, useRef } from 'react';
import htm from 'htm';
import {
  SCHOOL, STATUS_META, ROLE_META, TEACHERS, INITIAL_STUDENTS,
  DEFAULT_JADWAL, normalizeTime, scheduleOrDefault, simulateTapTime,
  classLabel, sectionsForGrade, clockToMinutes,
  cloneInitial, buildWaMessage,
  createDefaultAccounts, normalizeAccounts, findAccount, sessionForAccount, sessionDisplayName,
  parseAccountsCsv, accountsToCsv
} from './data.js';

      function withKeys(children, prefix) {
        if (!Array.isArray(children)) return children;
        return children.map((child, i) => {
          if (Array.isArray(child)) return withKeys(child, prefix + i + '-');
          if (React.isValidElement(child) && child.key == null) return React.cloneElement(child, { key: prefix + i });
          return child;
        });
      }

      function h(type, props, ...children) {
        return React.createElement(type, props, ...children.map((c, i) => withKeys(c, 'k' + i + '-')));
      }

      const html = htm.bind(h);
      const INITIAL_LEN = 15;

      const ICONS = {
        school:  '<path d="M3 10l9-5 9 5"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/><path d="M2 20h20"/>',
        waves:   '<path d="M8 7a7 7 0 0 1 0 10"/><path d="M12 4a12 12 0 0 1 0 16"/><path d="M3.5 10v4"/>',
        card:    '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M6 10h5"/><path d="M6 14h3"/><circle cx="17" cy="12" r="1.5"/>',
        chart:   '<path d="M4 20v-8"/><path d="M10 20V5"/><path d="M16 20v-5"/><path d="M21 20H3"/>',
        chat:    '<path d="M4 5h16v11H9l-5 4V5z"/><path d="M8 9h8"/><path d="M8 12h5"/>',
        search:  '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
        download:'<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 20h16"/>',
        reset:   '<path d="M4 11a8 8 0 1 1 2.3 5.7"/><path d="M4 5v6h6"/>',
        pin:     '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
        clock:   '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
        check:   '<path d="M4 12.5l5 5L20 6.5"/>',
        wifi:    '<path d="M2 8.5a15 15 0 0 1 20 0"/><path d="M5.5 12a10 10 0 0 1 13 0"/><path d="M9 15.5a5 5 0 0 1 6 0"/><circle cx="12" cy="19" r="1"/>',
        volume:  '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9a4 4 0 0 1 0 6"/>',
        mute:    '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
        user:    '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
        tap:     '<path d="M9 5L4 10l5 5"/><path d="M4 10h11a5 5 0 0 1 0 10h-3"/>',
        lock:    '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
        logout:  '<path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5"/><path d="M15 8l4 4-4 4"/><path d="M9 12h10"/>',
        note:    '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4"/><path d="M9 12h6"/><path d="M9 16h4"/>',
        shield:  '<path d="M12 3l8 3v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
        eye:     '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.5"/>',
        back:    '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
        panel:   '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
        upload:  '<path d="M12 17V5"/><path d="M7 10l5-5 5 5"/><path d="M4 20h16"/>'
      };

      const API_SESSION_KEY = 'prototipe_sesi_api_sdn033_v1';
      const LOCAL_KEY = 'prototipe_absensi_sdn033_fallback_v1';

      function loadApiSession() {
        try {
          const raw = window.sessionStorage.getItem(API_SESSION_KEY);
          if (!raw) return null;
          const data = JSON.parse(raw);
          if (!data || !data.token || !ROLE_META[data.role]) return null;
          if (data.role === 'ortu' && !INITIAL_STUDENTS.some(st => st.id === Number(data.parentId))) return null;
          return data;
        } catch (err) { return null; }
      }

      function persistApiSession(session) {
        try {
          if (session) window.sessionStorage.setItem(API_SESSION_KEY, JSON.stringify(session));
          else window.sessionStorage.removeItem(API_SESSION_KEY);
        } catch (err) {}
      }

      async function apiRequest(path, options = {}) {
        const session = loadApiSession();
        const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
        if (session && session.token) headers.Authorization = 'Bearer ' + session.token;
        let resp;
        try {
          resp = await fetch('/api' + path, Object.assign({}, options, { headers }));
        } catch (netErr) {
          const err = new Error('API lokal tidak dapat dihubungi.');
          err.isNetwork = true;
          throw err;
        }
        const ct = resp.headers.get('content-type') || '';
        const isJson = ct.includes('application/json');
        const data = isJson ? await resp.json() : await resp.text();
        if (!resp.ok) {
          const err = new Error((isJson && data && data.error) || 'Permintaan API gagal (' + resp.status + ')');
          err.status = resp.status;
          err.data = data;
          err.isNetwork = !isJson && resp.status >= 500;
          throw err;
        }
        return data;
      }

      function isNetworkError(err) {
        return Boolean(err && (err.isNetwork || err instanceof TypeError));
      }

      function loadLocalState() {
        try {
          const raw = window.localStorage.getItem(LOCAL_KEY);
          if (!raw) return null;
          const d = JSON.parse(raw);
          if (!d || !Array.isArray(d.students) || d.students.length !== INITIAL_LEN) return null;
          const baseList = cloneInitial();
          const byId = new Map(baseList.map(base => [base.id, base]));
          const students = d.students.map(st => {
            const base = byId.get(st.id);
            if (!base) return st;
            const merged = Object.assign({}, base, st);
            if (merged.status !== 'izin') delete merged.note;
            else if (base.note && !merged.note) merged.note = base.note;
            return merged;
          });
          const logs = Array.isArray(d.logs) ? d.logs : [];
          const schedule = scheduleOrDefault(d);
          return {
            students,
            accounts: normalizeAccounts(d.accounts),
            mode: (d.mode === 'late' || d.mode === 'pulang') ? d.mode : 'ontime',
            jamMasuk: schedule.jamMasuk,
            jamPulang: schedule.jamPulang,
            soundOn: typeof d.soundOn === 'boolean' ? d.soundOn : true,
            reader: d.reader || null,
            messages: Array.isArray(d.messages) ? d.messages : [],
            logs,
            seq: Number.isFinite(d.seq) ? d.seq : logs.length,
            noteSeq: Number.isFinite(d.noteSeq) ? d.noteSeq : 0
          };
        } catch (err) { return null; }
      }

      function persistLocalState(d) {
        try {
          window.localStorage.setItem(LOCAL_KEY, JSON.stringify({
            students: d.students, accounts: normalizeAccounts(d.accounts),
            mode: d.mode, jamMasuk: d.jamMasuk, jamPulang: d.jamPulang,
            soundOn: d.soundOn, reader: d.reader, messages: d.messages, logs: d.logs,
            seq: Number.isFinite(d.seq) ? d.seq : 0,
            noteSeq: Number.isFinite(d.noteSeq) ? d.noteSeq : 0
          }));
        } catch (err) {}
      }

      function defaultTab(role) {
        if (role === 'admin') return 'beranda';
        if (role === 'guru') return 'dashboard';
        return 'anak';
      }

      function navItems(session) {
        if (!session) return [];
        const role = session.role;
        if (role === 'admin') return [
          { id: 'beranda',   label: 'Beranda',          short: 'Beranda',     icon: 'school' },
          { id: 'dashboard', label: 'Dashboard Absensi', short: 'Absensi',     icon: 'chart' },
          { id: 'simulator', label: 'Simulator IoT',     short: 'Simulator',   icon: 'waves' },
          { id: 'sakit',     label: 'Surat Sakit',       short: 'Surat Sakit', icon: 'note' },
          { id: 'accounts',  label: 'Akun Login',        short: 'Akun',        icon: 'lock' }
        ];
        if (role === 'guru') return [
          { id: 'dashboard', label: 'Rincian per Kelas', short: 'Rincian',     icon: 'chart' },
          { id: 'sakit',     label: 'Surat Sakit',       short: 'Surat Sakit', icon: 'note' }
        ];
        return [{ id: 'anak', label: 'Statistik Anak', short: 'Statistik Anak', icon: 'user' }];
      }

      function sessionName(session) {
        return sessionDisplayName(session);
      }

      function summary(students) {
        const count = { hadir: 0, terlambat: 0, izin: 0, belum: 0 };
        students.forEach(function (s) { count[s.status] += 1; });
        const total = students.length;
        const hadirAll = count.hadir + count.terlambat;
        return { total: total, grades: 6, count: count, hadirAll: hadirAll, rate: total ? Math.round(hadirAll / total * 100) : 0 };
      }

      function perGrade(students) {
        return [1, 2, 3, 4, 5, 6].map(function (g) {
          const rows = students.filter(function (s) { return s.grade === g; });
          const present = rows.filter(function (s) { return s.status === 'hadir' || s.status === 'terlambat'; }).length;
          return { grade: g, total: rows.length, present: present };
        });
      }

      function filteredStudents(s) {
        const q = s.search.trim().toLowerCase();
        return s.students.filter(function (st) {
          const matchSearch = !q || st.name.toLowerCase().indexOf(q) !== -1 || st.nisn.indexOf(q) !== -1 || st.uid.toLowerCase().indexOf(q) !== -1;
          const matchGrade = s.filterGrade === 'all' || String(st.grade) === s.filterGrade;
          const matchStatus = s.filterStatus === 'all' || st.status === s.filterStatus;
          return matchSearch && matchGrade && matchStatus;
        });
      }

      function hasFilter(s) {
        return s.search.trim() !== '' || s.filterGrade !== 'all' || s.filterStatus !== 'all';
      }

      function playBeep(status, enabled) {
        if (!enabled) return;
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          const ctx = new Ctx();
          const now = ctx.currentTime;
          const tones = status === 'terlambat'
            ? [[660, 0, 0.09], [520, 0.12, 0.12]]
            : status === 'pulang'
              ? [[587, 0, 0.08], [784, 0.10, 0.12]]
              : [[880, 0, 0.10]];
          tones.forEach(function (t) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = t[0];
            gain.gain.setValueAtTime(0.0001, now + t[1]);
            gain.gain.exponentialRampToValueAtTime(0.16, now + t[1] + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + t[1] + t[2]);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + t[1]);
            osc.stop(now + t[1] + t[2] + 0.02);
          });
          window.setTimeout(function () { ctx.close(); }, 700);
        } catch (err) {}
      }

      function Icon(p) {
        return html`<svg className=${p.cls || ''} width=${p.size || 20} height=${p.size || 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: ICONS[p.name] }} />`;
      }

      function BrandMark() {
        return html`<span className="brand-mark" aria-hidden="true"><span className="brand-flag"><span></span><span></span></span><span className="brand-code">033</span></span>`;
      }

      function StatusBadge(p) {
        return html`<span className=${'badge badge-' + p.status}><span className="sq" aria-hidden="true"></span>${STATUS_META[p.status].label}</span>`;
      }

      function WaBadge(p) {
        return p.sent
          ? html`<span className="wa-ok"><${Icon} name="check" cls="ic-sm" />Terkirim</span>`
          : html`<span className="wa-wait">Menunggu</span>`;
      }

      function Header({ session, nav, loginOpen, onTab, onLogin, onBack, onLogout, onReset }) {
        const role = session && session.role;
        const firstTab = nav.length ? nav[0].id : 'beranda';
        return html`<header className="site-header">
          <div className="wrap"><div className="header-inner">
            <div className="header-left">
              <a className="brand" href="#konten-utama" onClick=${e => { e.preventDefault(); if (session) onTab(firstTab); }}>
                <${BrandMark} />
                <span className="brand-text"><span className="brand-name">SDN 033 Balikpapan Utara</span><span className="brand-sub">Portal absensi digital</span></span>
              </a>
            </div>
            <div className="header-actions">
              ${!session ? html`
                ${loginOpen
                  ? html`<button type="button" className="btn btn-outline btn-sm" onClick=${onBack} aria-label="Kembali ke Beranda"><${Icon} name="back" cls="ic-sm" /><span className="hide-xs">Kembali ke Beranda</span><span className="show-xs">Kembali</span></button>`
                  : html`<button type="button" className="btn btn-accent btn-sm" onClick=${onLogin}><${Icon} name="lock" cls="ic-sm" /><span>Masuk</span></button>`}
              ` : html`
                <span className="role-chip" title=${sessionName(session)}><${Icon} name=${role === 'ortu' ? 'user' : role === 'guru' ? 'eye' : 'shield'} cls="ic-sm" />
                  <span>${ROLE_META[role].label}<span className="hide-xs"> · ${sessionName(session)}</span></span></span>
                ${role === 'admin' ? html`<button type="button" className="btn btn-outline btn-sm" data-action="reset" onClick=${onReset} aria-label="Reset simulasi"><${Icon} name="reset" cls="ic-sm" /><span className="hide-xs">Reset</span></button>` : ''}
                <button type="button" className="btn btn-outline btn-sm" onClick=${onLogout} aria-label="Keluar dari akun"><${Icon} name="logout" cls="ic-sm" /><span className="hide-xs">Keluar</span></button>
              `}
            </div>
          </div></div>
        </header>`;
      }

      function SideRail({ session, tab, nav, collapsed, apiOnline, storage, onTab, onToggleRail }) {
        if (!nav.length) return '';
        const role = session && session.role;
        const storageText = !apiOnline
          ? 'localStorage browser'
          : (storage === 'firestore' ? 'Cloud Firestore' : 'data/state.json');
        return html`<aside className=${'rail' + (collapsed ? ' collapsed' : '')} aria-label="Navigasi ruang kerja">
          <nav className="rail-group" aria-label="Menu utama">
            <p className="rail-label">Menu ${ROLE_META[role].label}</p>
            ${nav.map(item => html`<button key=${item.id} type="button" className="rail-btn" onClick=${() => onTab(item.id)} aria-current=${tab === item.id ? 'page' : undefined} aria-label=${item.label} title=${collapsed ? item.label : undefined}>
              <${Icon} name=${item.icon} /><span className="rail-text">${item.label}</span>
            </button>`)}
          </nav>
          <div className="rail-foot">
            <div className="rail-meta">
              <strong>Penyimpanan aktif</strong>
              <span>${storageText}</span>
            </div>
            <button type="button" className="rail-toggle" onClick=${onToggleRail} aria-expanded=${String(!collapsed)} aria-label=${collapsed ? 'Bentangkan navigasi samping' : 'Ciutkan navigasi samping'} title=${collapsed ? 'Bentangkan menu' : 'Ciutkan menu'}>
              <${Icon} name="panel" /><span className="rail-text">${collapsed ? 'Bentangkan' : 'Ciutkan menu'}</span>
            </button>
          </div>
        </aside>`;
      }

      function TabletNav({ nav, tab, onTab }) {
        if (!nav.length) return '';
        return html`<nav className="tablet-nav" aria-label="Navigasi utama"><div className="wrap"><div className="tablet-nav-inner">
          ${nav.map(item => html`<button key=${item.id} type="button" className="nav-tab" onClick=${() => onTab(item.id)} aria-current=${tab === item.id ? 'page' : undefined}><${Icon} name=${item.icon} cls="ic-sm" /><span>${item.label}</span></button>`)}
        </div></div></nav>`;
      }

      function Footer({ nav, tab, onTab }) {
        return html`<${React.Fragment}><footer className="site-footer"><div className="wrap"><div className="footer-inner">
          <p>Prototipe Inovasi Sosial · ${SCHOOL.name} · NPSN ${SCHOOL.npsn}</p>
          <p>Data siswa, UID kartu RFID, dan persentase kehadiran merupakan simulasi.</p>
        </div></div></footer>
        ${nav.length ? html`<nav className="mobile-nav" aria-label="Navigasi bawah"><div className="mobile-nav-grid" style=${{ gridTemplateColumns: 'repeat(' + nav.length + ', minmax(0, 1fr))' }}>
          ${nav.map(item => html`<button key=${item.id} type="button" className="mobile-nav-btn" onClick=${() => onTab(item.id)} aria-current=${tab === item.id ? 'page' : undefined}><${Icon} name=${item.icon} /><span>${item.short}</span></button>`)}
        </div></nav>` : ''}</${React.Fragment}>`;
      }

      function SegmentedBar({ count, total, light }) {
        const pct = v => (total ? (v / total * 100) : 0) + '%';
        return html`<div className=${'seg-bar' + (light ? ' light' : '')} role="img" aria-label=${'Hadir ' + count.hadir + ', terlambat ' + count.terlambat + ', izin ' + count.izin + ', belum absen ' + count.belum}>
          ${count.hadir > 0 ? html`<span className="seg-hadir" style=${{ width: pct(count.hadir) }}></span>` : ''}
          ${count.terlambat > 0 ? html`<span className="seg-terlambat" style=${{ width: pct(count.terlambat) }}></span>` : ''}
          ${count.izin > 0 ? html`<span className="seg-izin" style=${{ width: pct(count.izin) }}></span>` : ''}
          ${count.belum > 0 ? html`<span className="seg-belum" style=${{ width: pct(count.belum) }}></span>` : ''}
        </div>`;
      }

      function LedgerCell(p) {
        return html`<div className="ledger-cell"><div className="ledger-kicker"><${Icon} name=${p.icon} cls="ic-sm" /><span>${p.label}</span></div>
          <p className="ledger-num tabular">${p.value}</p><p className="ledger-note">${p.note}</p></div>`;
      }

      function Beranda({ s, isPublic, onLogin, onTab }) {
        const p = s.publicStats;
        const sum = p
          ? { total: p.total, grades: p.grades, count: p.count, hadirAll: p.hadirAll, rate: p.rate }
          : summary(s.students);
        const r = p ? p.lastTap : s.reader;
        const tapCount = p ? p.tapCount : s.logs.length;
        const lastBlock = r
          ? html`<p className="gb-last-name">${r.name}</p><p className="gb-last-time mono">${r.time} WITA</p><span className=${'mini-tag ' + r.status}>${STATUS_META[r.status].label}</span>`
          : html`<p className="gb-last-name" style=${{ fontWeight: 500, color: '#CFE0F0', fontSize: '13px' }}>Belum ada tap pada sesi ini.</p>`;
        const heroActions = isPublic
          ? html`<button type="button" className="btn btn-accent" onClick=${onLogin}><${Icon} name="lock" />Masuk ke Portal</button>
              <a className="btn btn-hero" href="#profil-sekolah"><${Icon} name="school" />Lihat Profil Sekolah</a>`
          : html`<button type="button" className="btn btn-accent" onClick=${() => onTab('simulator')}><${Icon} name="waves" />Buka Simulator Tap</button>
              <button type="button" className="btn btn-hero" onClick=${() => onTab('dashboard')}><${Icon} name="chart" />Buka Rekap Absensi</button>`;

        return html`<${React.Fragment}><section data-dark-surface="" className="hero photo-hero">
          <div className="photo-hero-media"><img src="/assets/sdn033-utama.jpg" alt="Gedung dan halaman SD Negeri 033 Balikpapan Utara" width="1024" height="768" fetchpriority="high" /></div>
          <div className="photo-hero-scrim" aria-hidden="true"></div>
          <div className="wrap"><div className="photo-hero-inner">
            <h1 className="hero-title">SD Negeri 033<br/>Balikpapan Utara</h1>
            <p className="hero-address">Jl. Projakal Km 5,5 · Komp. Graha Indah RT 06 · Balikpapan Utara</p>
            <div className="hero-actions">${heroActions}</div>
            <p className="hero-meta">NPSN ${SCHOOL.npsn} · Akreditasi ${SCHOOL.akreditasi}</p>
          </div></div>
        </section>

        <section className="section data-section" aria-labelledby="statistik-heading"><div className="wrap">
          <div className="section-head"><h2 id="statistik-heading">Data Resmi Sekolah</h2><p>Sumber: <a className="contact-link" href=${SCHOOL.sourceUrl} target="_blank" rel="noopener noreferrer">${SCHOOL.sourceName}</a>, semester ${SCHOOL.semester}</p></div>
          <div className="ledger">
            <${LedgerCell} icon="user" value=${SCHOOL.siswa} label="Total Siswa" note=${SCHOOL.siswaL + ' laki-laki, ' + SCHOOL.siswaP + ' perempuan'} />
            <${LedgerCell} icon="school" value=${SCHOOL.rombel} label="Rombel" note=${'Rata-rata ' + Math.round(SCHOOL.siswa / SCHOOL.rombel) + ' siswa per rombel'} />
            <${LedgerCell} icon="shield" value=${SCHOOL.guru} label="Guru" note=${'Rasio 1:' + SCHOOL.rasioSiswaGuru + ' siswa per guru'} />
            <${LedgerCell} icon="note" value=${SCHOOL.ruangKelas} label="Ruang Kelas" note=${SCHOOL.ruangBaik + ' baik, ' + SCHOOL.ruangRusakSedang + ' rusak sedang'} />
          </div>
          <p className="source-note">Sampel 15 siswa Kelas 1 sampai 6, UID kartu RFID, dan persentase kehadiran harian adalah data simulasi untuk presentasi.</p>
        </div></section>

        <section className="section profile-section" id="profil-sekolah" aria-labelledby="profil-heading"><div className="wrap">
          <div className="section-head"><h2 id="profil-heading">Profil Sekolah</h2><p>Identitas, visi–misi, dan kontak resmi</p></div>
          <div className="profile-grid">
            <article className="panel info-card">
              <h3 className="card-title">Profil Singkat & Fasilitas</h3>
              <p className="profile-copy">SD Negeri 033 Balikpapan Utara berstatus Negeri dengan akreditasi ${SCHOOL.akreditasi}, menerapkan ${SCHOOL.kurikulum}, dan menyelenggarakan pembelajaran ${SCHOOL.penyelenggaraan}.</p>
              <h4 className="card-subtitle">Sarana resmi sekolah</h4>
              <ul className="feature-list">
                <li><${Icon} name="school" /><span>${SCHOOL.lab} laboratorium IPA (baik), ${SCHOOL.perpustakaan} perpustakaan (rusak ringan)</span></li>
                <li><${Icon} name="wifi" /><span>Internet ${SCHOOL.internet} dan daya listrik PLN ${SCHOOL.dayaListrik}</span></li>
                <li><${Icon} name="pin" /><span>Luas tanah ${SCHOOL.luasTanah}, kode pos 76129, koordinat ${SCHOOL.koordinat}</span></li>
                <li><${Icon} name="shield" /><span>Kualifikasi guru ${SCHOOL.persentaseKualifikasi}, sertifikasi ${SCHOOL.persentaseSertifikasi}, ASN ${SCHOOL.persentasePns}</span></li>
              </ul>
            </article>
            <article className="panel info-card">
              <h3 className="card-title">Visi dan Misi</h3>
              <p className="note-box">Contoh isi untuk prototipe presentasi. Sesuaikan dengan dokumen resmi sekolah.</p>
              <h4 className="card-subtitle">Visi</h4>
              <p className="profile-copy">Menjadi sekolah dasar yang tertib, ramah anak, dan tertata dalam layanan administrasi kehadiran siswa.</p>
              <h4 className="card-subtitle">Misi</h4>
              <ol className="misi-list">
                <li>Mencatat kehadiran siswa secara cepat dan tertib di gerbang sekolah.</li>
                <li>Menyampaikan kabar kehadiran kepada orang tua pada hari yang sama.</li>
                <li>Menyediakan rekap data yang mudah dibaca guru dan pimpinan sekolah.</li>
              </ol>
            </article>
            <article className="panel info-card contact-card" aria-labelledby="kontak-heading">
              <h3 id="kontak-heading" className="card-title">Kontak dan Lokasi</h3>
              <div className="contact-line"><${Icon} name="pin" /><p>${SCHOOL.address}</p></div>
              <div className="contact-line"><${Icon} name="chat" /><p>Email resmi: <a className="contact-link" href=${'mailto:' + SCHOOL.email}>${SCHOOL.email}</a></p></div>
              <a className="btn btn-outline" href=${SCHOOL.mapsUrl} target="_blank" rel="noopener noreferrer"><${Icon} name="pin" />Buka lokasi di Google Maps</a>
            </article>
          </div>
        </div></section>

        <section className="section documentation-section" aria-labelledby="dokumentasi-heading"><div className="wrap">
          <div className="section-head"><h2 id="dokumentasi-heading">Dokumentasi Sekolah</h2><p>Sumber foto: profil resmi ${SCHOOL.sourceName}</p></div>
          <div className="documentation-grid">
            <figure><img src="/assets/sdn033-dokumentasi-1.jpg" alt="Kegiatan siswa SD Negeri 033 Balikpapan Utara di halaman sekolah" width="1024" height="768" loading="lazy" /><figcaption>Kegiatan siswa di halaman sekolah</figcaption></figure>
            <figure><img src="/assets/sdn033-dokumentasi-2.jpg" alt="Kegiatan di halaman SD Negeri 033 Balikpapan Utara" width="1024" height="768" loading="lazy" /><figcaption>Kegiatan di halaman sekolah</figcaption></figure>
            <figure><img src="/assets/sdn033-dokumentasi-3.jpg" alt="Taman dan bangunan SD Negeri 033 Balikpapan Utara" width="1024" height="768" loading="lazy" /><figcaption>Taman dan bangunan sekolah</figcaption></figure>
            <figure><img src="/assets/sdn033-dokumentasi-4.jpg" alt="Papan nama SD Negeri 033 Balikpapan Utara" width="1024" height="768" loading="lazy" /><figcaption>Papan nama sekolah</figcaption></figure>
          </div>
        </div></section></${React.Fragment}>`;
      }

      function LoginView({ s, patch, onSubmitLogin }) {
        const roleOrder = ['admin', 'guru', 'ortu'];
        const roleIcons = { admin: 'shield', guru: 'school', ortu: 'user' };
        const roleFormat = {
          admin: 'Username dan password diatur admin sekolah.',
          guru: 'Username NIP 18 digit · password kata terakhir nama guru.',
          ortu: 'Username NISN 10 digit anak · password kata terakhir nama anak.'
        };
        const userLabel = {
          admin: 'Username',
          guru: 'Username (NIP 18 digit)',
          ortu: 'Username (NISN 10 digit anak)'
        }[s.loginRole];
        const userPlaceholder = {
          admin: 'admin',
          guru: '18 digit NIP',
          ortu: '10 digit NISN'
        }[s.loginRole];
        const passPlaceholder = {
          admin: 'Password admin',
          guru: 'Kata terakhir nama guru',
          ortu: 'Kata terakhir nama anak'
        }[s.loginRole];
        const selectRole = (key) => patch({ loginRole: key, loginUser: '', loginPass: '', loginError: '', loginErrorAt: 0 });

        return html`<${React.Fragment}><section className="login-stage" aria-labelledby="login-intro">
          <div className="wrap"><div className="login-layout">
            <header className="login-aside">
              <p className="login-eyebrow">Portal SDN 033</p>
              <h1 id="login-intro">Masuk ke portal</h1>
              <p className="login-lead">Pilih peran lalu masukkan username dan password akun demo untuk membuka tampilan yang sesuai. Akses ini hanya untuk prototipe.</p>
            </header>
            <div className="login-card" aria-labelledby="form-heading">
            <h2 id="form-heading">Masuk dengan akun demo</h2>
            <p>Username mengikuti NIP guru atau NISN anak; password memakai kata terakhir nama.</p>
            <fieldset className="role-grid"><legend className="sr-only">Pilih peran akun</legend>
              ${roleOrder.map(key => {
                const r = ROLE_META[key];
                const selected = s.loginRole === key;
                return html`<label key=${key} className=${'role-option' + (selected ? ' selected' : '')}>
                  <input type="radio" name="login-role" value=${key} checked=${selected} onChange=${() => selectRole(key)} />
                  <span className="role-body">
                    <span className="role-head">
                      <span className="role-name"><${Icon} name=${roleIcons[key]} cls="ic-sm" /> ${r.label}</span>
                    </span>
                    <span className="role-format">${roleFormat[key]}</span>
                    <span className="role-desc">${r.scope}</span>
                  </span>
                </label>`;
              })}
            </fieldset>
            <form className="login-form" noValidate onSubmit=${e => { e.preventDefault(); onSubmitLogin(); }}>
              <div className="field"><label htmlFor="login-user">${userLabel}</label>
                <input id="login-user" className="input" type="text" inputMode=${s.loginRole === 'admin' ? 'text' : 'numeric'} autoComplete="username" autoCapitalize="none" spellCheck="false" placeholder=${userPlaceholder} value=${s.loginUser} onInput=${e => patch({ loginUser: e.target.value, loginError: '' })} /></div>
              <div className="field"><label htmlFor="login-pass">Password</label>
                <input id="login-pass" className="input" type="password" autoComplete="current-password" placeholder=${passPlaceholder} value=${s.loginPass} onInput=${e => patch({ loginPass: e.target.value, loginError: '' })} /></div>
              ${s.loginError ? html`<p className="login-error" role="alert">${s.loginError}</p>` : ''}
              <div className="login-actions">
                <button type="submit" className="btn btn-accent" disabled=${s.loginBusy}><${Icon} name="lock" />${s.loginBusy ? 'Memeriksa...' : 'Masuk'}</button>
                <span className="login-hint">${s.apiOnline
                  ? 'Akun diverifikasi API lokal. Data akun demo hanya untuk prototipe, bukan autentikasi produksi.'
                  : 'API lokal belum terhubung: login offline memakai akun tersimpan di browser (localStorage).'}</span>
              </div>
            </form>
          </div>
          </div></div>
        </section></${React.Fragment}>`;
      }

      function KpiTile(p) {
        const share = p.total && p.target !== 'all' ? Math.round(p.value / p.total * 100) + '%' : '';
        return html`<button type="button" className=${'kpi-tile tone-' + p.tone} onClick=${() => p.onClick(p.target)} aria-pressed=${String(p.active)}>
          <div className="kpi-top">
            <span className="kpi-num tabular">${p.value}</span>
            ${share ? html`<span className="kpi-pct tabular">${share}</span>` : ''}
          </div>
          <span className="kpi-label">${p.label}</span>
        </button>`;
      }

      function Dashboard({ s, isGuru, patch, onFilterStatus, onClearFilters, onExportCsv, onClassTab, onOpenNote }) {
        const sum = summary(s.students);
        const rows = filteredStudents(s);
        const grades = perGrade(s.students);
        const localCount = { hadir: 0, terlambat: 0, izin: 0, belum: 0 };
        rows.forEach(function (r) { localCount[r.status] += 1; });
        const shown = isGuru
          ? { total: rows.length, count: localCount }
          : { total: sum.total, count: sum.count };

        const segments = [
          { label: 'Hadir Tepat Waktu', value: sum.count.hadir, color: '#0F6A3C' },
          { label: 'Terlambat', value: sum.count.terlambat, color: '#B77400' },
          { label: 'Izin/Sakit', value: sum.count.izin, color: '#144E87' },
          { label: 'Belum Absen', value: sum.count.belum, color: '#64748B' }
        ];
        const radius = 56, circumference = 2 * Math.PI * radius;
        let offset = 0;
        const arcs = segments.map(function (seg) {
          const length = sum.total ? seg.value / sum.total * circumference : 0;
          const arc = html`<circle key=${seg.label} cx="76" cy="76" r=${radius} fill="none" stroke=${seg.color} strokeWidth="20" strokeDasharray=${length + ' ' + (circumference - length)} strokeDashoffset=${-offset} transform="rotate(-90 76 76)" />`;
          offset += length;
          return arc;
        });

        const bars = grades.map(function (g) {
          const pct = g.total ? Math.round(g.present / g.total * 100) : 0;
          return html`<div key=${g.grade} className="bar-row"><span className="bar-name">Kelas ${g.grade}</span>
            <div className="bar-track" role="img" aria-label=${'Kelas ' + g.grade + ': ' + g.present + ' dari ' + g.total + ' siswa sudah hadir'}><div className="bar-fill" style=${{ width: pct + '%' }}></div></div>
            <span className="bar-val tabular">${g.present}/${g.total}</span></div>`;
        });

        const statusOptions = [['all', 'Semua status'], ['hadir', 'Hadir'], ['terlambat', 'Terlambat'], ['izin', 'Izin/Sakit'], ['belum', 'Belum Absen']];
        const head = isGuru
          ? html`<th>Nama Siswa</th><th>NISN</th><th>Kelas</th><th>Waktu Tap</th><th>Status</th><th>Surat Sakit</th>`
          : html`<th>Nama Siswa</th><th>NISN</th><th>Kelas</th><th>UID Kartu RFID</th><th>Waktu Tap</th><th>Status</th><th>WA Ortu</th>`;

        const tableBody = rows.length > 0
          ? html`<div className="table-wrap"><table className="rekap"><thead><tr>${head}</tr></thead><tbody>
              ${rows.map(st => html`<tr key=${st.id}>
                <td className="name">${st.name}</td><td className="mono" style=${{ fontSize: '12px' }}>${st.nisn}</td><td className="tabular">${st.grade}</td>
                ${isGuru ? '' : html`<td className="mono" style=${{ fontSize: '12px' }}>${st.uid}</td>`}
                <td className="mono tabular" style=${{ fontSize: '12px' }}>${st.time ? st.time + ' WITA' : '-'}</td>
                <td><${StatusBadge} status=${st.status} /></td>
                ${isGuru
                  ? html`<td>${st.status === 'izin' && st.note ? html`<button type="button" className="btn btn-outline btn-sm" onClick=${() => onOpenNote(st.id)}><${Icon} name="note" cls="ic-sm" />Buka surat</button>` : '-'}</td>`
                  : html`<td><${WaBadge} sent=${st.waStatus === 'terkirim'} /></td>`}
              </tr>`)}
            </tbody></table></div>
            <ul className="mobile-list">
              ${rows.map(st => html`<li key=${st.id}>
                <div className="mobile-row-top"><div style=${{ minWidth: 0 }}><p className="mobile-name">${st.name}</p>
                  <p className="mobile-meta">Kelas ${st.grade} · NISN <span className="mono">${st.nisn}</span></p></div><${StatusBadge} status=${st.status} /></div>
                <div className="mobile-row-bottom"><span className="mono">${st.time ? st.time + ' WITA' : 'Belum ada tap'}</span>
                  ${isGuru
                    ? (st.status === 'izin' && st.note ? html`<button type="button" className="btn btn-outline btn-sm" onClick=${() => onOpenNote(st.id)}><${Icon} name="note" cls="ic-sm" />Buka surat</button>` : '')
                    : html`<span className="mono">${st.uid}</span><${WaBadge} sent=${st.waStatus === 'terkirim'} />`}
                </div>
              </li>`)}
            </ul>`
          : html`<div className="empty-state"><${Icon} name="search" /><strong>Tidak ada siswa yang cocok dengan filter ini</strong>
              <p>Ubah kata kunci pencarian atau hapus filter kelas dan status untuk melihat semua siswa.</p>
              <button type="button" className="btn btn-primary" style=${{ marginTop: '14px' }} onClick=${onClearFilters}>Hapus semua filter</button></div>`;

        return html`<div className="wrap"><div className="view">
          <div className="view-head">
            <div><h1>${isGuru ? 'Rincian Kehadiran per Kelas' : 'Dashboard Absensi Real-Time'}</h1>
              <p>${isGuru ? 'Pilih kelas untuk memantau kehadiran dan membuka surat izin siswa.' : 'Angka berubah langsung saat kartu siswa di-tap di simulator IoT.'}</p></div>
            ${isGuru ? '' : html`<div className="view-head-actions"><button type="button" className="btn btn-primary" onClick=${onExportCsv}><${Icon} name="download" cls="ic-sm" />Export CSV</button></div>`}
          </div>

          ${isGuru ? html`<section className="panel" aria-labelledby="kelas-heading">
            <h2 id="kelas-heading">Pilih Kelas</h2>
            <div className="chip-row">${['all', 1, 2, 3, 4, 5, 6].map(g => {
              const label = g === 'all' ? 'Semua' : 'Kelas ' + g;
              const count = g === 'all' ? s.students.length : s.students.filter(st => st.grade === g).length;
              return html`<button key=${String(g)} type="button" className="chip-btn" onClick=${() => onClassTab(String(g))} aria-pressed=${String(s.filterGrade === String(g))}>${label} (${count})</button>`;
            })}</div>
          </section>` : ''}

          <section aria-labelledby="ringkasan-heading">
            <div className="section-head"><h2 id="ringkasan-heading">${isGuru ? 'Ringkasan Kelas Terpilih' : 'Ringkasan Hari Ini'}</h2>
              <p>Klik salah satu angka untuk menyaring tabel di bawah</p></div>
            <div className="kpi-strip">
              <${KpiTile} tone="baseline" value=${shown.total} total=${shown.total} label="Total Siswa" target="all" active=${s.filterStatus === 'all'} onClick=${onFilterStatus} />
              <${KpiTile} tone="hadir" value=${shown.count.hadir} total=${shown.total} label="Hadir Tepat Waktu" target="hadir" active=${s.filterStatus === 'hadir'} onClick=${onFilterStatus} />
              <${KpiTile} tone="terlambat" value=${shown.count.terlambat} total=${shown.total} label="Terlambat" target="terlambat" active=${s.filterStatus === 'terlambat'} onClick=${onFilterStatus} />
              <${KpiTile} tone="izin" value=${shown.count.izin} total=${shown.total} label="Izin / Sakit" target="izin" active=${s.filterStatus === 'izin'} onClick=${onFilterStatus} />
              <${KpiTile} tone="belum" value=${shown.count.belum} total=${shown.total} label="Belum Absen" target="belum" active=${s.filterStatus === 'belum'} onClick=${onFilterStatus} />
            </div>
          </section>

          ${isGuru ? html`<section className="panel" aria-labelledby="grafik-heading">
            <h2 id="grafik-heading">Berapa siswa yang sudah hadir per kelas?</h2>
            <p className="panel-sub" style=${{ marginTop: '4px' }}>Hadir tepat waktu dan terlambat dihitung sebagai sudah hadir</p>
            <div className="bars">${bars}</div>
          </section>` : html`<section className="panel charts-grid" aria-labelledby="grafik-heading">
            <div><h2 id="grafik-heading">Bagaimana komposisi status hari ini?</h2>
              <div className="donut-row">
                <svg width="148" height="148" viewBox="0 0 152 152" role="img" aria-label=${'Kehadiran ' + sum.rate + ' persen dari ' + sum.total + ' siswa'}>
                  <circle cx="76" cy="76" r="56" fill="none" stroke="#EDF2F6" strokeWidth="20"></circle>${arcs}
                  <text x="76" y="72" textAnchor="middle" fill="#12395C" fontSize="27" fontWeight="700" fontFamily="inherit">${sum.rate}%</text>
                  <text x="76" y="91" textAnchor="middle" fill="#5B6B7D" fontSize="11" fontWeight="600" fontFamily="inherit">sudah hadir</text>
                </svg>
                <ul className="legend">${segments.map(seg => html`<li key=${seg.label}><span className="legend-name"><span className="legend-sq" style=${{ background: seg.color }} aria-hidden="true"></span>${seg.label}</span><span className="legend-val tabular">${seg.value}</span></li>`)}</ul>
              </div>
            </div>
            <div className="charts-right"><h2>Berapa siswa yang sudah hadir per kelas?</h2>
              <p className="panel-sub" style=${{ marginTop: '4px' }}>Hadir tepat waktu dan terlambat dihitung sebagai sudah hadir</p>
              <div className="bars">${bars}</div>
            </div>
          </section>`}

          <section className="panel" aria-labelledby="tabel-heading">
            <div className="section-head" style=${{ marginBottom: 0 }}><h2 id="tabel-heading">${isGuru ? 'Tabel Rincian Kelas' : 'Tabel Rekap Absensi'}</h2><p className="tabular">Menampilkan ${rows.length} dari ${s.students.length} siswa</p></div>
            <div className=${'filters' + (isGuru ? ' filters-guru' : '')}>
              <div className="field"><label htmlFor="cari-siswa">Cari nama, NISN${isGuru ? '' : ', atau UID'}</label>
                <div className="search-wrap"><${Icon} name="search" />
                  <input id="cari-siswa" className="input" type="search" value=${s.search} onInput=${e => patch({ search: e.target.value })} placeholder=${isGuru ? 'Contoh: Aisyah atau 0078123456' : 'Contoh: Aisyah atau E2:80:11:60'} /></div></div>
              ${isGuru ? '' : html`<div className="field"><label htmlFor="filter-kelas">Kelas</label>
                <select id="filter-kelas" className="select" value=${s.filterGrade} onChange=${e => patch({ filterGrade: e.target.value })}>
                  <option value="all">Semua kelas</option>
                  ${[1, 2, 3, 4, 5, 6].map(g => html`<option key=${g} value=${String(g)}>Kelas ${g}</option>`)}
                </select></div>`}
              <div className="field"><label htmlFor="filter-status">Status kehadiran</label>
                <select id="filter-status" className="select" value=${s.filterStatus} onChange=${e => patch({ filterStatus: e.target.value })}>
                  ${statusOptions.map(o => html`<option key=${o[0]} value=${o[0]}>${o[1]}</option>`)}
                </select></div>
              <div>${hasFilter(s)
                ? html`<button type="button" className="btn btn-outline" style=${{ width: '100%' }} onClick=${onClearFilters}>Hapus filter</button>`
                : html`<p className="filter-hint">${isGuru ? 'Gunakan pilihan kelas di atas.' : 'Ekspor mengikuti filter aktif.'}</p>`}</div>
            </div>
            ${tableBody}
          </section>
        </div></div>`;
      }

      function LedLamp(p) {
        const onClass = p.tone === 'green'
          ? 'lamp-green-on'
          : p.tone === 'amber'
            ? 'lamp-amber-on'
            : p.tone === 'blue'
              ? 'lamp-blue-on'
              : 'lamp-standby-on';
        const offClass = p.tone === 'green'
          ? 'lamp-green-off'
          : p.tone === 'amber'
            ? 'lamp-amber-off'
            : p.tone === 'blue'
              ? 'lamp-blue-off'
              : 'lamp-standby';
        return html`<span className=${'lamp' + (p.active ? ' on' : '')}><span className=${'lamp-dot ' + (p.active ? onClass : offClass)} aria-hidden="true"></span>${p.label}</span>`;
      }

      function Simulator({ s, patch, onTap, onToggleSound, onMode, onScheduleField, onSaveSchedule, onResetSchedule }) {
        const r = s.reader;
        const ledState = r ? r.status : 'standby';
        const ledLabel = r
          ? (r.status === 'hadir'
            ? 'Hijau, tap berhasil tepat waktu'
            : r.status === 'pulang'
              ? 'Biru, tap pulang tercatat'
              : 'Kuning, tap terlambat')
          : 'Standby, menunggu kartu';
        const lcd = r
          ? html`<div className="lcd-top"><span className="lcd-kicker">${r.status === 'pulang' ? 'Tap pulang terbaca' : 'Kartu terbaca'}</span><span className="lcd-time mono">${r.time} WITA</span></div>
              <p className="lcd-name">${r.name}</p>
              <div className="lcd-bottom"><span>Kelas ${classLabel(r)} · <span className="mono">${r.uid}</span></span>
                <span className=${'lcd-tag ' + r.status}>${STATUS_META[r.status].detail}</span></div>`
          : html`<div className="lcd-idle"><strong>Siap membaca kartu</strong><span>Pilih kartu pelajar virtual di bawah untuk memulai tap.</span></div>`;

        const schedule = scheduleOrDefault(s);
        const draft = s.scheduleDraft || schedule;
        const draftMasuk = draft.jamMasuk || '';
        const draftPulang = draft.jamPulang || '';
        const normDraftMasuk = normalizeTime(draftMasuk);
        const normDraftPulang = normalizeTime(draftPulang);
        const scheduleDirty = normDraftMasuk !== schedule.jamMasuk || normDraftPulang !== schedule.jamPulang;
        const isDefaultSchedule = schedule.jamMasuk === DEFAULT_JADWAL.jamMasuk && schedule.jamPulang === DEFAULT_JADWAL.jamPulang;
        const invertedSchedule = Boolean(normDraftMasuk && normDraftPulang && clockToMinutes(normDraftPulang) <= clockToMinutes(normDraftMasuk));
        const errorMasuk = Boolean(s.scheduleError && s.scheduleError.indexOf('masuk') !== -1);
        const errorPulang = Boolean(s.scheduleError && s.scheduleError.indexOf('pulang') !== -1);
        const lateModeDesc = clockToMinutes(schedule.jamPulang) > clockToMinutes(schedule.jamMasuk)
          ? 'Setelah ' + schedule.jamMasuk + ' s.d. ' + schedule.jamPulang + ' WITA, LED kuning'
          : 'Setelah ' + schedule.jamMasuk + ' WITA, LED kuning';

        const simFilter = s.simFilter || 'all';
        const simGrade = s.simGrade || 'all';
        const simSection = s.simSection || 'all';
        const gradeSections = simGrade === 'all' ? [] : sectionsForGrade(s.students, simGrade);
        const effectiveSection = gradeSections.includes(simSection) ? simSection : 'all';

        const classSummary = [1, 2, 3, 4, 5, 6].map(function (grade) {
          const rows = s.students.filter(function (st) {
            return st.grade === grade && (simGrade !== String(grade) || effectiveSection === 'all' || st.section === effectiveSection);
          });
          const count = { hadir: 0, terlambat: 0, izin: 0, belum: 0 };
          rows.forEach(function (st) { if (count[st.status] !== undefined) count[st.status] += 1; });
          const allGradeRows = s.students.filter(function (st) { return st.grade === grade; });
          return { grade: grade, total: rows.length, allTotal: allGradeRows.length, count: count };
        });

        const scopedByGrade = s.students.filter(function (st) {
          const matchGrade = simGrade === 'all' || String(st.grade) === simGrade;
          const matchSection = simGrade === 'all' || effectiveSection === 'all' || st.section === effectiveSection;
          return matchGrade && matchSection;
        });
        const cards = scopedByGrade.filter(function (st) { return simFilter === 'all' || st.status === simFilter; });
        const simChips = [
          ['all', 'Semua status', scopedByGrade.length],
          ['belum', 'Belum Absen', scopedByGrade.filter(st => st.status === 'belum').length],
          ['hadir', 'Hadir', scopedByGrade.filter(st => st.status === 'hadir').length],
          ['terlambat', 'Terlambat', scopedByGrade.filter(st => st.status === 'terlambat').length],
          ['izin', 'Izin/Sakit', scopedByGrade.filter(st => st.status === 'izin').length]
        ];
        const classGroups = classSummary
          .filter(function (c) { return simGrade === 'all' || String(c.grade) === simGrade; })
          .map(function (c) {
            const rows = cards
              .filter(function (st) { return st.grade === c.grade; })
              .sort(function (a, b) { return String(a.section || '').localeCompare(String(b.section || '')); });
            return { info: c, rows: rows };
          })
          .filter(function (group) { return group.rows.length > 0; });

        const formatCardStatus = st => {
          const base = st.status === 'belum'
            ? 'Belum absen'
            : (st.time ? STATUS_META[st.status].label + ' ' + st.time : STATUS_META[st.status].label);
          return st.checkoutTime ? base + ' · Pulang ' + st.checkoutTime : base;
        };

        const waBody = s.messages.length === 0
          ? html`<div className="wa-empty"><${Icon} name="chat" /><strong>Belum ada notifikasi</strong>
              <p>Tap salah satu kartu siswa untuk melihat pesan otomatis ke orang tua atau wali.</p></div>`
          : html`<div className="wa-messages" aria-live="polite">${s.messages.map(m => html`<div key=${m.id} className="wa-msg"><div className="wa-msg-inner">
              <p className="wa-recipient">Kepada: ${m.parent} (${m.wa})</p>
              <div className="wa-bubble">${m.text}</div>
              <p className="wa-time">${m.time} WITA <span><${Icon} name="check" cls="ic-sm" />Terkirim</span></p>
            </div></div>`)}</div><div id="chat-end"></div>`;

        const logBody = s.logs.length === 0
          ? html`<p className="note-box">Belum ada aktivitas tap pada sesi ini. Tap kartu siswa untuk mencatat log.</p>`
          : html`<ul className="log-list">${s.logs.map(l => html`<li key=${l.id} className="log-item"><div>
              <p className="log-name">${l.name}</p><p className="log-meta">Kelas ${classLabel(l)} · <span className="mono">${l.uid}</span></p>
              <p className="log-meta">WA: ${l.parent}</p></div>
              <div className="log-right"><${StatusBadge} status=${l.status} /><p className="log-time mono">${l.time} WITA</p></div></li>`)}</ul>`;

        return html`<div className="wrap"><div className="view">
          <div className="view-head">
            <div><h1>Simulator Alat IoT & Notifikasi WA Ortu</h1>
              <p>Atur jam masuk dan jam pulang, lalu klik kartu siswa untuk mensimulasikan tap di gerbang. Pesan WhatsApp hanya pratinjau lokal.</p></div>
            <div className="view-head-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick=${onToggleSound} aria-pressed=${String(s.soundOn)}>
                <${Icon} name=${s.soundOn ? 'volume' : 'mute'} cls="ic-sm" />Suara beep: ${s.soundOn ? 'Aktif' : 'Nonaktif'}</button>
            </div>
          </div>

          <section className="panel schedule-panel" aria-labelledby="schedule-heading">
            <div className="schedule-copy">
              <div className="schedule-title-row">
                <h2 id="schedule-heading"><${Icon} name="clock" cls="ic-sm" />Jadwal Masuk & Pulang</h2>
                <span className="schedule-active-pill tabular">${schedule.jamMasuk} - ${schedule.jamPulang} WITA</span>
              </div>
              ${s.scheduleError
                ? html`<p id="sim-jadwal-error" className="schedule-feedback is-error" role="alert">${s.scheduleError}</p>`
                : s.scheduleSuccess
                  ? html`<p className="schedule-feedback is-ok" role="status">${s.scheduleSuccess}</p>`
                  : invertedSchedule
                    ? html`<p className="schedule-hint" role="status">Jam pulang sama atau lebih awal dari jam masuk (tetap diizinkan untuk jadwal khusus).</p>`
                    : html`<p className="panel-sub" id="sim-jadwal-hint">${scheduleDirty
                      ? 'Ada perubahan belum disimpan. Klik Simpan jadwal untuk menerapkan.'
                      : 'Atur bebas format 24 jam (HH:MM) untuk simulasi masuk, terlambat, dan pulang.'}</p>`}
            </div>
            <form className="schedule-form" noValidate onSubmit=${e => { e.preventDefault(); onSaveSchedule(); }}>
              <div className="schedule-inputs">
                <div className="schedule-field">
                  <label htmlFor="sim-jam-masuk">Jam masuk</label>
                  <div className="time-control">
                    <input id="sim-jam-masuk" className="input mono time-input" type="text" inputMode="numeric" autoComplete="off" spellCheck="false" maxLength="5" placeholder="07:15" value=${draftMasuk} disabled=${s.scheduleBusy} onInput=${e => onScheduleField('jamMasuk', e.target.value)} aria-invalid=${String(errorMasuk)} aria-describedby=${'sim-jadwal-hint' + (s.scheduleError ? ' sim-jadwal-error' : '')} />
                    <span className="time-unit" aria-hidden="true">WITA</span>
                  </div>
                </div>
                <span className="schedule-sep" aria-hidden="true">s.d.</span>
                <div className="schedule-field">
                  <label htmlFor="sim-jam-pulang">Jam pulang</label>
                  <div className="time-control">
                    <input id="sim-jam-pulang" className="input mono time-input" type="text" inputMode="numeric" autoComplete="off" spellCheck="false" maxLength="5" placeholder="12:00" value=${draftPulang} disabled=${s.scheduleBusy} onInput=${e => onScheduleField('jamPulang', e.target.value)} aria-invalid=${String(errorPulang)} aria-describedby=${'sim-jadwal-hint' + (s.scheduleError ? ' sim-jadwal-error' : '')} />
                    <span className="time-unit" aria-hidden="true">WITA</span>
                  </div>
                </div>
              </div>
              <div className="schedule-actions">
                <button type="submit" className="btn btn-primary schedule-save" disabled=${s.scheduleBusy}>
                  <${Icon} name="check" cls="ic-sm" />${s.scheduleBusy ? 'Menyimpan...' : 'Simpan jadwal'}</button>
                <button type="button" className="btn btn-outline btn-sm" disabled=${s.scheduleBusy || (isDefaultSchedule && !scheduleDirty)} onClick=${onResetSchedule} title="Kembalikan ke jadwal default 07:15 dan 12:00" aria-label="Kembalikan jadwal ke Default 07:15 dan 12:00">
                  Default</button>
              </div>
            </form>
          </section>

          <div className="sim-grid">
            <div className="stack">
              <section className="panel reader-panel" aria-labelledby="reader-heading">
                <div className="panel-head">
                  <h2 id="reader-heading">Terminal Reader RFID Gerbang</h2>
                  <span className="reader-schedule tabular">Batas ${schedule.jamMasuk} · Pulang ${schedule.jamPulang} WITA</span>
                </div>
                <div className=${s.flashKey > 0 ? 'tap-flash' : ''} key=${'flash-' + s.flashKey}>
                  <div className="device-housing" data-dark-surface="">
                    <div className="device-top"><span className="device-brand"><${Icon} name="wifi" cls="ic-sm" />SDN 033 RFID READER</span>
                      <div className="led-row" aria-live="polite">
                        <${LedLamp} active=${ledState === 'standby'} tone="slate" label="Standby" />
                        <${LedLamp} active=${ledState === 'hadir'} tone="green" label="Berhasil" />
                        <${LedLamp} active=${ledState === 'terlambat'} tone="amber" label="Terlambat" />
                        <${LedLamp} active=${ledState === 'pulang'} tone="blue" label="Pulang" />
                      </div>
                    </div>
                    <div className="lcd">${lcd}</div>
                    <div className="tap-pad"><${Icon} name="waves" /><span>Area Tap Kartu ID / RFID</span></div>
                    <p className="device-foot" aria-live="polite">Indikator: ${ledLabel}</p>
                  </div>
                </div>
                <fieldset className="mode-grid mode-grid-3" style=${{ marginTop: '14px' }}><legend className="sr-only">Pilih mode waktu simulasi</legend>
                  <label className=${'mode-label mode-ontime' + (s.mode === 'ontime' ? ' selected' : '')}>
                    <input type="radio" name="mode-waktu" value="ontime" checked=${s.mode === 'ontime'} onChange=${() => onMode('ontime')} />
                    <span><span className="mode-title"><span className="mode-dot dot-hadir" aria-hidden="true"></span>Tepat Waktu</span><span className="mode-desc">Sebelum ${schedule.jamMasuk} WITA</span></span></label>
                  <label className=${'mode-label mode-late' + (s.mode === 'late' ? ' selected' : '')}>
                    <input type="radio" name="mode-waktu" value="late" checked=${s.mode === 'late'} onChange=${() => onMode('late')} />
                    <span><span className="mode-title"><span className="mode-dot dot-terlambat" aria-hidden="true"></span>Terlambat</span><span className="mode-desc">${lateModeDesc.replace(', LED kuning', '')}</span></span></label>
                  <label className=${'mode-label mode-pulang' + (s.mode === 'pulang' ? ' selected' : '')}>
                    <input type="radio" name="mode-waktu" value="pulang" checked=${s.mode === 'pulang'} onChange=${() => onMode('pulang')} />
                    <span><span className="mode-title"><span className="mode-dot dot-pulang" aria-hidden="true"></span>Tap Pulang</span><span className="mode-desc">Sekitar ${schedule.jamPulang} WITA</span></span></label>
                </fieldset>
              </section>

              <section className="panel" aria-labelledby="kartu-heading">
                <div className="panel-head"><h2 id="kartu-heading">Kartu ID Siswa Virtual</h2><p className="panel-sub tabular" aria-live="polite">${cards.length} dari ${s.students.length} kartu</p></div>

                <div className="sim-filter-block">
                  <span className="sim-filter-label" id="sim-kelas-label">Tingkat kelas</span>
                  <div className="grade-tabs" role="group" aria-labelledby="sim-kelas-label">
                    <button type="button" className="grade-tab" onClick=${() => patch({ simGrade: 'all', simSection: 'all' })} aria-pressed=${String(simGrade === 'all')}>
                      <span>Semua</span><span className="grade-tab-count tabular">${s.students.length}</span>
                    </button>
                    ${classSummary.map(c => html`<button key=${c.grade} type="button" className="grade-tab" onClick=${() => patch({ simGrade: String(c.grade), simSection: 'all' })} aria-pressed=${String(simGrade === String(c.grade))}>
                      <span>Kelas ${c.grade}</span><span className="grade-tab-count tabular">${c.allTotal}</span>
                    </button>`)}
                  </div>
                </div>

                ${simGrade !== 'all' ? html`<div className="section-strip">
                  <span className="section-strip-label" id="sim-rombel-label">Pembagian kelas ${simGrade}:</span>
                  <div className="section-strip-btns" role="group" aria-labelledby="sim-rombel-label">
                    <button type="button" className="chip-btn chip-btn-sub" onClick=${() => patch({ simSection: 'all' })} aria-pressed=${String(effectiveSection === 'all')}>Semua (${s.students.filter(st => String(st.grade) === simGrade).length})</button>
                    ${gradeSections.map(sec => {
                      const secCount = s.students.filter(st => String(st.grade) === simGrade && st.section === sec).length;
                      return html`<button key=${sec} type="button" className="chip-btn chip-btn-sub" onClick=${() => patch({ simSection: sec })} aria-pressed=${String(effectiveSection === sec)}>${simGrade}${sec} (${secCount})</button>`;
                    })}
                  </div>
                </div>` : html`<p className="sim-filter-helper">Pilih salah satu kelas (1 sampai 6) untuk memfilter pembagian kelas seperti 2A, 2B, atau 2C.</p>`}

                <div className="sim-filter-block sim-filter-divider">
                  <span className="sim-filter-label" id="sim-status-label">Status kehadiran</span>
                  <div className="chip-row sim-chip-row" role="group" aria-labelledby="sim-status-label">
                    ${simChips.map(c => html`<button key=${c[0]} type="button" className=${'chip-btn status-chip status-chip-' + c[0]} onClick=${() => patch({ simFilter: c[0] })} aria-pressed=${String(simFilter === c[0])}>
                      ${c[0] !== 'all' ? html`<span className="status-chip-dot" aria-hidden="true"></span>` : ''}
                      <span>${c[1]}</span>
                      <span className="chip-count tabular">${c[2]}</span>
                    </button>`)}
                  </div>
                </div>

                ${cards.length === 0
                  ? html`<div className="empty-state"><${Icon} name="card" /><strong>Tidak ada siswa pada filter ini</strong>
                      <p>Pilih kelas, pembagian kelas, atau status lain, atau tampilkan semua kartu siswa.</p>
                      <button type="button" className="btn btn-outline btn-sm" style=${{ marginTop: '12px' }} onClick=${() => patch({ simFilter: 'all', simGrade: 'all', simSection: 'all' })}>Tampilkan semua</button></div>`
                  : html`<div className="class-groups">${classGroups.map(group => html`
                      <section key=${group.info.grade} className="class-group" aria-labelledby=${'sim-kelas-' + group.info.grade + '-heading'}>
                        <div className="class-group-head">
                          <div className="class-group-main">
                            <div className="class-group-title">
                              <h3 id=${'sim-kelas-' + group.info.grade + '-heading'}>Kelas ${group.info.grade}${effectiveSection !== 'all' ? effectiveSection : ''}</h3>
                              <span className="class-total tabular">${group.info.total} siswa</span>
                            </div>
                            <p className="class-breakdown" aria-label=${'Pembagian Kelas ' + group.info.grade + ': hadir ' + group.info.count.hadir + ', terlambat ' + group.info.count.terlambat + ', izin atau sakit ' + group.info.count.izin + ', belum absen ' + group.info.count.belum}>
                              <span className="cb cb-hadir">Hadir <strong className="tabular">${group.info.count.hadir}</strong></span>
                              <span className="cb cb-terlambat">Terlambat <strong className="tabular">${group.info.count.terlambat}</strong></span>
                              <span className="cb cb-izin">Izin <strong className="tabular">${group.info.count.izin}</strong></span>
                              <span className="cb cb-belum">Belum <strong className="tabular">${group.info.count.belum}</strong></span>
                            </p>
                          </div>
                          <${SegmentedBar} count=${group.info.count} total=${group.info.total} />
                        </div>
                        <div className="cards-grid">${group.rows.map(st => html`<button key=${st.id} type="button" className=${'id-card st-' + st.status} onClick=${() => onTap(st.id)}>
                          <span className="id-card-top">
                            <span className="id-card-badges">
                              <span className="id-class-tag">${classLabel(st)}</span>
                              <span className="id-school">SDN 033</span>
                            </span>
                            <${Icon} name="waves" />
                          </span>
                          <span className="id-card-body">
                            <span className="id-name">${st.name}</span>
                            <span className="id-status-line">
                              <span className=${'id-status-pill st-' + st.status}><span className="sq" aria-hidden="true"></span>${STATUS_META[st.status].label}</span>
                              ${st.time ? html`<span className="id-time mono">${st.time}</span>` : ''}
                            </span>
                            ${st.checkoutTime ? html`<span className="id-checkout mono">Pulang ${st.checkoutTime} WITA</span>` : ''}
                          </span>
                          <span className="id-card-foot"><span className="id-uid mono">${st.uid}</span>
                            <span className="id-tap"><${Icon} name="tap" />Tap</span></span>
                        </button>`)}</div>
                      </section>`)}</div>`}
              </section>
            </div>

            <div className="stack sim-side">
              <section className="wa-panel" aria-labelledby="wa-heading">
                <div className="wa-head">
                  <${Icon} name="chat" />
                  <div className="wa-head-copy"><strong id="wa-heading">WhatsApp Orang Tua</strong><span>Pratinjau otomatis, bukan pengiriman sungguhan</span></div>
                  ${s.messages.length > 0 ? html`<span className="wa-count tabular">${s.messages.length}</span>` : ''}
                </div>
                <div className="wa-body">${waBody}</div>
              </section>
              <section className="panel log-panel" aria-labelledby="log-heading">
                <div className="panel-head">
                  <h2 id="log-heading">Log Aktivitas Terbaru</h2>
                  <span className="panel-sub tabular">${s.logs.length} tap</span>
                </div>
                ${logBody}
              </section>
            </div>
          </div>
        </div></div>`;
      }

      function Sakit({ s, patch, onToggleNote, onCreateNote }) {
        const notes = s.students.filter(st => st.status === 'izin' && st.note && (s.noteGrade === 'all' || String(st.grade) === s.noteGrade));
        const body = notes.length === 0
          ? html`<div className="empty-state"><${Icon} name="note" /><strong>Tidak ada surat sakit pada kelas ini</strong>
              <p>Pilih kelas lain atau tampilkan semua kelas untuk melihat daftar surat.</p></div>`
          : html`<div className="note-list">${notes.map(st => {
              const open = Boolean(s.openNotes[st.id]);
              return html`<article key=${st.id} className="note-item">
                <div className="note-top"><div><p className="note-name">${st.name}</p>
                  <p className="note-meta">Kelas ${st.grade} · NISN <span className="mono">${st.nisn}</span> · ${st.parent}</p></div>
                  <${StatusBadge} status="izin" /></div>
                <div className="note-facts">
                  <p>No. surat: <span className="mono">${st.note.no}</span> · Tanggal: ${st.note.date} · Dari: ${st.note.from}</p>
                  <p>Alasan: <strong>${st.note.reason}</strong></p>
                </div>
                <button type="button" className="btn btn-outline btn-sm" style=${{ marginTop: '12px' }} onClick=${() => onToggleNote(st.id)} aria-expanded=${String(open)}>
                  <${Icon} name="eye" cls="ic-sm" />${open ? 'Tutup isi surat' : 'Baca isi surat'}</button>
                ${open ? html`<div className="note-letter"><p className="note-letter-head">Contoh isi surat keterangan</p>${st.note.text}</div>` : ''}
              </article>`;
            })}</div>`;

        return html`<div className="wrap"><div className="view">
          <div className="view-head">
            <div><h1>Surat Sakit dan Izin Siswa</h1>
              <p>Daftar keterangan siswa berstatus Izin/Sakit. Pilih kelas, lalu buka isi surat untuk membacanya.</p></div>
            <div className="field view-head-filter"><label htmlFor="filter-kelas-surat">Filter kelas</label>
              <select id="filter-kelas-surat" className="select" value=${s.noteGrade} onChange=${e => patch({ noteGrade: e.target.value })}>
                <option value="all">Semua kelas</option>
                ${[1, 2, 3, 4, 5, 6].map(g => html`<option key=${g} value=${String(g)}>Kelas ${g}</option>`)}
              </select></div>
          </div>
          <section className="panel" aria-labelledby="tambah-surat-heading">
            <h2 id="tambah-surat-heading">Tambah Keterangan Izin/Sakit</h2>
            <p className="panel-sub" style=${{ marginTop: '4px' }}>${s.apiOnline
              ? 'Tersimpan melalui API server dan langsung mengubah status siswa menjadi Izin/Sakit.'
              : 'Mode offline: tersimpan di localStorage browser dan langsung mengubah status siswa menjadi Izin/Sakit.'}</p>
            <form className="filters note-form" noValidate onSubmit=${e => { e.preventDefault(); onCreateNote(); }}>
              <div className="field"><label htmlFor="surat-siswa">Siswa</label>
                <select id="surat-siswa" className="select" value=${String(s.noteStudentId)} onChange=${e => patch({ noteStudentId: Number(e.target.value), noteError: '', noteSuccess: '' })}>
                  ${s.students.map(st => html`<option key=${st.id} value=${String(st.id)}>${st.name} (Kelas ${st.grade})</option>`)}
                </select></div>
              <div className="field"><label htmlFor="surat-alasan">Alasan singkat</label>
                <input id="surat-alasan" className="input" type="text" maxLength="300" value=${s.noteReason} onInput=${e => patch({ noteReason: e.target.value, noteError: '', noteSuccess: '' })} placeholder="Contoh: Demam, istirahat di rumah" /></div>
              <div className="field"><label htmlFor="surat-pengirim">Nama orang tua/wali</label>
                <input id="surat-pengirim" className="input" type="text" maxLength="120" value=${s.noteFrom} onInput=${e => patch({ noteFrom: e.target.value, noteError: '', noteSuccess: '' })} placeholder="Diisi otomatis dari data siswa" /></div>
              <div className="note-form-actions"><button type="submit" className="btn btn-primary" disabled=${s.noteBusy}>${s.noteBusy ? 'Menyimpan...' : 'Simpan keterangan'}</button></div>
            </form>
            ${s.noteError ? html`<p className="login-error" role="alert" style=${{ marginTop: '12px' }}>${s.noteError}</p>` : ''}
            ${s.noteSuccess ? html`<p className="action-notice action-notice-ok" role="status" style=${{ marginTop: '12px' }}>${s.noteSuccess}</p>` : ''}
          </section>
          <section className="panel" aria-labelledby="daftar-surat-heading">
            <div className="section-head" style=${{ marginBottom: 0 }}><h2 id="daftar-surat-heading">Daftar Surat (${notes.length})</h2>
              <p>Contoh dokumen simulasi, bukan surat resmi sekolah</p></div>${body}
          </section>
        </div></div>`;
      }

      function Anak({ s }) {
        const st = s.students.filter(o => o.id === s.session.parentId)[0] || s.students[0];
        const msg = s.messages.filter(m => m.studentId === st.id).pop();
        const statuses = [['hadir', 'Hadir Tepat Waktu'], ['terlambat', 'Terlambat'], ['izin', 'Izin/Sakit'], ['belum', 'Belum Absen']];

        return html`<div className="wrap"><div className="view">
          <section data-dark-surface="" className="child-banner" aria-labelledby="anak-heading">
            <p className="child-banner-kicker">Statistik Kehadiran Anak · ${ROLE_META.ortu.label}</p>
            <h1 id="anak-heading">${st.name}</h1>
            <p className="child-banner-meta">Kelas ${st.grade} · NISN <span className="mono">${st.nisn}</span> · ${st.parent}</p>
            <div className="child-status-row">
              <${StatusBadge} status=${st.status} />
              <span className="child-big tabular">${st.time ? st.time + ' WITA' : 'Belum tap'}</span>
            </div>
          </section>
          <div className="child-grid">
            <section className="panel" aria-labelledby="rincian-anak-heading">
              <h2 id="rincian-anak-heading">Ringkasan Hari Ini</h2>
              <p className="panel-sub" style=${{ marginTop: '4px' }}>Hanya menampilkan data anak ini</p>
              <div className="note-facts" style=${{ marginTop: '12px' }}>
                <p>Notifikasi WA: <strong>${st.waStatus === 'terkirim' ? 'Terkirim ke ' + st.wa : 'Menunggu tap kartu'}</strong></p>
                ${st.status === 'izin' && st.note ? html`<p>Keterangan: <strong>${st.note.reason}</strong></p>` : ''}
              </div>
              <div style=${{ marginTop: '14px', borderTop: '1px solid var(--rule)' }}>${statuses.map(pair => html`<div key=${pair[0]} className="child-bar-row"><span>${pair[1]}</span><span className="child-bar-val tabular">${st.status === pair[0] ? '1' : '0'}</span></div>`)}</div>
            </section>
            <section className="panel" aria-labelledby="wa-anak-heading">
              <h2 id="wa-anak-heading">Pesan Notifikasi Anak</h2>
              ${msg ? html`<div className="wa-body" style=${{ marginTop: '12px', minHeight: 0, borderRadius: 'var(--radius-sm)', padding: '14px' }}><div className="wa-msg"><div className="wa-msg-inner">
                <p className="wa-recipient">Kepada: ${msg.parent} (${msg.wa})</p>
                <div className="wa-bubble">${msg.text}</div>
                <p className="wa-time">${msg.time} WITA <span><${Icon} name="check" cls="ic-sm" />Terkirim</span></p>
              </div></div></div>` : html`<p className="note-box" style=${{ marginTop: '12px' }}>Belum ada pesan notifikasi untuk anak ini pada sesi simulasi ini.</p>`}
              <p className="contact-note">Tampilan orang tua tidak menampilkan data siswa lain, rekap kelas, atau simulator. Seluruh data adalah simulasi.</p>
            </section>
          </div>
        </div></div>`;
      }

      function accountDisplayInfo(account) {
        if (account.role === 'admin') {
          return { label: ROLE_META.admin.label, name: ROLE_META.admin.user, identity: '', extra: 'Akses penuh', grade: null, section: '' };
        }
        if (account.role === 'guru') {
          const teacher = TEACHERS.find(function (t) { return t.id === account.teacherId; });
          return teacher
            ? { label: ROLE_META.guru.label, name: teacher.name, identity: teacher.nip, extra: 'Kelas ' + teacher.grade, grade: null, section: '' }
            : { label: ROLE_META.guru.label, name: '-', identity: '-', extra: '', grade: null, section: '' };
        }
        const student = INITIAL_STUDENTS.find(function (st) { return st.id === Number(account.studentId); });
        return student
          ? { label: ROLE_META.ortu.label, name: student.parent, identity: student.nisn, extra: 'Anak: ' + student.name + ' (Kelas ' + classLabel(student) + ')', grade: student.grade, section: student.section || '' }
          : { label: ROLE_META.ortu.label, name: '-', identity: '-', extra: '', grade: null, section: '' };
      }

      function Accounts({ s, patch, onDownloadTemplate, onImportCsv }) {
        const accounts = s.accounts || [];
        const roleFilter = s.accountRoleFilter || 'all';
        const gradeFilter = s.accountGradeFilter || 'all';
        const sectionFilter = s.accountSectionFilter || 'all';
        const allRows = accounts.map(function (account) {
          const info = accountDisplayInfo(account);
          return { key: account.role + '-' + (account.teacherId || account.studentId || 'admin'), account, info };
        });
        const roleCounts = { admin: 0, guru: 0, ortu: 0 };
        const gradeCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
        const parentRows = [];
        allRows.forEach(function (row) {
          if (Object.prototype.hasOwnProperty.call(roleCounts, row.account.role)) roleCounts[row.account.role] += 1;
          if (row.account.role === 'ortu') {
            parentRows.push(row);
            if (row.info.grade) gradeCounts[row.info.grade] = (gradeCounts[row.info.grade] || 0) + 1;
          }
        });
        const parentStudents = parentRows.map(function (row) { return row.info; }).filter(function (info) { return info.grade; });
        const gradeSections = roleFilter === 'ortu' && gradeFilter !== 'all'
          ? sectionsForGrade(parentStudents, gradeFilter)
          : [];
        const effectiveSection = gradeSections.includes(sectionFilter) ? sectionFilter : 'all';
        const rows = allRows.filter(function (row) {
          if (roleFilter !== 'all' && row.account.role !== roleFilter) return false;
          if (roleFilter === 'ortu' && gradeFilter !== 'all' && String(row.info.grade) !== gradeFilter) return false;
          if (roleFilter === 'ortu' && gradeFilter !== 'all' && effectiveSection !== 'all' && row.info.section !== effectiveSection) return false;
          return true;
        });
        const roleTabs = [
          ['all', 'Semua peran', allRows.length],
          ['admin', ROLE_META.admin.label, roleCounts.admin],
          ['guru', ROLE_META.guru.label, roleCounts.guru],
          ['ortu', ROLE_META.ortu.label, roleCounts.ortu]
        ];
        const gradeTabs = [['all', 'Semua kelas', roleCounts.ortu]].concat([1, 2, 3, 4, 5, 6].map(function (g) {
          return [String(g), 'Kelas ' + g, gradeCounts[g] || 0];
        }));
        const hasFilter = roleFilter !== 'all' || gradeFilter !== 'all' || effectiveSection !== 'all';
        const setRoleFilter = value => patch({ accountRoleFilter: value, accountGradeFilter: 'all', accountSectionFilter: 'all' });
        const setGradeFilter = value => patch({ accountGradeFilter: value, accountSectionFilter: 'all' });
        const clearFilters = () => patch({ accountRoleFilter: 'all', accountGradeFilter: 'all', accountSectionFilter: 'all' });
        const pickFile = e => {
          const input = e.target;
          const file = input.files && input.files[0];
          if (file) onImportCsv(file);
          input.value = '';
        };

        const accountsBody = rows.length ? html`
          <div className="table-wrap">
            <table className="rekap accounts-table">
              <thead><tr><th>Peran</th><th>Nama</th><th>NISN / NIP</th><th>Username</th><th>Password</th></tr></thead>
              <tbody>
                ${rows.map(row => html`<tr key=${row.key}>
                  <td>${row.info.label}</td>
                  <td className="name">${row.info.name}${row.info.extra ? html`<span className="accounts-sub">${row.info.extra}</span>` : ''}</td>
                  <td className="mono" style=${{ fontSize: '12px' }}>${row.info.identity || '-'}</td>
                  <td className="mono" style=${{ fontSize: '12px' }}>${row.account.username}</td>
                  <td className="mono" style=${{ fontSize: '12px' }}>${row.account.password}</td>
                </tr>`)}
              </tbody>
            </table>
          </div>
          <ul className="mobile-list accounts-mobile">
            ${rows.map(row => html`<li key=${row.key}>
              <div className="mobile-row-top">
                <div><p className="mobile-name">${row.info.name}</p>
                  <p className="mobile-meta">${row.info.label}${row.info.identity ? ' · ' + row.info.identity : ''}${row.info.extra ? ' · ' + row.info.extra : ''}</p></div>
              </div>
              <dl className="accounts-creds">
                <div><dt>Username</dt><dd className="mono">${row.account.username}</dd></div>
                <div><dt>Password</dt><dd className="mono">${row.account.password}</dd></div>
              </dl>
            </li>`)}
          </ul>` : html`<div className="empty-state"><${Icon} name="search" /><strong>Tidak ada akun pada filter ini</strong>
            <p>Pilih peran, kelas, atau pembagian kelas lain, atau tampilkan semua akun aktif.</p>
            <button type="button" className="btn btn-outline btn-sm" style=${{ marginTop: '12px' }} onClick=${clearFilters}>Tampilkan semua</button></div>`;

        return html`<div className="wrap"><div className="view">
          <div className="view-head">
            <div><h1>Akun Login Portal</h1>
              <p>Ubah username dan password akun admin, guru, dan orang tua melalui file CSV. Perubahan langsung berlaku untuk proses masuk berikutnya.</p></div>
            <div className="view-head-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick=${onDownloadTemplate}><${Icon} name="download" cls="ic-sm" />Unduh template CSV</button>
            </div>
          </div>

          <section className="panel accounts-import" aria-labelledby="accounts-import-heading">
            <h2 id="accounts-import-heading">Ubah Akun lewat CSV</h2>
            <p className="panel-sub" style=${{ marginTop: '4px' }}>Unduh template berisi ${accounts.length} akun aktif, ubah kolom username atau password, lalu unggah kembali. Baris yang tidak diubah tetap memakai data sebelumnya.</p>
            <ul className="accounts-rules">
              <li>Kolom wajib: <code>peran</code>, <code>username</code>, <code>password</code>.</li>
              <li>Kolom penunjuk akun: <code>nisn</code> untuk peran <code>ortu</code>, <code>nip</code> untuk peran <code>guru</code>; kosongkan untuk <code>admin</code>. Kolom <code>nama</code> hanya informasi.</li>
              <li>Username dan password tanpa spasi serta unik untuk setiap akun. Satu akun hanya boleh muncul satu kali.</li>
            </ul>
            <div className="field accounts-upload">
              <label htmlFor="akun-csv">Pilih file CSV akun</label>
              <div className=${'accounts-file-picker' + (s.accountsCsvBusy ? ' is-disabled' : '')}>
                <input id="akun-csv" className="accounts-file-input" type="file" accept=".csv,text/csv" disabled=${s.accountsCsvBusy} onChange=${pickFile} aria-describedby="akun-csv-hint" />
                <span className="accounts-file-btn" aria-hidden="true"><${Icon} name="upload" cls="ic-sm" />Pilih file CSV</span>
                <span className=${'accounts-file-name' + (s.accountsCsvFileName ? '' : ' is-empty')}>${s.accountsCsvFileName || 'Belum ada file dipilih'}</span>
              </div>
              <p id="akun-csv-hint" className="panel-sub" style=${{ marginTop: '6px' }}>Pemisah koma, titik koma, atau tab. Ukuran file maksimal 200 KB. File diperiksa otomatis setelah dipilih.</p>
            </div>
            ${s.accountsCsvBusy ? html`<p className="panel-sub" role="status" style=${{ marginTop: '12px' }}>Memeriksa dan menyimpan CSV akun...</p>` : ''}
            ${s.accountsCsvError ? html`<div className="login-error accounts-feedback" role="alert">
                <p>${s.accountsCsvError}</p>
                ${s.accountsCsvErrors && s.accountsCsvErrors.length ? html`<ul className="accounts-errors">${s.accountsCsvErrors.map((msg, i) => html`<li key=${i}>${msg}</li>`)}</ul>` : ''}
              </div>` : ''}
            ${s.accountsCsvSuccess ? html`<p className="action-notice action-notice-ok accounts-feedback" role="status">${s.accountsCsvSuccess}</p>` : ''}
          </section>

          <section className="panel" aria-labelledby="accounts-list-heading">
            <div className="panel-head">
              <div><h2 id="accounts-list-heading">Daftar Akun Aktif</h2>
                <p className="panel-sub" style=${{ marginTop: '4px' }} aria-live="polite">${hasFilter
                  ? 'Menampilkan ' + rows.length + ' dari ' + accounts.length + ' akun demo tersimpan di penyimpanan server prototipe.'
                  : accounts.length + ' akun demo tersimpan di penyimpanan server prototipe.'}</p></div>
              ${hasFilter ? html`<button type="button" className="btn btn-outline btn-sm" onClick=${clearFilters}>Hapus filter</button>` : ''}
            </div>
            <div className="accounts-filters">
              <div className="accounts-filter-group">
                <span id="akun-peran-label" className="accounts-filter-label">Filter peran</span>
                <div className="grade-tabs" role="group" aria-labelledby="akun-peran-label">
                  ${roleTabs.map(tab => html`<button key=${tab[0]} type="button" className="grade-tab" aria-pressed=${String(roleFilter === tab[0])} onClick=${() => setRoleFilter(tab[0])}>
                    <span>${tab[1]}</span><span className="grade-tab-count tabular">${tab[2]}</span>
                  </button>`)}
                </div>
              </div>
              ${roleFilter === 'ortu' ? html`<div className="accounts-filter-group accounts-filter-divider">
                <span id="akun-kelas-label" className="accounts-filter-label">Kelas anak</span>
                <div className="grade-tabs" role="group" aria-labelledby="akun-kelas-label">
                  ${gradeTabs.map(tab => html`<button key=${tab[0]} type="button" className="grade-tab" aria-pressed=${String(gradeFilter === tab[0])} onClick=${() => setGradeFilter(tab[0])}>
                    <span>${tab[1]}</span><span className="grade-tab-count tabular">${tab[2]}</span>
                  </button>`)}
                </div>
                ${gradeFilter !== 'all' && gradeSections.length > 0 ? html`<div className="section-strip">
                  <span className="section-strip-label" id="akun-rombel-label">Pembagian kelas ${gradeFilter}:</span>
                  <div className="section-strip-btns" role="group" aria-labelledby="akun-rombel-label">
                    <button type="button" className="chip-btn chip-btn-sub" aria-pressed=${String(effectiveSection === 'all')} onClick=${() => patch({ accountSectionFilter: 'all' })}>Semua (${gradeCounts[Number(gradeFilter)] || 0})</button>
                    ${gradeSections.map(sec => {
                      const secCount = parentStudents.filter(st => String(st.grade) === gradeFilter && st.section === sec).length;
                      return html`<button key=${sec} type="button" className="chip-btn chip-btn-sub" aria-pressed=${String(effectiveSection === sec)} onClick=${() => patch({ accountSectionFilter: sec })}>${gradeFilter}${sec} (${secCount})</button>`;
                    })}
                  </div>
                </div>` : html`<p className="sim-filter-helper">Pilih salah satu kelas (1 sampai 6) untuk memfilter pembagian kelas seperti 2A, 2B, atau 2C.</p>`}
              </div>` : ''}
            </div>
            ${accountsBody}
          </section>
        </div></div>`;
      }

      function exportCsv(rows) {
        const headers = ['Nama Siswa', 'NISN', 'Kelas', 'UID Kartu RFID', 'Waktu Tap (WITA)', 'Status', 'WA Ortu'];
        const safeValue = v => {
          const text = String(v == null ? '-' : v);
          return text.length > 1 && /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
        };
        const cell = v => '"' + safeValue(v).replace(/"/g, '""') + '"';
        const lines = [headers.map(cell).join(',')];
        rows.forEach(function (s) {
          lines.push([s.name, s.nisn, s.grade, s.uid, s.time || '-', STATUS_META[s.status].label,
            s.waStatus === 'terkirim' ? 'Terkirim' : 'Menunggu'].map(cell).join(','));
        });
        const blob = new Blob(['\uFEFF' + lines.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'rekap-absen-sdn033-' + new Date().toISOString().slice(0, 10) + '.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }

export default function App() {
        const initSession = loadApiSession();
        const [s, setS] = useState({
          session: initSession,
          tab: initSession ? defaultTab(initSession.role) : 'beranda',
          loginOpen: false,
          loading: true,
          students: cloneInitial(),
          accounts: createDefaultAccounts(),
          accountRoleFilter: 'all',
          accountGradeFilter: 'all',
          accountSectionFilter: 'all',
          mode: 'ontime',
          jamMasuk: DEFAULT_JADWAL.jamMasuk,
          jamPulang: DEFAULT_JADWAL.jamPulang,
          scheduleDraft: null,
          scheduleError: '',
          scheduleSuccess: '',
          scheduleBusy: false,
          soundOn: true,
          reader: null,
          messages: [],
          logs: [],
          seq: 0,
          noteSeq: 0,
          publicStats: null,
          apiOnline: true,
          actionNotice: '',
          actionTone: 'info',
          search: '',
          filterGrade: 'all',
          filterStatus: 'all',
          noteGrade: 'all',
          openNotes: {},
          noteStudentId: 1,
          noteReason: '',
          noteFrom: '',
          noteError: '',
          noteSuccess: '',
          noteBusy: false,
          flashKey: 0,
          railCollapsed: false,
          simFilter: 'all',
          simGrade: 'all',
          simSection: 'all',
          loginRole: initSession ? initSession.role : 'admin',
          loginUser: '',
          loginPass: '',
          loginError: '',
          loginErrorAt: 0,
          loginBusy: false,
          accountsCsvBusy: false,
          accountsCsvError: '',
          accountsCsvErrors: [],
          accountsCsvSuccess: '',
          accountsCsvFileName: ''
        });
        const patch = p => setS(prev => Object.assign({}, prev, typeof p === 'function' ? p(prev) : p));

        const nav = navItems(s.session);
        const role = s.session && s.session.role;
        const isGuru = role === 'guru';
        const view = s.session ? role + ':' + s.tab : (s.loginOpen ? 'login' : 'public');
        const lastView = useRef(view);

        useEffect(() => {
          if (lastView.current === view) return;
          lastView.current = view;
          const activeNav = document.querySelector('.rail .rail-btn[aria-current="page"], .tablet-nav .nav-tab[aria-current="page"]');
          if (activeNav && activeNav.offsetParent !== null) activeNav.focus({ preventScroll: true });
          else {
            const main = document.getElementById('konten-utama');
            if (main) main.focus({ preventScroll: true });
          }
        }, [view]);

        useEffect(() => {
          if (!s.loginErrorAt) return;
          const p = document.getElementById('login-pass');
          if (p) { p.focus(); p.select(); }
        }, [s.loginErrorAt]);

        useEffect(() => {
          if (s.tab === 'simulator' && s.messages.length > 0) {
            const end = document.getElementById('chat-end');
            if (end) end.scrollIntoView({ block: 'nearest' });
          }
        }, [s.messages.length, s.tab]);

        useEffect(() => {
          let alive = true;
          (async () => {
            try {
              const pub = await apiRequest('/public');
              if (!alive) return;
              patch({ publicStats: pub, apiOnline: true, loading: false });
              const sess = loadApiSession();
              if (sess) {
                try {
                  const data = await apiRequest('/state');
                  if (!alive) return;
                  patch(Object.assign({}, data.state, { publicStats: data.public, apiOnline: true, loading: false }));
                } catch (err) {
                  if (!alive) return;
                  persistApiSession(null);
                  patch({
                    session: null, tab: 'beranda', loginOpen: true, publicStats: pub, loading: false,
                    loginError: 'Sesi sebelumnya telah berakhir. Silakan masuk kembali.'
                  });
                }
              }
            } catch (err) {
              if (!alive) return;
              const local = loadLocalState();
              const fallback = local || {
                students: cloneInitial(), accounts: createDefaultAccounts(), mode: 'ontime',
                jamMasuk: DEFAULT_JADWAL.jamMasuk, jamPulang: DEFAULT_JADWAL.jamPulang,
                soundOn: true, reader: null, messages: [], logs: [], seq: 0, noteSeq: 0
              };
              patch(Object.assign({}, fallback, {
                apiOnline: false, publicStats: null, loading: false,
                reader: fallback.reader || null
              }));
            }
          })();
          return () => { alive = false; };
        }, []);

        const handleSessionExpired = (message) => {
          persistApiSession(null);
          patch({
            session: null, tab: 'beranda', loginOpen: true,
            loginError: message || 'Sesi berakhir atau server dimuat ulang. Silakan masuk kembali.',
            loginErrorAt: Date.now(), actionNotice: '', noteBusy: false, loginBusy: false,
            scheduleBusy: false, scheduleDraft: null, scheduleError: '', scheduleSuccess: '',
            accountRoleFilter: 'all', accountGradeFilter: 'all', accountSectionFilter: 'all',
            accountsCsvBusy: false, accountsCsvError: '', accountsCsvErrors: [], accountsCsvSuccess: '', accountsCsvFileName: ''
          });
          apiRequest('/public').then(pub => patch({ publicStats: pub, apiOnline: true })).catch(() => patch({ apiOnline: false, publicStats: null }));
        };

        const switchOffline = (notice) => {
          patch({
            apiOnline: false,
            publicStats: null,
            actionNotice: notice || 'API lokal tidak terhubung. Perubahan sekarang disimpan di browser (mode offline).',
            actionTone: 'info'
          });
        };

        const onTab = tab => {
          if (!nav.some(item => item.id === tab)) return;
          patch({
            tab: tab, actionNotice: '', noteSuccess: '', scheduleError: '', scheduleSuccess: '',
            accountsCsvError: '', accountsCsvErrors: [], accountsCsvSuccess: '', accountsCsvFileName: ''
          });
          window.scrollTo({ top: 0, behavior: 'auto' });
        };

        const onLoginOpen = () => {
          patch({ loginOpen: true, loginError: '', loginErrorAt: 0, actionNotice: '' });
          window.scrollTo({ top: 0, behavior: 'auto' });
        };

        const onBack = () => {
          patch({ loginOpen: false, loginError: '', loginErrorAt: 0 });
          window.scrollTo({ top: 0, behavior: 'auto' });
        };

        const submitLogin = async () => {
          if (s.loginBusy) return;
          const payload = { role: s.loginRole, username: s.loginUser.trim(), password: s.loginPass };
          patch({ loginBusy: true, loginError: '' });
          try {
            const data = await apiRequest('/login', { method: 'POST', body: JSON.stringify(payload) });
            persistApiSession(Object.assign({}, data.session, { token: data.token }));
            patch(Object.assign({}, data.state, {
              session: data.session, publicStats: data.public, apiOnline: true,
              tab: defaultTab(data.session.role), loginOpen: false, loginBusy: false,
              loginError: '', loginErrorAt: 0, search: '', filterGrade: 'all',
              filterStatus: 'all', noteGrade: 'all', openNotes: {}, noteError: '', noteSuccess: '', actionNotice: '',
              simFilter: 'all', simGrade: 'all', simSection: 'all', scheduleDraft: null, scheduleError: '', scheduleSuccess: '', scheduleBusy: false,
              accountRoleFilter: 'all', accountGradeFilter: 'all', accountSectionFilter: 'all',
              accountsCsvBusy: false, accountsCsvError: '', accountsCsvErrors: [], accountsCsvSuccess: '', accountsCsvFileName: ''
            }));
            window.scrollTo({ top: 0, behavior: 'auto' });
          } catch (err) {
            if (!isNetworkError(err)) {
              patch({ loginBusy: false, loginError: err.message, loginErrorAt: Date.now() });
              return;
            }
            const local = loadLocalState();
            const accounts = local ? local.accounts : createDefaultAccounts();
            const account = findAccount(accounts, s.loginRole, s.loginUser, s.loginPass);
            if (!account) {
              patch({ loginBusy: false, loginError: 'Username atau password tidak cocok untuk peran ' + ROLE_META[s.loginRole].label + '.', loginErrorAt: Date.now() });
              return;
            }
            const session = sessionForAccount(account);
            persistApiSession(Object.assign({ token: 'offline' }, session));
            patch(Object.assign({}, local || {
              students: cloneInitial(), accounts, mode: 'ontime',
              jamMasuk: DEFAULT_JADWAL.jamMasuk, jamPulang: DEFAULT_JADWAL.jamPulang,
              soundOn: true, reader: null, messages: [], logs: [], seq: 0, noteSeq: 0
            }, {
              accounts, session, apiOnline: false, publicStats: null, tab: defaultTab(session.role), loginOpen: false, loginBusy: false,
              loginError: '', loginErrorAt: 0, search: '', filterGrade: 'all',
              filterStatus: 'all', noteGrade: 'all', openNotes: {}, noteError: '', noteSuccess: '',
              simFilter: 'all', simGrade: 'all', simSection: 'all', scheduleDraft: null, scheduleError: '', scheduleSuccess: '', scheduleBusy: false,
              accountRoleFilter: 'all', accountGradeFilter: 'all', accountSectionFilter: 'all',
              accountsCsvBusy: false, accountsCsvError: '', accountsCsvErrors: [], accountsCsvSuccess: '', accountsCsvFileName: '',
              actionNotice: 'Masuk dalam mode offline: data disimpan sementara di localStorage browser.', actionTone: 'info'
            }));
            window.scrollTo({ top: 0, behavior: 'auto' });
          }
        };

        const onLogout = async () => {
          if (s.apiOnline) {
            try { await apiRequest('/logout', { method: 'POST' }); } catch (err) {}
          }
          persistApiSession(null);
          patch({
            session: null, tab: 'beranda', loginOpen: false, loginRole: 'admin',
            loginUser: '', loginPass: '', loginError: '', loginErrorAt: 0, loginBusy: false,
            accountRoleFilter: 'all', accountGradeFilter: 'all', accountSectionFilter: 'all',
            accountsCsvBusy: false, accountsCsvError: '', accountsCsvErrors: [], accountsCsvSuccess: '', accountsCsvFileName: '',
            search: '', filterGrade: 'all', filterStatus: 'all', noteGrade: 'all', openNotes: {},
            simFilter: 'all', simGrade: 'all', simSection: 'all', scheduleDraft: null, scheduleError: '', scheduleSuccess: '', scheduleBusy: false,
            noteError: '', noteSuccess: '', actionNotice: ''
          });
          apiRequest('/public')
            .then(pub => patch({ publicStats: pub, apiOnline: true }))
            .catch(() => patch({ publicStats: null, apiOnline: false }));
          window.scrollTo({ top: 0, behavior: 'auto' });
        };

        const localTap = student => {
          const isCheckout = s.mode === 'pulang';
          const status = isCheckout ? 'pulang' : (s.mode === 'ontime' ? 'hadir' : 'terlambat');
          const seq = Number.isFinite(s.seq) ? s.seq : s.logs.length;
          const time = simulateTapTime(s.mode, s, student.id, seq);
          const entryId = Date.now() + '-' + student.id + '-' + seq;
          const students = s.students.map(st => {
            if (st.id !== student.id) return st;
            if (isCheckout) {
              return Object.assign({}, st, { checkoutTime: time, waStatus: 'terkirim' });
            }
            const updated = Object.assign({}, st, { time: time, status: status, waStatus: 'terkirim' });
            delete updated.checkoutTime;
            delete updated.note;
            return updated;
          });
          const reader = {
            studentId: student.id, name: student.name, grade: student.grade,
            section: student.section || '', uid: student.uid, time: time, status: status
          };
          const messages = s.messages.concat([{
            id: entryId, studentId: student.id, name: student.name, grade: student.grade,
            section: student.section || '', parent: student.parent, wa: student.wa, status: status, time: time,
            text: buildWaMessage(student, status, time)
          }]);
          const logs = [{
            id: entryId, name: student.name, grade: student.grade,
            section: student.section || '', uid: student.uid,
            status: status, time: time, parent: student.parent
          }].concat(s.logs);
          const update = { students, reader, messages, logs, seq: seq + 1, flashKey: s.flashKey + 1 };
          persistLocalState(Object.assign({}, s, update));
          patch(update);
          playBeep(status, s.soundOn);
        };

        const onTap = async id => {
          if (role !== 'admin') return;
          if (s.apiOnline) {
            try {
              const data = await apiRequest('/tap', { method: 'POST', body: JSON.stringify({ studentId: id }) });
              patch(Object.assign({}, data.state, { publicStats: data.public, flashKey: s.flashKey + 1, actionNotice: '' }));
              playBeep(data.tap.status, s.soundOn);
              return;
            } catch (err) {
              if (err.status === 401) { handleSessionExpired(err.message); return; }
              if (!isNetworkError(err)) { patch({ actionNotice: err.message, actionTone: 'error' }); return; }
              switchOffline();
            }
          }
          const student = s.students.filter(st => st.id === id)[0];
          if (student) localTap(student);
        };

        const onToggleSound = async () => {
          if (role !== 'admin') return;
          const soundOn = !s.soundOn;
          if (s.apiOnline) {
            try {
              const data = await apiRequest('/settings', { method: 'PATCH', body: JSON.stringify({ soundOn }) });
              patch(Object.assign({}, data.state, { publicStats: data.public, actionNotice: '' }));
              return;
            } catch (err) {
              if (err.status === 401) { handleSessionExpired(err.message); return; }
              if (!isNetworkError(err)) { patch({ actionNotice: err.message, actionTone: 'error' }); return; }
              switchOffline();
            }
          }
          patch({ soundOn });
          persistLocalState(Object.assign({}, s, { soundOn }));
        };

        const onMode = async mode => {
          if (role !== 'admin') return;
          if (s.apiOnline) {
            try {
              const data = await apiRequest('/settings', { method: 'PATCH', body: JSON.stringify({ mode }) });
              patch(Object.assign({}, data.state, { publicStats: data.public, actionNotice: '' }));
              return;
            } catch (err) {
              if (err.status === 401) { handleSessionExpired(err.message); return; }
              if (!isNetworkError(err)) { patch({ actionNotice: err.message, actionTone: 'error' }); return; }
              switchOffline();
            }
          }
          patch({ mode });
          persistLocalState(Object.assign({}, s, { mode }));
        };

        const onScheduleField = (field, value) => {
          if (role !== 'admin') return;
          patch(prev => {
            const base = prev.scheduleDraft || { jamMasuk: prev.jamMasuk, jamPulang: prev.jamPulang };
            return {
              scheduleDraft: Object.assign({}, base, { [field]: value }),
              scheduleError: '', scheduleSuccess: ''
            };
          });
        };

        const onSaveSchedule = async () => {
          if (role !== 'admin' || s.scheduleBusy) return;
          const draft = s.scheduleDraft || { jamMasuk: s.jamMasuk, jamPulang: s.jamPulang };
          const jamMasuk = normalizeTime(draft.jamMasuk);
          if (!jamMasuk) {
            patch({ scheduleError: 'Jam masuk harus memakai format 24 jam HH:MM, misalnya 07:15.', scheduleSuccess: '' });
            return;
          }
          const jamPulang = normalizeTime(draft.jamPulang);
          if (!jamPulang) {
            patch({ scheduleError: 'Jam pulang harus memakai format 24 jam HH:MM, misalnya 12:00.', scheduleSuccess: '' });
            return;
          }
          patch({ scheduleBusy: true, scheduleError: '', scheduleSuccess: '' });
          if (s.apiOnline) {
            try {
              const data = await apiRequest('/settings', { method: 'PATCH', body: JSON.stringify({ jamMasuk, jamPulang }) });
              patch(Object.assign({}, data.state, {
                publicStats: data.public, scheduleDraft: null, scheduleBusy: false,
                scheduleError: '', scheduleSuccess: 'Jadwal disimpan: masuk ' + jamMasuk + ' WITA, pulang ' + jamPulang + ' WITA.',
                actionNotice: ''
              }));
              return;
            } catch (err) {
              if (err.status === 401) { handleSessionExpired(err.message); return; }
              if (!isNetworkError(err)) { patch({ scheduleBusy: false, scheduleError: err.message, scheduleSuccess: '' }); return; }
              switchOffline();
            }
          }
          persistLocalState(Object.assign({}, s, { jamMasuk, jamPulang }));
          patch({
            jamMasuk, jamPulang, scheduleDraft: null, scheduleBusy: false,
            scheduleError: '', scheduleSuccess: 'Jadwal disimpan di mode offline: masuk ' + jamMasuk + ' WITA, pulang ' + jamPulang + ' WITA.'
          });
        };

        const onResetSchedule = async () => {
          if (role !== 'admin' || s.scheduleBusy) return;
          const { jamMasuk, jamPulang } = DEFAULT_JADWAL;
          patch({ scheduleBusy: true, scheduleError: '', scheduleSuccess: '' });
          if (s.apiOnline) {
            try {
              const data = await apiRequest('/settings', { method: 'PATCH', body: JSON.stringify({ jamMasuk, jamPulang }) });
              patch(Object.assign({}, data.state, {
                publicStats: data.public, scheduleDraft: null, scheduleBusy: false,
                scheduleError: '', scheduleSuccess: 'Jadwal dikembalikan ke default: masuk ' + jamMasuk + ' WITA, pulang ' + jamPulang + ' WITA.',
                actionNotice: ''
              }));
              return;
            } catch (err) {
              if (err.status === 401) { handleSessionExpired(err.message); return; }
              if (!isNetworkError(err)) { patch({ scheduleBusy: false, scheduleError: err.message, scheduleSuccess: '' }); return; }
              switchOffline();
            }
          }
          persistLocalState(Object.assign({}, s, { jamMasuk, jamPulang }));
          patch({
            jamMasuk, jamPulang, scheduleDraft: null, scheduleBusy: false,
            scheduleError: '', scheduleSuccess: 'Jadwal dikembalikan ke default (mode offline): masuk ' + jamMasuk + ' WITA, pulang ' + jamPulang + ' WITA.'
          });
        };

        const onReset = async () => {
          if (role !== 'admin') return;
          const resetUi = {
            search: '', filterGrade: 'all', filterStatus: 'all', noteGrade: 'all',
            openNotes: {}, noteStudentId: 1, noteReason: '', noteFrom: '',
            noteError: '', noteSuccess: '', flashKey: 0,
            simFilter: 'all', simGrade: 'all', simSection: 'all',
            scheduleDraft: null, scheduleError: '', scheduleSuccess: '', scheduleBusy: false,
            accountRoleFilter: 'all', accountGradeFilter: 'all', accountSectionFilter: 'all',
            accountsCsvBusy: false, accountsCsvError: '', accountsCsvErrors: [], accountsCsvSuccess: '', accountsCsvFileName: '',
            actionNotice: 'Data simulasi dikembalikan ke kondisi awal.', actionTone: 'ok'
          };
          if (s.apiOnline) {
            try {
              const data = await apiRequest('/reset', { method: 'POST' });
              patch(Object.assign({}, data.state, { publicStats: data.public }, resetUi));
              return;
            } catch (err) {
              if (err.status === 401) { handleSessionExpired(err.message); return; }
              if (!isNetworkError(err)) { patch({ actionNotice: err.message, actionTone: 'error' }); return; }
              switchOffline();
            }
          }
          try { window.localStorage.removeItem(LOCAL_KEY); } catch (err) {}
          patch(Object.assign({
            students: cloneInitial(), accounts: createDefaultAccounts(), mode: 'ontime',
            jamMasuk: DEFAULT_JADWAL.jamMasuk, jamPulang: DEFAULT_JADWAL.jamPulang,
            soundOn: true, reader: null, messages: [], logs: [], seq: 0, noteSeq: 0, publicStats: null
          }, resetUi));
        };

        const onDownloadAccountsTemplate = () => {
          if (role !== 'admin') return;
          const blob = new Blob([accountsToCsv(s.accounts)], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          link.download = 'akun-login-sdn033-' + new Date().toISOString().slice(0, 10) + '.csv';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        };

        const applyLocalAccountsCsv = csvText => {
          const parsed = parseAccountsCsv(csvText, s.accounts);
          if (!parsed.ok) {
            patch({ accountsCsvBusy: false, accountsCsvError: parsed.error, accountsCsvErrors: parsed.errors, accountsCsvSuccess: '' });
            return;
          }
          const accounts = parsed.accounts;
          persistLocalState(Object.assign({}, s, { accounts }));
          patch({
            accounts, accountsCsvBusy: false, accountsCsvError: '', accountsCsvErrors: [],
            accountsCsvSuccess: parsed.imported + ' akun diperbarui dari CSV (mode offline).'
          });
        };

        const onImportAccountsCsv = async file => {
          if (role !== 'admin' || s.accountsCsvBusy) return;
          if (!file) {
            patch({ accountsCsvError: 'Pilih file CSV akun terlebih dahulu.', accountsCsvErrors: [], accountsCsvSuccess: '', accountsCsvFileName: '' });
            return;
          }
          if (file.size > 200 * 1024) {
            patch({ accountsCsvError: 'Ukuran file CSV terlalu besar (maksimal 200 KB).', accountsCsvErrors: ['Pilih file CSV yang lebih kecil.'], accountsCsvSuccess: '', accountsCsvFileName: file.name });
            return;
          }
          patch({ accountsCsvBusy: true, accountsCsvFileName: file.name, accountsCsvError: '', accountsCsvErrors: [], accountsCsvSuccess: '' });
          let csvText = '';
          try {
            csvText = await file.text();
          } catch (err) {
            patch({ accountsCsvBusy: false, accountsCsvError: 'File CSV tidak dapat dibaca.', accountsCsvErrors: ['Coba pilih ulang file CSV.'], accountsCsvSuccess: '' });
            return;
          }
          if (!s.apiOnline) {
            applyLocalAccountsCsv(csvText);
            return;
          }
          try {
            const data = await apiRequest('/accounts/import', { method: 'POST', body: JSON.stringify({ csv: csvText }) });
            patch(Object.assign({}, data.state, {
              publicStats: data.public, apiOnline: true, accountsCsvBusy: false,
              accountsCsvError: '', accountsCsvErrors: [],
              accountsCsvSuccess: data.message || (data.imported + ' akun diperbarui dari CSV.'),
              actionNotice: ''
            }));
          } catch (err) {
            if (err.status === 401) { handleSessionExpired(err.message); return; }
            if (!isNetworkError(err)) {
              const errors = err.data && Array.isArray(err.data.errors) ? err.data.errors : [err.message];
              patch({ accountsCsvBusy: false, accountsCsvError: err.message, accountsCsvErrors: errors, accountsCsvSuccess: '' });
              return;
            }
            switchOffline('API lokal tidak terhubung. CSV akun diproses dalam mode offline browser.');
            applyLocalAccountsCsv(csvText);
          }
        };

        const onExportCsv = async () => {
          if (role !== 'admin') return;
          if (s.apiOnline) {
            try {
              const q = new URLSearchParams({ q: s.search.trim(), grade: s.filterGrade, status: s.filterStatus });
              const session = loadApiSession();
              const resp = await fetch('/api/export.csv?' + q.toString(), {
                headers: session && session.token ? { Authorization: 'Bearer ' + session.token } : {}
              });
              if (resp.status === 401) { handleSessionExpired('Sesi berakhir. Silakan masuk kembali untuk mengunduh CSV.'); return; }
              if (!resp.ok) {
                const ct = resp.headers.get('content-type') || '';
                const isJson = ct.includes('application/json');
                if (isJson) {
                  const errData = await resp.json();
                  patch({ actionNotice: (errData && errData.error) || 'Ekspor CSV gagal.', actionTone: 'error' });
                  return;
                }
                const err = new Error('Ekspor CSV gagal.');
                err.isNetwork = resp.status >= 500;
                throw err;
              }
              const blob = await resp.blob();
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = 'rekap-absen-sdn033-' + new Date().toISOString().slice(0, 10) + '.csv';
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
              return;
            } catch (err) {
              if (!isNetworkError(err)) { patch({ actionNotice: err.message, actionTone: 'error' }); return; }
              switchOffline('API lokal tidak terhubung. CSV diekspor langsung dari data browser.');
            }
          }
          exportCsv(filteredStudents(s));
        };

        const onCreateNote = async () => {
          if (role !== 'admin' && role !== 'guru') return;
          if (s.noteBusy) return;
          const reason = s.noteReason.trim();
          const rawFrom = s.noteFrom.trim();
          if (!reason) { patch({ noteError: 'Isi alasan keterangan terlebih dahulu.', noteSuccess: '' }); return; }
          if (reason.length > 300) { patch({ noteError: 'Alasan keterangan maksimal 300 karakter.', noteSuccess: '' }); return; }
          if (rawFrom.length > 120) { patch({ noteError: 'Nama orang tua/wali maksimal 120 karakter.', noteSuccess: '' }); return; }
          const payload = { studentId: s.noteStudentId, reason, from: rawFrom };
          const target = s.students.filter(st => st.id === s.noteStudentId)[0];
          const nextGrade = target && s.noteGrade !== 'all' && s.noteGrade !== String(target.grade)
            ? String(target.grade) : s.noteGrade;
          patch({ noteBusy: true, noteError: '', noteSuccess: '' });
          try {
            if (s.apiOnline) {
              try {
                const data = await apiRequest('/notes', { method: 'POST', body: JSON.stringify(payload) });
                patch(Object.assign({}, data.state, {
                  publicStats: data.public, noteGrade: nextGrade, noteReason: '', noteFrom: '',
                  noteError: '', noteSuccess: 'Keterangan izin/sakit untuk ' + (target ? target.name : 'siswa') + ' berhasil disimpan.',
                  noteBusy: false, openNotes: { [s.noteStudentId]: true }, actionNotice: ''
                }));
                return;
              } catch (err) {
                if (err.status === 401) { handleSessionExpired(err.message); return; }
                if (!isNetworkError(err)) {
                  patch({ noteBusy: false, noteError: err.message });
                  return;
                }
                switchOffline();
              }
            }
            if (!target) { patch({ noteBusy: false, noteError: 'Siswa tidak ditemukan.' }); return; }
            const from = rawFrom || target.parent;
            const nextNoteSeq = (Number.isFinite(s.noteSeq) ? s.noteSeq : 0) + 1;
            const date = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
            const text = [
              'Kepada Wali Kelas ' + SCHOOL.name + ',', '',
              'Dengan ini kami sampaikan bahwa siswa atas nama ' + target.name + ' (Kelas ' + target.grade + ', NISN ' + target.nisn + ') izin tidak masuk sekolah hari ini dengan keterangan: ' + reason + '.', '',
              'Isi surat ini merupakan contoh untuk prototipe presentasi, bukan dokumen resmi sekolah.', '',
              'Hormat kami,', from
            ].join('\n');
            const students = s.students.map(st => st.id === target.id
              ? Object.assign({}, st, { status: 'izin', time: null, waStatus: 'terkirim', note: {
                no: 'SIM-033/IZN/' + String(target.id).padStart(3, '0') + '-' + nextNoteSeq,
                date, from, reason, text
              } }) : st);
            const update = {
              students, noteSeq: nextNoteSeq, noteGrade: nextGrade,
              noteReason: '', noteFrom: '', noteError: '',
              noteSuccess: 'Keterangan izin/sakit untuk ' + target.name + ' disimpan di mode offline.',
              noteBusy: false, openNotes: { [target.id]: true }
            };
            persistLocalState(Object.assign({}, s, update));
            patch(update);
          } catch (err) {
            patch({ noteBusy: false, noteError: 'Gagal menyimpan keterangan.' });
          }
        };

        const onClassTab = grade => {
          if (!isGuru) return;
          patch({ filterGrade: grade });
        };

        const onFilterStatus = target => {
          if (!s.session || role === 'ortu') return;
          const next = s.filterStatus === target && target !== 'all' ? 'all' : target;
          patch({ filterStatus: next });
          window.requestAnimationFrame(() => {
            const h = document.getElementById('tabel-heading');
            if (h) h.scrollIntoView({ block: 'start' });
          });
        };

        const onClearFilters = () => {
          if (!s.session || role === 'ortu') return;
          patch({ search: '', filterGrade: 'all', filterStatus: 'all' });
        };

        const onToggleNote = id => {
          if (!s.session || role === 'ortu') return;
          patch(prev => ({ openNotes: Object.assign({}, prev.openNotes, { [id]: !prev.openNotes[id] }) }));
        };

        const onOpenNote = id => {
          if (!s.session || role === 'ortu') return;
          patch({ tab: 'sakit', noteGrade: 'all', openNotes: { [id]: true } });
          window.scrollTo({ top: 0, behavior: 'auto' });
        };

        let content;
        if (!s.session) {
          content = s.loginOpen
            ? html`<${LoginView} s=${s} patch=${patch} onSubmitLogin=${submitLogin} />`
            : html`<${Beranda} s=${s} isPublic=${true} onLogin=${onLoginOpen} onTab=${onTab} />`;
        } else if (s.tab === 'beranda') {
          content = html`<${Beranda} s=${s} isPublic=${false} onLogin=${onLoginOpen} onTab=${onTab} />`;
        } else if (s.tab === 'dashboard') {
          content = html`<${Dashboard} s=${s} isGuru=${isGuru} patch=${patch} onFilterStatus=${onFilterStatus} onClearFilters=${onClearFilters} onExportCsv=${onExportCsv} onClassTab=${onClassTab} onOpenNote=${onOpenNote} />`;
        } else if (s.tab === 'simulator') {
          content = html`<${Simulator} s=${s} patch=${patch} onTap=${onTap} onToggleSound=${onToggleSound} onMode=${onMode} onScheduleField=${onScheduleField} onSaveSchedule=${onSaveSchedule} onResetSchedule=${onResetSchedule} />`;
        } else if (s.tab === 'sakit') {
          content = html`<${Sakit} s=${s} patch=${patch} onToggleNote=${onToggleNote} onCreateNote=${onCreateNote} />`;
        } else if (s.tab === 'accounts') {
          content = html`<${Accounts} s=${s} patch=${patch} onDownloadTemplate=${onDownloadAccountsTemplate} onImportCsv=${onImportAccountsCsv} />`;
        } else {
          content = html`<${Anak} s=${s} />`;
        }

        const noticeBar = s.actionNotice
          ? html`<div className="wrap main-banner" style=${{ paddingTop: '16px' }}>
              <div className=${'action-notice action-notice-' + s.actionTone + ' action-notice-row'} role=${s.actionTone === 'error' ? 'alert' : 'status'}>
                <span>${s.actionNotice}</span>
                <button type="button" className="btn btn-outline btn-sm" onClick=${() => patch({ actionNotice: '' })}>Tutup</button>
              </div>
            </div>`
          : '';

        const loadingBar = s.loading && !(!s.session && s.loginOpen)
          ? html`<div className="wrap main-banner" style=${{ paddingTop: '12px' }}><p className="panel-sub" role="status">Memuat status simulasi...</p></div>`
          : '';

        const onToggleRail = () => patch(prev => ({ railCollapsed: !prev.railCollapsed }));

        const storageName = s.publicStats && s.publicStats.storage;
        const headerEl = html`<${Header} session=${s.session} nav=${nav} loginOpen=${s.loginOpen} onTab=${onTab} onLogin=${onLoginOpen} onBack=${onBack} onLogout=${onLogout} onReset=${onReset} />`;
        const footerEl = html`<${Footer} nav=${nav} tab=${s.tab} onTab=${onTab} />`;

        if (!s.session && s.loginOpen) {
          return html`<div className="login-shell">
            ${headerEl}
            <main id="konten-utama" className="login-main" tabIndex="-1">${loadingBar}${noticeBar}${content}</main>
            ${footerEl}
          </div>`;
        }

        if (!s.session) {
          return html`<div className="app-root">
            ${headerEl}
            <main id="konten-utama" tabIndex="-1">${loadingBar}${noticeBar}${content}</main>
            ${footerEl}
          </div>`;
        }

        return html`<div className="app-root">
          ${headerEl}
          <${TabletNav} nav=${nav} tab=${s.tab} onTab=${onTab} />
          <div className="workspace">
            <${SideRail} session=${s.session} tab=${s.tab} nav=${nav} collapsed=${s.railCollapsed} apiOnline=${s.apiOnline} storage=${storageName} onTab=${onTab} onToggleRail=${onToggleRail} />
            <div className="workspace-body">
              <main id="konten-utama" tabIndex="-1">${loadingBar}${noticeBar}${content}</main>
              ${footerEl}
            </div>
          </div>
        </div>`;
      }
