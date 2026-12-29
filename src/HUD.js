import { FAIR, FLOORS, floorName } from './Place.js?v=20261223-wheel1';
import { THREE } from './three.js?v=20261223-wheel1';
import { HAND_RIGS_CATALOG } from './AnimationController.js?v=20261223-wheel1';
import { dressPanels, drawDeck } from './Panels.js?v=20261223-wheel1';
import { DECK_ORDER } from './ShipLoader.js?v=20261223-wheel1';

/**
 * Minimal AR-style HUD inspired by Borrowed-Time-UI.html & Borrowed-Time-Ready-Room.html.
 * Features world-projected [E] interaction prompts, diegetic dialogue/clue subtitles,
 * subtle sound-unlock indicator, playable Blackjack AR modal, and translucent Deck Map.
 */
export class HUD {
  constructor(callbacks) {
    this.cb = callbacks;
    dressPanels();
    this.hudHidden = false;
    this.mapOpen = false;
    this.pauseOpen = false;
    this.devOpen = false;
    this.perfOpen = false;
    this.blackjackOpen = false;
    this.mapDeck = 'D';
    this._toastTimer = 0;
    this._subTimer = 0;
    this._projVec = new THREE.Vector3();

    this.el = {
      root: document.getElementById('arHud'),
      compassTrack: document.getElementById('compassTrack'),
      compassPip: document.getElementById('compassPip'),
      deckChip: document.getElementById('arDeckChip'),
      roomChip: document.getElementById('arRoomChip'),
      objChip: document.getElementById('arObjChip'),
      extractChip: document.getElementById('arExtractChip'),
      soundBadge: document.getElementById('arSoundBadge'),
      prompt: document.getElementById('arPrompt'),
      promptText: document.getElementById('arPromptText'),
      subtitle: document.getElementById('arSubtitle'),
      subSpeaker: document.getElementById('arSubSpeaker'),
      subLine: document.getElementById('arSubLine'),
      suspicionWrap: document.getElementById('arSuspicion'),
      suspicionFill: document.getElementById('arSuspicionFill'),
      toast: document.getElementById('arToast'),
      perfBar: document.getElementById('arPerfBar'),
      liftOverlay: document.getElementById('liftSelector'),
      liftButtons: document.getElementById('liftButtons'),
      bjOverlay: document.getElementById('blackjackOverlay'),
      bjBank: document.getElementById('bjBank'),
      bjDealer: document.getElementById('bjDealer'),
      bjPlayer: document.getElementById('bjPlayer'),
      bjStatus: document.getElementById('bjStatus'),
      mapOverlay: document.getElementById('deckMapOverlay'),
      mapCanvas: document.getElementById('deckMapCanvas'),
      mapDecks: document.getElementById('deckMapTabs'),
      mapTitle: document.getElementById('deckMapTitle'),
      pauseOverlay: document.getElementById('pauseOverlay'),
      devDrawer: document.getElementById('devDrawer'),
      devRigGrid: document.getElementById('devRigGrid'),
      devNpcBtns: document.getElementById('devNpcBtns'),
      devJumpGrid: document.getElementById('devJumpGrid'),
      pauseRigSelect: document.getElementById('pauseRigSelect'),
      pauseNpcBtns: document.getElementById('pauseNpcBtns'),
      volSlider: document.getElementById('pauseVolSlider'),
    };

    this._buildControls();
  }

  _buildControls() {
    if (this.el.devRigGrid) {
      this.el.devRigGrid.innerHTML = '';
      for (const rig of HAND_RIGS_CATALOG) {
        const btn = document.createElement('button');
        btn.className = 'ar-chip-btn';
        btn.textContent = rig.label;
        btn.dataset.rigId = rig.id;
        btn.onclick = () => this.cb.onSelectRig?.(rig.id);
        this.el.devRigGrid.appendChild(btn);
      }
    }
    if (this.el.pauseRigSelect) {
      this.el.pauseRigSelect.innerHTML = '';
      for (const rig of HAND_RIGS_CATALOG) {
        const opt = document.createElement('option');
        opt.value = rig.id;
        opt.textContent = `${rig.label} (${rig.category})`;
        this.el.pauseRigSelect.appendChild(opt);
      }
      this.el.pauseRigSelect.onchange = (e) => this.cb.onSelectRig?.(e.target.value);
    }

    for (const container of [this.el.devNpcBtns, this.el.pauseNpcBtns]) {
      if (!container) continue;
      container.innerHTML = '';
      for (const cnt of [0, 25, 50, 100]) {
        const btn = document.createElement('button');
        btn.className = 'ar-chip-btn' + (cnt === 25 ? ' active' : '');
        btn.textContent = `${cnt}`;
        btn.dataset.npcCount = String(cnt);
        btn.onclick = () => this.cb.onSetNpcCount?.(cnt);
        container.appendChild(btn);
      }
    }

    const jumps = [
      { label: 'D · Dining Saloon', deck: 'D', pos: [0.95, 0, 6.40], h: Math.PI },
      { label: 'D · Grand Stair',   deck: 'D', pos: [-3.6, 0, 4.4],  h: Math.PI },
      { label: 'D · Corridor',      deck: 'D', pos: [-0.8, 0, -14.0], h: Math.PI },
      { label: 'C · Cabin C01',     deck: 'C', pos: [3.6, 3.6, -1.6], h: 0 },
      { label: 'C · Purser Desk',   deck: 'C', pos: [4.6, 3.6, 6.2],  h: Math.PI },
      { label: 'A · Blackjack',     deck: 'A', pos: [5.25, 10.8, 9.55], h: Math.PI },
      { label: 'A · Promenade',     deck: 'A', pos: [9.0, 10.8, -3.0], h: Math.PI },
      { label: 'D · Forward Lift',  deck: 'D', pos: [-5.8, 0, -4.4],  h: 0 },
      { label: 'Lower · Engine',    deck: 'Lower', pos: [-6.5, -10.8, 2.0], h: Math.PI },
      { label: 'Lower · Vault',     deck: 'Lower', pos: [3.2, -10.8, 0.0], h: Math.PI * 0.5 },
      { label: 'Boat · Exterior',   deck: 'Boat', pos: [6.8, 14.4, 5.5], h: Math.PI },
    ];
    if (this.el.devJumpGrid) {
      this.el.devJumpGrid.innerHTML = '';
      for (const j of jumps) {
        const btn = document.createElement('button');
        btn.className = 'ar-chip-btn';
        btn.textContent = j.label;
        btn.onclick = () => this.cb.onJump?.(j);
        this.el.devJumpGrid.appendChild(btn);
      }
    }

    if (this.el.liftButtons) {
      this.el.liftButtons.innerHTML = '';
      for (const deck of ['Boat', 'A', 'B', 'C', 'D']) {
        const btn = document.createElement('button');
        btn.className = 'ar-chip-btn';
        btn.textContent = deck === 'Boat' ? 'Boat Deck' : `Deck ${deck}`;
        btn.onclick = () => {
          this.cb.onDispatchLift?.(deck);
          this.setLiftSelectorOpen(false);
        };
        this.el.liftButtons.appendChild(btn);
      }
    }

    if (this.el.mapDecks) {
      this.el.mapDecks.innerHTML = '';
      for (const d of FAIR ? Object.keys(FLOORS) : DECK_ORDER) {
        const btn = document.createElement('button');
        btn.className = 'ar-chip-btn';
        btn.textContent = FLOORS[d]?.[0] || d;
        btn.dataset.deck = d;
        btn.onclick = () => {
          this.mapDeck = d;
          this._syncMapTabs();
        };
        this.el.mapDecks.appendChild(btn);
      }
    }

    if (this.el.volSlider) {
      this.el.volSlider.oninput = (e) => this.cb.onSetVolume?.(Number(e.target.value));
    }
    this.el.soundBadge?.addEventListener('click', () => this.cb.onUnlockAudio?.());

    document.getElementById('btnResume')?.addEventListener('click', () => this.setPauseOpen(false));
    document.getElementById('btnPauseDev')?.addEventListener('click', () => { this.setPauseOpen(false); this.setDevOpen(true); });
    document.getElementById('btnPauseMute')?.addEventListener('click', () => this.cb.onToggleMute?.());
    document.getElementById('btnPauseShadows')?.addEventListener('click', () => this.cb.onToggleShadows?.());
    document.getElementById('btnDevClose')?.addEventListener('click', () => this.setDevOpen(false));
    document.getElementById('btnDevShadows')?.addEventListener('click', () => this.cb.onToggleShadows?.());
    document.getElementById('btnDevCeilings')?.addEventListener('click', () => this.cb.onToggleCeilings?.());
    document.getElementById('btnDevColliders')?.addEventListener('click', () => this.cb.onToggleColliders?.());
    document.getElementById('btnDevVaultKey')?.addEventListener('click', () => this.cb.onGrantVaultKey?.());
    document.getElementById('btnDevBreak')?.addEventListener('click', () => this.cb.onToggleBreak?.());
    document.getElementById('btnMapClose')?.addEventListener('click', () => this.setMapOpen(false));

    // Blackjack controls
    document.getElementById('btnBjDeal')?.addEventListener('click', () => this.cb.onBjAction?.('deal'));
    document.getElementById('btnBjHit')?.addEventListener('click', () => this.cb.onBjAction?.('hit'));
    document.getElementById('btnBjStand')?.addEventListener('click', () => this.cb.onBjAction?.('stand'));
    document.getElementById('btnBjLeave')?.addEventListener('click', () => this.setBlackjackOpen(false));
  }

  _syncMapTabs() {
    for (const btn of this.el.mapDecks?.querySelectorAll('button') || []) {
      btn.classList.toggle('active', btn.dataset.deck === this.mapDeck);
    }
  }

  setActiveRigUI(rigId) {
    for (const btn of this.el.devRigGrid?.querySelectorAll('button') || []) {
      btn.classList.toggle('active', btn.dataset.rigId === rigId);
    }
    if (this.el.pauseRigSelect) this.el.pauseRigSelect.value = rigId;
  }

  setActiveNpcCountUI(count) {
    for (const container of [this.el.devNpcBtns, this.el.pauseNpcBtns]) {
      for (const btn of container?.querySelectorAll('button') || []) {
        btn.classList.toggle('active', Number(btn.dataset.npcCount) === count);
      }
    }
  }

  toggleHidden() {
    this.hudHidden = !this.hudHidden;
    if (this.el.root) this.el.root.classList.toggle('hud-hidden', this.hudHidden);
    return this.hudHidden;
  }

  setMapOpen(flag, currentDeck = null) {
    this.mapOpen = !!flag;
    if (this.mapOpen && currentDeck) {
      this.mapDeck = currentDeck;
      this._syncMapTabs();
    }
    if (this.el.mapOverlay) this.el.mapOverlay.hidden = !this.mapOpen;
  }

  setPauseOpen(flag) {
    this.pauseOpen = !!flag;
    if (this.el.pauseOverlay) this.el.pauseOverlay.hidden = !this.pauseOpen;
    if (this.pauseOpen) {
      this.setMapOpen(false);
      this.setLiftSelectorOpen(false);
      this.setBlackjackOpen(false);
    }
  }

  setDevOpen(flag) {
    this.devOpen = !!flag;
    if (this.el.devDrawer) this.el.devDrawer.hidden = !this.devOpen;
  }

  setPerfOpen(flag) {
    this.perfOpen = !!flag;
    if (this.el.perfBar) this.el.perfBar.hidden = !this.perfOpen;
  }

  setLiftSelectorOpen(flag) {
    if (this.el.liftOverlay) this.el.liftOverlay.hidden = !flag;
  }

  setBlackjackOpen(flag, bjState = null) {
    this.blackjackOpen = !!flag;
    if (this.el.bjOverlay) this.el.bjOverlay.hidden = !this.blackjackOpen;
    if (bjState) this.renderBlackjack(bjState);
  }

  renderBlackjack(bj) {
    if (this.el.bjBank) this.el.bjBank.textContent = `BANKROLL: $${bj.bankroll} · BET: $${bj.bet}`;
    if (this.el.bjDealer) {
      const cards = bj.roundActive && bj.dealerHand.length >= 2
        ? [bj.dealerHand[0].label, '🂠']
        : bj.dealerHand.map(c => c.label);
      this.el.bjDealer.textContent = cards.length ? cards.join('  ') : '—';
    }
    if (this.el.bjPlayer) {
      this.el.bjPlayer.textContent = bj.playerHand.length ? bj.playerHand.map(c => c.label).join('  ') : '—';
    }
    if (this.el.bjStatus) this.el.bjStatus.textContent = bj.status;
  }

  showToast(msg, duration = 2.6) {
    if (!msg || !this.el.toast) return;
    if (document.body.classList.contains('bt-take')) { this._later = [...(this._later || []).filter((q) => q[0] !== msg), [msg, duration]].slice(-3); return; }   // not across a killing: one after another when it is over
    this.el.toast.textContent = msg;
    this.el.toast.hidden = false;
    this._toastTimer = duration;
  }

  showSubtitle(speaker, line, duration = 5.2) {
    if (!line || !this.el.subtitle) return;
    if (this.el.subSpeaker) this.el.subSpeaker.textContent = speaker || 'CLUE';
    if (this.el.subLine) this.el.subLine.textContent = line;
    this.el.subtitle.hidden = false;
    this._subTimer = duration;
  }

  update(dt, state) {
    if (this._toastTimer > 0) {
      this._toastTimer -= dt;
      if (this._toastTimer <= 0 && this.el.toast) this.el.toast.hidden = true;
    }
    this._calm = document.body.classList.contains('bt-take') ? 1 : (this._calm || 0) - dt;   // a second first, for what the killing itself has to say
    if (this._later?.length && !(this._toastTimer > 0) && this._calm <= 0) this.showToast(...this._later.shift());
    if (this._subTimer > 0) {
      this._subTimer -= dt;
      if (this._subTimer <= 0 && this.el.subtitle) this.el.subtitle.hidden = true;
    }

    const { player, camera, cameraYaw, interaction, suspicion, perf, shipLoader, audio } = state;

    // Subtle sound unlock badge (only shown while audio is suspended or muted)
    if (this.el.soundBadge && audio) {
      const showBadge = !audio.isRunning();
      this.el.soundBadge.hidden = !showBadge;
      if (showBadge) {
        this.el.soundBadge.textContent = audio.muted ? '🔇 Muted [V]' : '🔇 Click for Sound';
      }
    }

    if (this.el.deckChip) {
      this.el.deckChip.textContent = FAIR ? floorName(player.currentDeck).toUpperCase() : player.currentDeck === 'Boat' ? 'BOAT DECK' : `DECK ${player.currentDeck}`;
    }
    if (this.el.roomChip) {
      this.el.roomChip.textContent = player.currentRoom?.name || 'Passage';
    }
    const obj = interaction.getActiveObjective();
    if (this.el.objChip && obj) {
      this.el.objChip.textContent = player.currentRoom?.id==='A.club'?'Front games · Poker at rear':obj.text;
    }

    if (this.el.extractChip) {
      if (interaction.extractionCountdown !== null) {
        const s = Math.ceil(interaction.extractionCountdown);
        const mm = String(Math.floor(s / 60)).padStart(2, '0');
        const ss = String(s % 60).padStart(2, '0');
        this.el.extractChip.textContent = `EXT ${mm}:${ss}`;
        this.el.extractChip.hidden = false;
      } else {
        this.el.extractChip.hidden = true;
      }
    }

    // Minimal AR Compass strip (pooled DOM spans — zero per-frame innerHTML thrashing)
    if (this.el.compassTrack) {
      const deg = (((-cameraYaw * 180) / Math.PI) % 360 + 360) % 360;
      if (!this._compassPool) {
        const dirs = [
          [0, FAIR ? 'N' : 'BOW'], [45, 'NE'], [90, FAIR ? 'E' : 'STBD'], [135, 'SE'],
          [180, FAIR ? 'S' : 'STERN'], [225, 'SW'], [270, FAIR ? 'W' : 'PORT'], [315, 'NW'],
        ];
        this.el.compassTrack.textContent = '';
        this._compassPool = dirs.map(([d, lbl]) => {
          const span = document.createElement('span');
          span.className = (d % 90 === 0) ? 'compass-mark major' : 'compass-mark';
          span.textContent = lbl;
          span.hidden = true;
          this.el.compassTrack.appendChild(span);
          return { d, span, lastLeft: '' };
        });
      }
      for (const item of this._compassPool) {
        let diff = item.d - deg;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        if (Math.abs(diff) <= 70) {
          const left = (50 + (diff / 70) * 48).toFixed(1) + '%';
          if (item.span.hidden) item.span.hidden = false;
          if (item.lastLeft !== left) {
            item.span.style.left = left;
            item.lastLeft = left;
          }
        } else if (!item.span.hidden) {
          item.span.hidden = true;
        }
      }

      if (this.el.compassPip && obj) {
        const dx = obj.pos[0] - player.position.x;
        const dz = obj.pos[2] - player.position.z;
        const objBearing = (((Math.atan2(dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
        let diff = objBearing - deg;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        const clamped = Math.max(-68, Math.min(68, diff));
        const pct = 50 + (clamped / 70) * 48;
        this.el.compassPip.style.left = `${pct.toFixed(1)}%`;
        this.el.compassPip.hidden = false;
      }
    }

    // World-projected floating contextual [E] prompt
    if (this.el.prompt && this.el.promptText) {
      const prompt = interaction.raid?.cross?.active||interaction.raid?.job===3&&interaction.nearestPrompt?.marker?.jewel?null:interaction.living?.mode==='live'&&interaction.living.lens&&interaction.living.lens.owner()!=='thing'?null:interaction.nearestPrompt;
      if (prompt && !this.pauseOpen && !this.mapOpen && !this.blackjackOpen) {
        this.el.promptText.textContent = prompt.label;
        this.el.prompt.hidden = false;

        if (camera && prompt.worldPos) {
          this._projVec.set(prompt.worldPos[0], prompt.worldPos[1] + 0.35, prompt.worldPos[2]);
          this._projVec.project(camera);
          if (this._projVec.z < 1) {
            const sx = Math.max(110, Math.min(window.innerWidth - 110, (this._projVec.x * 0.5 + 0.5) * window.innerWidth));
            const sy = Math.max(80, Math.min(window.innerHeight - 130, (-this._projVec.y * 0.5 + 0.5) * window.innerHeight));
            this.el.prompt.style.left = `${sx.toFixed(0)}px`;
            this.el.prompt.style.top = `${sy.toFixed(0)}px`;
            this.el.prompt.style.bottom = 'auto';
          } else {
            this.el.prompt.style.left = '50%';
            this.el.prompt.style.top = 'auto';
            this.el.prompt.style.bottom = '18%';
          }
        }
      } else {
        this.el.prompt.hidden = true;
      }
    }

    if (this.el.suspicionWrap && this.el.suspicionFill) {
      if (suspicion > 1) {
        this.el.suspicionWrap.hidden = false;
        this.el.suspicionFill.style.width = `${Math.min(100, suspicion).toFixed(0)}%`;
      } else {
        this.el.suspicionWrap.hidden = true;
      }
    }

    if (this.perfOpen && this.el.perfBar && perf) {
      const s = perf.snapshot();
      this.el.perfBar.textContent = `${s.fps} FPS · ${s.frameMs} ms · ${s.drawCalls} calls · ${(s.triangles / 1000).toFixed(0)}k tris · ${s.activeChunks} chunks · ${s.visibleNpcs}/${s.totalNpcs} NPCs`;
    }

    if (this.mapOpen && this.el.mapCanvas && shipLoader) {
      drawDeck(this.el.mapCanvas, shipLoader, this.mapDeck, player, obj, this.hulls?.(shipLoader));
      const name = floorName(this.mapDeck);
      if (this.el.mapTitle.textContent !== name) this.el.mapTitle.textContent = name;
    }
  }
}
