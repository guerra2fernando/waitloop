export type User = {
  id: string;
  email: string;
  name: string;
  created_at: string;
};

export type Project = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  headline: string;
  subheadline: string;
  success_message: string;
  accent: string;
  launch_at: string | null;
  is_published: boolean;
  double_opt_in: boolean;
  referral_jump: number;
  seats_total: number;
  website: string;
  brand_note: string;
  created_at: string;
};

export type NextWave = {
  id: string;
  name: string;
  wave: number;
  seats: number;
  filled: number;
  status: string;
  opens_at: string | null;
  closes_at: string | null;
};

export type ProjectSummary = Project & {
  waitlist_count: number;
  confirmed_count: number;
  invited_count: number;
  converted_count: number;
  referral_count: number;
  revenue_cents: number;
  k_factor: number;
  growth_7d: number;
  trend: number[];
  next_wave: NextWave | null;
};

export type MilestoneStatus = {
  id: string;
  threshold: number;
  title: string;
  description: string;
  reward: string;
  emoji: string;
  unlocked: boolean;
  progress: number;
  remaining: number;
};

export type LeaderboardItem = {
  rank: number;
  name: string;
  referrals: number;
  is_you: boolean;
};

export type RecentJoin = {
  name: string;
  country: string;
  when: string | null;
};

export type PublicProject = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  headline: string;
  subheadline: string;
  success_message: string;
  accent: string;
  launch_at: string | null;
  seats_total: number;
  waitlist_count: number;
  confirmed_count: number;
  spots_claimed: number;
  referral_jump: number;
  growth_7d: number;
  trend: number[];
  k_factor: number;
  next_wave: NextWave | null;
  milestones: MilestoneStatus[];
  leaderboard: LeaderboardItem[];
  recent_joins: RecentJoin[];
  is_open: boolean;
};

export type JoinOut = {
  ok: boolean;
  status: string;
  message: string;
  ref_code: string;
  position: number | null;
  referral_link: string;
  needs_confirm: boolean;
  already_joined: boolean;
};

export type SubscriberStatus = {
  ref_code: string;
  name: string;
  email: string;
  status: string;
  position: number | null;
  queue_size: number;
  referral_count: number;
  referral_link: string;
  jump_per_referral: number;
  next_jump: number | null;
  milestones: MilestoneStatus[];
  referrals: { name: string; status: string; joined_at: string }[];
  invites_open: boolean;
  invite_url: string | null;
  launch_at: string | null;
  created_at: string;
};

export type Subscriber = {
  id: string;
  email: string;
  name: string;
  ref_code: string;
  status: string;
  referral_count: number;
  position: number | null;
  source: string;
  country: string;
  created_at: string;
  confirmed_at: string | null;
  invited_at: string | null;
  activated_at: string | null;
  converted_at: string | null;
  revenue_cents: number;
};

export type SubscriberPage = {
  items: Subscriber[];
  total: number;
  page: number;
  page_size: number;
};

export type Analytics = {
  waitlist: number;
  confirmed: number;
  invited: number;
  activated: number;
  converted: number;
  unsubscribed: number;
  pending: number;
  referrals: number;
  k_factor: number;
  viral_cycle_hours: number | null;
  activation_rate: number;
  conversion_rate: number;
  revenue_cents: number;
  avg_referrals: number;
  growth_7d: number;
  growth_30d: number;
  series: {
    date: string;
    joins: number;
    referrals: number;
    invites: number;
    activations: number;
    conversions: number;
  }[];
  sources: { name: string; count: number }[];
  funnel: { stage: string; count: number; key: string }[];
  top_referrers: {
    id: string;
    name: string;
    email: string;
    referrals: number;
    activated: number;
    status: string;
  }[];
  cohorts: {
    id: string;
    name: string;
    wave: number;
    seats: number;
    filled: number;
    claimed: number;
    claim_rate: number;
    status: string;
  }[];
  stalls: {
    kind: string;
    id: string;
    title: string;
    detail: string;
    metric: number;
    severity: string;
  }[];
  milestones: {
    id: string;
    threshold: number;
    title: string;
    unlocked: number;
  }[];
};

export type Cohort = {
  id: string;
  name: string;
  wave: number;
  seats: number;
  status: string;
  note: string;
  opens_at: string | null;
  closes_at: string | null;
  created_at: string;
  filled: number;
  claimed: number;
};

export type CohortMember = {
  id: string;
  subscriber_id: string;
  seat: number;
  state: string;
  invited_at: string | null;
  claimed_at: string | null;
  subscriber: Subscriber | null;
};

export type CohortDetail = Cohort & { members: CohortMember[] };

export type Milestone = {
  id: string;
  threshold: number;
  title: string;
  description: string;
  reward: string;
  emoji: string;
};

export type EmailTemplate = {
  id: string;
  key: string;
  name: string;
  subject: string;
  body: string;
  enabled: boolean;
  updated_at: string;
};

export type NudgeRule = {
  id: string;
  trigger: string;
  template_key: string;
  delay_hours: number;
  enabled: boolean;
  sent_total: number;
  last_run_at: string | null;
  label?: string;
};

export type EmailLog = {
  id: string;
  template_key: string;
  subject: string;
  to_email: string;
  status: string;
  provider: string;
  error: string;
  created_at: string;
};

export type ActivityItem = {
  id: string;
  type: string;
  props: Record<string, unknown>;
  created_at: string;
  email: string;
  name: string;
};

export type Invite = {
  token: string;
  project_name: string;
  project_slug: string;
  cohort_name: string;
  wave: number;
  seat: number;
  seats: number;
  subscriber_name: string;
  email: string;
  state: string;
  accent: string;
  headline: string;
  note: string;
  opens_at: string | null;
};

export type ClaimResult = {
  ok: boolean;
  status: string;
  message: string;
  project_slug: string;
  referral_link: string;
  next_steps: string[];
};
