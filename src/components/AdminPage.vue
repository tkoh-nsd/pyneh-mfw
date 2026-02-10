<template>
  <div class="admin-page">
    <div class="admin-header">
      <Button 
        label="Back to Appointments" 
        icon="pi pi-arrow-left" 
        @click="goBackToAppointments"
        class="p-button-text"
      />
      <h1>Admin Panel</h1>
    </div>

    <div class="admin-content">
      <div class="cards-grid">
        <Card class="admin-card" @click="goToImport">
          <template #title>
            <div class="card-title">
              <i class="pi pi-upload"></i>
              Import Excel Data
            </div>
          </template>
          <template #content>
            <p class="card-description">
              Import appointment data from an Excel file. This will overwrite existing data.
            </p>
            <div class="card-footer">
              <span class="card-warning">Overwrites existing data</span>
              <Button
                label="Open"
                icon="pi pi-arrow-right"
                class="p-button-text p-button-sm"
                @click.stop="goToImport"
              />
            </div>
          </template>
        </Card>

        <Card class="admin-card" @click="goToAddDays">
          <template #title>
            <div class="card-title">
              <i class="pi pi-calendar-plus"></i>
              Add Days
            </div>
          </template>
          <template #content>
            <p class="card-description">
              Create new days with empty appointment slots over a date range.
            </p>
            <div class="card-footer">
              <span class="card-warning">Fails if dates already have data</span>
              <Button
                label="Open"
                icon="pi pi-arrow-right"
                class="p-button-text p-button-sm"
                @click.stop="goToAddDays"
              />
            </div>
          </template>
        </Card>

        <Card class="admin-card" @click="openBulkExportModal">
          <template #title>
            <div class="card-title">
              <i class="pi pi-download"></i>
              Bulk Export
            </div>
          </template>
          <template #content>
            <p class="card-description">
              Export appointment data to an Excel file for a selected date range.
            </p>
            <div class="card-footer">
              <span class="card-info">Select date range to export</span>
              <Button
                label="Open"
                icon="pi pi-arrow-right"
                class="p-button-text p-button-sm"
                @click.stop="openBulkExportModal"
              />
            </div>
          </template>
        </Card>
      </div>
    </div>

    <!-- Bulk Export Modal -->
    <Dialog
      v-model:visible="showBulkExportModal"
      header="Bulk Export Appointments"
      :modal="true"
      :closable="!exporting"
      style="width: 450px"
    >
      <div class="export-modal-content">
        <div class="field">
          <label for="exportStartDate">Start Date</label>
          <Calendar
            id="exportStartDate"
            v-model="exportStartDate"
            dateFormat="yy-mm-dd"
            :disabled="exporting"
          />
        </div>

        <div class="field">
          <label for="exportEndDate">End Date</label>
          <Calendar
            id="exportEndDate"
            v-model="exportEndDate"
            dateFormat="yy-mm-dd"
            :disabled="exporting"
          />
        </div>

        <div v-if="exportProgress" class="export-progress">
          <p>{{ exportProgress }}</p>
          <ProgressBar :value="100" :showValue="false" />
        </div>

        <div v-if="exportStatus" :class="['export-status', `status-${exportStatus.type}`]">
          {{ exportStatus.message }}
        </div>
      </div>

      <template #footer>
        <Button
          label="Cancel"
          class="p-button-text"
          @click="closeBulkExportModal"
          :disabled="exporting"
        />
        <Button
          label="Export"
          icon="pi pi-download"
          :loading="exporting"
          @click="performBulkExport"
        />
      </template>
    </Dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import Button from 'primevue/button';
import Card from 'primevue/card';
import Dialog from 'primevue/dialog';
import Calendar from 'primevue/calendar';
import ProgressBar from 'primevue/progressbar';
import { useToast } from 'primevue/usetoast';
import dayjs from 'dayjs';
import { exportAppointmentsToExcel } from '../utils/excelExport';

const router = useRouter();
const toast = useToast();

// Bulk Export Modal State
const showBulkExportModal = ref(false);
const exportStartDate = ref(null);
const exportEndDate = ref(null);
const exporting = ref(false);
const exportProgress = ref('');
const exportStatus = ref(null);

const goBackToAppointments = () => {
  router.push('/');
};

const goToImport = () => {
  router.push('/admin/import-excel');
};

const goToAddDays = () => {
  router.push('/admin/add-days');
};

const openBulkExportModal = () => {
  // Set default date range (today to 30 days from now)
  const today = new Date();
  const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  exportStartDate.value = today;
  exportEndDate.value = thirtyDaysLater;
  exportProgress.value = '';
  exportStatus.value = null;
  showBulkExportModal.value = true;
};

const closeBulkExportModal = () => {
  showBulkExportModal.value = false;
  exportProgress.value = '';
  exportStatus.value = null;
};

const performBulkExport = async () => {
  if (!exportStartDate.value || !exportEndDate.value) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Please select both start and end dates',
      life: 3000
    });
    return;
  }

  if (exportStartDate.value > exportEndDate.value) {
    toast.add({
      severity: 'error',
      summary: 'Error',
      detail: 'Start date must be before end date',
      life: 3000
    });
    return;
  }

  exporting.value = true;
  exportProgress.value = 'Preparing export...';
  exportStatus.value = null;

  try {
    const startDateStr = dayjs(exportStartDate.value).format('YYYY-MM-DD');
    const endDateStr = dayjs(exportEndDate.value).format('YYYY-MM-DD');

    const result = await exportAppointmentsToExcel(startDateStr, endDateStr, (progress) => {
      exportProgress.value = progress;
    });

    if (result.success) {
      exportStatus.value = {
        type: 'success',
        message: result.message
      };
      toast.add({
        severity: 'success',
        summary: 'Success',
        detail: result.message,
        life: 5000
      });

      // Close modal after a short delay
      setTimeout(() => {
        closeBulkExportModal();
      }, 2000);
    } else {
      exportStatus.value = {
        type: 'error',
        message: result.message
      };
      toast.add({
        severity: 'error',
        summary: 'Export Failed',
        detail: result.message,
        life: 5000
      });
    }
  } catch (error) {
    exportStatus.value = {
      type: 'error',
      message: `Export failed: ${error.message}`
    };
    toast.add({
      severity: 'error',
      summary: 'Export Error',
      detail: error.message,
      life: 5000
    });
  } finally {
    exporting.value = false;
  }
};
</script>

<style scoped>
.admin-page {
  padding: 2rem;
  max-width: 1400px;
  margin: 0 auto;
  min-height: 100vh;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}

.admin-header {
  margin-bottom: 2rem;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.admin-header h1 {
  font-size: 2.5rem;
  font-weight: 700;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
}

.admin-content {
  margin-top: 1rem;
}

.cards-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1.5rem;
}

.admin-card {
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.08);
}

.admin-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.12);
}

.card-title {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 1.3rem;
  color: #2c3e50;
}

.card-title i {
  color: #667eea;
}

.card-description {
  margin: 0 0 1rem 0;
  color: #64748b;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-warning {
  font-size: 0.8rem;
  color: #b91c1c;
  font-weight: 500;
}

.card-info {
  font-size: 0.8rem;
  color: #0891b2;
  font-weight: 500;
}

.export-modal-content {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.field label {
  font-weight: 500;
  color: #2c3e50;
}

.export-progress {
  padding: 1rem;
  background: #f0f9ff;
  border-radius: 8px;
  border-left: 4px solid #0891b2;
}

.export-progress p {
  margin: 0 0 0.75rem 0;
  color: #0891b2;
  font-size: 0.9rem;
}

.export-status {
  padding: 1rem;
  border-radius: 8px;
  font-size: 0.9rem;
  margin-top: 1rem;
}

.status-success {
  background: #dcfce7;
  color: #166534;
  border-left: 4px solid #22c55e;
}

.status-error {
  background: #fee2e2;
  color: #991b1b;
  border-left: 4px solid #ef4444;
}
</style>
