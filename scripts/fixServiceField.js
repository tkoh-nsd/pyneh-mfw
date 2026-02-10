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

async function fixServiceField() {
  try {
    console.log('Starting to scan and fix service fields...\n');

    // Get date range from command line arguments or use a default range
    let startDate = process.argv[2] || '2024-01-01';
    let endDate = process.argv[3] || '2026-12-31';

    console.log(`Scanning appointments from ${startDate} to ${endDate}\n`);

    const start = dayjs(startDate);
    const end = dayjs(endDate);
    const dateStrings = generateDateRange(start, end);

    console.log(`Processing ${dateStrings.length} dates\n`);

    let totalFixed = 0;
    let totalScanned = 0;
    let datesWithFixes = 0;

    // Process each date
    for (const dateStr of dateStrings) {
      const appointmentsRef = collection(db, 'bookings', dateStr, 'appointments');
      const appointmentsSnapshot = await getDocs(appointmentsRef);

      if (appointmentsSnapshot.empty) {
        continue;
      }

      // Find appointments with "Full " service
      const appointmentsToFix = [];

      appointmentsSnapshot.forEach((appointmentDoc) => {
        totalScanned++;
        const data = appointmentDoc.data();

        if (data.service === 'Full ') {
          appointmentsToFix.push({
            id: appointmentDoc.id,
            data: data
          });
        }
      });

      // Update appointments with "Full " service
      if (appointmentsToFix.length > 0) {
        const batch = writeBatch(db);

        for (const appointment of appointmentsToFix) {
          const appointmentRef = doc(db, 'bookings', dateStr, 'appointments', appointment.id);
          batch.update(appointmentRef, {
            service: 'Full'
          });
          totalFixed++;
        }

        await batch.commit();
        datesWithFixes++;
        console.log(`Date: ${dateStr} - Fixed ${appointmentsToFix.length} appointments`);
      }
    }

    console.log(`\n✅ Completed!`);
    console.log(`Total appointments scanned: ${totalScanned}`);
    console.log(`Total appointments fixed: ${totalFixed}`);
    console.log(`Dates with fixes: ${datesWithFixes}`);

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

fixServiceField();

