export const ROLES = {
  ADMIN: 'ADMIN',
  DONOR: 'DONOR',
  RECIPIENT: 'RECIPIENT',
  VERIFIER: 'VERIFIER',
};

export const ROLE_LABELS = {
  ADMIN: 'Administrator',
  DONOR: 'Food Provider / Donor',
  RECIPIENT: 'Recipient Organisation',
  VERIFIER: 'Food Safety Verifier',
};

export const EVENT_TYPES = [
  'Community meal',
  'Wedding',
  'College event',
  'Festival',
  'Charity event',
  'Corporate event',
  'Other',
];

export const SERVING_STYLES = [
  'Buffet',
  'Plated',
  'Boxed Meals',
  'Community Counter',
  'Family Style',
];

export const EVENT_STATUSES = [
  'Planned',
  'Scheduled',
  'In Progress',
  'Completed',
  'Cancelled',
];

export const SURPLUS_STATUSES = [
  'Draft',
  'Reported',
  'Pending Verification',
  'Verified Eligible',
  'Verified Ineligible',
  'Allocated',
  'Partially Allocated',
  'Collected',
  'Distributed',
  'Expired',
  'Cancelled',
];

export const DEMAND_STATUSES = [
  'Draft',
  'Submitted',
  'Active',
  'Partially Fulfilled',
  'Fulfilled',
  'Cancelled',
  'Expired',
];

export const URGENCY_LEVELS = ['Low', 'Medium', 'High', 'Critical'];

export const COLLECTION_STATUSES = [
  'Awaiting Confirmation',
  'Scheduled',
  'Ready for Pickup',
  'Collected',
  'Failed',
  'Cancelled',
];

export const DISTRIBUTION_STATUSES = [
  'Pending Receipt',
  'Received',
  'In Distribution',
  'Distributed',
  'Partial',
];

export const FOOD_CATEGORIES = [
  'Cooked Grains & Rice',
  'Prepared Curries & Stews',
  'Bread & Bakery',
  'Fresh Produce',
  'Packaged Meals',
  'Dairy & Beverages',
  'Desserts & Snacks',
];

export const DIETARY_CLASSIFICATIONS = [
  'Vegetarian',
  'Vegan',
  'Halal',
  'Non-Vegetarian',
  'Gluten-Free',
  'Jain Vegetarian',
];

export const COMMON_ALLERGENS = [
  'None Declared',
  'Dairy',
  'Nuts',
  'Peanuts',
  'Gluten / Wheat',
  'Soy',
  'Eggs',
  'Sesame',
];

export const INGREDIENT_CATEGORIES = [
  'Grains & Pulses',
  'Vegetables',
  'Spices & Oils',
  'Dairy',
  'Bakery & Dry Goods',
  'Packaging Supplies',
];

export const STORAGE_CONDITIONS = [
  'Hot-held (>= 63 C)',
  'Refrigerated (0 - 4 C)',
  'Ambient Sealed (Cool Dry)',
  'Insulated Cambro Box',
  'Frozen (<= -18 C)',
];

export const SIMULATION_STRATEGIES = [
  {
    id: 'fixed_per_person',
    name: 'Fixed Per-Person Preparation',
    shortName: 'Fixed Baseline',
    description: 'Static portion multiplier without historical variance adjustment; basic FCFS redistribution.',
  },
  {
    id: 'fcfs',
    name: 'First-Come-First-Served Allocation',
    shortName: 'FCFS',
    description: 'Allocates verified surplus strictly in chronological order of demand submission.',
  },
  {
    id: 'nearest_recipient',
    name: 'Nearest-Recipient Allocation',
    shortName: 'Nearest',
    description: 'Prioritizes lowest transport distance between donor location and compatible recipients.',
  },
  {
    id: 'equity_constrained',
    name: 'Proposed Equity-Aware Constrained Allocation',
    shortName: 'Equity-Aware (Proposed)',
    description: 'Balances urgency, unmet demand ratio, compatibility, deadline feasibility, and fulfilment equity.',
  },
];

export const ORG_TYPES = [
  'Food Provider',
  'NGO',
  'Community Kitchen',
  'Charitable Organisation',
  'Recipient Institution',
  'Research & Governance',
];

export const CHART_COLORS = {
  primary: '#234E3A',
  secondary: '#DCE9DF',
  accent: '#D6A85C',
  success: '#3D805A',
  warning: '#C28A35',
  danger: '#B94D4D',
  info: '#557DA8',
  muted: '#94A39B',
};
