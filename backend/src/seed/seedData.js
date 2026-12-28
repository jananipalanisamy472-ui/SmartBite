import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Hostel from '../models/Hostel.js';
import FoodCounter from '../models/FoodCounter.js';
import MenuItem from '../models/MenuItem.js';
import MealBooking from '../models/MealBooking.js';
import Order from '../models/Order.js';
import Supplier from '../models/Supplier.js';
import FoodInventory from '../models/FoodInventory.js';
import Delivery from '../models/Delivery.js';
import Notification from '../models/Notification.js';
import Feedback from '../models/Feedback.js';
import FoodWasteRecord from '../models/FoodWasteRecord.js';
import { getTodayISO, getMealDeadline, MEAL_SCHEDULE } from '../utils/mealSchedule.js';

dotenv.config();

const IMG = {
  dosa: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=700&q=80',
  idli: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=700&q=80',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=700&q=80',
  thali: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=700&q=80',
  paneer: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=700&q=80',
  noodles: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=700&q=80',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700&q=80',
  coffee: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=700&q=80',
  chai: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=700&q=80',
  salad: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=700&q=80',
  pasta: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=700&q=80',
  sandwich: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=700&q=80',
  brownie: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=700&q=80',
  juice: 'https://images.unsplash.com/photo-1546173159-315724a31696?w=700&q=80',
  pulao: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=700&q=80',
  samosa: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=700&q=80',
};

async function seed() {
  await connectDB();
  console.log('[Seed] Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Hostel.deleteMany({}),
    FoodCounter.deleteMany({}),
    MenuItem.deleteMany({}),
    MealBooking.deleteMany({}),
    Order.deleteMany({}),
    Supplier.deleteMany({}),
    FoodInventory.deleteMany({}),
    Delivery.deleteMany({}),
    Notification.deleteMany({}),
    Feedback.deleteMany({}),
    FoodWasteRecord.deleteMany({}),
  ]);

  // 1. Hostels
  const hostels = await Hostel.insertMany([
    {
      name: 'Lavender Residency',
      code: 'H-LAV',
      type: 'girls',
      totalRooms: 120,
      studentCount: 280,
      capacity: 300,
      buildingBlock: 'North Wing Block A',
      deliveryDistanceMins: 8,
    },
    {
      name: 'Blossom Court',
      code: 'H-BLM',
      type: 'girls',
      totalRooms: 95,
      studentCount: 220,
      capacity: 240,
      buildingBlock: 'North Wing Block B',
      deliveryDistanceMins: 12,
    },
    {
      name: 'Cedar Hall',
      code: 'H-CDR',
      type: 'boys',
      totalRooms: 150,
      studentCount: 340,
      capacity: 360,
      buildingBlock: 'South Quad Block C',
      deliveryDistanceMins: 10,
    },
    {
      name: 'Maple Heights',
      code: 'H-MPL',
      type: 'boys',
      totalRooms: 130,
      studentCount: 295,
      capacity: 320,
      buildingBlock: 'East Terrace Block D',
      deliveryDistanceMins: 15,
    },
  ]);

  // 2. Food Counters
  const counters = await FoodCounter.insertMany([
    {
      name: 'Dakshin Spice',
      slug: 'dakshin-spice',
      description: 'Freshly steamed idlis, crisp ghee roast dosas & authentic South Indian meals.',
      location: 'Food Court · Stall 1',
      cuisineType: 'South Indian',
      openingHours: '07:00 AM – 09:30 PM',
      avgWaitMinutes: 9,
      crowdLevel: 'Moderate',
      queueCount: 8,
      currentToken: 214,
      image: IMG.dosa,
      accentColor: '#E6DDF5',
    },
    {
      name: 'Punjabi Tadka',
      slug: 'punjabi-tadka',
      description: 'Rich curries, fragrant biryanis, tandoori rotis & hearty campus combos.',
      location: 'Food Court · Stall 2',
      cuisineType: 'North Indian',
      openingHours: '11:30 AM – 10:00 PM',
      avgWaitMinutes: 14,
      crowdLevel: 'Busy',
      queueCount: 14,
      currentToken: 342,
      image: IMG.biryani,
      accentColor: '#FBE5D6',
    },
    {
      name: 'Cloud Brew Cafe',
      slug: 'cloud-brew-cafe',
      description: 'Artisanal cold coffees, masala chai, grilled sandwiches & warm brownies.',
      location: 'Food Court · Stall 3',
      cuisineType: 'Cafe & Bakery',
      openingHours: '08:00 AM – 10:30 PM',
      avgWaitMinutes: 6,
      crowdLevel: 'Low',
      queueCount: 4,
      currentToken: 128,
      image: IMG.coffee,
      accentColor: '#F7DCE5',
    },
    {
      name: 'Green Bowl Studio',
      slug: 'green-bowl-studio',
      description: 'Protein bowls, vibrant salads, fresh cold-pressed juices & wholesome snacks.',
      location: 'Food Court · Stall 4',
      cuisineType: 'Healthy & Fresh',
      openingHours: '08:30 AM – 09:00 PM',
      avgWaitMinutes: 7,
      crowdLevel: 'Low',
      queueCount: 5,
      currentToken: 109,
      image: IMG.salad,
      accentColor: '#DDF1E6',
    },
  ]);

  // 3. Users (hashed automatically by User pre-save hook)
  const password = 'Password@123';
  const admin = await User.create({
    name: 'Dr. Meera Krishnan',
    email: 'admin@smartbite.edu',
    password,
    role: 'admin',
    phone: '9840011223',
    department: 'Campus Dining Office',
  });
  const kitchen = await User.create({
    name: 'Chef Raghu Nair',
    email: 'kitchen@smartbite.edu',
    password,
    role: 'kitchen',
    phone: '9840033445',
    counter: counters[0]._id,
    department: 'Central Kitchen',
  });
  const delivery1 = await User.create({
    name: 'Vikram Raj',
    email: 'delivery@smartbite.edu',
    password,
    role: 'delivery',
    phone: '9840044556',
    vehicleNumber: 'TN-09-EV-204',
  });
  const delivery2 = await User.create({
    name: 'Suresh Babu',
    email: 'suresh.delivery@smartbite.edu',
    password,
    role: 'delivery',
    phone: '9840055667',
    vehicleNumber: 'TN-09-EV-219',
  });
  const students = [];
  const studentProfiles = [
    { name: 'Ananya Sharma', email: 'ananya@campus.edu', rollNumber: '22CS104', dept: 'Computer Science', year: '3rd Year', hostel: hostels[0]._id, room: 'A-204' },
    { name: 'Rohan Menon', email: 'rohan@campus.edu', rollNumber: '23EC042', dept: 'Electronics', year: '2nd Year', hostel: hostels[2]._id, room: 'C-118' },
    { name: 'Priya Venkatesh', email: 'priya@campus.edu', rollNumber: '21IT019', dept: 'Information Tech', year: '4th Year', hostel: hostels[1]._id, room: 'B-307' },
    { name: 'Karthik Reddy', email: 'karthik@campus.edu', rollNumber: '22ME088', dept: 'Mechanical', year: '3rd Year', hostel: hostels[3]._id, room: 'D-212' },
    { name: 'Divya Lakshmi', email: 'divya@campus.edu', rollNumber: '24AI011', dept: 'AI & Data Science', year: '1st Year', hostel: hostels[0]._id, room: 'A-109' },
  ];
  for (const sp of studentProfiles) {
    students.push(
      await User.create({
        name: sp.name,
        email: sp.email,
        password,
        role: 'student',
        rollNumber: sp.rollNumber,
        department: sp.dept,
        year: sp.year,
        hostel: sp.hostel,
        roomNumber: sp.room,
        phone: '9876543210',
        walletBalance: 1450,
      })
    );
  }

  await FoodCounter.findByIdAndUpdate(counters[0]._id, { manager: kitchen._id });

  // 4. Menu Items
  const menuItems = await MenuItem.insertMany([
    {
      name: 'Ghee Roast Masala Dosa',
      description: 'Golden crisp crepe roasted in pure ghee with spiced potato masala, sambar & 2 chutneys.',
      counter: counters[0]._id,
      mealType: ['Breakfast', 'Snacks', 'Dinner'],
      category: 'South Indian',
      price: 65,
      image: IMG.dosa,
      isVeg: true,
      isSpecial: true,
      status: 'Available',
      stockRemaining: 42,
      prepTimeMins: 8,
      calories: 380,
      ratingAverage: 4.8,
      ratingCount: 64,
    },
    {
      name: 'Mini Idli Sambar Bowl',
      description: '14 button idlis soaked in hot aromatic tiffin sambar, topped with podi and ghee.',
      counter: counters[0]._id,
      mealType: ['Breakfast', 'Snacks'],
      category: 'South Indian',
      price: 45,
      image: IMG.idli,
      isVeg: true,
      status: 'Available',
      stockRemaining: 55,
      prepTimeMins: 5,
      calories: 290,
      ratingAverage: 4.6,
      ratingCount: 41,
    },
    {
      name: 'South Campus Veg Thali',
      description: 'Steamed ponni rice, sambar, rasam, dal, two seasonal poriyals, appalam & curd.',
      counter: counters[0]._id,
      mealType: ['Lunch'],
      category: 'Combos',
      price: 85,
      image: IMG.thali,
      isVeg: true,
      isSpecial: true,
      status: 'Limited',
      stockRemaining: 7,
      prepTimeMins: 6,
      calories: 560,
      ratingAverage: 4.7,
      ratingCount: 53,
    },
    {
      name: 'Hyderabadi Dum Biryani',
      description: 'Slow-cooked saffron basmati rice layered with spiced paneer or chicken, served with raita.',
      counter: counters[1]._id,
      mealType: ['Lunch', 'Dinner'],
      category: 'North Indian',
      price: 130,
      image: IMG.biryani,
      isVeg: false,
      isSpecial: true,
      status: 'Available',
      stockRemaining: 30,
      prepTimeMins: 10,
      calories: 640,
      ratingAverage: 4.9,
      ratingCount: 112,
    },
    {
      name: 'Paneer Butter Masala & Naan',
      description: 'Velvety tomato-cashew gravy with soft paneer cubes paired with 2 butter naans.',
      counter: counters[1]._id,
      mealType: ['Lunch', 'Dinner'],
      category: 'North Indian',
      price: 120,
      image: IMG.paneer,
      isVeg: true,
      status: 'Available',
      stockRemaining: 24,
      prepTimeMins: 12,
      calories: 610,
      ratingAverage: 4.7,
      ratingCount: 48,
    },
    {
      name: 'Veg Schezwan Noodles',
      description: 'Wok-tossed noodles with crisp bell peppers, cabbage, scallions & house chili garlic sauce.',
      counter: counters[1]._id,
      mealType: ['Snacks', 'Dinner'],
      category: 'Fast Food',
      price: 95,
      image: IMG.noodles,
      isVeg: true,
      status: 'Limited',
      stockRemaining: 6,
      prepTimeMins: 11,
      calories: 470,
      ratingAverage: 4.4,
      ratingCount: 29,
    },
    {
      name: 'Royal Veg Pulao',
      description: 'Fragrant basmati rice cooked with garden peas, carrots, whole spices & mint raita.',
      counter: counters[1]._id,
      mealType: ['Lunch', 'Dinner'],
      category: 'North Indian',
      price: 90,
      image: IMG.pulao,
      isVeg: true,
      status: 'Sold Out',
      stockRemaining: 0,
      prepTimeMins: 8,
      calories: 430,
      ratingAverage: 4.3,
      ratingCount: 21,
    },
    {
      name: 'Lavender Cold Coffee',
      description: 'Chilled espresso blended with creamy milk, light vanilla & floral lavender hint.',
      counter: counters[2]._id,
      mealType: ['Breakfast', 'Snacks', 'Dinner'],
      category: 'Beverages',
      price: 75,
      image: IMG.coffee,
      isVeg: true,
      isSpecial: true,
      status: 'Available',
      stockRemaining: 38,
      prepTimeMins: 4,
      calories: 210,
      ratingAverage: 4.9,
      ratingCount: 85,
    },
    {
      name: 'Masala Chai & Samosa Duo',
      description: 'Two crispy spiced potato samosas with mint chutney and a cup of ginger cardamom tea.',
      counter: counters[2]._id,
      mealType: ['Breakfast', 'Snacks'],
      category: 'Combos',
      price: 50,
      image: IMG.samosa,
      isVeg: true,
      status: 'Available',
      stockRemaining: 46,
      prepTimeMins: 5,
      calories: 340,
      ratingAverage: 4.7,
      ratingCount: 72,
    },
    {
      name: 'Pesto Grilled Club Sandwich',
      description: 'Toasted sourdough layered with basil pesto, roasted veggies, cheddar & baby spinach.',
      counter: counters[2]._id,
      mealType: ['Breakfast', 'Snacks', 'Dinner'],
      category: 'Fast Food',
      price: 85,
      image: IMG.sandwich,
      isVeg: true,
      status: 'Available',
      stockRemaining: 19,
      prepTimeMins: 7,
      calories: 390,
      ratingAverage: 4.6,
      ratingCount: 33,
    },
    {
      name: 'Warm Fudge Brownie',
      description: 'Decadent dark chocolate walnut brownie served warm with a silky drizzle.',
      counter: counters[2]._id,
      mealType: ['Snacks', 'Dinner'],
      category: 'Desserts',
      price: 70,
      image: IMG.brownie,
      isVeg: true,
      status: 'Limited',
      stockRemaining: 5,
      prepTimeMins: 3,
      calories: 330,
      ratingAverage: 4.8,
      ratingCount: 44,
    },
    {
      name: 'Mediterranean Quinoa Bowl',
      description: 'Herbed quinoa, roasted chickpeas, cucumber, cherry tomatoes, feta & lemon tahini.',
      counter: counters[3]._id,
      mealType: ['Lunch', 'Dinner'],
      category: 'Healthy',
      price: 115,
      image: IMG.salad,
      isVeg: true,
      isSpecial: true,
      status: 'Available',
      stockRemaining: 22,
      prepTimeMins: 7,
      calories: 360,
      ratingAverage: 4.8,
      ratingCount: 37,
    },
    {
      name: 'Berry Bliss Smoothie Juice',
      description: 'Cold-pressed strawberry, pomegranate & mint refresher with zero added sugar.',
      counter: counters[3]._id,
      mealType: ['Breakfast', 'Snacks', 'Lunch'],
      category: 'Beverages',
      price: 65,
      image: IMG.juice,
      isVeg: true,
      status: 'Available',
      stockRemaining: 31,
      prepTimeMins: 4,
      calories: 145,
      ratingAverage: 4.7,
      ratingCount: 28,
    },
    {
      name: 'Whole Wheat Arrabbiata Pasta',
      description: 'Al dente penne tossed in spicy roasted tomato garlic sauce with olives & herbs.',
      counter: counters[3]._id,
      mealType: ['Lunch', 'Dinner'],
      category: 'Healthy',
      price: 110,
      image: IMG.pasta,
      isVeg: true,
      status: 'Available',
      stockRemaining: 16,
      prepTimeMins: 10,
      calories: 410,
      ratingAverage: 4.5,
      ratingCount: 19,
    },
  ]);

  // 5. Meal Bookings (today & tomorrow)
  const today = getTodayISO();
  const tomorrow = getTodayISO(1);
  const bookingSeeds = [
    { student: students[0]._id, hostel: hostels[0]._id, date: today, mealType: 'Breakfast', status: 'Collected', qrToken: 'SB-BR-DEMO-101', collectedAt: new Date() },
    { student: students[0]._id, hostel: hostels[0]._id, date: today, mealType: 'Lunch', status: 'Booked', qrToken: 'SB-LU-DEMO-102' },
    { student: students[0]._id, hostel: hostels[0]._id, date: today, mealType: 'Dinner', status: 'Booked', qrToken: 'SB-DI-DEMO-103' },
    { student: students[0]._id, hostel: hostels[0]._id, date: tomorrow, mealType: 'Breakfast', status: 'Booked', qrToken: 'SB-BR-DEMO-104' },
    { student: students[1]._id, hostel: hostels[2]._id, date: today, mealType: 'Lunch', status: 'Booked', qrToken: 'SB-LU-DEMO-201' },
    { student: students[1]._id, hostel: hostels[2]._id, date: today, mealType: 'Dinner', status: 'Emergency', isEmergency: true, emergencyReason: 'Late lab exam until 8:30 PM', qrToken: 'SB-DI-DEMO-202' },
    { student: students[2]._id, hostel: hostels[1]._id, date: today, mealType: 'Breakfast', status: 'Collected', qrToken: 'SB-BR-DEMO-301', collectedAt: new Date() },
    { student: students[2]._id, hostel: hostels[1]._id, date: today, mealType: 'Lunch', status: 'Booked', qrToken: 'SB-LU-DEMO-302' },
    { student: students[3]._id, hostel: hostels[3]._id, date: today, mealType: 'Lunch', status: 'Collected', qrToken: 'SB-LU-DEMO-401', collectedAt: new Date() },
    { student: students[4]._id, hostel: hostels[0]._id, date: today, mealType: 'Snacks', status: 'Booked', qrToken: 'SB-SN-DEMO-501' },
  ];
  await MealBooking.insertMany(
    bookingSeeds.map((b) => ({
      ...b,
      deadlineAt: getMealDeadline(b.date, b.mealType),
      menuSnapshot: MEAL_SCHEDULE[b.mealType].sampleMenu,
    }))
  );

  // 6. Suppliers & Inventory
  const suppliers = await Supplier.insertMany([
    {
      name: 'FreshHarvest Farms',
      company: 'FreshHarvest Agro Pvt Ltd',
      contactPerson: 'Aravind Kumar',
      email: 'orders@freshharvest.in',
      phone: '9845012345',
      address: 'Koyambedu Market Hub, Chennai',
      categories: ['Vegetables', 'Grains'],
      rating: 4.8,
      leadTimeDays: 1,
    },
    {
      name: 'MilkyWay Dairy Co.',
      company: 'MilkyWay Campus Dairy',
      contactPerson: 'Lakshmi Narayanan',
      email: 'supply@milkywaydairy.in',
      phone: '9845067890',
      address: 'Guindy Industrial Estate, Chennai',
      categories: ['Dairy', 'Beverages'],
      rating: 4.9,
      leadTimeDays: 1,
    },
    {
      name: 'SpiceRoute Traders',
      company: 'SpiceRoute Wholesale',
      contactPerson: 'Farhan Ahmed',
      email: 'sales@spiceroute.in',
      phone: '9845077889',
      address: 'Parry’s Corner, Chennai',
      categories: ['Spices', 'Oils', 'Grains'],
      rating: 4.6,
      leadTimeDays: 2,
    },
  ]);

  const inDays = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);
  await FoodInventory.create([
    { name: 'Basmati Rice (Aged)', sku: 'GRN-001', category: 'Grains', quantity: 145, unit: 'kg', minThreshold: 40, reorderQuantity: 100, costPerUnit: 88, expiryDate: inDays(120), supplier: suppliers[0]._id, usageHistory: [{ change: -24, reason: 'Lunch Biryani Prep', updatedBy: kitchen._id }] },
    { name: 'Fresh Paneer Blocks', sku: 'DRY-002', category: 'Dairy', quantity: 8, unit: 'kg', minThreshold: 15, reorderQuantity: 25, costPerUnit: 340, expiryDate: inDays(2), supplier: suppliers[1]._id, usageHistory: [{ change: -12, reason: 'Evening Curry Service', updatedBy: kitchen._id }], purchaseRequests: [{ quantity: 25, status: 'Pending', requestedBy: kitchen._id, note: 'Needed before weekend special menu' }] },
    { name: 'Toned Milk Pouches', sku: 'DRY-003', category: 'Dairy', quantity: 22, unit: 'L', minThreshold: 45, reorderQuantity: 60, costPerUnit: 54, expiryDate: inDays(1), supplier: suppliers[1]._id, usageHistory: [{ change: -38, reason: 'Chai & Cold Coffee Bar', updatedBy: kitchen._id }] },
    { name: 'Fresh Tomatoes', sku: 'VEG-004', category: 'Vegetables', quantity: 6, unit: 'kg', minThreshold: 20, reorderQuantity: 40, costPerUnit: 38, expiryDate: inDays(3), supplier: suppliers[0]._id, usageHistory: [{ change: -18, reason: 'Sambar & Gravy Prep', updatedBy: kitchen._id }] },
    { name: 'Sunflower Cooking Oil', sku: 'OIL-005', category: 'Oils', quantity: 52, unit: 'L', minThreshold: 20, reorderQuantity: 30, costPerUnit: 135, expiryDate: inDays(180), supplier: suppliers[2]._id },
    { name: 'Idli / Dosa Batter', sku: 'GRN-006', category: 'Grains', quantity: 48, unit: 'kg', minThreshold: 25, reorderQuantity: 40, costPerUnit: 45, expiryDate: inDays(2), supplier: suppliers[0]._id },
    { name: 'Arabica Coffee Beans', sku: 'BEV-007', category: 'Beverages', quantity: 9, unit: 'kg', minThreshold: 6, reorderQuantity: 10, costPerUnit: 680, expiryDate: inDays(90), supplier: suppliers[2]._id },
    { name: 'Eco Takeaway Boxes', sku: 'PKG-008', category: 'Packaging', quantity: 110, unit: 'pcs', minThreshold: 200, reorderQuantity: 500, costPerUnit: 6, expiryDate: inDays(365), supplier: suppliers[2]._id },
    { name: 'Garam Masala Blend', sku: 'SPC-009', category: 'Spices', quantity: 12, unit: 'kg', minThreshold: 4, reorderQuantity: 8, costPerUnit: 420, expiryDate: inDays(150), supplier: suppliers[2]._id },
  ]);

  // 7. Orders & Deliveries
  const orders = await Order.insertMany([
    {
      orderNumber: 'SB-801201',
      tokenNumber: 211,
      student: students[0]._id,
      hostel: hostels[0]._id,
      counter: counters[0]._id,
      items: [
        { menuItem: menuItems[0]._id, name: menuItems[0].name, price: 65, quantity: 1, image: menuItems[0].image },
        { menuItem: menuItems[1]._id, name: menuItems[1].name, price: 45, quantity: 1, image: menuItems[1].image },
      ],
      subtotal: 110,
      deliveryFee: 15,
      totalAmount: 125,
      orderType: 'Hostel Delivery',
      deliveryAddress: 'Lavender Residency, Room A-204',
      status: 'Out for Delivery',
      estimatedWaitMins: 14,
      paymentStatus: 'Paid',
      paymentMethod: 'Campus Wallet',
      placedAt: new Date(Date.now() - 25 * 60 * 1000),
    },
    {
      orderNumber: 'SB-801202',
      tokenNumber: 340,
      student: students[1]._id,
      hostel: hostels[2]._id,
      counter: counters[1]._id,
      items: [{ menuItem: menuItems[3]._id, name: menuItems[3].name, price: 130, quantity: 2, image: menuItems[3].image }],
      subtotal: 260,
      deliveryFee: 0,
      totalAmount: 260,
      orderType: 'Pickup',
      status: 'Preparing',
      estimatedWaitMins: 12,
      paymentStatus: 'Paid',
      paymentMethod: 'UPI',
      placedAt: new Date(Date.now() - 10 * 60 * 1000),
    },
    {
      orderNumber: 'SB-801203',
      tokenNumber: 126,
      student: students[2]._id,
      hostel: hostels[1]._id,
      counter: counters[2]._id,
      items: [
        { menuItem: menuItems[7]._id, name: menuItems[7].name, price: 75, quantity: 2, image: menuItems[7].image },
        { menuItem: menuItems[10]._id, name: menuItems[10].name, price: 70, quantity: 1, image: menuItems[10].image },
      ],
      subtotal: 220,
      deliveryFee: 15,
      totalAmount: 235,
      orderType: 'Hostel Delivery',
      deliveryAddress: 'Blossom Court, Room B-307',
      status: 'Ready',
      estimatedWaitMins: 6,
      paymentStatus: 'Paid',
      paymentMethod: 'Campus Wallet',
      placedAt: new Date(Date.now() - 18 * 60 * 1000),
      readyAt: new Date(Date.now() - 3 * 60 * 1000),
    },
    {
      orderNumber: 'SB-801204',
      tokenNumber: 108,
      student: students[3]._id,
      hostel: hostels[3]._id,
      counter: counters[3]._id,
      items: [{ menuItem: menuItems[11]._id, name: menuItems[11].name, price: 115, quantity: 1, image: menuItems[11].image }],
      subtotal: 115,
      deliveryFee: 0,
      totalAmount: 115,
      orderType: 'Pickup',
      status: 'Pending',
      estimatedWaitMins: 9,
      paymentStatus: 'Paid',
      paymentMethod: 'Campus Wallet',
      placedAt: new Date(Date.now() - 4 * 60 * 1000),
    },
    {
      orderNumber: 'SB-801195',
      tokenNumber: 205,
      student: students[4]._id,
      hostel: hostels[0]._id,
      counter: counters[0]._id,
      items: [{ menuItem: menuItems[2]._id, name: menuItems[2].name, price: 85, quantity: 1, image: menuItems[2].image }],
      subtotal: 85,
      deliveryFee: 0,
      totalAmount: 85,
      orderType: 'Pickup',
      status: 'Delivered',
      estimatedWaitMins: 7,
      paymentStatus: 'Paid',
      paymentMethod: 'Campus Wallet',
      placedAt: new Date(Date.now() - 3 * 60 * 60 * 1000),
      deliveredAt: new Date(Date.now() - 2.7 * 60 * 60 * 1000),
    },
  ]);

  await Delivery.insertMany([
    {
      order: orders[0]._id,
      deliveryType: 'Food Court Order',
      hostel: hostels[0]._id,
      assignedTo: delivery1._id,
      status: 'On the Way',
      etaMinutes: 6,
      dispatchedAt: new Date(Date.now() - 8 * 60 * 1000),
      routeCheckpoint: 'Library Courtyard → Lavender Gate',
    },
    {
      deliveryType: 'Hostel Mess Batch',
      hostel: hostels[2]._id,
      mealType: 'Lunch',
      batchCount: 280,
      assignedTo: delivery2._id,
      status: 'Delayed',
      isDelayed: true,
      etaMinutes: 18,
      delayReason: 'Extra sambar batch being packed due to high turnout',
      dispatchedAt: new Date(Date.now() - 12 * 60 * 1000),
      routeCheckpoint: 'Central Kitchen Loading Bay',
    },
    {
      deliveryType: 'Hostel Mess Batch',
      hostel: hostels[1]._id,
      mealType: 'Lunch',
      batchCount: 195,
      assignedTo: delivery1._id,
      status: 'Delivered',
      etaMinutes: 0,
      dispatchedAt: new Date(Date.now() - 40 * 60 * 1000),
      deliveredAt: new Date(Date.now() - 24 * 60 * 1000),
      routeCheckpoint: 'Blossom Court Mess Hall',
    },
    {
      order: orders[2]._id,
      deliveryType: 'Food Court Order',
      hostel: hostels[1]._id,
      assignedTo: delivery2._id,
      status: 'Assigned',
      etaMinutes: 15,
      routeCheckpoint: 'Cloud Brew Cafe Pickup Shelf',
    },
  ]);

  // 8. 7 Days of Food Waste Records (realistic historical campus demand)
  const wasteRows = [];
  const basePattern = {
    Breakfast: { planned: 620, prepared: 630, booked: 605, collected: 575 },
    Lunch: { planned: 920, prepared: 940, booked: 900, collected: 865 },
    Snacks: { planned: 480, prepared: 490, booked: 460, collected: 440 },
    Dinner: { planned: 840, prepared: 855, booked: 810, collected: 785 },
  };
  for (let d = 6; d >= 0; d -= 1) {
    const date = getTodayISO(-d);
    const wave = d % 2 === 0 ? 1.04 : 0.96;
    for (const mealType of ['Breakfast', 'Lunch', 'Snacks', 'Dinner']) {
      const p = basePattern[mealType];
      const planned = Math.round(p.planned * wave);
      const prepared = Math.round(p.prepared * wave);
      const booked = Math.round(p.booked * wave);
      const collected = Math.round(p.collected * wave * (d === 2 ? 0.92 : 1));
      const rem = Math.max(0, prepared - collected);
      wasteRows.push({
        date,
        mealType,
        hostel: hostels[d % hostels.length]._id,
        plannedQuantity: planned,
        preparedQuantity: prepared,
        bookedCount: booked,
        collectedQuantity: collected,
        remainingQuantity: rem,
        wastedKg: Number((rem * 0.27).toFixed(1)),
        estimatedCostLoss: Math.round(rem * 30),
        reason: d === 2 ? 'Rainy evening reduced walk-in attendance' : 'Standard buffer surplus',
        recordedBy: kitchen._id,
      });
    }
  }
  await FoodWasteRecord.insertMany(wasteRows);

  // 9. Notifications
  await Notification.insertMany([
    {
      recipient: students[0]._id,
      title: 'Order #211 Out for Delivery',
      message: 'Your Dakshin Spice order is crossing the Library Courtyard. ETA 6 mins.',
      type: 'order',
    },
    {
      targetRole: 'all',
      title: "Today's Chef Special: Lavender Cold Coffee",
      message: 'Cloud Brew Cafe has freshly brewed Lavender Cold Coffee and Ghee Roast Dosa available today!',
      type: 'menu',
    },
    {
      targetRole: 'admin',
      title: 'Delivery Delay Alert — Cedar Hall',
      message: 'Lunch mess batch is delayed by ~18 mins due to an extra sambar batch preparation.',
      type: 'delay',
    },
    {
      targetRole: 'admin',
      title: 'Critical Stock: Fresh Paneer & Milk',
      message: 'Fresh Paneer Blocks (8 kg) and Toned Milk (22 L) are below minimum threshold and expiring soon.',
      type: 'stock',
    },
  ]);

  // 10. Feedback & Complaints
  await Feedback.insertMany([
    {
      user: students[0]._id,
      isAnonymous: false,
      category: 'Food Quality',
      targetType: 'MenuItem',
      menuItem: menuItems[0]._id,
      counter: counters[0]._id,
      hostel: hostels[0]._id,
      rating: 5,
      comment: 'The ghee roast masala dosa was super crispy and the coconut chutney tasted freshly ground!',
      status: 'Resolved',
      adminResponse: 'Thank you Ananya! Shared your kind words with the Dakshin Spice team.',
      resolvedAt: new Date(),
    },
    {
      user: students[1]._id,
      isAnonymous: true,
      category: 'Delivery Delay',
      targetType: 'HostelMess',
      hostel: hostels[2]._id,
      rating: 2,
      comment: 'Cedar Hall lunch batch arrived 20 minutes late twice this week. Please stagger packing earlier.',
      status: 'Open',
    },
    {
      user: students[2]._id,
      isAnonymous: false,
      category: 'Menu Request',
      targetType: 'FoodCounter',
      counter: counters[3]._id,
      hostel: hostels[1]._id,
      rating: 4,
      comment: 'Love the quinoa bowl! Could Green Bowl Studio add overnight oats for breakfast?',
      status: 'In Review',
      adminResponse: 'Adding to next month’s breakfast trial menu.',
    },
  ]);

  console.log('[Seed] Done! Seeded all 12 SmartBite collections.');
  console.log('\nDemo Accounts (Password for all: Password@123):');
  console.log('  Student : ananya@campus.edu');
  console.log('  Admin   : admin@smartbite.edu');
  console.log('  Kitchen : kitchen@smartbite.edu');
  console.log('  Delivery: delivery@smartbite.edu\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seed Failed]', err);
  process.exit(1);
});
