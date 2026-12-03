// Arcadia Cup 2027 - Official Web Summary & Live Standings
let tournamentData = null;
let currentTab = 'standings';
let refreshTimer = null;
let countdownSecs = 15;

document.addEventListener('DOMContentLoaded', () => {
  initSplashScreen();
  initApp();
  setupTabs();
  setupRefresh();
});

function initSplashScreen() {
  const overlay = document.getElementById('splashOverlay');
  if (!overlay) return;

  let dismissed = false;
  const dismiss = () => {
    if (dismissed) return;
    dismissed = true;
    overlay.classList.add('hidden');
    setTimeout(() => {
      if (overlay.parentNode) {
        overlay.parentNode.removeChild(overlay);
      }
    }, 900);
  };

  overlay.addEventListener('click', dismiss);
  overlay.addEventListener('touchstart', dismiss, { passive: true });
  setTimeout(dismiss, 1900);
}

async function initApp() {
  await fetchTournamentData();
  startAutoRefresh();
}

async function fetchTournamentData(isManual = false) {
  const refreshBtn = document.getElementById('refreshBtn');
  const refreshText = document.getElementById('refreshText');
  const lastUpdatedEl = document.getElementById('lastUpdated');

  if (refreshBtn) refreshBtn.disabled = true;
  if (refreshText) refreshText.textContent = 'UPDATING...';

  try {
    // Try live API first on custom hosts, or fetch fresh JSON with CDN/browser cache buster
    let response;
    const isGitHubPages = typeof window !== 'undefined' &&
      window.location &&
      /github\.io/i.test(window.location.hostname || '');
    const cacheBusterUrl = `tournament_data.json?_=${Date.now()}`;

    if (isGitHubPages) {
      response = await fetch(cacheBusterUrl, { cache: 'no-store' });
    } else {
      try {
        response = await fetch('/api/publication', { cache: 'no-store' });
        if (!response.ok) throw new Error('API not available');
      } catch (_) {
        response = await fetch(cacheBusterUrl, { cache: 'no-store' });
      }
    }

    if (!response.ok) throw new Error('Failed to load tournament data');
    tournamentData = await response.json();

    renderAll();

    const now = new Date();
    if (lastUpdatedEl) {
      lastUpdatedEl.textContent = `Updated ${now.toLocaleTimeString()}`;
    }
  } catch (err) {
    console.error('Error fetching tournament data:', err);
    if (lastUpdatedEl) lastUpdatedEl.textContent = 'Sync issue. Retrying...';
  } finally {
    if (refreshBtn) refreshBtn.disabled = false;
    if (refreshText) refreshText.textContent = 'REFRESH LIVE RESULTS';
    countdownSecs = 15;
  }
}

function startAutoRefresh() {
  if (refreshTimer) clearInterval(refreshTimer);
  refreshTimer = setInterval(() => {
    countdownSecs--;
    const countdownEl = document.getElementById('countdownLabel');
    if (countdownEl) countdownEl.textContent = `(${countdownSecs}s)`;

    if (countdownSecs <= 0) {
      fetchTournamentData();
    }
  }, 1000);
}

function setupRefresh() {
  const refreshBtn = document.getElementById('refreshBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      fetchTournamentData(true);
    });
  }
}

function setupTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');

  function activateTab(tabId) {
    if (!['standings', 'roster', 'pairings', 'courses', 'ledger', 'rules'].includes(tabId)) return;
    currentTab = tabId;
    tabButtons.forEach(b => {
      if (b.getAttribute('data-tab') === currentTab) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });
    renderTabContent();
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      if (tab === 'courses') {
        selectedCourseId = null;
      }
      window.location.hash = tab;
      activateTab(tab);
    });
  });

  const hash = window.location.hash.replace('#', '');
  if (hash && ['standings', 'roster', 'pairings', 'courses', 'ledger', 'rules'].includes(hash)) {
    activateTab(hash);
  }
}

function renderAll() {
  if (!tournamentData) return;
  renderBirdiePots();
  renderTabContent();
}

// -------------------------------------------------------------
// BIRDIE POT CARDS RENDERING
// -------------------------------------------------------------
function renderBirdiePots() {
  const potsContainer = document.getElementById('birdiePotsGrid');
  if (!potsContainer || !tournamentData.birdiePots) return;

  const pots = tournamentData.birdiePots;
  const coursePots = pots.coursePots || [];

  let html = '';

  // Course Pots
  coursePots.forEach(cp => {
    const isShortCourse = cp.isShortCourse || /bootlegger|dozen|threetops|short/i.test(cp.courseName || '');
    html += `
      <div class="pot-card ${isShortCourse ? 'short-course-pot-card' : ''}" onclick="openBirdiePotModal('${cp.id}')">
        <div>
          <div class="pot-header">
            <span class="pot-badge ${isShortCourse ? 'badge-purple' : ''}">${isShortCourse ? '⛳ SHORT COURSE POT' : 'ROUND POT'}</span>
            <span class="pot-click-hint" style="${isShortCourse ? 'color: var(--purple-light);' : ''}">DETAILS &rarr;</span>
          </div>
          <div class="pot-amount" style="${isShortCourse ? 'color: var(--purple-light);' : ''}">$${cp.roundPot.toFixed(2)}</div>
          <div class="pot-name">${cp.courseName}</div>
          <div class="pot-sub">${cp.birdieCount} Birdies • Last: Hole ${cp.lastBirdieHole} (${cp.lastBirdieGolfers.join(', ')})</div>
        </div>
      </div>
    `;
  });

  // Cumulative Trip Pot Card
  html += `
    <div class="pot-card cumulative-card" onclick="openBirdiePotModal('cumulative')">
      <div>
        <div class="pot-header">
          <span class="pot-badge" style="background: rgba(255,215,120,0.3); color: #fff;">GRAND TRIP POT</span>
          <span class="pot-click-hint" style="color: #fff;">DETAILS &rarr;</span>
        </div>
        <div class="pot-amount" style="color: #fff;">$${pots.cumulativeTripPot.toFixed(2)}</div>
        <div class="pot-name">Cumulative Trip Pot</div>
        <div class="pot-sub">Accumulates Across All Rounds • Won on Final Round Hole 18!</div>
      </div>
    </div>
  `;

  potsContainer.innerHTML = html;
}

// -------------------------------------------------------------
// TAB CONTENT ROUTER
// -------------------------------------------------------------
function renderTabContent() {
  const container = document.getElementById('tabContent');
  if (!container || !tournamentData) return;

  if (currentTab === 'standings') {
    renderStandingsTab(container);
  } else if (currentTab === 'roster') {
    renderRosterTab(container);
  } else if (currentTab === 'pairings') {
    renderPairingsTab(container);
  } else if (currentTab === 'courses') {
    renderCoursesTab(container);
  } else if (currentTab === 'ledger') {
    renderBirdieLedgerTab(container);
  } else if (currentTab === 'rules') {
    renderRulesTab(container);
  }
}

// -------------------------------------------------------------
// PLAYERS & ROSTER TAB
// -------------------------------------------------------------
let rosterFilter = 'all';

function setRosterFilter(filter) {
  rosterFilter = filter;
  const container = document.getElementById('tabContent');
  if (container && currentTab === 'roster') {
    renderRosterTab(container);
  }
}

function renderRosterTab(container) {
  if (!tournamentData) return;
  const roster = (tournamentData.tournament && tournamentData.tournament.roster) || [];
  const standings = tournamentData.standings || [];

  const isRound1Finished = tournamentData.isRound1Finished === true ||
    standings.some(s => (s.roundsPlayed || 0) > 0);

  const players = roster.map((p, idx) => {
    const stand = standings.find(s => s.playerId === p.id) || {};
    const hcp = typeof p.handicapIndex === 'number' ? p.handicapIndex : (stand.handicapIndex ?? 10.0);
    const bluffsHcp = p.courseHcpBluffs ?? Math.round(hcp * (137 / 113) + (73.5 - 72.0));
    const southHcp = p.courseHcpSouth ?? Math.round(hcp * (134 / 113) + (72.8 - 72.0));
    const rank = p.rank ?? stand.rank ?? (idx + 1);
    const isCaptain = isRound1Finished && (p.isCaptain ?? (rank <= 4));
    let seed = 'TBD';
    if (isRound1Finished) {
      if (p.seed && p.seed !== 'TBD') {
        seed = p.seed;
      } else if (stand.seed && stand.seed !== 'TBD') {
        seed = stand.seed;
      } else {
        seed = isCaptain ? `Seed #${rank} Captain` : `Draft Pool #${rank}`;
      }
    }
    const nameParts = p.name ? p.name.split(' ') : ['Golfer'];
    const initials = p.initials || nameParts.map(n => n[0]).join('').substring(0, 2).toUpperCase();

    return {
      ...p,
      ...stand,
      id: p.id,
      name: p.name,
      nickname: p.nickname || nameParts[0],
      initials,
      handicapIndex: hcp,
      courseHcpBluffs: bluffsHcp,
      courseHcpSouth: southHcp,
      rank,
      isCaptain,
      seed,
      phone: p.phone || stand.phone || '',
      tee: p.tee || stand.tee || 'Blue',
    };
  });

  const filteredPlayers = players.filter(p => {
    if (!isRound1Finished) return true;
    if (rosterFilter === 'captains') return p.isCaptain;
    if (rosterFilter === 'pool') return !p.isCaptain;
    return true;
  });

  const avgHcp = players.length > 0
    ? (players.reduce((sum, p) => sum + p.handicapIndex, 0) / players.length).toFixed(1)
    : '0.0';

  let html = `
    <div class="roster-header-section">
      <div class="section-header">
        <div>
          <h2 class="section-title">Official Tournament Roster &amp; Profiles</h2>
          <p class="section-sub">8-Player Field • USGA Handicap Indexes • Course Handicaps &amp; Contact Directory</p>
        </div>
      </div>

      <!-- QUICK FIELD STATS STRIP -->
      <div class="roster-stats-strip">
        <div class="stat-pill">
          <span class="stat-pill-label">COMPETING FIELD</span>
          <span class="stat-pill-val">8 Golfers</span>
        </div>
        <div class="stat-pill">
          <span class="stat-pill-label">CAPTAIN SEEDS</span>
          <span class="stat-pill-val ${!isRound1Finished ? 'tbd-val' : ''}">${isRound1Finished ? 'Top 4 (#1–#4)' : 'TBD'}</span>
          ${!isRound1Finished ? '<span class="stat-pill-hint">Determined After Round 1</span>' : ''}
        </div>
        <div class="stat-pill">
          <span class="stat-pill-label">DRAFT POOL</span>
          <span class="stat-pill-val ${!isRound1Finished ? 'tbd-val' : ''}">${isRound1Finished ? 'Seeds #5–#8' : 'TBD'}</span>
          ${!isRound1Finished ? '<span class="stat-pill-hint">Determined After Round 1</span>' : ''}
        </div>
        <div class="stat-pill">
          <span class="stat-pill-label">FIELD AVG HCP</span>
          <span class="stat-pill-val">${avgHcp}</span>
        </div>
      </div>

      <!-- FILTER TABS (All / Captains / Draft Pool) -->
      <div class="roster-filters" role="group" aria-label="Roster Filters">
        <button class="filter-chip ${rosterFilter === 'all' ? 'active' : ''}" onclick="setRosterFilter('all')" type="button">
          All Players (${players.length})
        </button>
        ${isRound1Finished ? `
          <button class="filter-chip ${rosterFilter === 'captains' ? 'active' : ''}" onclick="setRosterFilter('captains')" type="button">
            👑 Captain Seeds (4)
          </button>
          <button class="filter-chip ${rosterFilter === 'pool' ? 'active' : ''}" onclick="setRosterFilter('pool')" type="button">
            🎯 Draft Pool (4)
          </button>
        ` : `
          <span class="filter-tbd-note">⏳ Captain seeds (#1–#4) &amp; draft pool (#5–#8) assigned after Round 1</span>
        `}
      </div>
    </div>

    <!-- PLAYERS GRID -->
    <div class="roster-grid">
  `;

  filteredPlayers.forEach(p => {
    const isCaptain = p.isCaptain;
    const isTbd = p.seed === 'TBD' || !isRound1Finished;
    const badgeClass = isTbd ? 'tbd-badge' : (isCaptain ? 'captain-badge' : 'pool-badge');
    const badgeText = isTbd ? 'Seed: TBD' : p.seed;
    const teeColor = (p.tee || 'Blue').toLowerCase().includes('blue') ? '#1e88e5' : '#e0e0e0';
    const cleanPhone = (p.phone || '').replace(/[^0-9]/g, '');

    html += `
      <article class="player-card ${isCaptain ? 'captain-card' : ''}" onclick="openPlayerModal('${p.id}')" tabindex="0" role="button" aria-label="View profile for ${p.name}">
        <div class="player-card-header">
          <div class="player-avatar-wrap">
            <div class="player-avatar-initials">${p.initials}</div>
            ${isCaptain ? '<span class="captain-crown" title="Seed Captain">👑</span>' : ''}
          </div>

          <div class="player-header-info">
            <div class="player-title-row">
              <h3 class="player-full-name">${p.name}</h3>
              <span class="nickname-badge">"${p.nickname}"</span>
            </div>
            <div class="seed-badge ${badgeClass}">${badgeText}</div>
          </div>
        </div>

        <div class="player-specs-grid">
          <div class="spec-cell">
            <span class="spec-label">USGA HCP INDEX</span>
            <span class="spec-val hcp-val">${p.handicapIndex.toFixed(1)}</span>
          </div>

          <div class="spec-cell">
            <span class="spec-label">PLAYING TEE</span>
            <div class="tee-display">
              <span class="tee-dot" style="background-color: ${teeColor};"></span>
              <span class="spec-val" style="font-size: 1.05rem;">${p.tee} Tees</span>
            </div>
          </div>

          <div class="spec-cell">
            <span class="spec-label">THE BLUFFS HCP</span>
            <span class="spec-val">${p.courseHcpBluffs}</span>
            <span class="spec-sub">Rating 73.5 • Slope 137</span>
          </div>

          <div class="spec-cell">
            <span class="spec-label">SOUTH COURSE HCP</span>
            <span class="spec-val">${p.courseHcpSouth}</span>
            <span class="spec-sub">Rating 72.8 • Slope 134</span>
          </div>
        </div>

        <div class="player-card-footer" onclick="event.stopPropagation()">
          ${p.phone ? `
            <div class="player-contact-actions">
              <a href="tel:${cleanPhone}" class="contact-btn call-btn" title="Call ${p.nickname}">
                <span>📞</span>
                <span>Call</span>
              </a>
              <a href="sms:${cleanPhone}" class="contact-btn text-btn" title="Text ${p.nickname}">
                <span>💬</span>
                <span>Text</span>
              </a>
            </div>
          ` : `
            <div style="font-size: 0.85rem; color: var(--text-muted); font-style: italic;">Contact on file</div>
          `}
          <button type="button" class="view-profile-btn" onclick="openPlayerModal('${p.id}')">
            <span>Scorecard &amp; Stats</span>
            <span>&rarr;</span>
          </button>
        </div>
      </article>
    `;
  });

  html += `
    </div>
  `;

  container.innerHTML = html;
}

// -------------------------------------------------------------
// STANDINGS TAB
// -------------------------------------------------------------
function renderStandingsTab(container) {
  const standings = tournamentData.standings || [];
  const isRound1Finished = tournamentData.isRound1Finished === true ||
    standings.some(s => (s.roundsPlayed || 0) > 0);

  let html = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Cumulative Tournament Standings</h2>
        <p class="section-sub">Click any player to inspect hole-by-hole scorecards, handicap strokes & team point contribution.</p>
      </div>
    </div>

    ${!isRound1Finished ? `
      <div class="standings-notice-card">
        ⛳ <strong>Pre-Tournament Standings:</strong> Official Captain seeds (#1–#4) and Draft Pool positions (#5–#8) are determined by Round 1 scores at Arcadia Bluffs.
      </div>
    ` : ''}

    <div class="table-card">
      <table class="standings-table">
        <thead>
          <tr>
            <th>Rank / Golfer</th>
            <th>Rounds</th>
            <th>Total Stableford</th>
            <th>Birdies</th>
            <th>Gross Avg</th>
            <th>Net Avg</th>
            <th>Draft Status</th>
          </tr>
        </thead>
        <tbody>
  `;

  standings.forEach((player, idx) => {
    const isLeader = isRound1Finished && player.rank === 1;
    const rankClass = isLeader ? 'rank-1' : 'rank-other';
    const rowClass = isLeader ? 'clickable-row leader-row' : 'clickable-row';
    const seedDisplay = isRound1Finished ? (player.seed || `Seed #${player.rank}`) : 'TBD';
    const rankDisplay = isRound1Finished ? player.rank : (idx + 1);

    html += `
      <tr class="${rowClass}" onclick="openPlayerModal('${player.playerId}')">
        <td>
          <div class="player-cell">
            <span class="rank-badge ${rankClass}">${rankDisplay}</span>
            <div>
              <div class="player-name-link">${player.name}</div>
              <span class="player-seed-tag ${!isRound1Finished ? 'tbd-tag' : ''}">${seedDisplay}</span>
            </div>
          </div>
        </td>
        <td><strong>${player.roundsPlayed}</strong></td>
        <td><span class="points-cell">${player.totalPoints} pts</span></td>
        <td><strong style="color: var(--cyan);">${player.birdies}</strong></td>
        <td>${player.grossAvg.toFixed(1)}</td>
        <td>${player.netAvg.toFixed(1)}</td>
        <td><span style="font-weight: 700; color: ${isRound1Finished && player.rank <= 4 ? 'var(--gold-light)' : 'var(--text-muted)'};">${seedDisplay}</span></td>
      </tr>
    `;
  });

  html += `
        </tbody>
      </table>
    </div>

    <div style="margin-top: 14px; padding: 12px 16px; background: rgba(168, 85, 247, 0.1); border: 1px solid rgba(168, 85, 247, 0.3); border-radius: 10px; font-size: 0.86rem; color: #d8b4fe; display: flex; align-items: center; gap: 10px;">
      <span style="font-size: 1.2rem;">⛳</span>
      <div>
        <strong>Regulation Play Only:</strong> Stableford tournament standings and point totals reflect 18-hole regulation courses only. Short courses (e.g., Bootlegger, The Dozen) are excluded from Stableford points and count solely toward the Birdie Pot challenge.
      </div>
    </div>
  `;

  container.innerHTML = html;
}

// -------------------------------------------------------------
// PAIRINGS & TEE TIMES TAB (INCLUDES "TBD BEFORE FINAL ROUND")
// -------------------------------------------------------------
function renderPairingsTab(container) {
  const pairings = tournamentData.pairings || [];

  let html = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Schedule, Tee Times & 2-Man Pairings</h2>
        <p class="section-sub">AI-optimized pairings ensure equal rotation across all 7 other golfers over the trip.</p>
      </div>
    </div>
  `;

  pairings.forEach(round => {
    const isShort = round.isShortCourse || 
      /bootlegger|dozen|threetops|short/i.test(round.title || '') || 
      /bootlegger|dozen|threetops|short/i.test(round.courseName || '') || 
      (round.holeCount && round.holeCount !== 18);

    if (isShort) {
      // SPECIAL SHORT COURSE CARD (NO 2-MAN TEAMS, BIRDIE POT ONLY)
      const holesLabel = round.holeCount ? `${round.holeCount} HOLES` : 'SHORT COURSE';
      html += `
        <div class="pairing-round-card" style="border: 2px solid #a855f7; background: linear-gradient(145deg, #181028, #100b1e); box-shadow: 0 4px 20px rgba(168, 85, 247, 0.18);">
          <div class="pairing-round-header" style="border-bottom: 1px solid rgba(168, 85, 247, 0.3);">
            <div>
              <div style="display: inline-flex; align-items: center; gap: 6px; background: rgba(168, 85, 247, 0.22); border: 1px solid #a855f7; color: #e9d5ff; padding: 4px 10px; border-radius: 6px; font-size: 0.78rem; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 6px;">
                ⛳ SHORT COURSE (${holesLabel}) &bull; BIRDIE POT ONLY
              </div>
              <div class="pairing-round-title" style="color: #f3e8ff;">${round.title}</div>
              <div class="pairing-meta" style="color: #c084fc;">${round.date || 'Short Course'} &bull; Birdie Pot Challenge Only (Not Counted in Stableford)</div>
            </div>
          </div>
          <div style="padding: 16px 20px; text-align: left; color: #e9d5ff;">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
              <span style="font-size: 1.3rem;">🏌️‍♂️</span>
              <strong style="font-size: 1.05rem; color: #fff;">Casual Group Play &bull; Birdie Pot Only</strong>
            </div>
            <p style="margin: 0 0 14px 0; font-size: 0.90rem; color: #d8b4fe; line-height: 1.5;">
              Casual foursomes with no 2-man match teams. Excluded from 2-man pairings and Stableford standings. All birdies count for the cash Birdie Pot ($2/birdie per player: $1 round pot, $1 trip pot)!
            </p>
            ${round.groups && round.groups.length > 0 ? `
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px;">
                ${round.groups.map(g => {
                  let playerList = g.players || [];
                  if (!playerList || playerList.length === 0) {
                    playerList = [];
                    const extractP = (p, defaultHcp) => {
                      if (!p) return;
                      if (typeof p === 'string') {
                        const match = tournamentData.tournament && tournamentData.tournament.roster 
                          ? tournamentData.tournament.roster.find(r => r.nickname === p || r.name.includes(p)) 
                          : null;
                        playerList.push({ name: p, handicap: match ? match.handicapIndex : defaultHcp });
                      } else {
                        playerList.push({ name: p.name || p.fullName || p.nickname || 'Golfer', handicap: p.handicapIndex ?? p.handicap ?? defaultHcp });
                      }
                    };
                    if (g.teamA) {
                      if (Array.isArray(g.teamA.players)) g.teamA.players.forEach(p => extractP(p, 10));
                      else { extractP(g.teamA.player1, 10); extractP(g.teamA.player2, 14); }
                    }
                    if (g.teamB) {
                      if (Array.isArray(g.teamB.players)) g.teamB.players.forEach(p => extractP(p, 10));
                      else { extractP(g.teamB.player1, 10); extractP(g.teamB.player2, 14); }
                    }
                  }
                  return `
                  <div style="background: rgba(30, 16, 51, 0.7); border: 1px solid rgba(168, 85, 247, 0.5); border-radius: 10px; padding: 12px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; border-bottom: 1px solid rgba(168, 85, 247, 0.3); padding-bottom: 6px;">
                      <strong style="color: #f3e8ff; font-size: 0.88rem;">GROUP ${g.groupNumber} &bull; ⏱ ${g.teeTime}</strong>
                      <span style="font-size: 0.72rem; color: #d8b4fe; background: rgba(168, 85, 247, 0.3); padding: 2px 6px; border-radius: 4px; font-weight: 800;">CASUAL FOURSOME</span>
                    </div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px;">
                      ${playerList.map(p => `
                        <div style="background: rgba(15, 8, 24, 0.8); border: 1px solid rgba(168, 85, 247, 0.25); border-radius: 6px; padding: 6px 8px; display: flex; justify-content: space-between; align-items: center;">
                          <span style="font-size: 0.85rem; font-weight: 700; color: #fff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${p.name}</span>
                          <span style="font-size: 0.78rem; font-weight: 900; color: #c084fc; margin-left: 4px;">H${typeof p.handicap === 'number' ? p.handicap.toFixed(1) : p.handicap || ''}</span>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
                }).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      `;
    } else if (round.isFinalDraft) {
      // SPECIAL "TBD BEFORE FINAL ROUND" BLANK PAIRING DISPLAY
      html += `
        <div class="tbd-banner-card">
          <div class="tbd-main-banner">${round.banner}</div>
          <h3 style="font-size: 1.4rem; color: #fff; margin-bottom: 8px;">${round.title}</h3>
          <p class="tbd-subtext">${round.bannerSub}</p>

          <div style="background: rgba(0,0,0,0.3); border-radius: 12px; padding: 16px; margin: 16px auto; max-width: 680px; text-align: left;">
            <div style="font-weight: 900; color: var(--gold); font-size: 0.85rem; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 8px;">
              Live Selection Draft Order (Seeds #1 through #8):
            </div>
            <ul style="color: var(--text-main); font-size: 0.9rem; padding-left: 20px; line-height: 1.6;">
              ${round.draftRules.map(r => `<li>${r}</li>`).join('')}
            </ul>
          </div>

          <div class="draft-diagram-grid">
            ${round.groups.map(g => `
              <div class="draft-match-box">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                  <strong style="color: var(--cyan);">${g.teeTime}</strong>
                  <span style="font-size: 0.75rem; color: var(--gold); font-weight: 800;">${g.flight}</span>
                </div>
                <div class="draft-slot">
                  <div style="font-size: 0.72rem; color: var(--gold); font-weight: 800;">${g.teamA.name}</div>
                  <div style="font-weight: 700; color: #fff;">${g.teamA.captain}</div>
                  <div style="font-size: 0.82rem; color: var(--text-muted); font-style: italic;">+ ${g.teamA.partner}</div>
                </div>
                <div class="vs-divider">VS</div>
                <div class="draft-slot" style="border-left-color: var(--cyan);">
                  <div style="font-size: 0.72rem; color: var(--cyan); font-weight: 800;">${g.teamB.name}</div>
                  <div style="font-weight: 700; color: #fff;">${g.teamB.captain}</div>
                  <div style="font-size: 0.82rem; color: var(--text-muted); font-style: italic;">+ ${g.teamB.partner}</div>
                </div>
              </div>
            `).join('')}
          </div>
          <div style="margin-top: 18px; font-size: 0.85rem; color: #e57373; font-weight: 700;">
            ⚠️ Final Round Scoring: Modified Stableford (-1 Double Bogey penalty in effect)
          </div>
        </div>
      `;
    } else {
      // PRELIMINARY ROUNDS PAIRINGS
      html += `
        <div class="pairing-round-card">
          <div class="pairing-round-header">
            <div>
              <div class="pairing-round-title">${round.title}</div>
              <div class="pairing-meta">${round.date} • ${round.format}</div>
            </div>
          </div>

          <div class="groups-grid">
            ${round.groups.map(g => `
              <div class="group-box">
                <div class="group-tee-time">
                  <span>⏱ ${g.teeTime}</span>
                  <span style="font-size: 0.8rem; color: var(--text-muted);">Group ${g.groupNumber}</span>
                </div>

                <div class="two-man-team">
                  <div class="team-badge">${g.teamA.name} ${g.teamA.score ? `&bull; ${g.teamA.score} pts` : ''}</div>
                  <div class="team-members">${g.teamA.players.join(' & ')}</div>
                </div>

                <div class="vs-divider">2-MAN MATCH PLAY &bull; 2 TEAMS PER TEE TIME</div>

                <div class="two-man-team">
                  <div class="team-badge">${g.teamB.name} ${g.teamB.score ? `&bull; ${g.teamB.score} pts` : ''}</div>
                  <div class="team-members">${g.teamB.players.join(' & ')}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
  });

  container.innerHTML = html;
}

// -------------------------------------------------------------
// COURSES TAB
// -------------------------------------------------------------
let courseFilter = 'all';
let selectedCourseId = null;

function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getTeeTotalYardage(tee) {
  if (!tee) return 0;
  if (Number(tee.totalYardage) > 0) return Number(tee.totalYardage);
  if (tee.holeYardages && typeof tee.holeYardages === 'object') {
    return Object.values(tee.holeYardages).reduce((sum, v) => sum + (Number(v) || 0), 0);
  }
  return 0;
}

function getSortedTeeBoxes(course) {
  const tees = Array.isArray(course && course.teeBoxes) ? [...course.teeBoxes] : [];
  tees.sort((a, b) => {
    const ydsA = getTeeTotalYardage(a);
    const ydsB = getTeeTotalYardage(b);
    if (ydsB !== ydsA) return ydsB - ydsA;
    const rA = Number(a.courseRating || 0);
    const rB = Number(b.courseRating || 0);
    if (rB !== rA) return rB - rA;
    return Number(b.slopeRating || 0) - Number(a.slopeRating || 0);
  });
  return tees;
}

function getCourseSummaryStats(c) {
  const isShort = c.isShortCourse === true ||
    (c.holeCount && c.holeCount !== 18) ||
    /bootlegger|dozen|threetops|short/i.test(c.name || '');

  const holesList = Array.isArray(c.holes)
    ? [...c.holes].sort((a, b) => Number(a.holeNumber) - Number(b.holeNumber))
    : [];

  const holes = holesList.length > 0
    ? holesList.length
    : (c.holeCount || (isShort ? (/dozen/i.test(c.name) ? 12 : 10) : 18));

  const par = holesList.length > 0
    ? holesList.reduce((sum, h) => sum + (Number(h.par) || 0), 0)
    : (Number(c.par) > 0 ? Number(c.par) : null);

  const sortedTees = getSortedTeeBoxes(c);
  const tipsTee = sortedTees.length > 0 ? sortedTees[0] : null;
  const tipsYards = tipsTee ? getTeeTotalYardage(tipsTee) : (Number(c.yardage) > 0 ? Number(c.yardage) : 0);
  const tipsRating = (tipsTee && Number(tipsTee.courseRating) > 0)
    ? Number(tipsTee.courseRating)
    : (Number(c.rating) > 0 ? Number(c.rating) : 0);
  const tipsSlope = (tipsTee && Number(tipsTee.slopeRating) > 0)
    ? Number(tipsTee.slopeRating)
    : (Number(c.slope) > 0 ? Number(c.slope) : 0);
  const tipsTeeName = (tipsTee && tipsTee.name) || c.tipsTeeName || '';

  return {
    isShort,
    holesList,
    holes,
    par,
    sortedTees,
    tipsTee,
    tipsTeeName,
    tipsYards,
    tipsRating,
    tipsSlope,
  };
}

function getTeeSwatchColor(name, colorHex) {
  if (colorHex && /^#[0-9a-f]{3,8}$/i.test(colorHex.trim())) {
    return colorHex.trim();
  }
  const lower = (name || '').toLowerCase();
  if (lower.includes('black') || lower.includes('champ') || lower.includes('back') || lower.includes('dunes')) return '#1e293b';
  if (lower.includes('blue') || lower.includes('forest') || lower.includes('middle')) return '#2563eb';
  if (lower.includes('white') || lower.includes('lake')) return '#e2e8f0';
  if (lower.includes('gold') || lower.includes('yellow')) return '#eab308';
  if (lower.includes('red') || lower.includes('forward')) return '#ef4444';
  if (lower.includes('green') || lower.includes('standard') || lower.includes('regular')) return '#10b981';
  if (lower.includes('purple')) return '#a855f7';
  if (lower.includes('brown')) return '#92400e';
  return '#14b8a6';
}

function setCourseFilter(filter) {
  courseFilter = filter;
  selectedCourseId = null;
  const container = document.getElementById('tabContent');
  if (container && currentTab === 'courses') {
    renderCoursesTab(container);
  }
}

function openCourseScorecard(encodedCourseId) {
  selectedCourseId = decodeURIComponent(encodedCourseId);
  const container = document.getElementById('tabContent');
  if (container && currentTab === 'courses') {
    renderCoursesTab(container);
    container.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function closeCourseScorecard() {
  selectedCourseId = null;
  const container = document.getElementById('tabContent');
  if (container && currentTab === 'courses') {
    renderCoursesTab(container);
    container.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderCourseScorecardView(container, c) {
  const stats = getCourseSummaryStats(c);
  const {
    isShort,
    holesList,
    holes,
    par,
    sortedTees,
    tipsTeeName,
    tipsYards,
    tipsRating,
    tipsSlope,
  } = stats;

  const locationStr = [c.city, c.state].filter(Boolean).join(', ');
  const yardageLabel = tipsYards > 0 ? `${tipsYards.toLocaleString()} yds` : '—';
  const ratingSlopeLabel = (tipsRating > 0 && tipsSlope > 0)
    ? `${tipsRating.toFixed(1)} / ${tipsSlope}`
    : '—';

  const buildSectionTable = (sectionHoles, summaryLabel, includeGrandTotal, allHolesForTotal) => {
    const sectionPar = sectionHoles.reduce((s, h) => s + (Number(h.par) || 0), 0);
    const totalParAll = allHolesForTotal.reduce((s, h) => s + (Number(h.par) || 0), 0);

    const teeRowsHtml = sortedTees.map((tee, idx) => {
      const swatch = getTeeSwatchColor(tee.name, tee.colorHex);
      const isTips = idx === 0;
      const holeYardageMap = tee.holeYardages || {};
      let sectionYds = 0;
      let hasAnyHoleYds = false;

      const cellsHtml = sectionHoles.map(h => {
        const y = Number(holeYardageMap[String(h.holeNumber)] ?? holeYardageMap[h.holeNumber] ?? 0);
        if (y > 0) {
          sectionYds += y;
          hasAnyHoleYds = true;
          return `<td>${y}</td>`;
        }
        return `<td style="color: var(--text-muted);">—</td>`;
      }).join('');

      let totalYdsAll = 0;
      let hasAllHoleYds = false;
      allHolesForTotal.forEach(h => {
        const y = Number(holeYardageMap[String(h.holeNumber)] ?? holeYardageMap[h.holeNumber] ?? 0);
        if (y > 0) {
          totalYdsAll += y;
          hasAllHoleYds = true;
        }
      });
      const teeTotalDisplay = (Number(tee.totalYardage) > 0 ? Number(tee.totalYardage) : (hasAllHoleYds ? totalYdsAll : 0));

      return `
        <tr class="${isTips ? 'scorecard-tips-row' : ''}">
          <td class="scorecard-label-col">
            <span class="tee-swatch-inline" style="background:${swatch};"></span>
            <strong>${escapeHtml(tee.name)}</strong>
            ${isTips ? '<span class="tips-pill">TIPS</span>' : ''}
          </td>
          ${cellsHtml}
          <td class="scorecard-sum-col"><strong>${hasAnyHoleYds ? sectionYds.toLocaleString() : '—'}</strong></td>
          ${includeGrandTotal ? `<td class="scorecard-total-col"><strong>${teeTotalDisplay > 0 ? teeTotalDisplay.toLocaleString() : '—'}</strong></td>` : ''}
        </tr>
      `;
    }).join('');

    const parCells = sectionHoles.map(h => `<td>${h.par}</td>`).join('');
    const hcpCells = sectionHoles.map(h => `<td>${h.strokeIndex || '—'}</td>`).join('');

    return `
      <div class="course-scorecard-table-wrap">
        <table class="scorecard-mini-table course-scorecard-table">
          <thead>
            <tr>
              <th class="scorecard-label-col">HOLE</th>
              ${sectionHoles.map(h => `<th>${h.holeNumber}</th>`).join('')}
              <th class="scorecard-sum-col">${summaryLabel}</th>
              ${includeGrandTotal ? '<th class="scorecard-total-col">TOT</th>' : ''}
            </tr>
          </thead>
          <tbody>
            ${teeRowsHtml}
            <tr class="scorecard-par-row">
              <td class="scorecard-label-col"><strong>PAR</strong></td>
              ${parCells}
              <td class="scorecard-sum-col"><strong>${sectionPar}</strong></td>
              ${includeGrandTotal ? `<td class="scorecard-total-col"><strong>${totalParAll}</strong></td>` : ''}
            </tr>
            <tr class="scorecard-hcp-row">
              <td class="scorecard-label-col"><strong>HCP</strong></td>
              ${hcpCells}
              <td class="scorecard-sum-col">—</td>
              ${includeGrandTotal ? '<td class="scorecard-total-col">—</td>' : ''}
            </tr>
          </tbody>
        </table>
      </div>
    `;
  };

  let scorecardContentHtml = '';
  if (holesList.length > 0) {
    if (holesList.length === 18) {
      const front9 = holesList.slice(0, 9);
      const back9 = holesList.slice(9, 18);
      scorecardContentHtml = `
        <div class="scorecard-panel">
          <div class="scorecard-panel-header">
            <h3>Front 9</h3>
            <span>Par ${front9.reduce((s, h) => s + (Number(h.par) || 0), 0)}</span>
          </div>
          ${buildSectionTable(front9, 'OUT', false, holesList)}
        </div>
        <div class="scorecard-panel">
          <div class="scorecard-panel-header">
            <h3>Back 9</h3>
            <span>Par ${back9.reduce((s, h) => s + (Number(h.par) || 0), 0)} &bull; Total Par ${par ?? 72}</span>
          </div>
          ${buildSectionTable(back9, 'IN', true, holesList)}
        </div>
      `;
    } else {
      scorecardContentHtml = `
        <div class="scorecard-panel">
          <div class="scorecard-panel-header">
            <h3>Official ${holes}-Hole Scorecard</h3>
            <span>Total Par ${par ?? '—'}</span>
          </div>
          ${buildSectionTable(holesList, 'TOT', false, holesList)}
        </div>
      `;
    }
  } else {
    scorecardContentHtml = `
      <div class="scorecard-empty-card">
        <p>Hole-by-hole pars and tee yardages have not been synced for this course yet.</p>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 6px;">
          Open the Arcadia app and publish updated tournament data to include full scorecard hole details.
        </p>
      </div>
    `;
  }

  const teesSummaryHtml = sortedTees.length > 0
    ? `
      <div class="scorecard-tees-card">
        <div class="scorecard-panel-header">
          <h3>Tee Boxes (${sortedTees.length})</h3>
          <span>Longest Tees ("Tips") Listed First</span>
        </div>
        <div class="scorecard-tees-list">
          ${sortedTees.map((tee, idx) => {
            const swatch = getTeeSwatchColor(tee.name, tee.colorHex);
            const yds = getTeeTotalYardage(tee);
            const rs = (Number(tee.courseRating) > 0 && Number(tee.slopeRating) > 0)
              ? `${Number(tee.courseRating).toFixed(1)} / ${tee.slopeRating}`
              : '—';
            return `
              <div class="scorecard-tee-row ${idx === 0 ? 'is-tips' : ''}">
                <div class="scorecard-tee-left">
                  <span class="tee-swatch-dot" style="background:${swatch};"></span>
                  <span class="scorecard-tee-name">${escapeHtml(tee.name)}</span>
                  ${idx === 0 ? '<span class="tips-pill">THE TIPS</span>' : ''}
                </div>
                <div class="scorecard-tee-right">
                  <span class="scorecard-tee-yds">${yds > 0 ? `${yds.toLocaleString()} yds` : '—'}</span>
                  <span class="scorecard-tee-rs">${rs}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `
    : '';

  container.innerHTML = `
    <div class="course-detail-view">
      <div class="scorecard-top-bar">
        <button type="button" class="course-back-btn" onclick="closeCourseScorecard()">
          <span>&larr;</span>
          <span>BACK</span>
        </button>
        ${locationStr ? `<span class="course-location-pill">📍 ${escapeHtml(locationStr)}</span>` : ''}
      </div>

      <div class="course-detail-hero ${isShort ? 'is-short-course' : ''}">
        <div class="course-badge ${isShort ? 'badge-short' : 'badge-reg'}">
          ${isShort ? `⛳ SHORT COURSE (${holes} HOLES) &bull; BIRDIE POT ONLY` : `🏆 REGULATION (${holes} HOLES) &bull; CHAMPIONSHIP`}
        </div>
        <h2 class="course-detail-title">${escapeHtml(c.name)}</h2>
        ${tipsTeeName ? `<p class="course-tips-caption">Summary stats shown from the longest tee box (<strong>${escapeHtml(tipsTeeName)}</strong> tees)</p>` : ''}

        <div class="course-stats-grid" style="margin-top: 14px; margin-bottom: 0;">
          <div class="course-stat-item">
            <span class="course-stat-label">Holes</span>
            <span class="course-stat-val" ${isShort ? 'style="color:#c084fc;"' : ''}>${holes}H</span>
          </div>
          <div class="course-stat-item">
            <span class="course-stat-label">Par</span>
            <span class="course-stat-val" ${isShort ? 'style="color:#c084fc;"' : ''}>${par !== null ? par : '—'}</span>
          </div>
          <div class="course-stat-item">
            <span class="course-stat-label">Yardage</span>
            <span class="course-stat-val" style="font-size: 0.95rem;">${yardageLabel}</span>
          </div>
          <div class="course-stat-item">
            <span class="course-stat-label">Rating/Slope</span>
            <span class="course-stat-val" style="font-size: 0.9rem;">${ratingSlopeLabel}</span>
          </div>
        </div>
      </div>

      ${scorecardContentHtml}
      ${teesSummaryHtml}

      <div class="scorecard-bottom-bar">
        <button type="button" class="course-back-btn" onclick="closeCourseScorecard()">
          <span>&larr;</span>
          <span>BACK TO COURSES</span>
        </button>
      </div>
    </div>
  `;
}

function renderCoursesTab(container) {
  if (!tournamentData) return;
  const courses = (tournamentData.tournament && tournamentData.tournament.courses) || [];

  if (selectedCourseId) {
    const selectedCourse = courses.find(c => c.id === selectedCourseId);
    if (selectedCourse) {
      renderCourseScorecardView(container, selectedCourse);
      return;
    }
    selectedCourseId = null;
  }

  const isShortCourseCheck = (c) => {
    return c.isShortCourse === true ||
      (c.holeCount && c.holeCount !== 18) ||
      /bootlegger|dozen|threetops|short/i.test(c.name || '');
  };

  const filteredCourses = courses.filter(c => {
    if (courseFilter === 'reg') return !isShortCourseCheck(c);
    if (courseFilter === 'short') return isShortCourseCheck(c);
    return true;
  });

  const shortCount = courses.filter(isShortCourseCheck).length;
  const regCount = courses.length - shortCount;

  let html = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Arcadia Cup Courses &amp; Venues</h2>
        <p class="section-sub">Stats reflect each course&rsquo;s longest tee box (&ldquo;the tips&rdquo;). Tap any course to view its full scorecard.</p>
      </div>
    </div>

    <div class="courses-filter-bar">
      <button class="course-filter-chip ${courseFilter === 'all' ? 'active' : ''}" onclick="setCourseFilter('all')">
        All Courses (${courses.length})
      </button>
      <button class="course-filter-chip ${courseFilter === 'reg' ? 'active' : ''}" onclick="setCourseFilter('reg')">
        🏆 Regulation 18H (${regCount})
      </button>
      <button class="course-filter-chip purple-chip ${courseFilter === 'short' ? 'active' : ''}" onclick="setCourseFilter('short')">
        ⛳ Short Courses (${shortCount})
      </button>
    </div>

    <div class="courses-grid">
  `;

  filteredCourses.forEach(c => {
    const stats = getCourseSummaryStats(c);
    const {
      isShort,
      holes,
      par,
      tipsTeeName,
      tipsYards,
      tipsRating,
      tipsSlope,
    } = stats;
    const yardage = tipsYards > 0 ? `${tipsYards.toLocaleString()} yds` : '—';
    const ratingSlope = (tipsRating > 0 && tipsSlope > 0)
      ? `${tipsRating.toFixed(1)} / ${tipsSlope}`
      : '—';
    const encodedId = encodeURIComponent(c.id);
    const locationStr = [c.city, c.state].filter(Boolean).join(', ');
    const tipsLabel = tipsTeeName ? `The Tips (${escapeHtml(tipsTeeName)})` : 'The Tips';

    if (isShort) {
      html += `
        <div class="course-card is-short-course is-clickable"
             onclick="openCourseScorecard('${encodedId}')"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openCourseScorecard('${encodedId}');}"
             tabindex="0"
             role="button"
             aria-label="View scorecard for ${escapeHtml(c.name)}">
          <div>
            <div class="course-badge badge-short">
              ⛳ SHORT COURSE (${holes} HOLES) &bull; BIRDIE POT ONLY
            </div>
            <h3 class="course-name" style="color: #f3e8ff;">${escapeHtml(c.name)}</h3>
            ${locationStr ? `<div class="course-meta-sub" style="color: #d8b4fe;">📍 ${escapeHtml(locationStr)} &bull; ${tipsLabel}</div>` : `<div class="course-meta-sub" style="color: #d8b4fe;">${tipsLabel}</div>`}
            <p class="course-desc">
              Casual big-group / foursome challenge. Excluded from 2-man match pairings and Stableford standings. All birdies count for the cash Birdie Pot ($2/birdie per golfer)!
            </p>
            <div class="course-stats-grid">
              <div class="course-stat-item">
                <span class="course-stat-label">Holes</span>
                <span class="course-stat-val" style="color: #c084fc;">${holes}H</span>
              </div>
              <div class="course-stat-item">
                <span class="course-stat-label">Par</span>
                <span class="course-stat-val" style="color: #c084fc;">${par !== null ? par : '—'}</span>
              </div>
              <div class="course-stat-item">
                <span class="course-stat-label">Yardage</span>
                <span class="course-stat-val" style="font-size: 0.92rem;">${yardage}</span>
              </div>
              <div class="course-stat-item">
                <span class="course-stat-label">Rating/Slope</span>
                <span class="course-stat-val" style="font-size: 0.82rem; color: #e9d5ff;">${ratingSlope}</span>
              </div>
            </div>
          </div>
          <div>
            <div class="course-notice-box short-notice">
              💰 <strong>Birdie Pot Challenge:</strong> $1 to round pot, $1 to grand trip pot per birdie made. Casual 4-player groupings with no 2-man team match pressure.
            </div>
            <div class="course-card-cta short-cta">
              <span>📋 View Course Scorecard &amp; Tees</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>
      `;
    } else {
      html += `
        <div class="course-card is-clickable"
             onclick="openCourseScorecard('${encodedId}')"
             onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openCourseScorecard('${encodedId}');}"
             tabindex="0"
             role="button"
             aria-label="View scorecard for ${escapeHtml(c.name)}">
          <div>
            <div class="course-badge badge-reg">
              🏆 REGULATION (${holes} HOLES) &bull; CHAMPIONSHIP
            </div>
            <h3 class="course-name">${escapeHtml(c.name)}</h3>
            ${locationStr ? `<div class="course-meta-sub">📍 ${escapeHtml(locationStr)} &bull; ${tipsLabel}</div>` : `<div class="course-meta-sub">${tipsLabel}</div>`}
            <p class="course-desc">
              Official Arcadia Cup tournament venue with 2-man team pairings and Net Stableford competition.
            </p>
            <div class="course-stats-grid">
              <div class="course-stat-item">
                <span class="course-stat-label">Holes</span>
                <span class="course-stat-val">${holes}H</span>
              </div>
              <div class="course-stat-item">
                <span class="course-stat-label">Par</span>
                <span class="course-stat-val">${par !== null ? par : '—'}</span>
              </div>
              <div class="course-stat-item">
                <span class="course-stat-label">Yardage</span>
                <span class="course-stat-val" style="font-size: 0.92rem;">${yardage}</span>
              </div>
              <div class="course-stat-item">
                <span class="course-stat-label">Rating/Slope</span>
                <span class="course-stat-val" style="font-size: 0.82rem;">${ratingSlope}</span>
              </div>
            </div>
          </div>
          <div>
            <div class="course-notice-box reg-notice">
              🏅 <strong>Tournament Play:</strong> 2-Man Best Ball Net Stableford. Points feed official Arcadia Cup leaderboards and captain draft seeding.
            </div>
            <div class="course-card-cta">
              <span>📋 View Course Scorecard &amp; Tees</span>
              <span>&rarr;</span>
            </div>
          </div>
        </div>
      `;
    }
  });

  html += `
    </div>
  `;

  container.innerHTML = html;
}

// -------------------------------------------------------------
// BIRDIE POT LEDGER TAB
// -------------------------------------------------------------
function renderBirdieLedgerTab(container) {
  const pots = tournamentData.birdiePots;
  const ledger = pots.playerLedger || [];
  const events = pots.birdieEvents || [];

  let html = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Birdie Pot Ledger & Balances</h2>
        <p class="section-sub">$2.00 entry per birdie per player across field ($1.00 Round Pot, $1.00 Cumulative Trip Pot).</p>
      </div>
    </div>

    <div class="table-card" style="margin-bottom: 24px;">
      <table class="standings-table">
        <thead>
          <tr>
            <th>Golfer</th>
            <th>Birdies Made</th>
            <th>Dues Contributed</th>
            <th>Pots Won</th>
            <th>Net Cash Balance</th>
          </tr>
        </thead>
        <tbody>
          ${ledger.map(row => `
            <tr>
              <td><strong>${row.name}</strong></td>
              <td><span style="color: var(--cyan); font-weight: 800;">${row.birdiesMade}</span></td>
              <td>$${row.totalDues.toFixed(2)}</td>
              <td style="color: var(--gold-light); font-weight: 800;">$${row.potsWon.toFixed(2)}</td>
              <td>
                <strong style="color: ${row.netBalance >= 0 ? '#4caf50' : '#ef5350'};">
                  ${row.netBalance >= 0 ? '+' : ''}$${row.netBalance.toFixed(2)}
                </strong>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="section-header">
      <div>
        <h3 class="section-title" style="font-size: 1.25rem;">Birdie Timeline & "Last Birdie Standing" Race</h3>
        <p class="section-sub">Latest birdie recorded in each round wins that round's pot; latest birdie of the trip takes the cumulative pot!</p>
      </div>
    </div>

    <div class="table-card">
      <table class="standings-table">
        <thead>
          <tr>
            <th>Round</th>
            <th>Hole</th>
            <th>Golfer</th>
            <th>Score</th>
            <th>Time</th>
            <th>Pot Status</th>
          </tr>
        </thead>
        <tbody>
          ${events.map(e => `
            <tr style="${e.isTripLeader || e.isRoundWinner ? 'background: rgba(213, 174, 91, 0.12);' : ''}">
              <td>${e.round} (${e.course.split(' ')[1] || 'Course'})</td>
              <td><strong>Hole ${e.hole}</strong> (Par ${e.par})</td>
              <td><strong>${e.golfer}</strong></td>
              <td>${e.score}</td>
              <td>${e.time}</td>
              <td>
                ${e.isTripLeader ? '<span class="counted-badge" style="background: var(--gold); color: #000;">🏆 CURRENT TRIP LEADER</span>' : 
                  e.isRoundWinner ? '<span class="counted-badge">WON ROUND POT</span>' : '<span style="color: var(--text-muted); font-size: 0.8rem;">Recorded</span>'}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  container.innerHTML = html;
}

// -------------------------------------------------------------
// RULES TAB
// -------------------------------------------------------------
let currentCalcBirdies = 5;

function setRuleBirdies(count) {
  currentCalcBirdies = parseInt(count, 10) || 1;
  const slider = document.getElementById('calcSlider');
  if (slider) slider.value = currentCalcBirdies;
  updateRuleCalcDisplay();
}

function onRuleSliderChange(val) {
  currentCalcBirdies = parseInt(val, 10) || 1;
  updateRuleCalcDisplay();
}

function updateRuleCalcDisplay() {
  const badge = document.getElementById('calcBirdieCount');
  const perGolfer = document.getElementById('calcPerGolfer');
  const totalColl = document.getElementById('calcTotalCollected');
  const roundPot = document.getElementById('calcRoundPot');
  const tripPot = document.getElementById('calcTripPot');

  const b = currentCalcBirdies;
  const costPerGolfer = b * 2;
  const total = 8 * costPerGolfer;
  const roundWin = total / 2;
  const tripAddition = total / 2;

  if (badge) badge.textContent = `${b} ${b === 1 ? 'Birdie' : 'Birdies'}`;
  if (perGolfer) perGolfer.textContent = `$${costPerGolfer.toFixed(2)}`;
  if (totalColl) totalColl.textContent = `$${total.toFixed(2)}`;
  if (roundPot) roundPot.textContent = `$${roundWin.toFixed(2)}`;
  if (tripPot) tripPot.textContent = `$${tripAddition.toFixed(2)}`;
}

function renderRulesTab(container) {
  container.innerHTML = `
    <div class="rules-wrapper">
      <!-- HERO TOURNAMENT CARD -->
      <div class="rules-hero-card">
        <div class="rules-crest-wrap">
          <img src="assets/arcadia_cup_crest.jpg" alt="Arcadia Cup Crest" class="rules-crest-img">
        </div>
        <div class="rules-hero-titles">
          <h2>ARCADIA CUP 2027</h2>
          <div class="rules-hero-subtitle">Official Tournament Rules &amp; Betting Purse Nuances</div>
          <div class="rules-hero-meta">
            8-Player Roster &bull; 2-Man Net Best Ball &bull; Partner Selection Draft &bull; Birdie Pots
          </div>
        </div>
      </div>

      <!-- QUICK NAVIGATION JUMP PILLS -->
      <div class="rules-quick-nav">
        <a class="rules-nav-pill" href="#rule-rotation">👥 1. Foursomes &amp; Rotation</a>
        <a class="rules-nav-pill" href="#rule-stableford">⛳ 2. 2-Man Best Ball</a>
        <a class="rules-nav-pill" href="#rule-crediting">🎖️ 3. Score Crediting</a>
        <a class="rules-nav-pill" href="#rule-draft">🤝 4. Final Partner Draft</a>
        <a class="rules-nav-pill" href="#rule-modified">⚠️ 5. Modified Stableford</a>
        <a class="rules-nav-pill" href="#rule-trophy">🏆 6. Champion &amp; Tiebreaks</a>
        <a class="rules-nav-pill" href="#rule-birdie-pot" style="border-color: var(--gold); color: var(--gold-light);">💰 Birdie Pot Stakes</a>
        <a class="rules-nav-pill" href="#rule-calculator" style="border-color: var(--gold); color: var(--gold-light);">🧮 Pot Calculator</a>
      </div>

      <!-- RULE 1: AI BALANCED FOURSOMES & PARTNER ROTATION -->
      <section class="rules-card" id="rule-rotation">
        <div class="rules-card-header">
          <div class="rules-card-title-wrap">
            <div class="rules-num-badge">1</div>
            <h3 class="rules-card-title">AI 4-Somes &amp; Balanced Partner Rotation</h3>
          </div>
          <span class="rules-badge badge-cyan">EQUAL PLAYING TIME GUARANTEE</span>
        </div>
        <p class="rules-lead-text">
          The 8 golfers are split into two 4-somes for every tournament round. An algorithmic optimization engine tracks group history across the entire trip to ensure fair, equal rotation.
        </p>
        <div class="rules-bullets-list">
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">&bull;</span>
            <div><strong>Maximizes Randomness &amp; Variety:</strong> Pairing schedules are calculated mathematically to prevent repeat foursomes while keeping competition fresh.</div>
          </div>
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">&bull;</span>
            <div><strong>Equal Rotation Across the Trip:</strong> By the conclusion of preliminary play, every golfer will have shared a 4-some with every single one of the 7 other participants.</div>
          </div>
        </div>
      </section>

      <!-- RULE 2: 2-MAN BEST BALL STABLEFORD -->
      <section class="rules-card" id="rule-stableford">
        <div class="rules-card-header">
          <div class="rules-card-title-wrap">
            <div class="rules-num-badge">2</div>
            <h3 class="rules-card-title">2-Man Best Ball Net Stableford (Rounds 1 to N-1)</h3>
          </div>
          <span class="rules-badge badge-gold">NET ADJUSTED</span>
        </div>
        <p class="rules-lead-text">
          Within each 4-some, a 2-man team is determined. That 2-man team plays a Stableford points system on a net-adjusted basis (handicap strokes received per hole according to the course scorecard handicap allocation).
        </p>

        <div style="font-size: 0.82rem; font-weight: 800; color: var(--gold-light); text-transform: uppercase; letter-spacing: 0.05em; margin-top: 14px;">
          Standard Stableford Point Scale (Preliminary Rounds):
        </div>
        <div class="rules-points-table-wrap">
          <table class="rules-points-table">
            <thead>
              <tr>
                <th>Score</th>
                <th>Relation to Net Par</th>
                <th style="text-align: right;">Points Awarded</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Double Eagle / Albatross</strong></td>
                <td>3 Under Net Par</td>
                <td class="points-val">+5 pts</td>
              </tr>
              <tr>
                <td><strong>Eagle</strong></td>
                <td>2 Under Net Par</td>
                <td class="points-val">+4 pts</td>
              </tr>
              <tr>
                <td><strong>Birdie</strong></td>
                <td>1 Under Net Par</td>
                <td class="points-val">+3 pts</td>
              </tr>
              <tr>
                <td><strong>Par</strong></td>
                <td>Even Net Par</td>
                <td class="points-val">+2 pts</td>
              </tr>
              <tr>
                <td><strong>Bogey</strong></td>
                <td>1 Over Net Par</td>
                <td class="points-val">+1 pt</td>
              </tr>
              <tr>
                <td><strong>Double Bogey or Worse</strong></td>
                <td>2+ Over Net Par</td>
                <td class="points-val" style="color: var(--text-muted);">0 pts (Floor)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="rules-bullets-list">
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">&bull;</span>
            <div><strong>2-Man Best Ball Mechanic:</strong> On every hole, the team score is the higher of the two partners' Stableford points: <code>Team Points = MAX(Player A, Player B)</code>.</div>
          </div>
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">&bull;</span>
            <div><strong>No Negative Floor in Preliminaries:</strong> If both players struggle on a hole, the floor is 0 points—no point deductions occur in rounds 1 through N-1.</div>
          </div>
        </div>
      </section>

      <!-- RULE 3: END OF ROUND TEAM SCORE RECORDING -->
      <section class="rules-card" id="rule-crediting">
        <div class="rules-card-header">
          <div class="rules-card-title-wrap">
            <div class="rules-num-badge">3</div>
            <h3 class="rules-card-title">Equal Team Credit for Leaderboard Standings</h3>
          </div>
          <span class="rules-badge badge-cyan">EQUAL TEAM REWARD</span>
        </div>
        <p class="rules-lead-text">
          At the conclusion of each round, both players on the 2-man team are credited with the team's total Stableford points toward their cumulative individual tournament standing.
        </p>
        <div style="background: rgba(77, 208, 225, 0.08); border-left: 3px solid var(--cyan); padding: 12px 14px; border-radius: var(--radius-sm); font-size: 0.88rem; color: #b2ebf2; line-height: 1.45;">
          💡 <strong>Example:</strong> If Player A and Player B team up and shoot a combined 45 Stableford points, each of the two players is credited with 45 points on their individual trip leaderboard.
        </div>
      </section>

      <!-- RULE 4: FINAL ROUND PARTNER SELECTION DRAFT -->
      <section class="rules-card" id="rule-draft">
        <div class="rules-card-header">
          <div class="rules-card-title-wrap">
            <div class="rules-num-badge">4</div>
            <h3 class="rules-card-title">Final Round Partner Selection Draft</h3>
          </div>
          <span class="rules-badge badge-gold">SEEDS #1–#8 DRAFT</span>
        </div>
        <p class="rules-lead-text">
          Entering the final championship round, cumulative Stableford points are tallied and all 8 golfers are ranked from Seed #1 through Seed #8. The top 4 seeds become Captains.
        </p>

        <div class="draft-ladder-grid">
          <div class="draft-step-card">
            <div class="draft-step-num">1</div>
            <div class="draft-step-title">#1 Captain Picks First</div>
            <div class="draft-step-desc">The tournament leader gets first pick from the entire draft pool (Seeds #5, #6, #7, or #8).</div>
          </div>
          <div class="draft-step-card">
            <div class="draft-step-num">2</div>
            <div class="draft-step-title">#2 Captain Picks Next</div>
            <div class="draft-step-desc">Chooses their partner from the remaining 3 players in the draft pool.</div>
          </div>
          <div class="draft-step-card">
            <div class="draft-step-num">3</div>
            <div class="draft-step-title">#3 Captain Picks Next</div>
            <div class="draft-step-desc">Chooses their partner from the remaining 2 players in the draft pool.</div>
          </div>
          <div class="draft-step-card">
            <div class="draft-step-num">4</div>
            <div class="draft-step-title">#4 Captain Paired</div>
            <div class="draft-step-desc">Automatically paired with the last remaining player from the pool.</div>
          </div>
        </div>

        <div class="rules-bullets-list">
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">&bull;</span>
            <div><strong>Championship Head-to-Head Pairings:</strong> Team 1 faces Team 4 in Foursome 1, while Team 2 faces Team 3 in Foursome 2.</div>
          </div>
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">&bull;</span>
            <div><strong>Strategic Partner Synergy:</strong> The #1 seed can draft for pure complement (e.g., a high-handicap player who strokes on hard holes) or momentum.</div>
          </div>
        </div>
      </section>

      <!-- RULE 5: FINAL ROUND MODIFIED STABLEFORD -->
      <section class="rules-card" id="rule-modified">
        <div class="rules-card-header">
          <div class="rules-card-title-wrap">
            <div class="rules-num-badge" style="background: #ef4444; color: #fff;">5</div>
            <h3 class="rules-card-title">Final Round Modified Stableford (Penalty Scoring)</h3>
          </div>
          <span class="rules-badge badge-red">PENALTY POINT SCORING</span>
        </div>
        <p class="rules-lead-text">
          In the championship round, the scoring system shifts to <strong>Modified Stableford</strong>. To maximize tension and reward clutch play, severe penalties are introduced for blow-up holes.
        </p>

        <div style="font-size: 0.82rem; font-weight: 800; color: #f87171; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 14px;">
          Championship Modified Stableford Point Scale:
        </div>
        <div class="rules-points-table-wrap">
          <table class="rules-points-table">
            <thead>
              <tr>
                <th>Score</th>
                <th>Relation to Net Par</th>
                <th style="text-align: right;">Points Awarded</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Double Eagle / Albatross</strong></td>
                <td>3 Under Net Par</td>
                <td class="points-val">+4 pts</td>
              </tr>
              <tr>
                <td><strong>Eagle</strong></td>
                <td>2 Under Net Par</td>
                <td class="points-val">+3 pts</td>
              </tr>
              <tr>
                <td><strong>Birdie</strong></td>
                <td>1 Under Net Par</td>
                <td class="points-val">+2 pts</td>
              </tr>
              <tr>
                <td><strong>Par</strong></td>
                <td>Even Net Par</td>
                <td class="points-val">+1 pt</td>
              </tr>
              <tr>
                <td><strong>Bogey</strong></td>
                <td>1 Over Net Par</td>
                <td class="points-val" style="color: var(--text-muted);">0 pts</td>
              </tr>
              <tr>
                <td><strong>Double Bogey or Worse</strong></td>
                <td>2+ Over Net Par</td>
                <td class="points-val penalty">&minus;1 pt (Penalty!)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style="background: rgba(239, 68, 68, 0.12); border-left: 3px solid #ef4444; padding: 12px 14px; border-radius: var(--radius-sm); font-size: 0.88rem; color: #fca5a5; line-height: 1.45;">
          ⚠️ <strong>Active Negative Points:</strong> Double bogeys or worse actively subtract 1 point from your total, adding intense pressure down the stretch on every shot!
        </div>
      </section>

      <!-- RULE 6: TROPHY & TIEBREAKERS -->
      <section class="rules-card" id="rule-trophy">
        <div class="rules-card-header">
          <div class="rules-card-title-wrap">
            <div class="rules-num-badge" style="background: var(--gold); color: #000;">6</div>
            <h3 class="rules-card-title">Arcadia Cup Champion &amp; Tiebreaker Protocol</h3>
          </div>
          <span class="rules-badge badge-gold">TOURNAMENT TROPHY</span>
        </div>
        <p class="rules-lead-text">
          After all rounds are entered into the system, the player with the highest cumulative Stableford points across all rounds of the trip is crowned the <strong>Arcadia Cup Champion</strong>.
        </p>

        <div style="font-size: 0.82rem; font-weight: 800; color: var(--gold-light); text-transform: uppercase; letter-spacing: 0.05em; margin: 14px 0 8px;">
          Official Tiebreaker Protocol (1st Place):
        </div>
        <div class="rules-bullets-list">
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">1.</span>
            <div><strong>Final Round Score:</strong> Higher Modified Stableford score recorded in the final championship round.</div>
          </div>
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">2.</span>
            <div><strong>Final Round Back-9:</strong> If still tied, higher score across holes 10–18 of the final round.</div>
          </div>
          <div class="rules-bullet-item">
            <span class="rules-bullet-dot">3.</span>
            <div><strong>Lower Handicap Index:</strong> If still tied, player with the lower official handicap index takes the trophy.</div>
          </div>
        </div>
      </section>

      <!-- THE BIRDIE POT GAME SECTION -->
      <section class="birdie-pot-rules-card" id="rule-birdie-pot">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; flex-wrap: wrap; gap: 10px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 1.8rem;">💰</span>
            <div>
              <span class="pot-badge" style="background: var(--gold); color: #000; font-weight: 900;">HIGH-STAKES BETTING PURSE</span>
              <h3 style="font-size: 1.6rem; color: var(--gold-light); font-weight: 900; margin-top: 4px;">THE BIRDIE POT GAME</h3>
            </div>
          </div>
          <div style="font-size: 1.25rem; font-weight: 900; color: var(--gold-light); background: rgba(0,0,0,0.4); padding: 8px 16px; border-radius: var(--radius-sm); border: 1px solid var(--line-gold);">
            $2.00 / Birdie / Player
          </div>
        </div>

        <p style="font-size: 0.95rem; color: #fff; line-height: 1.5; margin-bottom: 18px;">
          Every gross birdie made by ANY golfer in the field creates immediate cash in both that round's purse and the Grand Trip Cumulative Pot. Here is the full breakdown of how the pots work:
        </p>

        <div class="pot-rule-block">
          <h4>🪙 1. The $2.00 Per Birdie Entry Contribution</h4>
          <p>
            For <strong>EVERY birdie</strong> made in that round across all 8 golfers, <strong>EVERY player contributes $2.00</strong>. If 5 birdies are made across the two foursomes, every player puts in $10.00 ($80.00 total collected).
          </p>
        </div>

        <div class="pot-rule-block">
          <h4>⚖️ 2. The 50 / 50 Pot Split</h4>
          <p>
            Every $2.00 contribution is split evenly down the middle:<br>
            &bull; <strong>$1.00 goes directly to that Round's Pot</strong> (paid out at the 19th hole that day).<br>
            &bull; <strong>$1.00 goes into the Grand Trip Cumulative Pot</strong> (accumulates across the entire trip).
          </p>
        </div>

        <div class="pot-rule-block">
          <h4>🎯 3. Last Birdie Made Wins That Round's Pot!</h4>
          <p>
            <strong>THE LAST BIRDIE MADE FOR THAT ROUND WINS THE ENTIRE ROUND POT!</strong><br>
            The golfer who records a birdie on the highest hole number of the round sweeps the full round cash payout.
          </p>
        </div>

        <div class="pot-rule-block">
          <h4>🏆 4. Last Birdie of the Trip Wins the Grand Cumulative Pot!</h4>
          <p>
            <strong>THE LAST BIRDIE MADE AT THE END OF THE TRIP WINS THE ENTIRE CUMULATIVE POT!</strong><br>
            This huge pot builds every day and is claimed by whoever makes the latest birdie on the closing holes of the final round.
          </p>
        </div>

        <div class="pot-rule-block">
          <h4>⛳ 5. Short Course / Par-3 Dedicated Pots</h4>
          <p>
            When the trip visits short courses (e.g., The Dozen, The Bootlegger), a separate, dedicated Short Course Pot is tracked to keep standard 18-hole championship rounds separate.
          </p>
        </div>

        <div class="pot-rule-block">
          <h4>🤝 6. Tie Splitting on the Last Birdie Hole</h4>
          <p>
            If 2 or more golfers record a birdie on the exact same final birdie hole, the pot is divided equally among those players.
          </p>
        </div>

        <!-- INTERACTIVE CALCULATOR -->
        <div class="calc-wrapper" id="rule-calculator">
          <div class="calc-title">
            <span>🧮</span>
            <span>Interactive Birdie Pot Quick Calculator</span>
          </div>
          <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 14px;">
            Adjust the birdie slider or tap a quick number below to see how money flows between players and pots in real time:
          </p>

          <div class="calc-controls">
            <div class="calc-slider-wrap">
              <input type="range" id="calcSlider" min="1" max="15" value="${currentCalcBirdies}" oninput="onRuleSliderChange(this.value)">
              <span class="calc-birdie-badge" id="calcBirdieCount">${currentCalcBirdies} Birdies</span>
            </div>
            <div class="calc-quick-btns">
              <button class="calc-btn" type="button" onclick="setRuleBirdies(2)">2 Birdies</button>
              <button class="calc-btn" type="button" onclick="setRuleBirdies(4)">4 Birdies</button>
              <button class="calc-btn" type="button" onclick="setRuleBirdies(6)">6 Birdies</button>
              <button class="calc-btn" type="button" onclick="setRuleBirdies(8)">8 Birdies</button>
              <button class="calc-btn" type="button" onclick="setRuleBirdies(10)">10 Birdies</button>
            </div>
          </div>

          <div class="calc-results-grid">
            <div class="calc-result-card">
              <div class="calc-result-label">Cost / Golfer</div>
              <div class="calc-result-val" id="calcPerGolfer">$${(currentCalcBirdies * 2).toFixed(2)}</div>
            </div>
            <div class="calc-result-card">
              <div class="calc-result-label">Total Collected</div>
              <div class="calc-result-val" id="calcTotalCollected">$${(8 * currentCalcBirdies * 2).toFixed(2)}</div>
            </div>
            <div class="calc-result-card highlight">
              <div class="calc-result-label">Round Pot (Won Today)</div>
              <div class="calc-result-val" id="calcRoundPot">$${(8 * currentCalcBirdies).toFixed(2)}</div>
            </div>
            <div class="calc-result-card highlight">
              <div class="calc-result-label">Added to Trip Pot</div>
              <div class="calc-result-val" id="calcTripPot">$${(8 * currentCalcBirdies).toFixed(2)}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  window.setRuleBirdies = setRuleBirdies;
  window.onRuleSliderChange = onRuleSliderChange;
}

// -------------------------------------------------------------
// -------------------------------------------------------------
// MODALS
// -------------------------------------------------------------
function openPlayerModal(playerId) {
  if (!tournamentData) return;
  const standings = tournamentData.standings || [];
  const roster = (tournamentData.tournament && tournamentData.tournament.roster) || [];

  const sPlayer = standings.find(p => p.playerId === playerId || p.id === playerId) || {};
  const rPlayer = roster.find(p => p.id === playerId || p.playerId === playerId) || {};

  if (!sPlayer.playerId && !rPlayer.id) return;

  const name = rPlayer.name || sPlayer.name || 'Golfer';
  const nameParts = name.split(' ');
  const nickname = rPlayer.nickname || sPlayer.nickname || nameParts[0];
  const hcp = typeof rPlayer.handicapIndex === 'number' ? rPlayer.handicapIndex : (sPlayer.handicapIndex ?? 10.0);
  const bluffsHcp = rPlayer.courseHcpBluffs ?? Math.round(hcp * (137 / 113) + (73.5 - 72.0));
  const southHcp = rPlayer.courseHcpSouth ?? Math.round(hcp * (134 / 113) + (72.8 - 72.0));
  const rank = sPlayer.rank ?? rPlayer.rank ?? 1;
  const isRound1Finished = tournamentData.isRound1Finished === true ||
    ((tournamentData.standings || []).some(s => (s.roundsPlayed || 0) > 0));
  const isCaptain = isRound1Finished && (rank <= 4);
  let seed = 'Seed: TBD';
  if (isRound1Finished) {
    seed = (sPlayer.seed && sPlayer.seed !== 'TBD') ? sPlayer.seed :
           ((rPlayer.seed && rPlayer.seed !== 'TBD') ? rPlayer.seed :
           (isCaptain ? `Seed #${rank} Captain` : `Draft Pool #${rank}`));
  }
  const tee = rPlayer.tee || sPlayer.tee || 'Blue';
  const phone = rPlayer.phone || sPlayer.phone || '';
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  const initials = rPlayer.initials || sPlayer.initials || nameParts.map(n => n[0]).join('').substring(0, 2).toUpperCase();

  const totalPoints = sPlayer.totalPoints ?? 0;
  const birdies = sPlayer.birdies ?? 0;
  const grossAvg = sPlayer.grossAvg ?? 0.0;
  const netAvg = sPlayer.netAvg ?? 0.0;
  const contributionPct = sPlayer.contributionPct ?? 50;
  const partnerHistory = sPlayer.partnerHistory || [];
  const roundsPlayed = sPlayer.roundsPlayed ?? 0;

  const modalContainer = document.getElementById('modalContainer');
  const sampleCard = tournamentData.sampleScorecards && (tournamentData.sampleScorecards[playerId] || tournamentData.sampleScorecards[sPlayer.playerId]);

  let modalHtml = `
    <div class="modal-overlay" onclick="closeModal(event)">
      <div class="modal-content" onclick="event.stopPropagation()">
        <button class="modal-close" onclick="closeModal()">&times;</button>

        <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 20px; flex-wrap: wrap;">
          <div class="player-avatar-wrap" style="width: 64px; height: 64px;">
            <div class="player-avatar-initials" style="font-size: 1.4rem;">${initials}</div>
            ${isCaptain ? '<span class="captain-crown" style="font-size: 1.2rem;">👑</span>' : ''}
          </div>
          <div>
            <div style="display: flex; align-items: baseline; gap: 8px;">
              <h2 style="font-size: 1.6rem; color: #fff; line-height: 1.2;">${name}</h2>
              <span class="nickname-badge" style="font-size: 1rem;">"${nickname}"</span>
            </div>
            <div style="color: var(--cyan); font-weight: 800; font-size: 0.9rem; margin-top: 2px;">
              ${seed} &bull; ${tee} Tees
            </div>
          </div>
        </div>

        <!-- COURSE HANDICAPS STRIP -->
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; margin-bottom: 20px;">
          <div style="background: var(--bg-card); padding: 12px; border-radius: 10px; border: 1px solid var(--line); text-align: center;">
            <div style="font-size: 0.7rem; color: var(--text-muted); font-weight: 800;">USGA HCP INDEX</div>
            <div style="font-size: 1.4rem; font-weight: 900; color: var(--gold-light);">${hcp.toFixed(1)}</div>
          </div>
          <div style="background: var(--bg-card); padding: 12px; border-radius: 10px; border: 1px solid var(--line); text-align: center;">
            <div style="font-size: 0.7rem; color: var(--text-muted); font-weight: 800;">THE BLUFFS HCP</div>
            <div style="font-size: 1.4rem; font-weight: 900; color: #fff;">${bluffsHcp}</div>
            <div style="font-size: 0.68rem; color: var(--text-muted);">Slope 137</div>
          </div>
          <div style="background: var(--bg-card); padding: 12px; border-radius: 10px; border: 1px solid var(--line); text-align: center;">
            <div style="font-size: 0.7rem; color: var(--text-muted); font-weight: 800;">SOUTH COURSE HCP</div>
            <div style="font-size: 1.4rem; font-weight: 900; color: #fff;">${southHcp}</div>
            <div style="font-size: 0.68rem; color: var(--text-muted);">Slope 134</div>
          </div>
        </div>

        ${phone ? `
          <div style="background: rgba(82, 227, 150, 0.08); border: 1px solid rgba(82, 227, 150, 0.3); border-radius: 10px; padding: 12px 16px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
            <div>
              <div style="font-size: 0.72rem; color: #52e396; font-weight: 800; text-transform: uppercase;">PLAYER CONTACT DIRECTORY</div>
              <div style="font-size: 1rem; font-weight: 800; color: #fff;">${phone}</div>
            </div>
            <div style="display: flex; gap: 8px;">
              <a href="tel:${cleanPhone}" class="contact-btn call-btn">📞 Call</a>
              <a href="sms:${cleanPhone}" class="contact-btn text-btn">💬 SMS</a>
            </div>
          </div>
        ` : ''}

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; margin-bottom: 22px;">
          <div style="background: var(--bg-card); padding: 12px; border-radius: 10px; text-align: center; border: 1px solid var(--line);">
            <div style="font-size: 0.72rem; color: var(--text-muted);">TOTAL POINTS</div>
            <div style="font-size: 1.3rem; font-weight: 900; color: var(--gold-light);">${totalPoints} pts</div>
          </div>
          <div style="background: var(--bg-card); padding: 12px; border-radius: 10px; text-align: center; border: 1px solid var(--line);">
            <div style="font-size: 0.72rem; color: var(--text-muted);">BIRDIES</div>
            <div style="font-size: 1.3rem; font-weight: 900; color: var(--cyan);">${birdies}</div>
          </div>
          <div style="background: var(--bg-card); padding: 12px; border-radius: 10px; text-align: center; border: 1px solid var(--line);">
            <div style="font-size: 0.72rem; color: var(--text-muted);">GROSS AVG</div>
            <div style="font-size: 1.3rem; font-weight: 900; color: #fff;">${roundsPlayed > 0 ? grossAvg.toFixed(1) : '-'}</div>
          </div>
          <div style="background: var(--bg-card); padding: 12px; border-radius: 10px; text-align: center; border: 1px solid var(--line);">
            <div style="font-size: 0.72rem; color: var(--text-muted);">TEAM CONTRIB</div>
            <div style="font-size: 1.3rem; font-weight: 900; color: #81c784;">${roundsPlayed > 0 ? contributionPct + '%' : '-'}</div>
          </div>
        </div>

        ${partnerHistory.length > 0 ? `
          <h3 style="font-size: 1.15rem; color: #fff; margin-bottom: 8px;">2-Man Team Partner History & Contribution</h3>
          <div style="background: var(--bg-card); padding: 14px; border-radius: 10px; border: 1px solid var(--line); margin-bottom: 20px;">
            <ul style="color: var(--text-main); font-size: 0.9rem; padding-left: 18px; line-height: 1.6;">
              ${partnerHistory.map(h => `<li>${h}</li>`).join('')}
            </ul>
          </div>
        ` : `
          <div style="background: var(--bg-card); padding: 14px; border-radius: 10px; border: 1px solid var(--line); margin-bottom: 20px; font-size: 0.88rem; color: var(--text-muted);">
            ⛳ <strong>Tournament Preview:</strong> 2-Man partner pairings and hole-by-hole Stableford scoring will update live once Round 1 begins at Arcadia Bluffs!
          </div>
        `}
  `;

  if (sampleCard) {
    modalHtml += `
      <h3 style="font-size: 1.15rem; color: #fff; margin-bottom: 6px;">Hole-by-Hole Scorecard — ${sampleCard.course}</h3>
      <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 10px;">
        <span class="stroke-highlight" style="padding: 2px 6px; border-radius: 4px;">Yellow net cells</span> indicate holes where handicap stroke was received.
      </p>

      <div style="overflow-x: auto; margin-bottom: 14px;">
        <table class="scorecard-mini-table">
          <thead>
            <tr><th>Hole</th><th>1</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>8</th><th>9</th><th>OUT</th></tr>
          </thead>
          <tbody>
            <tr><td>Par</td>${sampleCard.front9.map(h => `<td>${h.par}</td>`).join('')}<td>36</td></tr>
            <tr><td>Gross</td>${sampleCard.front9.map(h => `<td><strong>${h.gross}</strong></td>`).join('')}<td>${sampleCard.front9.reduce((a,c)=>a+c.gross,0)}</td></tr>
            <tr><td>Net</td>${sampleCard.front9.map(h => `<td class="${h.strokes ? 'stroke-highlight' : ''}">${h.net}</td>`).join('')}<td>${sampleCard.front9.reduce((a,c)=>a+c.net,0)}</td></tr>
            <tr><td>Pts</td>${sampleCard.front9.map(h => `<td style="color: var(--gold-light); font-weight: 800;">${h.points}</td>`).join('')}<td>${sampleCard.front9.reduce((a,c)=>a+c.points,0)}</td></tr>
          </tbody>
        </table>
      </div>

      <div style="overflow-x: auto; margin-bottom: 18px;">
        <table class="scorecard-mini-table">
          <thead>
            <tr><th>Hole</th><th>10</th><th>11</th><th>12</th><th>13</th><th>14</th><th>15</th><th>16</th><th>17</th><th>18</th><th>IN</th><th>TOT</th></tr>
          </thead>
          <tbody>
            <tr><td>Par</td>${sampleCard.back9.map(h => `<td>${h.par}</td>`).join('')}<td>36</td><td>72</td></tr>
            <tr><td>Gross</td>${sampleCard.back9.map(h => `<td><strong>${h.gross}</strong></td>`).join('')}<td>${sampleCard.back9.reduce((a,c)=>a+c.gross,0)}</td><td>${sampleCard.front9.reduce((a,c)=>a+c.gross,0)+sampleCard.back9.reduce((a,c)=>a+c.gross,0)}</td></tr>
            <tr><td>Net</td>${sampleCard.back9.map(h => `<td class="${h.strokes ? 'stroke-highlight' : ''}">${h.net}</td>`).join('')}<td>${sampleCard.back9.reduce((a,c)=>a+c.net,0)}</td><td>${sampleCard.front9.reduce((a,c)=>a+c.net,0)+sampleCard.back9.reduce((a,c)=>a+c.net,0)}</td></tr>
            <tr><td>Pts</td>${sampleCard.back9.map(h => `<td style="color: var(--gold-light); font-weight: 800;">${h.points}</td>`).join('')}<td>${sampleCard.back9.reduce((a,c)=>a+c.points,0)}</td><td style="color: var(--gold-light); font-weight: 900;">${sampleCard.front9.reduce((a,c)=>a+c.points,0)+sampleCard.back9.reduce((a,c)=>a+c.points,0)}</td></tr>
          </tbody>
        </table>
      </div>
    `;
  }

  modalHtml += `
      </div>
    </div>
  `;

  modalContainer.innerHTML = modalHtml;
}

function openBirdiePotModal(potId) {
  const pots = tournamentData.birdiePots;
  if (!pots) return;

  const modalContainer = document.getElementById('modalContainer');
  const isCumulative = potId === 'cumulative';
  const coursePot = (pots.coursePots || []).find(p => p.id === potId);

  let title = isCumulative ? 'Cumulative Trip Birdie Pot' : `${coursePot.courseName} Round Pot`;
  let amount = isCumulative ? pots.cumulativeTripPot : coursePot.roundPot;
  let status = isCumulative 
    ? 'Accumulating across all 4 rounds. The LAST birdie of the entire trip takes this pot!'
    : `Awarded to the player with the latest birdie in Round ${coursePot.roundNumber}.`;

  let html = `
    <div class="modal-overlay" onclick="closeModal(event)">
      <div class="modal-content" onclick="event.stopPropagation()">
        <button class="modal-close" onclick="closeModal()">&times;</button>

        <div style="margin-bottom: 20px; border-bottom: 1px solid var(--line); padding-bottom: 16px;">
          <span class="pot-badge">${isCumulative ? 'TRIP CUMULATIVE PURSE' : 'ROUND PURSE'}</span>
          <h2 style="font-size: 1.8rem; color: var(--gold-light); margin: 6px 0;">${title}</h2>
          <div style="font-size: 2.2rem; font-weight: 900; color: #fff;">$${amount.toFixed(2)}</div>
          <p style="color: var(--text-muted); font-size: 0.9rem; margin-top: 6px;">${status}</p>
        </div>

        <h3 style="font-size: 1.15rem; color: #fff; margin-bottom: 8px;">Birdie Timeline in this Competition</h3>
        <div style="max-height: 280px; overflow-y: auto; background: var(--bg-card); border-radius: 10px; border: 1px solid var(--line); margin-bottom: 18px;">
          <table class="standings-table" style="min-width: 100%;">
            <thead>
              <tr><th>Hole</th><th>Golfer</th><th>Score</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${pots.birdieEvents.map(e => `
                <tr style="${e.isTripLeader || (coursePot && e.round === coursePot.roundNumber && e.isRoundWinner) ? 'background: rgba(213, 174, 91, 0.15);' : ''}">
                  <td>Hole ${e.hole} (${e.course.split(' ')[1] || 'Course'})</td>
                  <td><strong>${e.golfer}</strong></td>
                  <td>${e.score}</td>
                  <td>
                    ${e.isTripLeader ? '<span class="counted-badge" style="background: var(--gold); color: #000;">🏆 CURRENT TRIP WINNER</span>' : 
                      (coursePot && e.round === coursePot.roundNumber && e.isRoundWinner) ? '<span class="counted-badge">WON ROUND POT</span>' : 'Birdie recorded'}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div style="background: rgba(0,0,0,0.3); padding: 14px; border-radius: 8px; font-size: 0.85rem; color: var(--text-muted);">
          💡 <strong>Tiebreaker Rule:</strong> If 2 or more golfers record a birdie on that exact same last hole, the pot is divided equally among those winners.
        </div>
      </div>
    </div>
  `;

  modalContainer.innerHTML = html;
}

function closeModal(event) {
  if (event && event.target && !event.target.classList.contains('modal-overlay') && !event.target.classList.contains('modal-close')) {
    return;
  }
  const modalContainer = document.getElementById('modalContainer');
  if (modalContainer) modalContainer.innerHTML = '';
}
