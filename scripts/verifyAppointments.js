import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs } from 'firebase/firestore';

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

async function verifyAppointments() {
  try {
    console.log('Verifying appointments for 2026-06-01...\n');
    
    const appointmentsRef = collection(db, 'bookings', '2026-06-01', 'appointments');
    const snapshot = await getDocs(appointmentsRef);
    
    console.log(`Total appointments on 2026-06-01: ${snapshot.size}\n`);
    
    const appointments = [];
    snapshot.forEach((doc) => {
      appointments.push({
        id: doc.id,
        ...doc.data()
      });
    });
    
    // Sort by time
    appointments.sort((a, b) => a.time.localeCompare(b.time));
    
    // Count by service and time
    const count12_00_Full = appointments.filter(a => a.time === '12:00' && a.service === 'Full').length;
    const count12_30_OALA = appointments.filter(a => a.time === '12:30' && a.service === 'OALA').length;
    
    console.log(`Appointments with time "12:00" and service "Full": ${count12_00_Full}`);
    console.log(`Appointments with time "12:30" and service "OALA": ${count12_30_OALA}\n`);
    
    console.log('Sample appointments:');
    appointments.slice(0, 10).forEach((apt, idx) => {
      console.log(`${idx + 1}. Time: ${apt.time}, Service: ${apt.service}, Date: ${apt.date}, Weekday: ${apt.weekday}`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error verifying appointments:', error);
    process.exit(1);
  }
}

verifyAppointments();

