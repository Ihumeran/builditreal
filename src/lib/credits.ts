export const CREDITS_PER_MILESTONE = 10;
export const INVITES_PER_MILESTONE = 4;

/** 10 credits for every 4 verified invites; partial milestones earn nothing. */
export function referralCredits(verifiedInvites: number): number {
  const n = Math.max(0, Math.floor(verifiedInvites));
  return Math.floor(n / INVITES_PER_MILESTONE) * CREDITS_PER_MILESTONE;
}

export function invitesToNextMilestone(verifiedInvites: number): number {
  const n = Math.max(0, Math.floor(verifiedInvites));
  return INVITES_PER_MILESTONE - (n % INVITES_PER_MILESTONE);
}
