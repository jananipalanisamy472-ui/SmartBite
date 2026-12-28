export const MEAL_SCHEDULE = {
  Breakfast: {
    label: 'Breakfast',
    serveWindow: '07:15 AM – 09:30 AM',
    deadlineHour: 22, // 10:00 PM previous night
    deadlineOffsetDays: -1,
    sampleMenu: 'Idli, Medu Vada, Masala Dosa, Sambar, Coconut Chutney & Filter Coffee',
  },
  Lunch: {
    label: 'Lunch',
    serveWindow: '12:15 PM – 02:30 PM',
    deadlineHour: 9,
    deadlineOffsetDays: 0,
    sampleMenu: 'Steamed Rice, Sambar, Rasam, Paneer Butter Masala, Phulka, Poriyal & Curd',
  },
  Snacks: {
    label: 'Snacks',
    serveWindow: '04:30 PM – 06:00 PM',
    deadlineHour: 14,
    deadlineOffsetDays: 0,
    sampleMenu: 'Veg Puffs, Samosa, Sundal, Masala Chai & Rose Milk',
  },
  Dinner: {
    label: 'Dinner',
    serveWindow: '07:30 PM – 09:45 PM',
    deadlineHour: 16,
    deadlineOffsetDays: 0,
    sampleMenu: 'Chapati, Dal Tadka, Veg Pulao, Raita, Gobi Manchurian & Gulab Jamun',
  },
};

export function getTodayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function getMealDeadline(dateStr, mealType) {
  const cfg = MEAL_SCHEDULE[mealType];
  if (!cfg) return new Date(dateStr);
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day + cfg.deadlineOffsetDays, cfg.deadlineHour, 0, 0, 0);
  return d;
}

export function isPastDeadline(dateStr, mealType) {
  return new Date() > getMealDeadline(dateStr, mealType);
}
