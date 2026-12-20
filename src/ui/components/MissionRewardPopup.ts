import type { MissionRecord } from '../../game/missions/Mission';
import { icon } from '../icons';

export class MissionRewardPopup {
  private readonly container = document.createElement('div');
  private readonly list: HTMLElement;
  private notifications: readonly MissionRecord[] = [];

  constructor(
    parent: HTMLElement,
    private readonly onClaim: (missionId: string) => void,
    private readonly onDismiss: (missionIds: readonly string[]) => void,
  ) {
    this.container.className = 'mission-reward-overlay';
    this.container.hidden = true;
    this.container.setAttribute('role', 'dialog');
    this.container.setAttribute('aria-modal', 'true');
    this.container.setAttribute('aria-label', 'Mission rewards');
    this.container.innerHTML = `
      <div class="mission-reward-card">
        <div class="pause-kicker">RUNVERSE OBJECTIVE COMPLETE</div>
        <h2>REWARDS READY</h2>
        <p>Nice work. Claim your coins whenever you're ready.</p>
        <div class="mission-reward-list" data-mission-reward-list></div>
        <button class="game-over-menu-button" type="button" data-reward-dismiss>NOT NOW</button>
      </div>`;
    const list = this.container.querySelector<HTMLElement>(
      '[data-mission-reward-list]',
    );
    if (!list) throw new Error('RUNVERSE mission reward list could not be created.');
    this.list = list;
    this.container.addEventListener('click', this.handleClick);
    parent.append(this.container);
  }

  setNotifications(notifications: readonly MissionRecord[]): void {
    this.notifications = notifications.filter(
      (mission) => mission.completed && !mission.claimed,
    );
    if (this.notifications.length === 0) {
      this.container.hidden = true;
      this.list.replaceChildren();
      return;
    }

    this.list.innerHTML = this.notifications
      .map(
        (mission) => `
          <div class="mission-reward-item">
            <span class="mission-reward-icon">${icon(mission.icon)}</span>
            <span><strong>${mission.title}</strong><small>${mission.description}</small></span>
            <button type="button" data-reward-claim="${mission.id}">CLAIM ${mission.reward}</button>
          </div>`,
      )
      .join('');
    this.container.hidden = false;
  }

  dispose(): void {
    this.container.removeEventListener('click', this.handleClick);
    this.container.remove();
  }

  private readonly handleClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const claimButton = event.target.closest<HTMLButtonElement>('[data-reward-claim]');
    if (claimButton?.dataset.rewardClaim) {
      this.onClaim(claimButton.dataset.rewardClaim);
      return;
    }
    if (event.target.closest('[data-reward-dismiss]')) {
      this.onDismiss(this.notifications.map((mission) => mission.id));
      this.container.hidden = true;
    }
  };
}
