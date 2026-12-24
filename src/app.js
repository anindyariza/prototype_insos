import React, { useState, useEffect, useRef } from 'react';
import htm from 'htm';
import {
  SCHOOL, STATUS_META, ONTIME_TIMES, LATE_TIMES, ROLE_META, PARENT_DEMOS,
  cloneInitial, buildWaMessage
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
        back:    '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>'
      };

      const API_SESSION_KEY = 'prototipe_sesi_api_sdn033_v1';
      const LOCAL_KEY = 'prototipe_absensi_sdn033_fallback_v1';

      function loadApiSession() {
        try {
          const raw = window.sessionStorage.getItem(API_SESSION_KEY);
          if (!raw) return null;
          const data = JSON.parse(raw);
          if (!data || !data.token || !ROLE_META[data.role]) return null;
          if (data.role === 'ortu' && !PARENT_DEMOS.some(p => p.studentId === data.parentId)) return null;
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
          return {
            students,
            mode: d.mode === 'late' ? 'late' : 'ontime',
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
            students: d.students, mode: d.mode, soundOn: d.soundOn,
            reader: d.reader, messages: d.messages, logs: d.logs,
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
          { id: 'sakit',     label: 'Surat Sakit',       short: 'Surat Sakit', icon: 'note' }
        ];
        if (role === 'guru') return [
          { id: 'dashboard', label: 'Rincian per Kelas', short: 'Rincian',     icon: 'chart' },
          { id: 'sakit',     label: 'Surat Sakit',       short: 'Surat Sakit', icon: 'note' }
        ];
        return [{ id: 'anak', label: 'Statistik Anak', short: 'Statistik Anak', icon: 'user' }];
      }

      function sessionName(session) {
        if (!session) return '';
        if (session.role === 'ortu') {
          const parent = PARENT_DEMOS.filter(function (p) { return p.studentId === session.parentId; })[0];
          return parent ? parent.label.split(' · ')[0] : ROLE_META.ortu.user;
        }
        return ROLE_META[session.role].user;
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
        return html`<span className="brand-mark" aria-hidden="true"><span className="brand-flag"><span></span><span></span></span><${Icon} name="waves" /></span>`;
      }

      function StatusBadge(p) {
        return html`<span className=${'badge badge-' + p.status}><span className="sq" aria-hidden="true"></span>${STATUS_META[p.status].label}</span>`;
      }

      function WaBadge(p) {
        return p.sent
          ? html`<span className="wa-ok"><${Icon} name="check" cls="ic-sm" />Terkirim</span>`
          : html`<span className="wa-wait">Menunggu</span>`;
      }

      function Header({ session, tab, nav, loginOpen, onTab, onLogin, onBack, onLogout, onReset }) {
        const role = session && session.role;
        const firstTab = nav.length ? nav[0].id : 'beranda';
        return html`<header className="site-header">
          <div className="flag-band" aria-hidden="true"></div>
          <div className="wrap"><div className="header-inner">
            <a className="brand" href="#konten-utama" onClick=${e => { e.preventDefault(); if (session) onTab(firstTab); }}>
              <${BrandMark} />
              <span style=${{ minWidth: 0 }}><span className="brand-name">SDN 033 Balikpapan Utara</span><span className="brand-sub">Prototipe Absensi IoT</span></span>
            </a>
            ${session ? html`<nav className="desktop-nav" aria-label="Navigasi utama">
              ${nav.map(item => html`<button key=${item.id} type="button" className="nav-btn" onClick=${() => onTab(item.id)} aria-current=${tab === item.id ? 'page' : undefined}><${Icon} name=${item.icon} /><span>${item.label}</span></button>`)}
            </nav>` : ''}
            <div className="header-actions">
              ${!session ? html`<span className="demo-chip">Data simulasi</span>
                ${loginOpen
                  ? html`<button type="button" className="btn btn-outline btn-sm" onClick=${onBack} aria-label="Kembali ke Beranda"><${Icon} name="back" cls="ic-sm" /><span className="hide-xs">Kembali ke Beranda</span><span className="show-xs">Kembali</span></button>`
                  : html`<button type="button" className="btn btn-accent btn-sm" onClick=${onLogin}><${Icon} name="lock" cls="ic-sm" /><span>Masuk</span></button>`}
              ` : html`
                <span className="role-chip" title=${sessionName(session)}><${Icon} name=${role === 'ortu' ? 'user' : role === 'guru' ? 'eye' : 'shield'} cls="ic-sm" />
                  <span>${ROLE_META[role].label} · <span className="hide-xs">${sessionName(session)}</span></span></span>
                ${role === 'admin' ? html`<button type="button" className="btn btn-outline btn-sm" data-action="reset" onClick=${onReset} aria-label="Reset simulasi"><${Icon} name="reset" /><span className="hide-xs">Reset Simulasi</span><span className="show-xs">Reset</span></button>` : ''}
                <button type="button" className="btn btn-outline btn-sm" onClick=${onLogout} aria-label="Keluar dari akun"><${Icon} name="logout" /><span className="hide-xs">Keluar</span></button>
              `}
            </div>
          </div></div>
        </header>`;
      }

      function Footer({ nav, tab, onTab, apiOnline, storage }) {
        const storageLabel = !apiOnline
          ? 'mode offline di browser'
          : (storage === 'firestore' ? 'Cloud Firestore via API Node' : 'API Node lokal (data/state.json)');
        return html`<${React.Fragment}><footer className="site-footer"><div className="wrap"><div className="footer-inner">
          <p>Prototipe presentasi Inovasi Sosial, ${SCHOOL.name} (NPSN ${SCHOOL.npsn})</p>
          <p>Profil dan statistik sekolah bersumber dari ${SCHOOL.sourceName} semester ${SCHOOL.semester}.</p>
          <p>Data siswa, UID kartu, nomor WhatsApp, dan notifikasi adalah simulasi. Penyimpanan: ${storageLabel}.</p>
        </div></div></footer>
        ${nav.length ? html`<nav className="mobile-nav" aria-label="Navigasi bawah"><div className="mobile-nav-grid" style=${{ gridTemplateColumns: 'repeat(' + nav.length + ', minmax(0, 1fr))' }}>
          ${nav.map(item => html`<button key=${item.id} type="button" className="mobile-nav-btn" onClick=${() => onTab(item.id)} aria-current=${tab === item.id ? 'page' : undefined}><${Icon} name=${item.icon} /><span>${item.short}</span></button>`)}
        </div></nav>` : ''}</${React.Fragment}>`;
      }

      function StatItem(p) {
        return html`<div className="stat-item"><div className="stat-kicker"><${Icon} name=${p.icon} /><span>${p.label}</span></div>
          <p className="stat-num tabular">${p.value}</p><p className="stat-note">${p.note}</p></div>`;
      }

      function Beranda({ s, isPublic, onLogin, onTab }) {
        const p = s.publicStats;
        const sum = p
          ? { total: p.total, grades: p.grades, count: p.count, hadirAll: p.hadirAll, rate: p.rate }
          : summary(s.students);
        const r = p ? p.lastTap : s.reader;
        const tapCount = p ? p.tapCount : s.logs.length;
        const lastBlock = r
          ? html`<p className="ds-last-name">${r.name}</p><p className="ds-last-time mono">${r.time} WITA</p><span className=${'mini-tag ' + r.status}>${STATUS_META[r.status].label}</span>`
          : html`<p className="ds-last-name" style=${{ fontWeight: 500, color: '#CBE0F0', fontSize: '13px' }}>Belum ada tap. Buka simulator untuk memulai demo.</p>`;
        const heroActions = isPublic
          ? html`<button type="button" className="btn btn-accent" onClick=${onLogin}><${Icon} name="lock" />Masuk ke Portal</button>
              <a className="btn btn-hero" href="#profil-sekolah"><${Icon} name="school" />Lihat Profil Sekolah</a>
              <p style=${{ marginTop: '14px', fontSize: '12px', color: '#CBE0F0', maxWidth: '560px' }}>Halaman profil ini terbuka tanpa akun. Klik tombol Masuk di kanan atas untuk membuka dashboard absensi, simulator IoT, dan surat sakit.</p>`
          : html`<button type="button" className="btn btn-accent" onClick=${() => onTab('simulator')}><${Icon} name="waves" />Coba Simulator Tap Kartu</button>
              <button type="button" className="btn btn-hero" onClick=${() => onTab('dashboard')}><${Icon} name="chart" />Lihat Rekap Absensi</button>`;

        return html`<${React.Fragment}><section data-dark-surface="" className="hero"><div className="wrap"><div className="hero-grid">
          <div>
            <h1 className="hero-title">SD Negeri 033 Balikpapan Utara</h1>
            <p className="hero-address">${SCHOOL.address}</p>
            <p style=${{ marginTop: '10px', fontSize: '12px', color: '#CBE0F0' }}>NPSN ${SCHOOL.npsn} · Akreditasi ${SCHOOL.akreditasi} · Negeri · ${SCHOOL.kurikulum} · ${SCHOOL.penyelenggaraan}</p>
            <p className="hero-slogan">Tap kartu di gerbang, orang tua langsung menerima kabar kehadiran.</p>
            <div className="hero-actions">${heroActions}</div>
          </div>
          <div className="device-status">
            <div className="ds-head"><div className="ds-title"><${Icon} name="wifi" /><div><strong>Reader IoT Gerbang</strong><span>Status perangkat virtual</span></div></div>
              <span className="status-pill"><span className="sq" aria-hidden="true"></span>Online</span></div>
            <div className="ds-grid">
              <div><p className="ds-label">Kehadiran hari ini</p><p className="ds-value tabular">${sum.rate}%</p><p className="ds-note">${sum.hadirAll} dari ${sum.total} siswa</p></div>
              <div><p className="ds-label">Tap terakhir</p>${lastBlock}</div>
            </div>
            <p className="ds-foot">${tapCount} tap tercatat pada sesi simulasi ini.</p>
          </div>
        </div></div></section>

        <section className="section" style=${{ paddingBottom: 0 }} aria-labelledby="statistik-heading"><div className="wrap">
          <div className="section-head"><h2 id="statistik-heading">Statistik Sekolah dan Simulasi Absensi</h2><p>Angka sekolah dari data resmi Kemendikdasmen; kehadiran harian dari simulasi</p></div>
          <div className="stat-strip">
            <${StatItem} icon="user" value=${SCHOOL.siswa} label="Total Siswa (Resmi)" note=${SCHOOL.siswaL + ' laki-laki, ' + SCHOOL.siswaP + ' perempuan'} />
            <${StatItem} icon="school" value=${SCHOOL.rombel} label="Rombongan Belajar (Resmi)" note=${'Rata-rata ' + Math.round(SCHOOL.siswa / SCHOOL.rombel) + ' siswa per rombel'} />
            <${StatItem} icon="chart" value=${sum.rate + '%'} label="Kehadiran Hari Ini (Simulasi)" note=${sum.hadirAll + ' dari ' + sum.total + ' siswa contoh'} />
            <${StatItem} icon="wifi" value="Online" label="Status Perangkat IoT" note="Reader virtual aktif" />
          </div>
          <p className="contact-note">Data resmi bersumber dari ${SCHOOL.sourceName}, semester ${SCHOOL.semester}. Sampel 15 siswa Kelas 1 sampai 6, UID kartu, dan angka kehadiran harian adalah simulasi untuk presentasi.</p>
        </div></section>

        <section className="section" id="profil-sekolah"><div className="wrap"><div className="profile-grid">
          <div className="panel panel-pad-lg">
            <h2 style=${{ fontSize: '20px' }}>Profil Singkat Sekolah</h2>
            <p className="profile-copy">SD Negeri 033 Balikpapan Utara beralamat di ${SCHOOL.address}. Berdasarkan data ${SCHOOL.sourceName} semester ${SCHOOL.semester}, sekolah ini berstatus Negeri dengan akreditasi ${SCHOOL.akreditasi}, menggunakan ${SCHOOL.kurikulum}, dan menyelenggarakan pembelajaran ${SCHOOL.penyelenggaraan}. Prototipe ini menampilkan profil sekolah sekaligus alur absensi harian memakai kartu ID RFID di gerbang dengan pratinjau notifikasi kepada orang tua atau wali.</p>
            <h3 style=${{ marginTop: '24px' }}>Fasilitas dan data resmi sekolah</h3>
            <ul className="feature-list">
              <li><${Icon} name="school" /><span>${SCHOOL.ruangKelas} ruang kelas (${SCHOOL.ruangBaik} baik, ${SCHOOL.ruangRusakSedang} rusak sedang) untuk ${SCHOOL.rombel} rombel, serta ${SCHOOL.guru} guru dengan rasio ${SCHOOL.rasioSiswaGuru} siswa per guru</span></li>
              <li><${Icon} name="waves" /><span>${SCHOOL.lab} laboratorium IPA (baik), ${SCHOOL.perpustakaan} perpustakaan (rusak ringan); akses internet ${SCHOOL.internet} dan listrik PLN ${SCHOOL.dayaListrik}</span></li>
              <li><${Icon} name="pin" /><span>Luas tanah ${SCHOOL.luasTanah}, kode pos 76129, koordinat ${SCHOOL.koordinat}</span></li>
              <li><${Icon} name="shield" /><span>Kualifikasi guru ${SCHOOL.persentaseKualifikasi}, sertifikasi ${SCHOOL.persentaseSertifikasi}, ASN ${SCHOOL.persentasePns}</span></li>
            </ul>
            <h3 style=${{ marginTop: '24px' }}>Fitur prototipe (simulasi)</h3>
            <ul className="feature-list">
              <li><${Icon} name="waves" /><span>Pembacaan kartu RFID dengan indikator lampu dan bunyi beep saat tap</span></li>
              <li><${Icon} name="chart" /><span>Rekap kehadiran per kelas yang berubah langsung setelah tap kartu</span></li>
              <li><${Icon} name="chat" /><span>Pratinjau pesan WhatsApp otomatis ke orang tua atau wali</span></li>
              <li><${Icon} name="download" /><span>Ekspor rekap absensi ke berkas CSV untuk laporan sekolah</span></li>
            </ul>
          </div>
          <div className="stack">
            <div className="panel panel-pad-lg">
              <h2 style=${{ fontSize: '18px' }}>Visi dan Misi</h2>
              <p className="note-box">Contoh isi untuk prototipe presentasi. Harap disesuaikan dengan dokumen resmi sekolah.</p>
              <h3 style=${{ marginTop: '20px' }}>Visi</h3>
              <p className="profile-copy" style=${{ marginTop: '6px' }}>Menjadi sekolah dasar yang tertib, ramah anak, dan tertata dalam layanan administrasi kehadiran siswa.</p>
              <h3 style=${{ marginTop: '16px' }}>Misi</h3>
              <ol style=${{ marginTop: '6px', paddingLeft: '20px', display: 'grid', gap: '6px', fontSize: '14px', color: 'var(--body)' }}>
                <li>Mencatat kehadiran siswa secara cepat dan tertib di gerbang sekolah.</li>
                <li>Menyampaikan kabar kehadiran kepada orang tua pada hari yang sama.</li>
                <li>Menyediakan rekap data yang mudah dibaca guru dan pimpinan sekolah.</li>
              </ol>
            </div>
            <div className="panel panel-pad-lg" aria-labelledby="kontak-heading">
              <h2 id="kontak-heading" style=${{ fontSize: '18px' }}>Kontak dan Lokasi</h2>
              <div className="contact-line"><${Icon} name="pin" /><p>${SCHOOL.address}</p></div>
              <div className="contact-line"><${Icon} name="chat" /><p>Email resmi: <a href=${'mailto:' + SCHOOL.email}>${SCHOOL.email}</a></p></div>
              <a className="btn btn-outline" style=${{ marginTop: '16px' }} href=${SCHOOL.mapsUrl} target="_blank" rel="noopener noreferrer"><${Icon} name="pin" />Buka lokasi di Google Maps</a>
              <p className="contact-note">Nomor telepon dan website resmi tidak tercantum pada direktori Kemendikdasmen. Sumber profil dan statistik: <a href=${SCHOOL.sourceUrl} target="_blank" rel="noopener noreferrer" style=${{ color: 'var(--info-solid)', fontWeight: 600 }}>${SCHOOL.sourceName}</a> (semester ${SCHOOL.semester}).</p>
            </div>
          </div>
        </div></div></section></${React.Fragment}>`;
      }

      function LoginView({ s, patch, onSubmitLogin }) {
        const roleOrder = ['admin', 'guru', 'ortu'];
        const roleIcons = { admin: 'shield', guru: 'school', ortu: 'user' };
        const selectRole = (key) => patch({ loginRole: key, loginUser: ROLE_META[key].account, loginPass: ROLE_META[key].pass, loginError: '', loginErrorAt: 0 });

        return html`<${React.Fragment}><section className="login-aside" aria-labelledby="login-intro"><div className="wrap">
          <h1 id="login-intro">Masuk ke Portal Absensi SD Negeri 033 Balikpapan Utara</h1>
          <p>Halaman login ini memisahkan tampilan untuk admin, guru, dan orang tua pada prototipe presentasi. Silakan pilih peran lalu gunakan akun demo yang tersedia.</p>
          <ul className="role-brief">
            <li><${Icon} name="shield" /><span><strong>Admin:</strong> menguasai seluruh halaman, simulator tap kartu, ekspor CSV, dan reset simulasi.</span></li>
            <li><${Icon} name="eye" /><span><strong>Guru:</strong> melihat rincian kehadiran tiap kelas dan isi surat sakit siswa.</span></li>
            <li><${Icon} name="user" /><span><strong>Orang Tua:</strong> hanya melihat statistik kehadiran anak yang terhubung dengan akunnya.</span></li>
          </ul>
        </div></section>
        <section className="login-card-wrap" aria-labelledby="form-heading"><div className="wrap">
          <div className="login-card">
            <h2 id="form-heading">Masuk Akun</h2>
            <p>Pilih peran, lalu isi username dan password demo.</p>
            <fieldset className="role-grid"><legend className="sr-only">Pilih peran akun</legend>
              ${roleOrder.map(key => {
                const r = ROLE_META[key];
                const selected = s.loginRole === key;
                return html`<label key=${key} className=${'role-option' + (selected ? ' selected' : '')}>
                  <input type="radio" name="login-role" value=${key} checked=${selected} onChange=${() => selectRole(key)} />
                  <span><span className="role-name"><${Icon} name=${roleIcons[key]} cls="ic-sm" /> ${r.label}</span>
                    <span className="role-desc">${r.scope}</span>
                    <span className="role-cred mono">Akun demo: ${r.account} / ${r.pass}</span></span>
                </label>`;
              })}
            </fieldset>
            <form className="login-form" noValidate onSubmit=${e => { e.preventDefault(); onSubmitLogin(); }}>
              ${s.loginRole === 'ortu' ? html`<div className="field">
                <label htmlFor="login-parent">Anak yang ditampilkan (data simulasi)</label>
                <select id="login-parent" className="select" value=${String(s.loginParentId)} onChange=${e => patch({ loginParentId: Number(e.target.value), loginError: '' })}>
                  ${PARENT_DEMOS.map(p => html`<option key=${p.studentId} value=${String(p.studentId)}>${p.label}</option>`)}
                </select>
              </div>` : ''}
              <div className="field"><label htmlFor="login-user">Username</label>
                <input id="login-user" className="input mono" type="text" autoComplete="username" value=${s.loginUser} onInput=${e => patch({ loginUser: e.target.value, loginError: '' })} /></div>
              <div className="field"><label htmlFor="login-pass">Password</label>
                <input id="login-pass" className="input mono" type="password" autoComplete="current-password" value=${s.loginPass} onInput=${e => patch({ loginPass: e.target.value, loginError: '' })} /></div>
              ${s.loginError ? html`<p className="login-error" role="alert">${s.loginError}</p>` : ''}
              <div className="login-actions">
                <button type="submit" className="btn btn-accent" disabled=${s.loginBusy}><${Icon} name="lock" />${s.loginBusy ? 'Memeriksa...' : 'Masuk'}</button>
                <span className="login-hint">${s.apiOnline
                  ? 'Akun demo diverifikasi API lokal, bukan autentikasi produksi dan tanpa data asli siswa.'
                  : 'API lokal belum terhubung: login menggunakan mode offline browser (localStorage).'}</span>
              </div>
            </form>
          </div>
        </div></section></${React.Fragment}>`;
      }

      function SummaryButton(p) {
        const colors = { baseline: '#123A5E', hadir: '#1E7A46', terlambat: '#C68600', izin: '#1D5E9E', belum: '#6B7D8E' };
        return html`<button type="button" className="summary-btn" onClick=${() => p.onClick(p.target)} aria-pressed=${String(p.active)}>
          <span className="summary-sq" style=${{ background: colors[p.tone] }} aria-hidden="true"></span>
          <p className="summary-num tabular">${p.value}</p><p className="summary-label">${p.label}</p></button>`;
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
          { label: 'Hadir Tepat Waktu', value: sum.count.hadir, color: '#1E7A46' },
          { label: 'Terlambat', value: sum.count.terlambat, color: '#C68600' },
          { label: 'Izin/Sakit', value: sum.count.izin, color: '#1D5E9E' },
          { label: 'Belum Absen', value: sum.count.belum, color: '#8B9DAE' }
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
                <td className="name">${st.name}</td><td className="mono" style=${{ fontSize: '12px' }}>${st.nisn}</td><td>${st.grade}</td>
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
                  <p className="mobile-meta">Kelas ${st.grade} · NISN ${st.nisn}</p></div><${StatusBadge} status=${st.status} /></div>
                <div className="mobile-row-bottom"><span className="mono">${st.time ? st.time + ' WITA' : 'Belum ada tap'}</span>
                  ${isGuru
                    ? (st.status === 'izin' && st.note ? html`<button type="button" className="btn btn-outline btn-sm" onClick=${() => onOpenNote(st.id)}><${Icon} name="note" cls="ic-sm" />Buka surat sakit</button>` : '')
                    : html`<span className="mono">UID ${st.uid}</span><${WaBadge} sent=${st.waStatus === 'terkirim'} />`}
                </div>
              </li>`)}
            </ul>`
          : html`<div className="empty-state"><${Icon} name="search" /><strong>Tidak ada siswa yang cocok dengan pencarian ini</strong>
              <p>Ubah kata kunci atau hapus filter kelas dan status untuk melihat seluruh data.</p>
              <button type="button" className="btn btn-primary" style=${{ marginTop: '16px' }} onClick=${onClearFilters}>Hapus semua filter</button></div>`;

        return html`<div className="wrap"><div className="dash">
          <div className="page-head"><div><h1>${isGuru ? 'Rincian Kehadiran per Kelas' : 'Dashboard Absensi Real-Time'}</h1>
            <p>${isGuru ? 'Pilih kelas untuk melihat rincian siswa. Surat sakit tersedia pada tab terpisah.' : 'Data berubah otomatis saat kartu siswa di-tap di simulator'}</p></div>
            ${isGuru ? '' : html`<button type="button" className="btn btn-primary" onClick=${onExportCsv}><${Icon} name="download" />Export CSV</button>`}</div>

          ${isGuru ? html`<section className="panel" aria-labelledby="kelas-heading">
            <h2 id="kelas-heading">Pilih Kelas</h2><p className="panel-sub" style=${{ marginTop: '4px' }}>Rincian kehadiran dan ringkasan mengikuti kelas yang dipilih</p>
            <div className="class-tabs">${['all', 1, 2, 3, 4, 5, 6].map(g => {
              const label = g === 'all' ? 'Semua kelas' : 'Kelas ' + g;
              const count = g === 'all' ? s.students.length : s.students.filter(st => st.grade === g).length;
              return html`<button key=${String(g)} type="button" className="class-tab" onClick=${() => onClassTab(String(g))} aria-pressed=${String(s.filterGrade === String(g))}>${label} (${count})</button>`;
            })}</div>
          </section>` : ''}

          <section className="panel" aria-labelledby="ringkasan-heading">
            <div className="section-head" style=${{ marginBottom: 0 }}><h2 id="ringkasan-heading">${isGuru ? 'Ringkasan Kelas Terpilih' : 'Kartu Ringkasan Hari Ini'}</h2>
              <p>${isGuru ? 'Mengikuti kelas yang dipilih. Pilih status untuk menyaring tabel.' : 'Pilih status untuk menyaring tabel di bawah'}</p></div>
            <div className="summary-grid">
              <${SummaryButton} tone="baseline" value=${shown.total} label="Total Siswa" target="all" active=${s.filterStatus === 'all'} onClick=${onFilterStatus} />
              <${SummaryButton} tone="hadir" value=${shown.count.hadir} label="Hadir (Tepat Waktu)" target="hadir" active=${s.filterStatus === 'hadir'} onClick=${onFilterStatus} />
              <${SummaryButton} tone="terlambat" value=${shown.count.terlambat} label="Terlambat" target="terlambat" active=${s.filterStatus === 'terlambat'} onClick=${onFilterStatus} />
              <${SummaryButton} tone="izin" value=${shown.count.izin} label="Izin/Sakit" target="izin" active=${s.filterStatus === 'izin'} onClick=${onFilterStatus} />
              <${SummaryButton} tone="belum" value=${shown.count.belum} label="Belum Absen" target="belum" active=${s.filterStatus === 'belum'} onClick=${onFilterStatus} />
            </div>
          </section>

          ${isGuru ? html`<section className="panel" aria-labelledby="grafik-heading">
            <h2 id="grafik-heading">Berapa siswa yang sudah hadir per kelas?</h2>
            <p className="panel-sub" style=${{ marginTop: '4px' }}>Hadir tepat waktu dan terlambat dihitung sebagai sudah hadir</p>
            <div className="bars">${bars}</div>
          </section>` : html`<section className="panel charts-grid" aria-labelledby="grafik-heading">
            <div><h2 id="grafik-heading">Komposisi status kehadiran hari ini</h2>
              <div className="donut-row">
                <svg width="152" height="152" viewBox="0 0 152 152" role="img" aria-label=${'Kehadiran ' + sum.rate + ' persen dari ' + sum.total + ' siswa'}>
                  <circle cx="76" cy="76" r="56" fill="none" stroke="#EDF1F5" strokeWidth="20"></circle>${arcs}
                  <text x="76" y="72" textAnchor="middle" fill="#0D2C47" fontSize="28" fontWeight="800" fontFamily="inherit">${sum.rate}%</text>
                  <text x="76" y="92" textAnchor="middle" fill="#3D4F60" fontSize="11" fontFamily="inherit">sudah hadir</text>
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
            <div className="section-head" style=${{ marginBottom: 0 }}><h2 id="tabel-heading">${isGuru ? 'Tabel Rincian Kelas' : 'Tabel Rekap Absensi'}</h2><p>Menampilkan ${rows.length} dari ${s.students.length} siswa</p></div>
            <div className="filters">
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
                : html`<p className="filter-hint">${isGuru ? 'Gunakan pilihan kelas di atas untuk mengganti rombel.' : 'Ekspor mengikuti filter aktif.'}</p>`}</div>
            </div>
            ${tableBody}
          </section>
        </div></div>`;
      }

      function LedLamp(p) {
        const onClass = p.tone === 'green' ? 'lamp-green-on' : p.tone === 'amber' ? 'lamp-amber-on' : 'lamp-standby-on';
        const offClass = p.tone === 'green' ? 'lamp-green-off' : p.tone === 'amber' ? 'lamp-amber-off' : 'lamp-standby';
        return html`<span className=${'lamp' + (p.active ? ' on' : '')}><span className=${'lamp-dot ' + (p.active ? onClass : offClass)} aria-hidden="true"></span>${p.label}</span>`;
      }

      function Simulator({ s, patch, onTap, onToggleSound, onMode }) {
        const r = s.reader;
        const ledState = r ? r.status : 'standby';
        const ledLabel = r
          ? (r.status === 'hadir' ? 'Hijau, tap berhasil tepat waktu' : 'Kuning, tap terlambat')
          : 'Standby, menunggu kartu';
        const lcd = r
          ? html`<div className="lcd-top"><span className="lcd-kicker">Kartu terbaca</span><span className="lcd-time mono">${r.time} WITA</span></div>
              <p className="lcd-name">${r.name}</p>
              <div className="lcd-bottom"><span>Kelas ${r.grade} · <span className="mono">${r.uid}</span></span>
                <span className=${'lcd-tag ' + r.status}>${STATUS_META[r.status].detail}</span></div>`
          : html`<div className="lcd-idle"><strong>Siap membaca kartu</strong><span>Pilih salah satu kartu pelajar virtual di bawah ini.</span></div>`;

        const waBody = s.messages.length === 0
          ? html`<div className="wa-empty"><${Icon} name="chat" /><strong>Belum ada notifikasi</strong>
              <p>Tap salah satu kartu siswa untuk melihat pesan otomatis yang dikirim ke orang tua atau wali.</p></div>`
          : html`<div className="wa-messages" aria-live="polite">${s.messages.map(m => html`<div key=${m.id} className="wa-msg"><div className="wa-msg-inner">
              <p className="wa-recipient">Kepada: ${m.parent} (${m.wa})</p>
              <div className="wa-bubble">${m.text}</div>
              <p className="wa-time">${m.time} WITA <span><${Icon} name="check" />Terkirim</span></p>
            </div></div>`)}</div><div id="chat-end"></div>`;

        const logBody = s.logs.length === 0
          ? html`<p className="note-box">Belum ada aktivitas tap pada sesi ini. Tap kartu siswa untuk mencatat kehadiran dan notifikasi.</p>`
          : html`<ul className="log-list">${s.logs.map(l => html`<li key=${l.id} className="log-item"><div>
              <p className="log-name">${l.name}</p><p className="log-meta">Kelas ${l.grade} · <span className="mono">${l.uid}</span></p>
              <p className="log-meta">WA: ${l.parent}</p></div>
              <div className="log-right"><${StatusBadge} status=${l.status} /><p className="log-time mono">${l.time} WITA</p></div></li>`)}</ul>`;

        return html`<div className="wrap"><div className="dash">
          <div className="page-head"><div><h1>Simulator Alat IoT &amp; Notifikasi WA Ortu</h1>
            <p>Klik kartu siswa untuk mensimulasikan tap di gerbang. Pesan WhatsApp hanya pratinjau, tidak dikirim ke nomor sungguhan.</p></div></div>
          <div className="sim-grid">
            <div className="stack">
              <section className="panel" aria-labelledby="reader-heading">
                <div className="panel-head"><h2 id="reader-heading">Mockup Reader RFID Gerbang</h2>
                  <button type="button" className="btn btn-outline btn-sm" onClick=${onToggleSound} aria-pressed=${String(s.soundOn)}>
                    <${Icon} name=${s.soundOn ? 'volume' : 'mute'} />Suara beep: ${s.soundOn ? 'Aktif' : 'Nonaktif'}</button></div>
                <div className=${s.flashKey > 0 ? 'tap-flash' : ''} key=${'flash-' + s.flashKey}>
                  <div className="device-housing">
                    <div className="device-top"><span className="device-brand"><${Icon} name="wifi" />SDN 033 RFID READER</span>
                      <div className="led-row" aria-live="polite">
                        <${LedLamp} active=${ledState === 'standby'} tone="slate" label="Standby" />
                        <${LedLamp} active=${ledState === 'hadir'} tone="green" label="Berhasil" />
                        <${LedLamp} active=${ledState === 'terlambat'} tone="amber" label="Terlambat" />
                      </div>
                    </div>
                    <div className="lcd">${lcd}</div>
                    <div className="tap-pad"><${Icon} name="waves" /><span>Area Tap Kartu ID / RFID</span></div>
                    <p className="device-foot" aria-live="polite">Indikator: ${ledLabel}</p>
                  </div>
                </div>
              </section>

              <section className="panel" aria-labelledby="mode-heading">
                <h2 id="mode-heading">Mode Waktu Simulasi</h2><p className="panel-sub" style=${{ marginTop: '4px' }}>Batas tepat waktu: 07:15 WITA</p>
                <fieldset className="mode-grid"><legend className="sr-only">Pilih mode waktu simulasi</legend>
                  <label className=${'mode-label' + (s.mode === 'ontime' ? ' selected' : '')}>
                    <input type="radio" name="mode-waktu" value="ontime" checked=${s.mode === 'ontime'} onChange=${() => onMode('ontime')} />
                    <span><span className="mode-title">Simulasi Tepat Waktu</span><span className="mode-desc">Sebelum 07:15 WITA, LED hijau</span></span></label>
                  <label className=${'mode-label' + (s.mode === 'late' ? ' selected' : '')}>
                    <input type="radio" name="mode-waktu" value="late" checked=${s.mode === 'late'} onChange=${() => onMode('late')} />
                    <span><span className="mode-title">Simulasi Terlambat</span><span className="mode-desc">Setelah 07:15 WITA, LED kuning</span></span></label>
                </fieldset>
              </section>

              <section className="panel" aria-labelledby="kartu-heading">
                <div className="panel-head"><h2 id="kartu-heading">Kartu ID Siswa Virtual</h2><p className="panel-sub">Klik kartu untuk men-tap ke reader</p></div>
                <div className="cards-grid">${s.students.map(st => html`<button key=${st.id} type="button" className="id-card" onClick=${() => onTap(st.id)}>
                  <span className="id-card-top"><span>SDN 033 BALIKPAPAN UTARA</span><${Icon} name="waves" /></span>
                  <span><span className="id-name">${st.name}</span>
                    <span className="id-sub">Kelas ${st.grade} · ${st.status === 'belum'
                      ? 'Belum absen'
                      : (st.time ? STATUS_META[st.status].label + ' ' + st.time : STATUS_META[st.status].label)}</span></span>
                  <span className="id-card-foot"><span className="id-uid mono">${st.uid}</span>
                    <span className="id-tap"><${Icon} name="tap" />Tap kartu</span></span>
                </button>`)}</div>
              </section>
            </div>

            <div className="stack">
              <section className="wa-panel" aria-labelledby="wa-heading">
                <div className="wa-head"><${Icon} name="chat" /><div><strong id="wa-heading">WhatsApp Orang Tua</strong><span>Pratinjau otomatis, bukan pengiriman sungguhan</span></div></div>
                <div className="wa-body">${waBody}</div>
              </section>
              <section className="panel" aria-labelledby="log-heading">
                <h2 id="log-heading">Log Aktivitas Terbaru (${s.logs.length})</h2>${logBody}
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
              return html`<article key=${st.id} className="note-card">
                <div className="note-top"><div><p className="note-name">${st.name}</p>
                  <p className="note-meta">Kelas ${st.grade} · NISN ${st.nisn} · Orang Tua: ${st.parent}</p></div>
                  <${StatusBadge} status="izin" /></div>
                <div className="note-facts">
                  <p>No. surat simulasi: <span className="mono">${st.note.no}</span></p>
                  <p>Tanggal: ${st.note.date} · Dari: ${st.note.from}</p>
                  <p>Alasan: ${st.note.reason}</p>
                </div>
                <button type="button" className="btn btn-outline btn-sm" style=${{ marginTop: '14px' }} onClick=${() => onToggleNote(st.id)} aria-expanded=${String(open)}>
                  <${Icon} name="eye" cls="ic-sm" />${open ? 'Tutup isi surat' : 'Baca isi surat'}</button>
                ${open ? html`<div className="note-letter"><p className="note-letter-head">Contoh isi surat keterangan</p>${st.note.text}</div>` : ''}
              </article>`;
            })}</div>`;

        return html`<div className="wrap"><div className="dash">
          <div className="page-head"><div><h1>Surat Sakit dan Izin Siswa</h1>
            <p>Daftar keterangan ketidakhadiran siswa berstatus Izin/Sakit. Pilih kelas, lalu buka isi surat untuk membacanya.</p></div>
            <div className="field" style=${{ minWidth: '180px' }}><label htmlFor="filter-kelas-surat">Kelas</label>
              <select id="filter-kelas-surat" className="select" value=${s.noteGrade} onChange=${e => patch({ noteGrade: e.target.value })}>
                <option value="all">Semua kelas</option>
                ${[1, 2, 3, 4, 5, 6].map(g => html`<option key=${g} value=${String(g)}>Kelas ${g}</option>`)}
              </select></div>
          </div>
          <section className="panel" aria-labelledby="tambah-surat-heading">
            <h2 id="tambah-surat-heading">Tambah Keterangan Izin/Sakit</h2>
            <p className="panel-sub" style=${{ marginTop: '4px' }}>${s.apiOnline
              ? 'Tersimpan pada API lokal dan langsung mengubah status siswa menjadi Izin/Sakit'
              : 'Mode offline: tersimpan di localStorage browser dan langsung mengubah status siswa menjadi Izin/Sakit'}</p>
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

        return html`<div className="wrap"><div className="dash">
          <section className="child-head" aria-labelledby="anak-heading">
            <p>Statistik Kehadiran Anak · ${ROLE_META.ortu.label}</p>
            <h1 id="anak-heading">${st.name}</h1>
            <p>Kelas ${st.grade} · NISN ${st.nisn} · ${st.parent}</p>
          </section>
          <section className="panel" aria-labelledby="status-anak-heading">
            <div className="section-head" style=${{ marginBottom: 0 }}><h2 id="status-anak-heading">Kehadiran Hari Ini</h2><p>Hanya menampilkan data anak ini</p></div>
            <div className="child-status"><${StatusBadge} status=${st.status} />
              <span className="child-value">${st.status === 'hadir' || st.status === 'terlambat' ? '1' : '0'} dari 1</span>
              <span style=${{ fontSize: '13px', color: 'var(--muted)' }}>tercatat hadir hari ini</span></div>
            <div className="note-facts" style=${{ marginTop: '20px' }}>
              <p>Jam tap: <span className="mono">${st.time ? st.time + ' WITA' : 'Belum ada tap'}</span></p>
              <p>Notifikasi WhatsApp: ${st.waStatus === 'terkirim' ? 'Terkirim ke ' + st.wa : 'Menunggu tap kartu'}</p>
              ${st.status === 'izin' && st.note ? html`<p>Keterangan: ${st.note.reason}</p>` : ''}
            </div>
          </section>
          <section className="panel" aria-labelledby="rincian-anak-heading">
            <h2 id="rincian-anak-heading">Ringkasan Status Anak</h2>
            <p className="panel-sub" style=${{ marginTop: '4px' }}>Angka 1 menunjukkan status anak hari ini</p>
            <div style=${{ marginTop: '12px' }}>${statuses.map(pair => html`<div key=${pair[0]} className="child-bar-row"><span>${pair[1]}</span><span className="child-bar-val tabular">${st.status === pair[0] ? '1' : '0'}</span></div>`)}</div>
          </section>
          <section className="panel" aria-labelledby="wa-anak-heading">
            <h2 id="wa-anak-heading">Pesan Notifikasi Anak</h2>
            ${msg ? html`<div className="wa-body" style=${{ marginTop: '14px', minHeight: 0, borderRadius: 'var(--radius-sm)', padding: '14px' }}><div className="wa-msg"><div className="wa-msg-inner">
              <p className="wa-recipient">Kepada: ${msg.parent} (${msg.wa})</p>
              <div className="wa-bubble">${msg.text}</div>
              <p className="wa-time">${msg.time} WITA <span><${Icon} name="check" cls="ic-sm" />Terkirim</span></p>
            </div></div></div>` : html`<p className="note-box" style=${{ marginTop: '14px' }}>Belum ada pesan notifikasi untuk anak ini pada sesi simulasi ini.</p>`}
            <p className="contact-note">Tampilan orang tua tidak menampilkan data siswa lain, rekap kelas, atau panel simulator. Seluruh data adalah simulasi.</p>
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
          mode: 'ontime',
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
          loginRole: initSession ? initSession.role : 'admin',
          loginParentId: initSession && initSession.parentId ? initSession.parentId : PARENT_DEMOS[0].studentId,
          loginUser: 'admin',
          loginPass: 'admin123',
          loginError: '',
          loginErrorAt: 0,
          loginBusy: false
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
          const activeNav = document.querySelector('.desktop-nav .nav-btn[aria-current="page"]');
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
              patch(Object.assign({}, local || {}, {
                apiOnline: false, publicStats: null, loading: false,
                reader: local ? (local.reader || null) : null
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
            loginErrorAt: Date.now(), actionNotice: '', noteBusy: false, loginBusy: false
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
          patch({ tab: tab, actionNotice: '', noteSuccess: '' });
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
          const r = ROLE_META[s.loginRole];
          if (s.loginUser.trim() !== r.account || s.loginPass !== r.pass) {
            patch({ loginError: 'Username atau password tidak cocok dengan akun demo ' + r.label + '. Gunakan ' + r.account + ' / ' + r.pass + '.', loginErrorAt: Date.now() });
            return;
          }
          const payload = { role: s.loginRole, username: s.loginUser.trim(), password: s.loginPass };
          if (s.loginRole === 'ortu') payload.parentId = s.loginParentId;
          patch({ loginBusy: true, loginError: '' });
          try {
            const data = await apiRequest('/login', { method: 'POST', body: JSON.stringify(payload) });
            persistApiSession({ token: data.token, role: data.session.role, parentId: data.session.parentId });
            patch(Object.assign({}, data.state, {
              session: data.session, publicStats: data.public, apiOnline: true,
              tab: defaultTab(data.session.role), loginOpen: false, loginBusy: false,
              loginError: '', loginErrorAt: 0, search: '', filterGrade: 'all',
              filterStatus: 'all', noteGrade: 'all', openNotes: {}, noteError: '', noteSuccess: '', actionNotice: ''
            }));
            window.scrollTo({ top: 0, behavior: 'auto' });
          } catch (err) {
            if (!isNetworkError(err)) {
              patch({ loginBusy: false, loginError: err.message, loginErrorAt: Date.now() });
              return;
            }
            const local = loadLocalState();
            const session = { role: s.loginRole };
            if (s.loginRole === 'ortu') session.parentId = s.loginParentId;
            persistApiSession(Object.assign({ token: 'offline' }, session));
            patch(Object.assign({}, local || {
              students: cloneInitial(), mode: 'ontime', soundOn: true, reader: null, messages: [], logs: [], seq: 0, noteSeq: 0
            }, {
              session, apiOnline: false, publicStats: null, tab: defaultTab(session.role), loginOpen: false, loginBusy: false,
              loginError: '', loginErrorAt: 0, search: '', filterGrade: 'all',
              filterStatus: 'all', noteGrade: 'all', openNotes: {}, noteError: '', noteSuccess: '',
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
            loginParentId: PARENT_DEMOS[0].studentId, loginUser: ROLE_META.admin.account,
            loginPass: ROLE_META.admin.pass, loginError: '', loginErrorAt: 0, loginBusy: false,
            search: '', filterGrade: 'all', filterStatus: 'all', noteGrade: 'all', openNotes: {},
            noteError: '', noteSuccess: '', actionNotice: ''
          });
          apiRequest('/public')
            .then(pub => patch({ publicStats: pub, apiOnline: true }))
            .catch(() => patch({ publicStats: null, apiOnline: false }));
          window.scrollTo({ top: 0, behavior: 'auto' });
        };

        const localTap = student => {
          const status = s.mode === 'ontime' ? 'hadir' : 'terlambat';
          const times = s.mode === 'ontime' ? ONTIME_TIMES : LATE_TIMES;
          const seq = Number.isFinite(s.seq) ? s.seq : s.logs.length;
          const time = times[(student.id + seq) % times.length];
          const entryId = Date.now() + '-' + student.id + '-' + seq;
          const students = s.students.map(st => {
            if (st.id !== student.id) return st;
            const updated = Object.assign({}, st, { time: time, status: status, waStatus: 'terkirim' });
            delete updated.note;
            return updated;
          });
          const reader = { studentId: student.id, name: student.name, grade: student.grade, uid: student.uid, time: time, status: status };
          const messages = s.messages.concat([{
            id: entryId, studentId: student.id, name: student.name, grade: student.grade,
            parent: student.parent, wa: student.wa, status: status, time: time,
            text: buildWaMessage(student, status, time)
          }]);
          const logs = [{
            id: entryId, name: student.name, grade: student.grade, uid: student.uid,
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

        const onReset = async () => {
          if (role !== 'admin') return;
          const resetUi = {
            search: '', filterGrade: 'all', filterStatus: 'all', noteGrade: 'all',
            openNotes: {}, noteStudentId: 1, noteReason: '', noteFrom: '',
            noteError: '', noteSuccess: '', flashKey: 0,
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
            students: cloneInitial(), mode: 'ontime', soundOn: true, reader: null,
            messages: [], logs: [], seq: 0, noteSeq: 0, publicStats: null
          }, resetUi));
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
          content = html`<${Simulator} s=${s} patch=${patch} onTap=${onTap} onToggleSound=${onToggleSound} onMode=${onMode} />`;
        } else if (s.tab === 'sakit') {
          content = html`<${Sakit} s=${s} patch=${patch} onToggleNote=${onToggleNote} onCreateNote=${onCreateNote} />`;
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

        const shell = html`<${React.Fragment}><${Header} session=${s.session} tab=${s.tab} nav=${nav} loginOpen=${s.loginOpen} onTab=${onTab} onLogin=${onLoginOpen} onBack=${onBack} onLogout=${onLogout} onReset=${onReset} />
          <main id="konten-utama" className=${!s.session && s.loginOpen ? 'login-main' : undefined} tabIndex="-1">${loadingBar}${noticeBar}${content}</main>
          <${Footer} nav=${nav} tab=${s.tab} onTab=${onTab} apiOnline=${s.apiOnline} storage=${s.publicStats && s.publicStats.storage} /></${React.Fragment}>`;

        return !s.session && s.loginOpen
          ? html`<div className="login-shell">${shell}</div>`
          : html`<${React.Fragment}>${shell}</${React.Fragment}>`;
      }
