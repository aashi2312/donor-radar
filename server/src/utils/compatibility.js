// Blood-group compatibility for red blood cell donation.
// CAN_DONATE_TO[donorGroup] = list of recipient groups that donor can give to.
const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

const CAN_DONATE_TO = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'], // universal donor
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'], // can only give to AB+
};

const canDonate = (donorGroup, recipientGroup) =>
  Boolean(CAN_DONATE_TO[donorGroup] && CAN_DONATE_TO[donorGroup].includes(recipientGroup));

// Which donor groups can give to this recipient group? (used to find donors for a request)
const donorGroupsFor = (recipientGroup) =>
  BLOOD_GROUPS.filter((donor) => CAN_DONATE_TO[donor].includes(recipientGroup));

// Which recipient groups can this donor give to? (used to find requests for a donor)
// Returns a copy so callers cannot mutate the shared table.
const recipientGroupsFor = (donorGroup) => [...(CAN_DONATE_TO[donorGroup] || [])];

module.exports = { BLOOD_GROUPS, CAN_DONATE_TO, canDonate, donorGroupsFor, recipientGroupsFor };
