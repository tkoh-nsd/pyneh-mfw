import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, writeBatch, doc } from 'firebase/firestore';
import dayjs from 'dayjs';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBDWsSD3BNnu6FJqqLns8Vs8M42jj2jKIo",
  authDomain: "tkoh-mfw.firebaseapp.com",
  projectId: "tkoh-mfw",
  storageBucket: "tkoh-mfw.firebasestorage.app",
  messagingSenderId: "874621881576",
  appId: "1:874621881576:web:e29140cc1e06c28d664d5d",
  measurementId: "G-E3W0X5MK5Z"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Get weekday label from date string (YYYY-MM-DD)
function getWeekdayLabel(dateStr) {
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const date = dayjs(dateStr);
  return weekdays[date.day()];
}

// Generate date range from start to end (inclusive)
function generateDateRange(start, end) {
  const dates = [];
  let current = start;
  while (current.isBefore(end) || current.isSame(end)) {
    dates.push(current.format('YYYY-MM-DD'));
    current = current.add(1, 'day');
  }
  return dates;
}

async function addAppointments() {
  try {
    console.log('Starting to add appointments...');
    
    const start = dayjs('2026-06-01');
    const end = dayjs('2026-06-30');
    const dateStrings = generateDateRange(start, end);
    
    console.log(`Processing ${dateStrings.length} dates from 2026-06-01 to 2026-06-30`);
    
    const appointmentsToCreate = [];
    
    // For each date, fetch existing appointments to get date and weekday info
    for (const dateStr of dateStrings) {
      const appointmentsRef = collection(db, 'bookings', dateStr, 'appointments');
      const snapshot = await getDocs(appointmentsRef);
      
      if (!snapshot.empty) {
        // Get date and weekday from first existing document
        const firstDoc = snapshot.docs[0].data();
        const date = firstDoc.date;
        const weekday = firstDoc.weekday;
        
        // Add 4 appointments with time "12:00" and service "Full"
        for (let i = 0; i < 4; i++) {
          appointmentsToCreate.push({
            date,
            weekday,
            time: '12:00',
            service: 'Full',
            pt_name_1: '',
            id_1: '',
            phone_1: '',
            pt_name_2: '',
            id_2: '',
            phone_2: '',
            remarks: ''
          });
        }
        
        // Add 4 appointments with time "12:30" and service "OALA"
        for (let i = 0; i < 4; i++) {
          appointmentsToCreate.push({
            date,
            weekday,
            time: '12:30',
            service: 'OALA',
            pt_name_1: '',
            id_1: '',
            phone_1: '',
            pt_name_2: '',
            id_2: '',
            phone_2: '',
            remarks: ''
          });
        }
      }
    }
    
    console.log(`Total appointments to create: ${appointmentsToCreate.length}`);
    
    // Write to Firestore in batches
    const BATCH_SIZE = 400;
    let createdCount = 0;
    
    for (let i = 0; i < appointmentsToCreate.length; i += BATCH_SIZE) {
      const batch = writeBatch(db);
      const batchItems = appointmentsToCreate.slice(i, i + BATCH_SIZE);
      
      for (const appointment of batchItems) {
        const appointmentsRef = collection(db, 'bookings', appointment.date, 'appointments');
        const docRef = doc(appointmentsRef);
        batch.set(docRef, appointment);
      }
      
      await batch.commit();
      createdCount += batchItems.length;
      console.log(`Committed batch: ${createdCount}/${appointmentsToCreate.length}`);
    }
    
    console.log(`✅ Successfully created ${createdCount} appointment(s)!`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error adding appointments:', error);
    process.exit(1);
  }
}

addAppointments();

