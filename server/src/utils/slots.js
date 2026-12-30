const SLOTS = Object.freeze([
  'MORNING',
  'AFTER_BREAKFAST',
  'AFTER_LUNCH',
  'AFTER_DINNER',
]);

const SLOT_ORDER = Object.freeze({
  MORNING: 1,
  AFTER_BREAKFAST: 2,
  AFTER_LUNCH: 3,
  AFTER_DINNER: 4,
});

const SLOT_LABELS = Object.freeze({
  MORNING: 'Morning (fasting)',
  AFTER_BREAKFAST: 'After breakfast',
  AFTER_LUNCH: 'After lunch',
  AFTER_DINNER: 'After dinner',
});

const SLOT_ERROR_PHRASES = Object.freeze({
  MORNING: 'a Morning',
  AFTER_BREAKFAST: 'an After breakfast',
  AFTER_LUNCH: 'an After lunch',
  AFTER_DINNER: 'an After dinner',
});

function isValidSlot(slot) {
  return typeof slot === 'string' && SLOTS.includes(slot);
}

function getSlotLabel(slot) {
  return SLOT_LABELS[slot] || slot;
}

function getDuplicateSlotMessage(slot) {
  const phrase = SLOT_ERROR_PHRASES[slot] || `a ${slot}`;
  return `You already have ${phrase} reading for this date.`;
}

function getSlotOrder(slot) {
  return SLOT_ORDER[slot] || 99;
}

module.exports = {
  SLOTS,
  SLOT_ORDER,
  SLOT_LABELS,
  isValidSlot,
  getSlotLabel,
  getDuplicateSlotMessage,
  getSlotOrder,
};
