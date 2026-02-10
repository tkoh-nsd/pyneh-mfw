import * as XLSX from 'xlsx';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import dayjs from 'dayjs';

// Column headers matching the import format
const EXPORT_HEADERS = [
  'Date', 'Weekday', 'Time', 'Service', 
  'Pt_name_1', 'ID_1', 'Phone_1', 
  'Pt_name_2', 'ID_2', 'Phone_2', 'Remarks'
];

/**
 * Generate array of date strings between start and end dates (inclusive)
 * @param {string} startDate - Start date in YYYY-MM-DD format
 * @param {string} endDate - End date in YYYY-MM-DD format
 * @returns {Array<string>} Array of date strings
 */
function generateDateRange(startDate, endDate) {
  const dates = [];
  let current = dayjs(startDate);
  const end = dayjs(endDate);
  
  while (current.isBefore(end) || current.isSame(end, 'day')) {
    dates.push(current.format('YYYY-MM-DD'));
    current = current.add(1, 'day');
  }
  
  return dates;
}

/**
 * Export appointments data to Excel file
 * Uses batch reads to minimize Firestore IO requests
 * @param {string} startDate - Start date in YYYY-MM-DD format
 * @param {string} endDate - End date in YYYY-MM-DD format
 * @param {Function} progressCallback - Callback for progress updates
 * @returns {Promise<{success: boolean, message: string, count: number}>}
 */
export async function exportAppointmentsToExcel(startDate, endDate, progressCallback) {
  try {
    progressCallback('Generating date range...');
    const dateStrings = generateDateRange(startDate, endDate);

    if (dateStrings.length === 0) {
      return { success: false, message: 'Invalid date range', count: 0 };
    }

    progressCallback(`Fetching appointments for ${dateStrings.length} date(s) using batch reads...`);

    // Fetch all appointments for the date range using batch reads
    // This uses Promise.all() to fetch all dates in parallel, minimizing total IO time
    const allAppointments = [];

    // Create array of promises for all date reads
    const readPromises = dateStrings.map(async (dateStr) => {
      try {
        const appointmentsRef = collection(db, 'bookings', dateStr, 'appointments');
        const snapshot = await getDocs(appointmentsRef);

        const appointments = [];
        snapshot.forEach((doc) => {
          appointments.push({
            id: doc.id,
            ...doc.data()
          });
        });

        return appointments;
      } catch (error) {
        console.error(`Error fetching appointments for ${dateStr}:`, error);
        return [];
      }
    });

    // Execute all reads in parallel (batch read)
    const results = await Promise.all(readPromises);

    // Flatten results into single array
    results.forEach((appointments) => {
      allAppointments.push(...appointments);
    });

    // Filter: only include appointments with a patient name in Pt_name_1
    const filteredAppointments = allAppointments.filter((appointment) => {
      return appointment.pt_name_1 && String(appointment.pt_name_1).trim() !== '';
    });

    if (filteredAppointments.length === 0) {
      return { success: false, message: 'No appointments with patient names found in the selected date range', count: 0 };
    }

    progressCallback(`Found ${filteredAppointments.length} appointments with patient names. Preparing Excel file...`);

    // Sort appointments by date then time
    filteredAppointments.sort((a, b) => {
      const dateCompare = (a.date || '').localeCompare(b.date || '');
      if (dateCompare !== 0) return dateCompare;
      return (a.time || '').localeCompare(b.time || '');
    });
    
    // Convert appointments to Excel rows
    const rows = [EXPORT_HEADERS]; // Header row

    let lastDate = '';
    let lastWeekday = '';

    for (const appointment of filteredAppointments) {
      const currentDate = appointment.date || '';
      const currentWeekday = appointment.weekday || '';

      // Only show date and weekday on the first row of each date
      const showDate = currentDate !== lastDate;
      const showWeekday = currentDate !== lastDate;

      rows.push([
        showDate ? currentDate : '',
        showWeekday ? currentWeekday : '',
        appointment.time || '',
        appointment.service || '',
        appointment.pt_name_1 || '',
        appointment.id_1 || '',
        appointment.phone_1 || '',
        appointment.pt_name_2 || '',
        appointment.id_2 || '',
        appointment.phone_2 || '',
        appointment.remarks || ''
      ]);

      lastDate = currentDate;
      lastWeekday = currentWeekday;
    }
    
    progressCallback('Creating Excel workbook...');
    
    // Create workbook and worksheet
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Appointments');
    
    // Set column widths for better readability
    worksheet['!cols'] = [
      { wch: 12 }, // Date
      { wch: 10 }, // Weekday
      { wch: 8 },  // Time
      { wch: 10 }, // Service
      { wch: 20 }, // Pt_name_1
      { wch: 15 }, // ID_1
      { wch: 12 }, // Phone_1
      { wch: 20 }, // Pt_name_2
      { wch: 15 }, // ID_2
      { wch: 12 }, // Phone_2
      { wch: 30 }  // Remarks
    ];
    
    progressCallback('Downloading file...');
    
    // Generate filename with date range
    const filename = `appointments_${startDate}_to_${endDate}.xlsx`;
    
    // Write file and trigger download
    XLSX.writeFile(workbook, filename);
    
    progressCallback(`Export completed! Downloaded ${filename}`);
    return {
      success: true,
      message: `Successfully exported ${filteredAppointments.length} appointments to ${filename}`,
      count: filteredAppointments.length
    };
    
  } catch (error) {
    console.error('Export error:', error);
    return { success: false, message: `Export failed: ${error.message}`, count: 0 };
  }
}

